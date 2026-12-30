import { useTranslation } from './localization'
import { useRef, useState } from 'react'
import { findNodeHandle, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { WebView } from 'react-native-webview'
import { requireOptionalNativeModule } from 'expo'
import { recordPrint } from './printHistory'
import colors from './colors'

const printer = requireOptionalNativeModule('WebPrint')

function validAddress(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname && !url.username && !url.password
  } catch { return false }
}

export default function WebPrintTool({ Action, busy, run }) {
  const t = useTranslation()
  const [address, setAddress] = useState('')
  const [url, setUrl] = useState('')
  const [current, setCurrent] = useState('')
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const host = useRef(null)
  const browser = useRef(null)

  function open() {
    const value = address.trim()
    const target = /^[a-z][\w+.-]*:/i.test(value) ? value : 'https://' + value
    if (!validAddress(target)) throw new Error('Enter a valid HTTPS address.')
    setReady(false)
    setFailed(false)
    setCurrent(target)
    setUrl(target)
  }

  async function print() {
    if (!printer) throw new Error('Install the latest native build to print a web page.')
    if (await printer.printPage(findNodeHandle(host.current))) await recordPrint({ key: 'web' }, 'system')
  }

  return (
    <>
      <Text style={s.body}>{t('webHint')}</Text>
      {Platform.OS === 'android' && <Text style={s.body}>{t('jsOff')}</Text>}
      <TextInput style={[s.input, { direction: 'ltr', textAlign: 'left' }]} accessibilityLabel={t('webAddress')} placeholder="https://example.com"
        placeholderTextColor={colors.files.placeholder} keyboardType="url" autoCorrect={false}
        autoCapitalize="none" value={address} onChangeText={setAddress} onSubmitEditing={() => run(open)} />
      <Action label={t('preview')} disabled={busy || !address.trim()} onPress={() => run(open)} />
      {url !== '' && <Modal visible animationType="slide" onRequestClose={() => !busy && setUrl('')}>
        <SafeAreaView style={[s.screen, { direction: t.direction }]}>
          <View style={s.bar}>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => setUrl('')}><Text style={s.link}>{t('close')}</Text></Pressable>
            <Text numberOfLines={1} style={s.address}>{current}</Text>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => browser.current?.reload()}><Text style={s.link}>{t('refresh')}</Text></Pressable>
          </View>
          <View ref={host} collapsable={false} style={s.page}>
            <WebView ref={browser} source={{ uri: url }} incognito thirdPartyCookiesEnabled={false}
              javaScriptEnabled={Platform.OS === 'ios'}
              originWhitelist={['*']} onShouldStartLoadWithRequest={request => !!validAddress(request.url)}
              allowFileAccess={false} allowFileAccessFromFileURLs={false} allowUniversalAccessFromFileURLs={false}
              mixedContentMode="never" javaScriptCanOpenWindowsAutomatically={false}
              onOpenWindow={() => {}} geolocationEnabled={false} mediaCapturePermissionGrantType="deny"
              onLoadStart={() => { setReady(false); setFailed(false) }}
              onLoad={({ nativeEvent }) => { setCurrent(nativeEvent.url); setReady(!!validAddress(nativeEvent.url)) }}
              onError={() => setFailed(true)} startInLoadingState />
          </View>
          <View style={s.footer}>
            {failed && <Text style={s.body}>{t('linkError')}</Text>}
            <Action label={t('print')} disabled={busy || !ready || failed} onPress={() => run(print)} />
          </View>
        </SafeAreaView>
      </Modal>}
    </>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  page: { flex: 1 },
  bar: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingHorizontal: 16 },
  link: { color: colors.files.action, fontWeight: '600', paddingVertical: 14 },
  address: { flex: 1, color: colors.files.body, fontSize: 13 },
  input: { borderRadius: 12, padding: 13, borderWidth: 1, borderColor: colors.files.border, color: colors.files.input, fontSize: 16 },
  body: { color: colors.files.body, fontSize: 15, lineHeight: 22 },
  footer: { padding: 14, gap: 8 },
})
