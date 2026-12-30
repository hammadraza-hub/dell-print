import { useTranslation } from './localization'
import { useEffect, useRef, useState } from 'react'
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import * as DocumentPicker from 'expo-document-picker'
import colors from './colors'
import { printAsync } from './printHistory'
import { testPage } from './testPage'
import { cancelUsbPrint, connectUsbPrinter, listUsbPrinters, onUsbProgress, usbAvailable, usbDestination, useSystemPrinting } from './usbPrinting'

export default function UsbPrinterPanel() {
  const t = useTranslation()
  const [devices, setDevices] = useState([])
  const [selected, setSelected] = useState(null)
  const [paper, setPaper] = useState('A4')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ key: 'usbHelp' })
  const running = useRef(false)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    usbDestination().then(value => { if (alive.current) { setSelected(value); if (value) setPaper(value.paper) } }).catch(() => {})
    const unsubscribe = onUsbProgress(event => { if (alive.current) setMessage({ key: 'usbSent', page: event.page, total: event.total }) })
    return () => { alive.current = false; unsubscribe() }
  }, [])
  async function run(task) {
    if (running.current) return
    running.current = true; setBusy(true)
    try { await task() }
    catch (error) { if (alive.current) { setMessage({ error }); Alert.alert(t('usb'), t.error(error, 'usbError')) } }
    finally { running.current = false; if (alive.current) setBusy(false) }
  }
  async function send(options, title) {
    setMessage({ key: 'working' })
    await printAsync(options, title)
    if (alive.current) setMessage({ key: 'usbSent' })
  }
  function Button({ label, action, disabled = false }) {
    return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={busy || disabled} onPress={() => run(action)} style={[s.button, (busy || disabled) && s.disabled]}><Text style={s.buttonText}>{label}</Text></Pressable>
  }
  return <View style={s.card}>
    <Text style={s.title}>{t('usb')}</Text>
    <Text style={s.text}>Android USB OTG • PCL 5 / PostScript • {t('mono')} • 150 dpi • A4 / Letter</Text>
    {!usbAvailable && <Text style={s.text}>{t('native')} · Android USB OTG</Text>}
    {Platform.OS === 'android' && <>
      <Text style={s.label}>{selected ? `${t('printer')} · ${selected.label} (USB, ${selected.paper})` : t('systemPrint')}</Text>
      <Text style={s.text}>{t('usbHint')}</Text>
      <View style={s.paper}>{['A4', 'Letter'].map(value => <Pressable key={value} accessibilityRole="radio" accessibilityLabel={'USB · ' + value} accessibilityState={{ checked: paper === value }} disabled={busy} onPress={() => setPaper(value)} style={[s.button, paper === value && s.chosen]}><Text style={s.buttonText}>{value}</Text></Pressable>)}</View>
      <Button label={t('refresh') + ' · USB'} disabled={!usbAvailable} action={async () => {
        const found = await listUsbPrinters()
        if (alive.current) { setDevices(found); setMessage({ key: found.length ? 'selectPrinter' : 'noMatch' }) }
      }} />
      {devices.map(device => <Button key={device.name} label={'USB · ' + device.label + ' (' + device.vendorId + ':' + device.productId + ')'} action={async () => {
        const value = await connectUsbPrinter(device, paper)
        if (alive.current) { setSelected(value); setMessage({ key: 'testPrint' }) }
      }} />)}
      <Button label={t('systemPrint') + ' / Wi-Fi'} action={async () => { await useSystemPrinting(); if (alive.current) { setSelected(null); setMessage({ key: 'systemPrint' }) } }} />
      <Button label={t('testPrint') + ' · USB'} disabled={!selected || !usbAvailable} action={() => send({ html: testPage(t) }, { key: 'testPage' })} />
      <Button label={t('pickPdf') + ' · USB'} disabled={!selected || !usbAvailable} action={async () => {
        const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true })
        if (!result.canceled) await send({ uri: result.assets[0].uri }, result.assets[0].name)
      }} />
      {selected && usbAvailable && <Pressable accessibilityRole="button" accessibilityLabel={t('cancel')} style={s.button} onPress={() => { cancelUsbPrint(); setMessage({ key: 'stopping' }) }}><Text style={s.buttonText}>{t('cancel')}</Text></Pressable>}
      <Text accessibilityLiveRegion="polite" style={s.text}>{message.error ? t.error(message.error, 'usbError') : t(message.key)}{message.total ? ' · ' + t.number(message.page) + '/' + t.number(message.total) : ''}</Text>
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
