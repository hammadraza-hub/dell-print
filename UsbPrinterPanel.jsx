import { useEffect, useRef, useState } from 'react'
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import * as DocumentPicker from 'expo-document-picker'
import colors from './colors'
import { printAsync } from './printHistory'
import { testPage } from './testPage'
import { cancelUsbPrint, connectUsbPrinter, listUsbPrinters, onUsbProgress, usbAvailable, usbDestination, usbUnavailableReason, useSystemPrinting } from './usbPrinting'

export default function UsbPrinterPanel() {
  const [devices, setDevices] = useState([])
  const [selected, setSelected] = useState(null)
  const [paper, setPaper] = useState('A4')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('Connect the printer with a USB OTG adapter, then refresh.')
  const running = useRef(false)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    usbDestination().then(value => { if (alive.current) { setSelected(value); if (value) setPaper(value.paper) } }).catch(() => {})
    const unsubscribe = onUsbProgress(event => { if (alive.current) setMessage(`Sent page ${event.page} of ${event.total} to USB. Printing may continue on the printer.`) })
    return () => { alive.current = false; unsubscribe() }
  }, [])
  async function run(task) {
    if (running.current) return
    running.current = true; setBusy(true)
    try { await task() }
    catch (error) { if (alive.current) { setMessage(error.message); Alert.alert('USB printing', error.message) } }
    finally { running.current = false; if (alive.current) setBusy(false) }
  }
  async function send(options, title) {
    setMessage('Preparing USB print…')
    await printAsync(options, title)
    if (alive.current) setMessage('Document sent to USB. Check the printer for printed pages.')
  }
  function Button({ label, action, disabled = false }) {
    return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={busy || disabled} onPress={() => run(action)} style={[s.button, (busy || disabled) && s.disabled]}><Text style={s.buttonText}>{label}</Text></Pressable>
  }
  return <View style={s.card}>
    <Text style={s.title}>USB cable printing</Text>
    <Text style={s.text}>Android USB OTG • PCL 5 / PostScript printers • Black & white • 150 dpi • One copy • A4 or Letter</Text>
    {!usbAvailable && <Text style={s.text}>{usbUnavailableReason}</Text>}
    {Platform.OS === 'android' && <>
      <Text style={s.label}>{selected ? `Print destination: ${selected.label} (USB, ${selected.paper})` : 'Print destination: system print dialog'}</Text>
      <Text style={s.text}>After selecting USB, document, scanner and photo print buttons use this printer. Re-select after changing paper size. This does not support every Dell model.</Text>
      <View style={s.paper}>{['A4', 'Letter'].map(value => <Pressable key={value} accessibilityRole="radio" accessibilityLabel={'USB paper ' + value} accessibilityState={{ checked: paper === value }} disabled={busy} onPress={() => setPaper(value)} style={[s.button, paper === value && s.chosen]}><Text style={s.buttonText}>{value}</Text></Pressable>)}</View>
      <Button label="Refresh USB printers" disabled={!usbAvailable} action={async () => {
        const found = await listUsbPrinters()
        if (alive.current) { setDevices(found); setMessage(found.length ? 'Tap your printer and allow USB access.' : 'No supported USB printer interface found. Check power, OTG adapter and cable.') }
      }} />
      {devices.map(device => <Button key={device.name} label={'Use USB: ' + device.label + ' (' + device.vendorId + ':' + device.productId + ')'} action={async () => {
        const value = await connectUsbPrinter(device, paper)
        if (alive.current) { setSelected(value); setMessage('USB printer selected. Print a test page to check the connection.') }
      }} />)}
      <Button label="Use system / Wi-Fi printing" action={async () => { await useSystemPrinting(); if (alive.current) { setSelected(null); setMessage('System print dialog selected.') } }} />
      <Button label="USB test print" disabled={!selected || !usbAvailable} action={() => send({ html: testPage }, 'USB test page')} />
      <Button label="Choose PDF for USB" disabled={!selected || !usbAvailable} action={async () => {
        const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true })
        if (!result.canceled) await send({ uri: result.assets[0].uri }, result.assets[0].name)
      }} />
      {selected && usbAvailable && <Pressable accessibilityRole="button" accessibilityLabel="Cancel USB print" style={s.button} onPress={() => { cancelUsbPrint(); setMessage('Stopping any active USB transfer. Pages already sent may still print.') }}><Text style={s.buttonText}>Cancel USB print</Text></Pressable>}
      <Text accessibilityLiveRegion="polite" style={s.text}>{message}</Text>
    </>}
  </View>
}
const s = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.settings.border, borderRadius: 14, padding: 15, gap: 12 },
  title: { color: colors.settings.text, fontSize: 16, fontWeight: '700' },
  label: { color: colors.settings.text, fontSize: 13, fontWeight: '600' },
  text: { color: colors.settings.muted, fontSize: 13, lineHeight: 20 },
  paper: { flexDirection: 'row', gap: 10 },
  button: { backgroundColor: colors.settings.iconBackground, borderRadius: 10, minHeight: 44, padding: 12, alignItems: 'center', justifyContent: 'center' },
  chosen: { borderWidth: 1, borderColor: colors.settings.icon },
  buttonText: { color: colors.settings.icon, fontSize: 13, fontWeight: '600' },
  disabled: { opacity: 0.5 },
})
