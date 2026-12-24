# Dell Print

React Native mobile starter built with Expo SDK 58 for Android and iOS.

## Change the theme

Edit `colors.js`. The shared `primary` value (`#0178BB`) controls blue screen
accents and logo artwork; selection backgrounds use tints of this value.
The shared values `surface` and `onAccent` control light
surfaces and contrasting labels. Use six-digit hex values for these and
the 20 gradient pairs in `colors.home.gradients`. Each card's shadow follows
its second gradient color. Other values are organized by screen.

React Native reads the screen colors directly. `app.config.js` also reads
the native splash and primary colors. After changing the logo or its background,
run `npm run theme:assets` to regenerate the SVG, splash PNG and launcher icon.
Native theme and icon changes take effect with the next native build.
The test page has independent calibration colors in `colors.testPage`.

## Launch screen

The native launch theme uses the printer mark on white. After the first layout,
`LaunchScreen.jsx` shows the branded card and moving loading bar for about
two seconds, then fades into the language picker. This is a timed animation.
The tagline is display copy.

The supplied phone/printer/Wi-Fi logo is redrawn as vector paths in
`brandArtwork.js`, with its palette in `colors.logo`. `BrandLogo.jsx` renders
the SVG directly on the in-app splash and test-page screen; the printable
test page uses the same artwork. `scripts/theme-assets.cjs` generates
`assets/printer.svg`, the native splash PNG and `assets/icon.png`, and refreshes
existing Android launcher/splash resources. Native icon changes take effect
on the next user-requested native build.

## Language selection

`LanguageScreen.jsx` opens after each cold launch and highlights the last
confirmed country, defaulting to United States. Search by language or country,
select a row and tap **Continue**. Settings on the print screen reopens the picker.
The choice is stored on this device with AsyncStorage.

`languages.js` maps the twelve country choices to nine languages for the
print screen. The picker, plan preview and printable test document stay in English.

## Premium screen

After the initial language selection, `PremiumScreen.jsx` opens with Monthly
selected. Choosing Weekly, Monthly or Yearly updates the amount on Continue.
The top-right close button appears after five seconds and opens the Printer
home screen. Changing plans does not reset the timer. Changing the language from
Settings returns directly to the previous tab.

Prices, features and subscription copy are design examples. Continue shows a
preview alert. Purchases, billing, restoration and subscription entitlements
are not connected. The footer buttons show local information for this preview.

## Printer home screen

`HomeScreen.jsx` renders 20 cards in a scrolling grid with a fixed tab bar. The crown
reopens the plans and the question mark shows printer help.

- Documents opens PDFs. Email opens attachments saved on the device.
- Photo Print sends gallery photos to the print dialog. Image to PDF creates
  one page per photo in selection order.
- Smart Text prints typed text. Contacts prints manually entered details.
- Web Print opens the system browser for printing from its menu.
- Camera and Doc Scanner use the camera to capture a photo.
- Page Layout creates a PDF with the selected pages in the specified order.
  Enter 3,1-2 to place page three before pages one and two.
- Split PDF divides a PDF after one page number. Merge PDF combines files in
  picker order. Delete Pages leaves the source unchanged and creates a copy.
- Drive opens the system file picker. Available providers depend on the phone.
- Scanner opens a dashboard with Document, Gallery, tools and Recent scans.
  The blue scan button opens the custom camera. ID Card, Passport and Book capture
  a single photo without automatic cropping. Each mode has a matching positioning frame.
  QR Code auto-detects codes and displays their text. Web links open only after a tap.
  Flash, gallery, manual shutter and an optional three-second timer are included.
  The camera uses expo-camera. Hardware behavior needs device testing.
  Recent scans are retained while the app stays open, including across tabs.
  Choosing a photo creates a PDF and opens the system
  print dialog automatically. Android provides Save as PDF, printer selection,
  paper and layout controls. Their appearance follows the phone's print service.
  The scan preview remains available to reopen the dialog after cancellation.
  It does not crop or recognize text.
- Files lists temporary files for this session. Use Share to keep copies.
- Printables contains 11 categories, each with three bundled sample photos.
  See all opens the category, and a photo opens a full preview with printing.
  The localized printer test page is available below the gallery.
  Calendars, planners and games currently contain photo examples rather than
  functional calendar, planner or puzzle documents. Category totals use the actual
  catalog length. The banner is a visual placeholder with no ad service.
- PDF to Image, Sign, OCR Image, Lock PDF and Unlock PDF open design previews only.

PDF processing runs locally on unprotected files. The tools copy pages and
are not intended to preserve document signatures, outlines or interactive forms.
The home cards use the English reference copy.

## Run locally

Install packages with `npm ci` after cloning the project.

- Android with JDK 17, the Android SDK and a running emulator or connected device — `npm run android`
- iOS with Xcode on macOS — `npm run ios`
- Expo Go with SDK 58 support — `npm start` and scan the QR code

Edit `App.jsx` for navigation. The **Print test page** button uses
`expo-print` to open the operating system's print dialog. The printable
document is defined in `testPage.js`. Printing requires a compatible print
service and printer.

### Android on this Windows computer

For a native build, extract the source ZIP to a short path such as
`C:\dev\dell-print`. Long paths can break Android CMake builds on Windows.
Open PowerShell in that directory. Use the installed JDK 17 for this session
because the default Java 25 installation triggered a CMake error.

```powershell
$env:JAVA_HOME = "$env:USERPROFILE\.gradle\jdks\eclipse_adoptium-17-amd64-windows.2"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
npm.cmd ci
npm.cmd run android
```

## Native projects

Expo generates the native folders from `app.json`. To generate an Android
Studio project after cloning, run `npx expo prebuild --platform android`.
The Android and iOS identifiers are set to `printer.printerscanner.mobileprint` for
development. Confirm the identifiers and configure your own signing
credentials before publishing.


## Print History

The Files tab shows locally saved print requests (up to 200). Refresh reloads storage; Delete asks for confirmation, clears history only, and shows a brief Deleted notification. Current session documents remain accessible through Open current files. Android reports when the system print dialog opens, not whether printing completed or was cancelled later. Colors are in colors.js under history. No APK was built for this update.


## Settings

Settings is now a bottom navigation tab with General and Legal cards. Go Pro opens the existing premium screen. Language opens the country picker and returns to Settings with the saved choice. Configure support, store rating, privacy and terms destinations in settingsLinks.js; empty destinations show an availability message. All Settings colors are centralized in colors.js. No APK is generated for this update.


Settings Language now opens an 85% height bottom sheet over Settings with a dimmed backdrop, grab handle, close button, search and country list. Continue saves the draft choice; close, backdrop and Android Back discard it. The initial onboarding language screen remains full screen.


## Support

Settings > Support opens a dedicated help screen with expandable topics, an issue category and a message form. Share issue opens the native share menu with the entered text; it does not send a ticket to a backend. Dismissing the share menu preserves the form. Back returns to Settings. A support email/backend has not been configured. UI colors use the shared theme. No APK was built.


The bottom navigation now uses a rounded light surface over a pink background, with an active-tab notch and dot. Theme tokens are in colors.navigation. Existing five destinations remain connected.


## Printer setup and researched model reference

Settings > Printer setup opens Android Wi-Fi settings, Android print services, and a connection test through the existing system print dialog. It also includes searchable, linked Dell documentation for 12 models in printerCatalog.js, checked on 2026-12-23. This catalog does not filter system printer discovery.

Mopria documented: E310dw, E514dw, E515dw, H625cdw, H825cdw, H815dw, S2825cdn, S2815dn, S3840cdn, S3845cdn.
AirPrint documented but Android compatibility not established here: E525w, S2810dn.

This is a researched subset, not a complete inventory or a hardware-tested support list. Older manuals document historical features; they are not evidence that discontinued cloud services or apps remain operational. No old cloud service is integrated here. Model source links are included with each entry. Network printing still depends on installed print services, enabled printer protocols and network reachability.

Direct USB/OTG printing is implemented by the local Android module described below, independently of Mopria. It is not a universal Dell driver. USB printer connectivity in desktop specifications alone does not establish app support.

Dell directs users to each product's Drivers & downloads / operating-system list: https://www.dell.com/support/kbdoc/en-us/000135335/operating-system-compatibility-with-dell-printers .

Validation: mocked navigation, model search, settings intents, source links and test-print dispatch passed. Android/iOS JavaScript export is checked separately. No physical printer test or APK build is performed.

## Direct Android USB printing

The local Expo module `modules/dell-usb-print` enumerates USB printer-class protocol 1/2 interfaces with a bulk OUT endpoint. Android asks the user for USB permission. The module reads the IEEE 1284 device ID and only selects a driver when the printer advertises PCL/PCL 5 or PostScript. PCL XL/PCL 6-only, host-based/proprietary printers and interfaces using IEEE 1284.4 protocol 3 are rejected. There is no manual force-send override or model-name whitelist.

Settings > Printer setup > USB cable printing:

1. Connect a powered printer to an Android USB-host/OTG-capable phone using the correct adapter and data cable.
2. Tap Refresh USB printers. Choose A4 or Letter, select the detected printer and allow USB access.
3. Use USB test print or Choose PDF for USB. The normal Documents, Scanner, Photos, Smart Text and Printables flows also route through the saved USB destination.
4. Use system / Wi-Fi printing restores the system dialog. Re-select a printer after reconnecting or changing the paper choice.

Jobs are rendered with Android PdfRenderer and streamed as 150-dpi monochrome PCL raster or PostScript Level 2 raster, with one copy, portrait A4/Letter, simplex and a quarter-inch margin. Landscape source pages are scaled to fit portrait paper. HTML/photos use Expo's PDF conversion first. Local PDFs are limited to 50 MB and 100 pages. Temporary HTML PDFs are deleted after success or error. Locked PDFs are not unlocked.

The transport handles partial writes in chunks up to 16 KB, uses a five-second USB transfer timeout, checks disconnection/cancellation and always releases the USB interface. A timeout is not retried automatically because bytes may already have reached the printer. Cancel stops future data transfer; already buffered pages may print. If cancellation or a cable error leaves a job busy, cancel it on the printer before retrying.

History says Sent via USB only after all bytes transfer. This is not confirmation of physical page completion. Native printer status, ink/toner monitoring, color, duplex, arbitrary copies, iOS USB, proprietary Dell drivers and PCL XL rendering are not implemented. No physical printer was available for end-to-end verification.

Expo autolinks the local module automatically. Expo Go and older installed builds do not contain it and show an availability message; a future native Android build is required to run it. No APK has been built for this change.

Native checks without producing an APK (JDK 17, from android):

```powershell
.\gradlew.bat :dell-usb-print:compileDebugKotlin :dell-usb-print:testDebugUnitTest
```

References: [Android USB host](https://developer.android.com/develop/connectivity/usb/host), [USB Printer Class 1.1](https://www.usb.org/sites/default/files/usbprint11a021811.pdf), [HP PCL 5 reference](https://www.hp.com/ctg/Manual/bpl13210.pdf), [Adobe PostScript reference](https://www.adobe.com/jp/print/postscript/pdfs/PLRM.pdf).

USB validation completed: native compileDebugKotlin passed; 8 JVM tests passed (5 raster/language tests and 3 partial-write/timeout/cancellation tests); app interaction and USB routing mocks passed, including cancellation during HTML conversion. Android and iOS JavaScript exports passed. The existing APK checksum stayed unchanged. Real USB hardware testing remains outstanding.


