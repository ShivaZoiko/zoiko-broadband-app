# Zoiko Broadband App (Android)

The Google Play Android app for [zoikobroadband.com](https://zoikobroadband.com), built with **Capacitor 8**.
It follows the *Converting a Web Platform into a Google Play Android App with Capacitor* guide.

| | |
|---|---|
| Package ID | `com.zoikobroadband.app` (permanent once uploaded to Play) |
| App name | Zoiko Broadband |
| Capacitor | 8.6.x (`@capacitor/core`, `android`, `cli`, `app`, `splash-screen`) |
| SDK levels | min 24 · compile 36 · target 36 (`android/variables.gradle`) |
| Opens on | The app's own screens (`www/app`, served at `https://zoikobroadband.com/__app/`), which link into the live site |

## Why the app loads the live site (guide 4.3)

The web frontend (`zoikobroadband-react`, Next.js 16) cannot be exported statically. It needs its own Node server for:

- the BT Wholesale routes (`/api/BritishTelecom/*`): address search, eligibility, appointments and ordering, with BT OAuth secrets;
- Stripe PaymentIntent creation (`/api/create-payment-intent`, Stripe secret key);
- the Linko chatbot API (`/v1/linko/*`: AI provider keys, SQLite, encryption).

None of these secrets may ship in an APK. So, like the guide's Zoiko Social app, this app loads the hosted site and adds native behaviour around it. **No backend is duplicated.** The app is just another client of:

| Service | URL | Owns |
|---|---|---|
| Web frontend + BFF (Next.js) | `https://zoikobroadband.com` | pages, BT + Stripe + Linko server routes |
| Django REST API | `https://api.zoikobroadband.com` | accounts (DRF token), plans, faults, orders, forms |

Because the pages run on the website's own origin, sign-in (DRF token in `localStorage`) and CORS behave exactly as on the web.

## The app's own screens (`www/app`)

Welcome (3 slides), sign in, create account, forgot password, then Home, Broadband, Bills, Support and Account with a bottom tab bar, plus Security & sign-in. They are plain HTML/CSS/JS bundled in the APK.

- **Served under the website's origin.** `ShellWebViewClient` answers `https://zoikobroadband.com/__app/*` from `assets/public/app`. The screens therefore share the website's `localStorage` sign-in (`token`, `user`) and the API's CORS rules, get Capacitor's bridge (native plugins), and open offline.
- **Real data only.** Sign-in, registration, password reset, Google and the profile use the Django API (`/api/accounts/*`). The API has no per-customer plan, line status, speeds or bills yet, so those cards say so and link to the website's guides. When endpoints exist, fill the cards in `app.js` (`servicesCard`, `connectionCard`, `bills`).
- **Website pages** open in the same WebView (`data-web="/path"`); Back returns to the app. The website's `/login` is replaced by the app's sign-in screen, and `?app_open=linko` opens the Linko chat on a website page.
- **Fingerprint / face sign-in** (`BiometricPlugin.java`): the session token is encrypted with an Android Keystore key that needs a strong biometric. Offered after the first sign-in; switch in Account → Security & sign-in.
- Preview in a desktop browser: serve `www/app` and open `index.html` (native buttons fall back gracefully).

## What the app adds

| Capability | Where |
|---|---|
| Branded offline page with retry, replacing Chromium's error page | `ShellWebViewClient.java`, `www/offline.html` |
| Back button: site history, skipping failed pages, then background the app (never traps the user) | `MainActivity.java` |
| App Links for `https://zoikobroadband.com/*` (password reset) and `https://api.zoikobroadband.com/api/accounts/verify/*` (email verification), with host and path validation | `AndroidManifest.xml`, `AppLinks.java` |
| Native Google sign-in: the site's Google button is routed to Android's account picker | `GoogleSignInPlugin.java`, `assets/google-signin-shim.js` |
| Cookies and storage flushed on pause; no cloud backup or device transfer of session data | `MainActivity.java`, `res/xml/*_rules.xml` |
| No cleartext, no mixed content; permissions are INTERNET and biometric only | `AndroidManifest.xml`, `capacitor.config.json` |
| Release signing from a git-ignored `keystore.properties` | `android/app/build.gradle` |
| Safety check run before every sync | `scripts/check-shell.mjs` |

## Commands

Requirements: Node 22+, Android Studio (2025.2.1+, it installs the Android SDK), JDK 21.

```bash
npm install
npm run check          # config safety check
npm run sync           # check + cap sync android
npm run open:android   # open android/ in Android Studio
npm run run:android    # build, install and launch on a connected device
npm run build:debug    # → android/app/build/outputs/apk/debug/app-debug.apk
npm run build:release  # signed (needs android/keystore.properties) → broadband.apk / .aab
npm run test:android   # gradle testDebugUnitTest lintDebug
```

Before every Play upload, increase `versionCode` in `android/app/build.gradle`.

### Signing (guide 10.3)

Keep the upload key in `zoiko-broadband/keys/` (next to this repo, outside git): `keystore.properties` + `zoiko-broadband-upload.jks`. The build also accepts `android/keystore.properties` or a path in `ZOIKO_KEYSTORE_PROPERTIES`. To set up a new machine, copy `android/keystore.properties.example` and create the upload key with the `keytool` command in that file. The `.jks` file and its passwords are git-ignored. Back them up in two separate secure places.

## Status and open items

| # | Item | Status | Owner / action |
|---|---|---|---|
| 1 | Builds need JDK 21 | Note | Android Studio's bundled JDK 25 is too new for Gradle 8.14. Set `JAVA_HOME` (or Android Studio → Gradle JDK) to JDK 21 |
| 2 | App icon and splash | Done | Generated from `resources/icon-source.png` by `python scripts/make-icons.py`; Play listing icon in `docs/store/play-icon-512.png` |
| 3 | `/.well-known/assetlinks.json` | Done | Live on both hosts; Google's Digital Asset Links check returns `linked: true` |
| 4 | Google sign-in | App side done | Needs an Android OAuth client in Google Cloud Console plus the Django patch in `docs/backend/`. See [docs/SIGN-IN-AND-EMAIL-LINKS.md](docs/SIGN-IN-AND-EMAIL-LINKS.md). Facebook is not configured on the backend at all. |
| 5 | Push notifications | Not started | Firebase project, `google-services.json`, plus a backend device-token endpoint (guide 7.4) |
| 6 | Platform security issues (client-set Stripe amount, unauthenticated BT order route, password hash in login response, reset-link poisoning) | Platform | Fix in the platform repos before release |
| 9 | Sign-up and password-reset emails fail on the live API (error 500; the account is saved but no email is sent) | Platform | Apply `docs/backend/0004-handle-email-send-failures.patch` (rolls the account back and returns a clear 503), then the mailbox / SMTP owner must fix sending from `info@zoikobroadband.com`. Production also runs with `DEBUG = True` |
| 8 | Customer data for Home / Broadband / Bills (plan, line status, speeds, bills) | Backend | Needs API endpoints; the screens show honest placeholders until then |
| 7 | Device testing (guide 8.6 matrix) and Play declarations (guide 11.6) | To do | After 1–4 |

Play may reject an app that is only a website (guide 11.1). Items 4 and 5, plus app-tuned screens, are what make this an app rather than a wrapper.
