# Print Studio mein Gmail aur Google Drive ka setup

Google Cloud project aur OAuth clients abhi banane hain. Android ke liye steps 1, 2 aur 4 karein. iOS ke liye step 3 bhi karein. Jab tak setup complete ho, Gmail ya Drive app se PDF, JPEG ya PNG par **Share → Print Studio** use kar sakte hain. App mein **Choose file** bhi available hai. Share ke liye nayi native build install karein.

## 1. Google Cloud project aur permissions

1. [Google Cloud Console](https://console.cloud.google.com/) mein **Select a project → New project** se project banayein. Sab steps mein yahi project select rakhein.
2. **APIs & Services → Library** mein [Gmail API](https://console.cloud.google.com/apis/library/gmail.googleapis.com) aur [Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com) dono **Enable** karein.
3. **Google Auth Platform → Branding** mein **Get started** se app name `Print Studio`, support email aur developer contact email add karein. Personal Gmail account par test ke liye **External** choose karein. **Audience** mein app ko **Testing** par rakhein aur **Test users → Add users** mein woh Google account add karein jo phone par use hoga.
4. **Data Access → Add or remove scopes** mein neeche diye gaye dono scopes select karke **Update** aur **Save** karein. [Google ki consent setup guide](https://developers.google.com/workspace/guides/configure-oauth-consent) mein in settings ki tafseel hai.

| Tool | Read-only scope |
| --- | --- |
| Email | `https://www.googleapis.com/auth/gmail.readonly` |
| Drive | `https://www.googleapis.com/auth/drive.readonly` |

Email mailbox read access mangta hai. Drive files read access mangta hai. Har tool apne connect button par apni permission mangta hai. Dono scopes restricted hain. Public release se pehle [Gmail](https://developers.google.com/workspace/gmail/api/auth/scopes) aur [Drive](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) ki verification aur privacy requirements check karein. Testing mein sign-in chalne se public release ki approval nahi milti.

## 2. Android OAuth client

**Google Auth Platform → Clients → Create client → Android** mein ye values daalein aur **Create** karein. [Google ki OAuth client guide](https://developers.google.com/workspace/guides/create-credentials) mein Android aur iOS dono ka process hai.

| Field | Is workspace ki local debug build |
| --- | --- |
| Name | Print Studio Android Debug |
| Package name | `printer.printerscanner.mobileprint` |
| SHA-1 | `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25` |

Ye SHA-1 **sirf is local debug keystore** ka hai. Dobara check karne ke liye project root se ye PowerShell command chalayein. Agar Android folder nahi hai to pehle step 4 ka prebuild karein.

```powershell
keytool -list -v -keystore android/app/debug.keystore -storepass android -alias androiddebugkey
```

EAS ya release build agar doosre certificate se sign ho, to uske SHA-1 ke liye alag Android client banayein. Play Store se installed app ke liye Play Console ke **App integrity → App signing** mein **App signing key certificate** ka SHA-1 use karein. Upload key ka SHA-1 alag ho sakta hai.

Is app ka Android sign-in package aur certificate se match hota hai. Android client ID JavaScript mein paste karne ki zaroorat nahi hai. Is implementation mein Firebase, web client secret aur `google-services.json` ki zaroorat nahi hai. [Native Google Sign-In setup](https://react-native-google-signin.github.io/docs/setting-up/get-config-file) dekhein.

## 3. iPhone aur iPad

1. Usi Google project mein **Clients → Create client → iOS** par bundle ID `printer.printerscanner.mobileprint` daalein.
2. Project root mein `.env.local` banayein. Neeche example ko apni **iOS client ID** se replace karein. EAS build ke liye yahi variable build environment mein bhi set karein.

```dotenv
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=123-example.apps.googleusercontent.com
```

3. `app.config.js` isi ID se reversed URL scheme banata hai. ID badalne par iOS prebuild aur build dobara karein. `EXPO_PUBLIC_` variables app mein visible hote hain. Password, access token ya client secret kabhi yahan na daalein.
4. Local Xcode signing mein main app aur `expo-sharing-extension` dono ke liye App Group `group.printer.printerscanner.mobileprint` enable karein. Ye incoming Share ke liye hai. Extension ka bundle ID `printer.printerscanner.mobileprint.expo-sharing-extension` hai.

## 4. Native build aur phone test

Fresh checkout par pehle `npm ci` karein. Expo Go mein ye native integrations test nahi ho sakti. Android SDK aur JDK 17 ke saath connected Android phone par ye commands chalayein.

```powershell
npx.cmd expo prebuild --platform android --no-install
npm.cmd run android
```

iOS ke liye macOS aur Xcode par `npx expo prebuild --platform ios` phir `npm run ios` chalayein. EAS native build bhi use kar sakte hain.

- **Email → Connect Gmail** mein test account choose karke permission allow karein. PDF, JPEG ya PNG attachment wali mail search karein. Message aur attachment select karein. **Current files → Print** se preview check karein.
- **Drive → Connect Google Drive** mein file search karein. PDF ya image kholein. Google Docs, Sheets, Slides aur Drawings ko app PDF mein export karti hai. [Google ke export limits](https://developers.google.com/workspace/drive/api/guides/manage-downloads) bhi apply hote hain. App ki import limit 50 MB per file hai.
- **Sign out** connected account ke saath dikhai deta hai. Sign out ke baad pehle se import ki gayi temporary files current session mein reh sakti hain.
- **Error 10 / DEVELOPER_ERROR** par installed Android build ka package aur signing SHA-1 dobara match karein. **Access denied / 403** par APIs, test user, scopes aur account ki file permissions check karein. iOS par sign-in ke baad app wapas na khule to iOS client ID aur rebuild check karein.
