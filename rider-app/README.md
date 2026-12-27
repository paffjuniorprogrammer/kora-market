# Kora Rider Android app

This is a separate Expo / React Native app. It shares the marketplace Supabase project but has its own Android package id and secure mobile session storage.

## Run locally

1. Apply the marketplace Supabase migrations in order, including `../supabase/migrations/20261206110000_rider_dispatch_wallet.sql`.
2. Copy `.env.example` to `.env` and set the same Supabase project URL and publishable (anon) key used by the marketplace. Do not put a service-role key in this app.
3. Stop any running Expo/Metro process with `Ctrl+C`, then install and run with pnpm. Stopping Metro first prevents Windows from locking files while pnpm links packages:

   ```powershell
   pnpm install
   pnpm exec expo install --fix
   pnpm android
   ```

4. This project uses native modules. For a reliable phone install, install Android Studio and its Android SDK, enable Developer options and USB debugging on the phone, connect it by USB, and run `pnpm android:install`. This builds and installs the native app directly; it does not use Expo Go or Expo's cloud builder. For an emulator, start one in Android Studio and run `pnpm android:device`.
5. Sign in with an account whose rider application was approved by an admin. The app rejects customer, seller, and pending applicant accounts.

For an Android development or release build, also set `GOOGLE_MAPS_API_KEY`, enable Google Maps SDK for Android in Google Cloud, and restrict the key to Android package `com.kora.marketplace.rider` plus your build certificate SHA-1. Expo Go can preview maps without this project key; installed Android builds need it.

## Build an installable Android APK

The `preview` EAS profile builds a directly installable APK through Expo's cloud builder. To build locally without Expo, install Android Studio with Android SDK Platform and Build Tools, ensure Java is available, then from this folder run:

```powershell
pnpm build:apk:local
```

The APK will be at `android/app/build/outputs/apk/release/app-release.apk`. This local Gradle build uses the values in `rider-app/.env`, including the Maps key. Protect any signing key used to publish a release; Android may require uninstalling a differently signed prior build before installing this APK.

For EAS cloud builds, the `preview` profile builds an APK. From this folder:

1. Sign in to Expo and connect this app to an Expo project:

   ```powershell
   pnpm dlx eas-cli login
   pnpm dlx eas-cli init
   ```

2. In the Expo dashboard, open the linked project’s **Environment variables** and add these to the **preview** environment: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `GOOGLE_MAPS_API_KEY`. The local `.env` file is ignored by Git and is not automatically available to the cloud builder. The Supabase publishable key is intended for client apps; never add a service-role key. The Maps key should be restricted to this Android package and the EAS signing certificate.
3. Start the build:

   ```powershell
   pnpm build:apk
   ```

   EAS can create and securely store the Android signing keystore when prompted. When the cloud build finishes, open its download link on the Android phone, download the `.apk`, and install it. If Android asks, allow the browser or file manager to install unknown apps.

The installed APK uses Android’s native location permission, so it does not depend on Chrome’s `localhost:8081` location setting. It currently updates rider location while the app is open; background tracking is not enabled yet.

The app currently covers foreground availability and location, sequential expiring order offers, accept/decline, pickup/dropoff progress, wallet ledger and withdrawal requests/history, completed-order count, and customer rating summary. The delivery fee is stored in the database and controlled from the admin delivery settings. Offer expiry defaults to 45 seconds and can be changed by an admin through `set_rider_dispatch_settings`.

Riders can open **Profile → Check for updates** to download and apply a compatible app update. The installed APK must be built with Expo Updates enabled first. Publish JavaScript and asset updates to the preview channel with `pnpm dlx eas-cli update --channel preview --message "Describe the rider update" --environment preview`. Changes to native modules, permissions, or Android configuration still need a new APK.

Dispatch refresh and offers currently run while the app is open. Android push notifications and background location need Firebase/Expo credentials and a development/production build; they are not enabled in this scaffold. Current marketplace orders are single-shop orders, so multi-shop pickup in one customer order still needs the previously discussed order schema redesign.
