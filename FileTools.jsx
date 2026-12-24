import colors from './colors'
import { useState } from 'react'
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import * as DocumentPicker from 'expo-document-picker'
import * as ImagePicker from 'expo-image-picker'
import { File, Paths } from 'expo-file-system'
import * as Print from './printHistory'
import * as Sharing from 'expo-sharing'
import { loadPdf, photosToPdf, preparePages } from './pdfPages'

const fileHints = {
  documents: 'Choose a PDF to print or share from Files.',
  drive: 'Choose Drive in the system file picker if it is available on this phone.',
  email: 'Save the attachment from your email first, then choose the PDF or photo here.',
}

const entryHints = {
  text: 'Type or paste the text you want to print.',
  contacts: 'Enter the name, phone number and other contact details to print.',
  web: 'Enter a web address. Use Print in your browser’s menu or share sheet.',
}

function savePdf(name, bytes) {
  const file = new File(Paths.cache, name)
  file.create()
  file.write(bytes)
  return { name, uri: file.uri, mimeType: 'application/pdf' }
}

const editing = {
  layout: ['Pages in print order', '3, 1, 2 or 1-3'],
  split: ['Split after page', 'Page number'],
  delete: ['Pages to remove', '1, 3 or 2-4'],
  merge: ['Select at least two PDFs in the order you want to combine them.'],
}

function Action({ label, onPress, disabled, secondary }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, secondary && styles.soft, (pressed || disabled) && styles.dim]}>
      <Text style={[styles.label, secondary && styles.secondaryLabel]}>{label}</Text>
    </Pressable>
  )
}

async function printFile(asset) {
  if (asset.mimeType === 'application/pdf' || /\.pdf$/i.test(asset.name)) {
    return Print.printAsync({ uri: asset.uri }, asset.name)
  }
  const type = asset.mimeType || (/\.png$/i.test(asset.name) ? 'image/png' : 'image/jpeg')
  if (!['image/jpeg', 'image/png'].includes(type)) throw new Error('Choose a PDF, JPEG or PNG file.')
  const image = await new File(asset.uri).base64()
  return Print.printAsync({
    html: `<!doctype html><html><body style="margin:0"><img style="width:100%;height:96vh;object-fit:contain" src="data:${type};base64,${image}"></body></html>`,
  })
}

export default function FileTools({ tool, section, files, onHome, onFiles }) {
  const [busy, setBusy] = useState(false)
  const [inputs, setInputs] = useState([])
  const [pages, setPages] = useState('')
  const [entry, setEntry] = useState('')
  const id = tool?.id
  const edit = editing[id]
  const camera = section === 'Scanner' || id === 'camera'
  const browser = section === 'Files' || fileHints[id]
  const isWeb = id === 'web'

  async function submitEntry() {
    if (isWeb) {
      const address = entry.trim()
      const url = new URL(/^https?:\/\//i.test(address) ? address : 'https://' + address)
      if (!url.hostname || url.username || url.password) throw new Error('Enter a valid web address.')
      return Linking.openURL(url.href)
    }
    const body = entry.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    return Print.printAsync({
      html: `<!doctype html><html><head><meta charset="utf-8"></head><body dir="auto" style="margin:8%;font:14pt/1.5 sans-serif;white-space:pre-wrap;overflow-wrap:anywhere">${body}</body></html>`,
    })
  }

  async function pickPhotos() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsMultipleSelection: true, orderedSelection: true,
      quality: 0.85, base64: true,
    })
    if (result.canceled) return
    const bytes = await photosToPdf(result.assets)
    const file = savePdf('Photos-' + Date.now() + '.pdf', bytes)
    if (id === 'photo') return printFile(file)
    onFiles([file])
  }

  async function run(task) {
    if (busy) return
    setBusy(true)
    try {
      await task()
    } catch (error) {
      if (!/cancel|did not complete/i.test(error.message)) Alert.alert('Dell Print', error.message)
    } finally {
      setBusy(false)
    }
  }

  async function pick() {
    const result = await DocumentPicker.getDocumentAsync({
      type: edit || id === 'documents' ? 'application/pdf' : ['application/pdf', 'image/png', 'image/jpeg'],
      multiple: id === 'merge', copyToCacheDirectory: true,
    })
    if (result.canceled) return
    if (!edit) return onFiles(result.assets)
    const chosen = []
    for (const asset of result.assets) {
      const pdf = await loadPdf(await new File(asset.uri).bytes())
      chosen.push({ name: asset.name, pdf })
    }
    if (id === 'split' && chosen[0].pdf.getPageCount() < 2) {
      throw new Error('Choose a document with at least two pages.')
    }
    setInputs(chosen)
    setPages('')
  }

  async function create() {
    const results = await preparePages(id, inputs.map(input => input.pdf), pages)
    const timestamp = Date.now()
    const copies = results.map((bytes, index) => {
      const name = tool.title + '-' + timestamp + (results.length > 1 ? '-' + (index + 1) : '') + '.pdf'
      return savePdf(name, bytes)
    })
    onFiles(copies)
  }

  async function capture() {
    const permission = await ImagePicker.requestCameraPermissionsAsync()
    if (!permission.granted) throw new Error('Allow camera access to photograph a document.')
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 })
    if (!result.canceled) {
      const image = result.assets[0]
      onFiles([{ uri: image.uri, name: image.fileName || 'Document photo.jpg', mimeType: image.mimeType }])
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <View style={styles.panel}>
        {edit ? (
          <>
            <Text style={styles.body}>{id === 'merge' ? edit[0] : 'Choose a PDF. Changes are saved to a new copy.'}</Text>
            <Action label={id === 'merge' ? 'Choose PDFs' : 'Choose PDF'} disabled={busy} onPress={() => run(pick)} />
            {inputs.map(({ name, pdf }, i) => (
              <Text key={i} style={styles.title}>{name} · {pdf.getPageCount()} pages</Text>
            ))}
            {inputs.length > 0 && id !== 'merge' && (
              <>
                <Text style={styles.body}>{edit[0]}</Text>
                <TextInput style={styles.input} accessibilityLabel={edit[0]} placeholder={edit[1]}
                  placeholderTextColor={colors.files.placeholder} value={pages} onChangeText={setPages} />
              </>
            )}
            {inputs.length > 0 && <Action label={id === 'split' ? 'Create two PDFs' : 'Create PDF'}
              disabled={busy} onPress={() => run(create)} />}
          </>
        ) : entryHints[id] ? (
          <>
            <Text style={styles.body}>{entryHints[id]}</Text>
            <TextInput accessibilityLabel={tool.title} style={[styles.input, !isWeb && styles.editor]}
              value={entry} onChangeText={setEntry} multiline={!isWeb} keyboardType={isWeb ? 'url' : 'default'}
              autoCapitalize={isWeb ? 'none' : 'sentences'} autoCorrect={!isWeb}
              placeholder={isWeb ? 'https://example.com' : tool.title} placeholderTextColor={colors.files.placeholder} />
            <Action label={isWeb ? 'Open in browser' : 'Print'} disabled={busy || !entry.trim()} onPress={() => run(submitEntry)} />
          </>
        ) : id === 'photo' || id === 'imagePdf' ? (
          <>
            <Text style={styles.body}>{id === 'photo' ? 'Print one photo per page.' : 'Choose photos in page order. Your PDF will appear in Files.'}</Text>
            <Action label="Choose photos" disabled={busy} onPress={() => run(pickPhotos)} />
          </>
        ) : camera ? (
          <>
            <Text style={styles.body}>Photograph a document, then print or share it from Files.</Text>
            <Action label="Open camera" disabled={busy} onPress={() => run(capture)} />
          </>
        ) : browser ? (
          <>
            <Text style={styles.body}>{fileHints[id] || 'Open a PDF, JPEG or PNG. Files in this list are temporary. Use Share to keep a copy.'}</Text>
            <Action label="Choose file" disabled={busy} onPress={() => run(pick)} />
          </>
        ) : (
          <Text style={styles.body}>{tool.title} is a design preview. This tool is not connected yet.</Text>
        )}
        {busy && <Text style={styles.body}>Working…</Text>}
      </View>
      {section === 'Files' && files.map(file => (
        <View style={styles.panel} key={file.uri}>
          <Text style={styles.title}>{file.name}</Text>
          <View style={styles.actions}>
            <Action label="Print" disabled={busy} onPress={() => run(() => printFile(file))} />
            <Action label="Share" secondary disabled={busy} onPress={() => run(() => Sharing.shareAsync(file.uri))} />
          </View>
        </View>
      ))}
      <Action label="Back to Home" secondary onPress={onHome} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { padding: 18, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' },
  panel: { borderRadius: 18, padding: 18, gap: 14, backgroundColor: colors.surface },
  body: { color: colors.files.body, fontSize: 15, lineHeight: 22 },
  title: { fontWeight: '600', color: colors.files.title, fontSize: 16 },
  actions: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  button: { backgroundColor: colors.files.action, padding: 14, borderRadius: 12, alignItems: 'center' },
  label: { color: colors.onAccent, fontWeight: '600', fontSize: 15 },
  soft: { backgroundColor: colors.files.secondaryBackground },
  secondaryLabel: { color: colors.files.secondaryLabel },
  dim: { opacity: 0.65 },
  editor: { minHeight: 150, textAlignVertical: 'top' },
  input: { fontSize: 16, padding: 13, borderWidth: 1, borderRadius: 12, borderColor: colors.files.border, color: colors.files.input },
})

