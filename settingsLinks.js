import { Alert, Linking } from 'react-native'

export const settingsLinks = {
  support: '',
  rate: '',
  privacy: 'https://awaisahmd.me/privacy/dell-print-privacy-policy.html',
}

export async function openSettingsLink(key, title, t) {
  const url = settingsLinks[key]
  if (!url) {
    Alert.alert(title, t('unavailable'))
    return
  }
  try { await Linking.openURL(url) }
  catch { Alert.alert(title, t('linkError')) }
}

export const openPrivacyPolicy = t => openSettingsLink('privacy', t('privacy'), t)
