import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import colors from './colors'
import { settingsLinks } from './settingsLinks'
import { useCallback, useState } from 'react'
import SupportScreen from './SupportScreen'
import PrinterSetupScreen from './PrinterSetupScreen'

const paths = {
  pro: 'm3 7 4 3 5-6 5 6 4-3-2 11H5ZM6 21h12',
  language: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M5 7h14M5 17h14M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z',
  support: 'M3 13v-2a9 9 0 0 1 18 0v6q0 4-5 4h-4M3 12h3v6H3ZM18 12h3v6h-3ZM8 11q0-6 4-6 0 4 5 5M9 13h.1M15 13h.1',
  rate: 'm12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  privacy: 'm12 2 9 5v6q-1 7-9 10-8-3-9-10V7ZM12 11v6M12 7h.01',
  terms: 'M5 2h9l5 5v15H5ZM14 2v6h5M8 13h8M8 17h8',
  printers: 'M7 8V2h10v6M7 17H3V8h18v9h-4M7 13h10v9H7ZM17 11h.1',
}

async function openLink(key, title) {
  const url = settingsLinks[key]
  if (!url) {
    Alert.alert(title, key === 'rate' ? 'The app is not listed on the store yet.' : `${title} is not available yet.`)
    return
  }
  try { await Linking.openURL(url) }
  catch { Alert.alert(title, 'Could not open this link. Please try again.') }
}

export default function SettingsScreen({ countryName, onLanguage, onPremium }) {
  const [support, setSupport] = useState(false)
  const closeSupport = useCallback(() => setSupport(false), [])
  if (support === 'printers') return <PrinterSetupScreen onBack={closeSupport} />
  if (support) return <SupportScreen onBack={closeSupport} />
  const groups = [
    { title: 'General', rows: [
      { key: 'pro', title: 'Go Pro', detail: 'Unlock all features', action: onPremium },
      { key: 'language', title: 'Language', detail: countryName, action: onLanguage },
      { key: 'printers', title: 'Printer setup', detail: 'Network setup and Dell model reference', action: () => setSupport('printers') },
      { key: 'support', title: 'Support', detail: 'Get help or report an issue', action: () => setSupport(true) },
      { key: 'rate', title: 'Rate App', detail: 'Rate us on the store' },
    ] },
    { title: 'Legal', rows: [
      { key: 'privacy', title: 'Privacy Policy', detail: 'How we handle your data' },
      { key: 'terms', title: 'Terms of Use', detail: 'Our terms and conditions' },
    ] },
  ]
  return <View style={s.screen}>
    <View style={s.header}><Text accessibilityRole="header" style={s.heading}>Settings</Text></View>
    <ScrollView contentContainerStyle={s.content}>
      {groups.map(group => <View key={group.title} style={s.group}>
        <Text style={s.section}>{group.title}</Text>
        <View style={s.card}>
          {group.rows.map((row, index) => <Pressable key={row.key} accessibilityRole="button"
            accessibilityLabel={row.title} onPress={row.action || (() => openLink(row.key, row.title))}
            style={({ pressed }) => [s.row, pressed && s.pressed]}>
            <View style={s.icon}><Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
              <Path d={paths[row.key]} stroke={colors.settings.icon} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            </Svg></View>
            <View style={[s.rowBody, index < group.rows.length - 1 && s.divider]}>
              <View style={s.labels}><Text style={s.title}>{row.title}</Text><Text style={s.detail}>{row.detail}</Text></View>
              <Svg width={12} height={16} viewBox="0 0 24 24" fill="none"><Path d="m9 5 7 7-7 7" stroke={colors.settings.chevron} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></Svg>
            </View>
          </Pressable>)}
        </View>
      </View>)}
    </ScrollView>
  </View>
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.settings.background },
  header: { minHeight: 53, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.surface },
  heading: { fontSize: 20, fontWeight: '700', color: colors.settings.text },
  content: { paddingHorizontal: 15, paddingTop: 14, paddingBottom: 30, gap: 15 },
  group: { gap: 9 },
  section: { fontSize: 14, fontWeight: '700', color: colors.settings.icon, paddingLeft: 4 },
  card: { borderWidth: 1, borderColor: colors.settings.border, borderRadius: 14, backgroundColor: colors.surface, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 13, paddingRight: 13, gap: 13 },
  icon: { width: 31, height: 31, borderRadius: 9, backgroundColor: colors.settings.iconBackground, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 16, paddingRight: 5 },
  divider: { borderBottomWidth: 1, borderColor: colors.settings.border },
  labels: { flex: 1, gap: 4 },
  title: { fontSize: 15, fontWeight: '700', color: colors.settings.text, letterSpacing: 0.2 },
  detail: { fontSize: 12, color: colors.settings.muted, lineHeight: 17 },
  pressed: { opacity: 0.65 },
})
