package com.zoikobroadband.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Fingerprint / face sign-in for the app's own sign-in screen.
 *
 * enable({secret}) encrypts the secret (the signed-in session) with an AES key kept in the
 * Android Keystore. The key can only be used after a strong biometric check, and Android
 * deletes it if the phone's fingerprints change. unlock() asks for the biometric and returns
 * the secret. Nothing is readable without the user's fingerprint or face.
 */
@CapacitorPlugin(name = "ZoikoBiometric")
public class BiometricPlugin extends Plugin {

    private static final String KEY_ALIAS = "zoiko_biometric_signin";
    private static final String PREFS = "zoiko_biometric";
    private static final String PREF_DATA = "data";
    private static final String PREF_IV = "iv";
    private static final int AUTHENTICATORS = BiometricManager.Authenticators.BIOMETRIC_STRONG;

    @PluginMethod
    public void status(PluginCall call) {
        JSObject out = new JSObject();
        out.put("available", isAvailable());
        out.put("enabled", prefs().contains(PREF_DATA));
        call.resolve(out);
    }

    @PluginMethod
    public void enable(PluginCall call) {
        String secret = call.getString("secret");
        if (secret == null || secret.isEmpty()) {
            call.reject("Nothing to protect.");
            return;
        }
        if (!isAvailable()) {
            call.reject("Fingerprint or face unlock is not set up on this phone.", "UNAVAILABLE");
            return;
        }
        Cipher cipher;
        try {
            deleteKey();
            cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, createKey());
        } catch (Exception e) {
            call.reject("Could not set up fingerprint sign-in.", e);
            return;
        }
        prompt(call, cipher, "Turn on fingerprint sign-in", "Confirm it's you", result -> {
            byte[] data = result.doFinal(secret.getBytes(StandardCharsets.UTF_8));
            prefs().edit()
                .putString(PREF_DATA, Base64.encodeToString(data, Base64.NO_WRAP))
                .putString(PREF_IV, Base64.encodeToString(result.getIV(), Base64.NO_WRAP))
                .apply();
            call.resolve();
        });
    }

    @PluginMethod
    public void unlock(PluginCall call) {
        SharedPreferences p = prefs();
        String data = p.getString(PREF_DATA, null);
        String iv = p.getString(PREF_IV, null);
        if (data == null || iv == null) {
            call.reject("Fingerprint sign-in is not turned on.", "NOT_ENABLED");
            return;
        }
        Cipher cipher;
        try {
            KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
            ks.load(null);
            SecretKey key = (SecretKey) ks.getKey(KEY_ALIAS, null);
            if (key == null) {
                clear();
                call.reject("Fingerprint sign-in needs setting up again.", "INVALIDATED");
                return;
            }
            cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)));
        } catch (KeyPermanentlyInvalidatedException e) {
            clear(); // the phone's fingerprints changed
            call.reject("Your phone's fingerprints changed. Sign in with your password to turn it on again.", "INVALIDATED");
            return;
        } catch (Exception e) {
            call.reject("Fingerprint sign-in is unavailable.", e);
            return;
        }
        prompt(call, cipher, "Sign in to Zoiko Broadband", "Use your fingerprint or face", result -> {
            byte[] plain = result.doFinal(Base64.decode(data, Base64.NO_WRAP));
            JSObject out = new JSObject();
            out.put("secret", new String(plain, StandardCharsets.UTF_8));
            call.resolve(out);
        });
    }

    @PluginMethod
    public void disable(PluginCall call) {
        clear();
        call.resolve();
    }

    // ── helpers ──

    private interface CipherAction {
        void run(Cipher cipher) throws Exception;
    }

    private void prompt(PluginCall call, Cipher cipher, String title, String subtitle, CipherAction onSuccess) {
        FragmentActivity activity = getActivity();
        activity.runOnUiThread(() -> {
            BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                .setTitle(title)
                .setSubtitle(subtitle)
                .setNegativeButtonText("Cancel")
                .setAllowedAuthenticators(AUTHENTICATORS)
                .build();
            BiometricPrompt bp = new BiometricPrompt(activity, ContextCompat.getMainExecutor(activity),
                new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                        BiometricPrompt.CryptoObject co = result.getCryptoObject();
                        try {
                            onSuccess.run(co != null ? co.getCipher() : null);
                        } catch (Exception e) {
                            call.reject("Fingerprint sign-in failed.", e);
                        }
                    }

                    @Override
                    public void onAuthenticationError(int code, @NonNull CharSequence msg) {
                        boolean cancelled = code == BiometricPrompt.ERROR_USER_CANCELED
                            || code == BiometricPrompt.ERROR_NEGATIVE_BUTTON
                            || code == BiometricPrompt.ERROR_CANCELED;
                        call.reject(cancelled ? "Cancelled" : msg.toString(), cancelled ? "CANCELLED" : "ERROR");
                    }
                    // onAuthenticationFailed (one bad read) is left to the system prompt, which lets the user retry.
                });
            bp.authenticate(info, new BiometricPrompt.CryptoObject(cipher));
        });
    }

    private boolean isAvailable() {
        return BiometricManager.from(getContext()).canAuthenticate(AUTHENTICATORS) == BiometricManager.BIOMETRIC_SUCCESS;
    }

    private SecretKey createKey() throws Exception {
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        KeyGenParameterSpec.Builder b = new KeyGenParameterSpec.Builder(KEY_ALIAS,
            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .setUserAuthenticationRequired(true)
            .setInvalidatedByBiometricEnrollment(true);
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            b.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);
        }
        kg.init(b.build());
        return kg.generateKey();
    }

    private void deleteKey() {
        try {
            KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
            ks.load(null);
            ks.deleteEntry(KEY_ALIAS);
        } catch (Exception ignored) {
            // nothing to delete
        }
    }

    private void clear() {
        deleteKey();
        prefs().edit().clear().apply();
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }
}
