const colors = require('./colors')

module.exports = ({ config }) => ({
  ...config,
  primaryColor: colors.nativePrimary,
  backgroundColor: colors.surface,
  plugins: config.plugins.map(plugin =>
    Array.isArray(plugin) && plugin[0] === 'expo-splash-screen'
      ? [plugin[0], { ...plugin[1], backgroundColor: colors.splash.background }]
      : plugin
  ),
})
