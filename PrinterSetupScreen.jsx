import { useTranslation } from './localization'
import { useEffect, useRef, useState } from 'react'
import { Alert, BackHandler, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import colors from './colors'
import { printerResearchDate, printerSources, searchPrinters } from './printerCatalog'
import { printAsync } from './printHistory'
import { testPage } from './testPage'
import UsbPrinterPanel from './UsbPrinterPanel'

export default function PrinterSetupScreen({ onBack }) {
  const t = useTranslation()
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const working = useRef(false)
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => { onBack(); return true })
    return () => listener.remove()
  }, [onBack])
  async function run(task) {
    if (working.current) return
    working.current = true; setBusy(true)
    try { await task() }
    catch (error) { if (!/cancel|did not complete/i.test(error.message || '')) Alert.alert(t('setup'), t('retry')) }
    finally { working.current = false; setBusy(false) }
  }
  function Button({ title, action }) {
    return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={busy} onPress={() => run(action)} style={[s.button, busy && s.dim]}><Text style={s.buttonText}>{title}</Text></Pressable>
  }
  const matches = searchPrinters(query)
  return <View style={s.screen}>
    <View style={s.header}><Pressable accessibilityRole="button" accessibilityLabel={t('back')} onPress={onBack} style={s.back}><Text style={[s.arrow, t.mirror]}>‹</Text></Pressable><Text accessibilityRole="header" style={s.heading}>{t('setup')}</Text><View style={s.back} /></View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
      <View style={s.card}>
        <Text style={s.title}>{t('network')}</Text>
        <Text style={s.text}>{t('networkHint')} {Platform.OS === 'ios' ? 'AirPrint' : 'Mopria'}</Text>
        {Platform.OS === 'android' && <>
          <Button title={'Wi-Fi · ' + t('settings')} action={() => Linking.sendIntent('android.settings.WIFI_SETTINGS')} />
          <Button title={t('printServices')} action={() => Linking.sendIntent('android.settings.ACTION_PRINT_SETTINGS')} />
        </>}
        <Button title={t('testPrint')} action={() => printAsync({ html: testPage(t) }, { key: 'testPage' }, true)} />
        <Text style={s.text}>{t('historyHint')}</Text>
      </View>
      <UsbPrinterPanel />
      <Text style={s.title}>{t('models')}</Text>
      <Text style={s.text}>{t('research')} ({printerResearchDate})</Text>
      <TextInput accessibilityLabel={t('models')} value={query} onChangeText={setQuery} placeholder={t('search') + ' · Dell H625cdw'} placeholderTextColor={colors.settings.muted} style={s.input} autoCorrect={false} autoCapitalize="none" />
      {matches.map(item => <View key={item.model} style={s.card}>
        <Text style={s.title}>Dell {item.model}</Text><Text style={s.badge}>{item.android.startsWith('Mopria') ? 'Mopria ✓' : 'Android · ' + t('unverified')}</Text><Text style={s.text}>{t.locale === 'en' ? item.note : t('networkHint')} {t.locale !== 'en' && item.note.includes('Direct') && '✗ Wi-Fi Direct (AirPrint / Mopria)'}</Text>
        <Button title={t('openLink') + ' · Dell ' + item.model} action={() => Linking.openURL(item.source)} />
      </View>)}
      {!matches.length && <Text style={s.text}>{t('noMatch')} · Dell Support</Text>}
      <Button title={t('drivers')} action={() => Linking.openURL(printerSources.dell)} />
    </ScrollView>
  </View>
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.settings.background },
  header: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, minHeight: 53 },
  heading: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700', color: colors.settings.text },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  arrow: { fontSize: 34, color: colors.settings.text },
  content: { padding: 18, gap: 14, paddingBottom: 28 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.settings.border, borderRadius: 14, padding: 15, gap: 12 },
  title: { color: colors.settings.text, fontSize: 16, fontWeight: '700' },
  text: { color: colors.settings.muted, fontSize: 13, lineHeight: 20 },
  badge: { color: colors.settings.icon, fontWeight: '600', fontSize: 13 },
  button: { backgroundColor: colors.settings.iconBackground, borderRadius: 10, minHeight: 44, padding: 12, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: colors.settings.icon, fontSize: 13, fontWeight: '600' },
  dim: { opacity: 0.5 },
  input: { backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.settings.border, padding: 14, minHeight: 48, color: colors.settings.text },
})
