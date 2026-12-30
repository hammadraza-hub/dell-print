# Dell Print — Google Play release guide

This guide is for publishing **Dell Print** on Google Play using the signed EAS build.

## Project details

- Launch/app name: `Print Studio`
- Package/bundle ID: `printer.printerscanner.mobileprint`
- Expo/EAS project: `@hammadraza08s-team/dell-print`
- EAS project ID: `7c6b02be-a5aa-41c1-bc07-97e520afdd4b`
- Production build profile: `production`
- Upload file: `outputs/dell-print-release.aab`
- APK is for device testing only; Google Play new apps use an Android App Bundle (`.aab`).

## 1. Create the Google Play developer account

1. Open [Google Play Console](https://play.google.com/console/).
2. Create or select the developer account.
3. Complete the developer identity, contact, payment/profile and verification steps.
4. If this is a new personal developer account, complete Google's device-verification and testing requirements before production access.

## 2. Create the app

1. In Play Console select **Create app**.
2. Use:
   - App name: `Print Studio`
   - Default language: English (United States)
   - App or game: **App**
   - Free or paid: choose the intended business model
   - Contact email: use an email that will be monitored
3. Accept the declarations and click **Create app**.
4. Confirm that the package/application ID is `printer.printerscanner.mobileprint`.

Google's setup guide: [Create and set up your app](https://support.google.com/googleplay/android-developer/answer/9859152).

## 3. Prepare the store listing

In **Grow users > Store presence > Main store listing**, add:

- Short description (maximum 80 characters), for example: `Print, scan, and manage PDFs from your phone.`
- Full description explaining printing, scanning, PDF tools, printables and supported connection methods.
- App icon: `assets/icon.png` (export/resize to Play Console's requested format if prompted).
- Phone screenshots from the supplied screen captures. Do not include status-bar times or private information.
- Feature graphic and optional promotional video if required by the listing.
- Category and tags.
- Support email and a public support/privacy URL.

Do not claim universal Dell hardware support. The current USB implementation is limited to compatible Android USB printer-class devices and PCL/PostScript workflows; physical printer compatibility still needs testing.

## 4. Publish privacy and policy pages

Create a public privacy-policy URL before completing Play Console setup. The policy should accurately cover:

- Camera/gallery use for scans and photos.
- Local PDF/file processing.
- Local print history and preferences.
- USB printer permission and temporary print data.
- Whether any analytics, advertising, accounts or cloud uploads exist.
- Contact/delete-data instructions.

The current app does not have a configured support backend. Do not claim that support tickets are sent to a server until one is implemented.

## 5. Complete App content declarations

Open **Policy and programs > App content** and complete every item:

1. Privacy policy.
2. Ads declaration. Select the truthful answer; the current UI does not include an ad SDK.
3. App access. Explain whether login is required (the current preview does not require an account).
4. Target audience and content.
5. Content rating questionnaire.
6. Data safety form. Declare data collection, sharing, security and deletion based on the final production behavior. Google requires this form for apps on testing and production tracks: [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469).
7. Any financial, health, children, news or other policy declarations that Play Console shows for this app.

Never copy these answers blindly; they must match the shipped binary and privacy policy.

## 6. Upload and test the AAB

### Manual upload

1. Go to **Test and release > Testing > Internal testing**.
2. Create a tester list and add your own Google account.
3. Create a new release.
4. Upload `outputs/dell-print-release.aab`.
5. Add release notes and save/review the release.
6. Roll out to internal testing and install from the tester link.
7. Test cold launch, language selection, premium close/skip, Home, Scanner/camera permissions, PDF printing, Printables, Files, Settings, support, Wi-Fi/system printing and USB/OTG behavior on real devices.

### EAS submission (optional)

After creating the Play app, EAS can submit the production build. Expo requires a Google Play service-account JSON key for automated submission. Configure it in EAS credentials, then run:

```bash
npx eas submit --platform android --profile production
```

Expo's submission guide: [Submit to Google Play with Expo Submit](https://docs.expo.dev/submit/android/).

## 7. Closed testing requirement

If the developer account is a new personal account, Play Console may require a closed test before production access. Follow the exact tester count, duration and activity requirements shown in the Play Console dashboard; Google's requirements can change: [App testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465).

## 8. Production release

1. Finish all Play Console dashboard tasks and resolve blocking errors.
2. Promote the tested release to **Production**, or create a production release and select the tested AAB.
3. Choose a staged rollout percentage first (for example, 10%) if you want a gradual launch.
4. Add release notes and submit for review.
5. Monitor review messages, Android vitals, crashes, ANRs and user feedback.

Google's release guide: [Prepare and roll out a release](https://support.google.com/googleplay/android-developer/answer/9859348).

## 9. Future updates

Use the same package name and the same EAS-managed signing credentials for every update. The production EAS profile uses remote versioning and auto-increments the Android version code. Build and submit with:

```bash
npx eas build --platform android --profile production
npx eas submit --platform android --profile production
```

Keep the EAS project and signing credentials secure. Never commit keystores, service-account JSON files, passwords or tokens to GitHub.

## Current release artifacts

- Signed APK for direct testing: `../dell-print-release.apk`
- Signed AAB for Play Console: `../dell-print-release.aab`
- EAS project builds: [Expo build dashboard](https://expo.dev/accounts/hammadraza08s-team/projects/dell-print/build)
