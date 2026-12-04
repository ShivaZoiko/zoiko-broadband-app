package com.zoikobroadband.app;

import android.os.CancellationSignal;
import androidx.core.content.ContextCompat;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

/**
 * Native "Sign in with Google" (guide 7.7). Google blocks its sign-in inside WebViews, so the
 * website's Google button is routed here (see google-signin-shim.js) and Android's own account
 * picker is shown through Credential Manager.
 *
 * Returns a Google ID token whose audience is the website's OAuth web client ID
 * (R.string.google_server_client_id), the same client the Django backend checks.
 *
 * Requires, in the same Google Cloud project as that web client, an OAuth client of type
 * "Android" for package com.zoikobroadband.app with the SHA-1 of every signing certificate
 * (upload key, Play app signing key, and the debug key for debug builds).
 */
@CapacitorPlugin(name = "ZoikoGoogle")
public class GoogleSignInPlugin extends Plugin {

    private static final String TAG = "ZoikoGoogle";

    @PluginMethod
    public void signIn(PluginCall call) {
        String serverClientId = getContext().getString(R.string.google_server_client_id);

        GetSignInWithGoogleOption option = new GetSignInWithGoogleOption.Builder(serverClientId).build();
        GetCredentialRequest request = new GetCredentialRequest.Builder().addCredentialOption(option).build();

        CredentialManager credentialManager = CredentialManager.create(getContext());
        credentialManager.getCredentialAsync(
            getActivity(),
            request,
            new CancellationSignal(),
            ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse response) {
                    Credential credential = response.getCredential();
                    if (
                        credential instanceof CustomCredential &&
                        GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())
                    ) {
                        try {
                            GoogleIdTokenCredential google = GoogleIdTokenCredential.createFrom(credential.getData());
                            JSObject result = new JSObject();
                            result.put("idToken", google.getIdToken());
                            call.resolve(result);
                        } catch (Exception e) {
                            Logger.error(TAG, "Could not read Google credential", e);
                            call.reject("Google sign-in failed. Please try again.");
                        }
                    } else {
                        call.reject("Google sign-in returned an unexpected credential.");
                    }
                }

                @Override
                public void onError(GetCredentialException e) {
                    Logger.warn(TAG, "Google sign-in error: " + e.getType() + " " + e.getMessage());
                    if (e instanceof GetCredentialCancellationException) {
                        call.reject("Google sign-in was cancelled");
                    } else if (e instanceof NoCredentialException) {
                        call.reject("No Google account is available on this device.");
                    } else {
                        call.reject("Google sign-in failed. Please try again.");
                    }
                }
            }
        );
    }
}
