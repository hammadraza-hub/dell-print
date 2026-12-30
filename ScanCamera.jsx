import { useTranslation } from './localization'
import { useEffect, useRef, useState } from 'react'
import { Alert, AppState, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { CameraView, scanFromURLAsync, useCameraPermissions } from 'expo-camera'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker'
import ScannerIcon from './ScannerIcons'
import colors from './colors'

const modes = ['QR Code', 'Book', 'Document', 'ID Card', 'Passport']
export const scanKeys = {
  'QR Code': 'qr', Book: 'book', Document: 'document', 'ID Card': 'idCard',
  Passport: 'passport', Gallery: 'gallery',
}

export default function ScanCamera({ initialMode, onClose, onPhoto }) {
  const t = useTranslation()
  const [mode, setMode] = useState(initialMode)
  const [permission, requestPermission] = useCameraPermissions()
  const [flash, setFlash] = useState(false)
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState(true)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [timer, setTimer] = useState(false)
  const [count, setCount] = useState(null)
  const camera = useRef(null)
  const locked = useRef(false)
  const qrSeen = useRef(false)
  const captureTimer = useRef(null)
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const qr = mode === 'QR Code'
  const frameWidth = width * (mode === 'Book' ? 0.86 : mode === 'ID Card' ? 0.78 : 0.64)
  const ratio = mode === 'Book' ? 1.7 : mode === 'ID Card' ? 1.586 : mode === 'Passport' ? 0.7 : qr ? 1 : 0.707
  const frameHeight = Math.min(frameWidth / ratio, height * 0.43)

  function cancelTimer() {
    clearInterval(captureTimer.current)
    captureTimer.current = null
    setCount(null)
    locked.current = false
  }
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      setActive(state === 'active')
      if (state !== 'active') { setReady(false); cancelTimer() }
    })
    return () => { subscription.remove(); clearInterval(captureTimer.current) }
  }, [])

  async function capture() {
    setBusy(true)
    try {
      const photo = await camera.current?.takePictureAsync({ quality: 0.9, base64: true })
      if (photo) await onPhoto(photo, mode)
    } catch (error) { Alert.alert(t('camera'), t.error(error)) }
    finally { setBusy(false); locked.current = false }
  }
  function shutter() {
    if (!ready || locked.current || qr) return
    locked.current = true
    if (!timer) return capture()
    let remaining = 3
    setCount(remaining)
    captureTimer.current = setInterval(() => {
      remaining -= 1
      setCount(remaining)
      if (!remaining) {
        clearInterval(captureTimer.current)
        captureTimer.current = null
        setCount(null)
        capture()
      }
    }, 1000)
  }
  async function gallery() {
    if (locked.current) return
    locked.current = true
    setBusy(true)
    try {
      const chosen = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9, base64: true })
      if (!chosen.canceled) {
        if (qr) {
          const codes = await scanFromURLAsync(chosen.assets[0].uri, ['qr'])
          if (codes.length) setResult(codes[0].data)
          else Alert.alert(t('qr'), t('noMatch'))
        } else await onPhoto(chosen.assets[0], mode)
      }
    } catch (error) { Alert.alert(t('gallery'), t.error(error)) }
    finally { locked.current = false; setBusy(false) }
  }
  function changeMode(next) {
    if (busy) return
    cancelTimer()
    qrSeen.current = false
    setResult(null)
    setMode(next)
  }
  function close() { if (!busy) { cancelTimer(); onClose() } }
  const canOpen = result && /^https?:\/\//i.test(result)
  return (
    <Modal visible animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <View style={[s.screen, { direction: t.direction }]}>
        {permission?.granted && active && !result && (
          <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back"
            flash={flash ? 'on' : 'off'} enableTorch={qr && flash} autofocus="on"
            onCameraReady={() => setReady(true)}
            onMountError={() => { setReady(false); Alert.alert(t('camera'), t('unavailable')) }}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={qr ? ({ data }) => {
              if (!qrSeen.current) { qrSeen.current = true; setResult(data) }
            } : undefined} />
        )}
        {!permission?.granted && <View style={s.permission}>
          <Text style={s.text}>{t('cameraPermission')}</Text>
          <Pressable style={s.pill} onPress={() => permission?.canAskAgain === false ? Linking.openSettings() : requestPermission()}>
            <Text style={s.text}>{permission?.canAskAgain === false ? t('settings') : t('allowCamera')}</Text>
          </Pressable>
        </View>}
        <View style={[s.top, { top: insets.top + 8 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('close')} disabled={busy} onPress={close} style={s.round}><Text style={s.close}>×</Text></Pressable>
          <View style={s.topRight}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('flash')} accessibilityState={{ selected: flash }} onPress={() => setFlash(!flash)} style={s.round}>
              <Text style={s.text}>{flash ? 'ϟ' : 'ϟ̸'}</Text>
            </Pressable>
            {!qr && <Pressable accessibilityRole="button" accessibilityLabel={t('timer')} disabled={busy || count !== null}
              onPress={() => setTimer(!timer)} style={s.pill}><Text style={s.text}>↻  {timer ? t.number(3) + ' s' : t('manual')}</Text></Pressable>}
          </View>
        </View>
        {permission?.granted && !result && <View pointerEvents="none" style={[s.guide, { top: height * 0.46 - frameHeight / 2 }]}>
          <View style={s.hint}><Text style={s.text}>{t(qr ? 'qrHint' : 'frame')}</Text></View>
          <View style={[s.frame, { width: frameWidth, height: frameHeight, borderRadius: qr ? 0 : mode === 'Passport' ? 8 : 22 }, qr && { borderWidth: 0 }]}>
            {qr && ['tl', 'tr', 'bl', 'br'].map(corner => <View key={corner} style={[s.corner, s[corner]]} />)}
            {mode === 'Book' && <View style={s.bookLine} />}
            {mode === 'Passport' && <View style={s.passportLine} />}
            {count !== null && <Text style={s.count}>{t.number(count)}</Text>}
          </View>
          {qr && <Text style={[s.text, s.qrHint]}>{t('automatic')}</Text>}
        </View>}
        {result && <View style={s.result}>
          <Text style={s.text}>{t('qr')}</Text>
          <ScrollView><Text selectable style={s.text}>{result}</Text></ScrollView>
          {canOpen && <Pressable style={s.pill} onPress={() => Linking.openURL(result).catch(() => Alert.alert(t('qr'), t('linkError')))}><Text style={s.text}>{t('openLink')}</Text></Pressable>}
          <Pressable style={s.pill} onPress={() => { qrSeen.current = false; setReady(false); setResult(null) }}><Text style={s.text}>{t('again')}</Text></Pressable>
        </View>}
        <View style={[s.bottom, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={s.modes}>{modes.map(name => (
            <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: mode === name }} onPress={() => changeMode(name)} style={s.mode}>
              <Text style={[s.modeText, mode === name && s.selected]}>{t(scanKeys[name])}</Text>
              {mode === name && <View style={s.underline} />}
            </Pressable>
          ))}</View>
          <View style={s.captureRow}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('pickPhoto')} disabled={busy || count !== null} onPress={gallery} style={s.round}><ScannerIcon name="Gallery" color={colors.camera.foreground} /></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={t('takePhoto')} disabled={!ready || busy || qr || count !== null} onPress={shutter} style={[s.shutter, busy && { opacity: 0.5 }]}><View style={s.shutterFill} /></Pressable>
            <View style={{ width: 46 }} />
          </View>
        </View>
      </View>
    </Modal>
  )
}
const c = colors.camera
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background },
  text: { color: c.foreground, fontSize: 13, textAlign: 'center' },
  top: { position: 'absolute', left: 11, right: 11, flexDirection: 'row', justifyContent: 'space-between' },
  topRight: { alignItems: 'flex-end', gap: 12 },
  round: { width: 42, height: 42, borderRadius: 22, backgroundColor: c.control, alignItems: 'center', justifyContent: 'center' },
  close: { color: c.foreground, fontSize: 29 },
  pill: { backgroundColor: c.control, paddingHorizontal: 15, paddingVertical: 12, borderRadius: 24 },
  guide: { position: 'absolute', width: '100%', alignItems: 'center' },
  hint: { position: 'absolute', bottom: '100%', marginBottom: 12, borderRadius: 22, backgroundColor: c.control, paddingHorizontal: 13, paddingVertical: 10 },
  frame: { borderWidth: 2.5, borderColor: c.foreground, justifyContent: 'center', alignItems: 'center' },
  corner: { position: 'absolute', width: 26, height: 26, borderColor: c.foreground },
  tl: { left: 0, top: 0, borderLeftWidth: 3, borderTopWidth: 3 },
  tr: { right: 0, top: 0, borderRightWidth: 3, borderTopWidth: 3 },
  bl: { left: 0, bottom: 0, borderLeftWidth: 3, borderBottomWidth: 3 },
  br: { right: 0, bottom: 0, borderRightWidth: 3, borderBottomWidth: 3 },
  bookLine: { height: '85%', width: 2, backgroundColor: c.accent },
  passportLine: { width: '85%', borderTopWidth: 1.5, borderColor: c.foreground, borderStyle: 'dashed' },
  qrHint: { marginTop: 15 },
  count: { position: 'absolute', color: c.foreground, fontSize: 48 },
  bottom: { position: 'absolute', bottom: 0, width: '100%', backgroundColor: c.bottom },
  modes: { flexDirection: 'row', paddingTop: 17, paddingBottom: 15 },
  mode: { flex: 1, alignItems: 'center', minHeight: 30 },
  modeText: { color: c.muted, fontSize: 11.5 },
  selected: { color: c.foreground, fontWeight: '700' },
  underline: { width: 25, height: 2.5, marginTop: 7, borderRadius: 2, backgroundColor: c.accent },
  captureRow: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center', paddingBottom: 8 },
  shutter: { width: 72, height: 72, padding: 4, borderWidth: 3, borderColor: c.foreground, borderRadius: 38 },
  shutterFill: { flex: 1, backgroundColor: c.foreground, borderRadius: 36 },
  permission: { margin: 40, marginTop: 200, gap: 20 },
  result: { position: 'absolute', top: '25%', bottom: '25%', left: 24, right: 24, padding: 20, gap: 15, backgroundColor: c.control, borderRadius: 20 },
})
