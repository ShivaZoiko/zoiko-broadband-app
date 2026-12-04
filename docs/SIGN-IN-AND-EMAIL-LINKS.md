# Google sign-in and email links in the app: what each team must do

The app side is done in this repo. Each feature also needs one change outside it. Until those are made, the feature behaves as noted.

## Values you will need

| Value | |
|---|---|
| Package name | `com.zoikobroadband.app` |
| Upload key SHA-1 | `97:BA:31:D6:F3:46:54:09:5D:DB:7F:0F:66:AA:C1:CD:FB:E3:37:0F` |
| Upload key SHA-256 | `94:24:2F:06:9E:43:D5:CF:A9:29:4E:4B:B9:4E:B1:D4:9A:DB:7C:53:01:CF:61:4D:E7:A9:AF:96:26:7D:35:33` |
| Play app-signing key | Shown in Play Console → *Test and release → App integrity* after the first upload. Add its SHA-1 and SHA-256 to both lists below. |
| Google web client ID | `547329257469-b37a10q39ipdrf21jjldn1g727ta747h.apps.googleusercontent.com` |

## 1. Sign in with Google

**How it works in the app.** Google blocks its sign-in inside WebViews. The app injects `android/app/src/main/assets/google-signin-shim.js` into zoikobroadband.com pages. When the site's existing "Continue with Google" button runs, the script hands over to `GoogleSignInPlugin.java`, which shows Android's own Google account picker (Credential Manager). That returns a Google **ID token** for the web client ID above. The website's own code then posts it to `/api/accounts/social-user/` as before. **The website code is unchanged.**

**Needed outside this repo:**

1. **Google Cloud Console** (the project that owns the web client ID above) → *APIs & Services → Credentials → Create credentials → OAuth client ID → Android*:
   - package name `com.zoikobroadband.app`
   - SHA-1 `97:BA:31:D6:F3:46:54:09:5D:DB:7F:0F:66:AA:C1:CD:FB:E3:37:0F` (upload key)
   - after the first Play upload, create a second Android client with the Play app-signing SHA-1.

   No client ID needs copying into the app. Google matches the app by package and signature.
   Without this, the picker fails with "Developer console is not set up correctly".
2. **Django backend** (`zoikobroadband-python`): apply [`backend/0001-accept-google-id-token-from-android-app.patch`](backend/0001-accept-google-id-token-from-android-app.patch) and deploy.
   - The patch changes one file. It accepts a Google ID token in the existing `access_token` field and verifies the signature (through Google's tokeninfo), the audience (= `GOOGLE_OAUTH_CLIENT_ID`), the issuer and the verified email.
   - Web sign-in is unaffected: web access tokens are not JWTs, and any token Google does not accept as an ID token falls through to the original access-token check.
   - Apply it with `git apply docs/backend/0001-...patch` from the Django repo root.
   - Without it, the picker works but the backend answers "Invalid or expired Google token".

## 2. Password-reset and email-verification links open the app

| Email | Link | In the app |
|---|---|---|
| Password reset | `https://zoikobroadband.com/reset-password/<uid>/<token>` | The reset page opens in the app. |
| Email verification | `https://api.zoikobroadband.com/api/accounts/verify/<uid>/<token>/?frontend=…` | The app opens it. Django verifies the account and redirects to `/login?verified=1`, still in the app. |

The app declares both as Android App Links (`AndroidManifest.xml`) and accepts only these hosts and paths (`AppLinks.java`). Android opens them in the app **only after it verifies each domain**. Until then, it opens them in the browser, which still works.

**Needed outside this repo:** publish [`web/assetlinks.json`](web/assetlinks.json) at **both** of these URLs. Ready-made patches:

| URL | Repo | Patch |
|---|---|---|
| `https://zoikobroadband.com/.well-known/assetlinks.json` | `zoikobroadband-react` | [`web/0001-add-assetlinks-json.patch`](web/0001-add-assetlinks-json.patch): adds `public/.well-known/assetlinks.json` |
| `https://api.zoikobroadband.com/.well-known/assetlinks.json` | `zoikobroadband-python` | [`backend/0002-serve-assetlinks-json-on-api-host.patch`](backend/0002-serve-assetlinks-json-on-api-host.patch): adds `core/assetlinks.json` and a small view in `core/urls.py` |

Apply each from its repo root with `git apply <path-to-patch>`, commit and push to `main`; both repos deploy on push.

**Already applied an earlier 0001/0002?** Apply [`backend/0003-safer-google-fallback-and-assetlinks-404.patch`](backend/0003-safer-google-fallback-and-assetlinks-404.patch) on top. It makes the Google check fall back to the access-token check, and makes a missing `core/assetlinks.json` give a 404 instead of stopping the API at startup. Fresh applies of 0001 and 0002 already include it.

Each URL must return HTTP 200, `Content-Type: application/json`, and no redirect. If nginx handles `/.well-known/` itself (for example for certbot), make sure it still passes `assetlinks.json` through. Check after deploying:

```
curl -sI https://zoikobroadband.com/.well-known/assetlinks.json      # 200, application/json
curl -sI https://api.zoikobroadband.com/.well-known/assetlinks.json  # 200, application/json
```

After the first Play upload, add the Play app-signing SHA-256 to `sha256_cert_fingerprints` in both copies (`public/.well-known/assetlinks.json` and `core/assetlinks.json`).

Check on a phone with the app installed:

```
adb shell pm verify-app-links --re-verify com.zoikobroadband.app
adb shell pm get-app-links com.zoikobroadband.app   # expect "verified" for all three hosts
```
