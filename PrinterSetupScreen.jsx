import { useEffect, useRef, useState } from 'react'
import { Alert, BackHandler, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import colors from './colors'
import { printerResearchDate, printerSources, searchPrinters } from './printerCatalog'
import { printAsync } from './printHistory'
import { testPage } from './testPage'
import UsbPrinterPanel from './UsbPrinterPanel'

export default function PrinterSetupScreen({ onBack }) {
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
    catch (error) { if (!/cancel|did not complete/i.test(error.message || '')) Alert.alert('Printer setup', 'Could not open this option. Try opening it in your phone settings.') }
    finally { working.current = false; setBusy(false) }
  }
  function Button({ title, action }) {
    return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={busy} onPress={() => run(action)} style={[s.button, busy && s.dim]}><Text style={s.buttonText}>{title}</Text></Pressable>
  }
  const matches = searchPrinters(query)
  return <View style={s.screen}>
    <View style={s.header}><Pressable accessibilityRole="button" accessibilityLabel="Back from printer setup" onPress={onBack} style={s.back}><Text style={s.arrow}>‹</Text></Pressable><Text accessibilityRole="header" style={s.heading}>Printer setup</Text><View style={s.back} /></View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
      <View style={s.card}>
        <Text style={s.title}>Wi-Fi / local network</Text>
        <Text style={s.text}>{Platform.OS === 'android' ? 'Connect your phone and printer to the same local network. Enable a compatible print service in Android, then choose the printer in the print dialog. Ethernet printers can also be on that network.' : 'Connect your iPhone or iPad and an AirPrint-compatible printer to the same local network, then select the printer in the print dialog.'}</Text>
        {Platform.OS === 'android' && <>
          <Button title="Open Wi-Fi settings" action={() => Linking.sendIntent('android.settings.WIFI_SETTINGS')} />
          <Button title="Open print services" action={() => Linking.sendIntent('android.settings.ACTION_PRINT_SETTINGS')} />
        </>}
        <Button title="Print connection test" action={() => printAsync({ html: testPage }, 'Printer connection test', true)} />
        <Text style={s.text}>Select the printer in the system dialog. Opening the dialog does not confirm a connection or a completed print.</Text>
      </View>
      <UsbPrinterPanel />
      <Text style={s.title}>Dell model reference</Text>
      <Text style={s.text}>Official documentation checked {printerResearchDate}. This is a researched subset, not all Dell models. These printers have not been physically tested with this app. The list does not restrict which printers the system can discover.</Text>
      <TextInput accessibilityLabel="Search Dell model" value={query} onChangeText={setQuery} placeholder="Search Dell model, e.g. H625cdw" placeholderTextColor={colors.settings.muted} style={s.input} autoCorrect={false} autoCapitalize="none" />
      {matches.map(item => <View key={item.model} style={s.card}>
        <Text style={s.title}>Dell {item.model}</Text><Text style={s.badge}>{item.android}</Text><Text style={s.text}>{item.note}</Text>
        <Button title={'Dell source: ' + item.model} action={() => Linking.openURL(item.source)} />
      </View>)}
      {!matches.length && <Text style={s.text}>No researched entry. Check your model on Dell Support; an absent entry does not mean the printer is unsupported.</Text>}
      <Button title="Dell drivers and OS compatibility" action={() => Linking.openURL(printerSources.dell)} />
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
