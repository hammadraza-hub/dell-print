const colors = require('./colors')
const catalogs = require('./localization/catalogs')
const googleIos = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID

module.exports = ({ config }) => ({
  ...config,
  locales: Object.fromEntries(Object.entries(catalogs).map(([locale, load]) => {
    const messages = load()
    return [locale, { ios: {
      NSCameraUsageDescription: messages.cameraPermission,
      NSContactsUsageDescription: messages.contactPermission,
    } }]
  })),
  primaryColor: colors.nativePrimary,
  backgroundColor: colors.surface,
  plugins: config.plugins.map(plugin =>
    Array.isArray(plugin) && plugin[0] === 'expo-splash-screen'
      ? [plugin[0], { ...plugin[1], backgroundColor: colors.splash.background }]
      : plugin
  ).concat(googleIos ? [['@react-native-google-signin/google-signin', {
    iosUrlScheme: googleIos.split('.').reverse().join('.'),
  }]] : []),
})
