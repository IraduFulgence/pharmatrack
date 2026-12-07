# Google sign-in for patients

Patients can sign in (or sign up) with Google on the website and in the mobile app.
Pharmacies and admins keep using email/phone and password.

## How it works

1. The website or app gets a Google **ID token** and sends it to `POST /api/auth/google`.
2. The backend checks the token itself (Google's signature, expiry, one of **our** client IDs,
   verified email). There is no extra package for this: see `backend/src/auth/google-id-token.ts`.
3. What happens next depends on the account:

| Situation | Result |
|---|---|
| Google account already connected | Signed in. |
| New email | A patient account is created from the Google name and email. Date of birth, phone, gender and household role are asked **before the first order**: a banner in the dashboard, and checkout is blocked until they're added. The same rules as sign-up apply (18+, National ID birth year). |
| Email already used by a patient account | The patient enters that account's **password once** to connect Google (`POST /api/auth/google/link`). We never verified emails at sign-up, so the email alone doesn't prove it's theirs. |
| Email used by a pharmacy or admin | Refused: Google sign-in is for patients. |

Patients who only use Google have no password. They can add one with "Forgot password".

Database: one new nullable column, `patients.google_sub`, with a unique index. It's added
automatically at start-up by the migrations in `database.service.ts`.

---

## 1. Google Cloud console (one time)

Go to <https://console.cloud.google.com/>, then create or choose a project.

**OAuth consent screen** (APIs & Services → OAuth consent screen)
- User type: **External**.
- App name **PharmaTrack**, support email, and your logo if you like.
- Scopes: `openid`, `email`, `profile` (the defaults; nothing sensitive).
- While the app is in **Testing**, only the test users you list can sign in. Add yourself.
  Click **Publish app** when you're ready for everyone. These basic scopes don't need Google's review.

**Credentials** (APIs & Services → Credentials → Create credentials → OAuth client ID). Create:

1. **Web application**, for the website and as the "web" ID the app also uses.
   - Authorized JavaScript origins: your website addresses, for example
     `http://localhost:5173` (local Vite) and `https://<your-frontend-domain>`.
   - Redirect URIs: none needed.
2. **Android**, for the mobile app.
   - Package name: `com.fulgence.pharmatrack`
   - SHA-1 certificate fingerprint of the key that signs the build you install:
     - EAS builds: run `eas credentials`, choose Android, then the build profile, and copy the SHA-1.
     - Local `npx expo run:android` builds use the debug key:
       `keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android -keypass android`
     - For Play Store releases, add another Android client with the **app signing key** SHA-1
       from Play Console → App integrity.
   - Then open the Android client → **Advanced settings** and turn on **Enable custom URI scheme**,
     and save. The app signs in through a browser and returns via `com.fulgence.pharmatrack:/oauthredirect`;
     Google turns custom schemes off for new Android clients, which shows *"Access blocked:
     Authorization Error … doesn't comply with Google's OAuth 2.0 policy"* (Error 400: invalid_request).
3. **iOS**: only if you ship to iPhones. Needs an `ios.bundleIdentifier` in `app.json`, and the
   iOS client's "reversed client ID" added as an app scheme. Skip it for now otherwise.

Client IDs look like `123456-abc.apps.googleusercontent.com`. They are not secrets.

## 2. Configuration

**Backend** (Render → pharmatrack-backend → Environment, and `backend/.env` locally). List every client ID, comma-separated:

```
GOOGLE_CLIENT_IDS=<web-client-id>,<android-client-id>
```

**Website** (`frontend/.env` locally; on your frontend host, set it as a build-time variable):

```
VITE_GOOGLE_CLIENT_ID=<web-client-id>
```

If it's empty, the Google button is hidden. Vite reads it when it builds, so rebuild after you change it.

**Mobile app** (`mobitrack/.env.local` locally; for EAS builds, use `eas env` or the `env` section of `eas.json`):

```
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=<web-client-id>
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=<android-client-id>
```

If the ID for the current platform is missing, the Google button is shown greyed out and explains
that Google sign-in isn't available yet.

## 3. Mobile: install and rebuild

The app uses `expo-auth-session` and `expo-crypto`. Both are already in `mobitrack/package.json`;
if they're missing from `node_modules`, run:

```bash
cd mobitrack && npx expo install expo-auth-session expo-crypto
```

`app.json` now also registers `com.fulgence.pharmatrack` as a URL scheme, which is where Google
sends the patient back to after sign-in. That's a native change, so **make a new development
build**. Like MapLibre, Google sign-in doesn't work in Expo Go.

## 4. Check it

1. Website, `/login`: "Continue with Google" with a new Google account. You land on the dashboard
   with a "Finish your profile" banner, and **Place order** in the cart is disabled.
2. Profile → fill in the form. The banner goes away and ordering works.
3. Sign out, then use Google with an email that already has a password account. You're asked for
   the password once. Next time Google signs you straight in.
4. The same three steps in the app (Login screen → Google).

Common errors:

| Message | Cause |
|---|---|
| "Google sign-in is not set up on this server." | `GOOGLE_CLIENT_IDS` is empty on the backend |
| "Google sign-in failed. Please try again." straight away | The token's client ID isn't in `GOOGLE_CLIENT_IDS`, or the server clock is wrong |
| Google shows `redirect_uri_mismatch` / `invalid_client` on Android | The SHA-1 or package name in the Android client doesn't match the installed build |
| Google shows "Access blocked: Authorization Error … doesn't comply with Google's OAuth 2.0 policy" (Error 400: invalid_request) on Android | Custom URI scheme is off in the Android client's Advanced settings, or the app is running in Expo Go instead of a development build |
| Google shows "Access blocked: app not verified / not a test user" | The consent screen is in Testing and this account isn't a test user |
| Web button missing | `VITE_GOOGLE_CLIENT_ID` is empty, or the site wasn't rebuilt after setting it |
| Web popup says "origin not allowed" | Add the site's exact origin (scheme, host and port) to the Web client's JavaScript origins |
