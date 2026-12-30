import { localizedError } from './localization/errors'
import { useTranslation } from './localization'
import colors from './colors'
import { useEffect, useRef, useState } from 'react'
import { Alert, FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import * as DocumentPicker from 'expo-document-picker'
import * as ImagePicker from 'expo-image-picker'
import { Directory, File, Paths } from 'expo-file-system'
import * as Print from './printHistory'
import * as Sharing from 'expo-sharing'
import { removeTemporary } from './imageFiles'
import { loadPdf, photosToPdf, preparePages } from './pdfPages'
import { convertPdf, inspectPdf, pdfImagesAvailable } from './pdfImages'
import SignTool from './SignTool'
import OcrTool from './OcrTool'
import WebPrintTool from './WebPrintTool'
import CloudFiles from './CloudFiles'
import PdfPasswordTool from './PdfPasswordTool'

const fileHints = { documents: 'documentsHint' }

const entryHints = {
  text: 'textHint',
  contacts: 'contactPermission',
}

async function savePdf(name, bytes) {
  const file = new File(Paths.cache, name)
  file.create()
  try {
    await file.write(bytes)
  } catch (error) {
    removeTemporary(file.uri)
    throw error
  }
  return { name, uri: file.uri, mimeType: 'application/pdf' }
}

const editing = {
  pdfImage: ['optionalPages', '1, 3, 2-4'],
  layout: ['pageOrder', '3, 1, 2'],
  split: ['splitAfter', '1'],
  delete: ['deletePages', '1, 3, 2-4'],
  merge: ['atLeastTwo'],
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

export default function FileTools({ tool, section, files, onHome, onFiles, onUnlock }) {
  const t = useTranslation()
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [progress, setProgress] = useState('')
  const cancelled = useRef(false)
  useEffect(() => {
    cancelled.current = false
    return () => { cancelled.current = true }
  }, [])
  const [inputs, setInputs] = useState([])
  const [pages, setPages] = useState('')
  const [entry, setEntry] = useState('')
  const id = tool?.id
  const edit = editing[id]
  const toImages = id === 'pdfImage'
  const camera = section === 'Scanner' || id === 'camera'
  const browser = section === 'Files' || fileHints[id]

  async function pickContact() {
    const Contacts = require('expo-contacts')
    const permission = await Contacts.requestPermissionsAsync()
    if (!permission.granted && permission.accessPrivileges !== 'limited') {
      throw new Error('Allow contacts access in Settings or enter the details manually.')
    }
    const contact = await Contacts.Contact.presentPicker()
    if (!contact) return
    try {
      const [name, company, phones, emails] = await Promise.all([
        contact.getFullName(), contact.getCompany(), contact.getPhones(), contact.getEmails(),
      ])
      const details = [name, company, ...phones.map(p => p.number), ...emails.map(e => e.address)]
        .filter(Boolean).join('\n')
      if (!details) throw new Error('No printable details found for this contact.')
      setEntry(details)
    } finally { contact.release?.() }
  }

  async function printText(text) {
    const body = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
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
    const file = await savePdf('Photos-' + Date.now() + '.pdf', bytes)
    if (id === 'photo') return printFile(file)
    onFiles([file])
  }

  async function run(task) {
    if (busy) return
    setBusy(true)
    try {
      await task()
    } catch (error) {
      if (error.localized || !/cancel|did not complete/i.test(error.message)) Alert.alert('Dell Print', t.error(error))
    } finally {
      setBusy(false)
      setProgress('')
    }
  }

  async function pick() {
    const result = await DocumentPicker.getDocumentAsync({
      type: edit || id === 'documents' ? 'application/pdf' : ['application/pdf', 'image/png', 'image/jpeg'],
      multiple: id === 'merge', copyToCacheDirectory: true,
    })
    if (result.canceled) return
    if (toImages) {
      setInputs([await inspectPdf(result.assets[0])])
      setPages('')
      return
    }
    if (!edit) return onFiles(result.assets)
    const chosen = []
    for (const asset of result.assets) {
      const pdf = await loadPdf(await new File(asset.uri).bytes())
      chosen.push({ name: asset.name, pdf, count: pdf.getPageCount() })
    }
    if (id === 'split' && chosen[0].pdf.getPageCount() < 2) {
      throw new Error('Choose a document with at least two pages.')
    }
    setInputs(chosen)
    setPages('')
  }

  async function create() {
    if (toImages) {
      const images = await convertPdf(inputs[0], pages, (current, total) => setProgress(t('working') + ' ' + t.number(current) + '/' + t.number(total)), () => cancelled.current)
      if (images.length && !cancelled.current) onFiles(images)
      return
    }
    const results = await preparePages(id, inputs.map(input => input.pdf), pages)
    const timestamp = Date.now()
    const copies = []
    try {
      for (const [index, bytes] of results.entries()) {
        const name = tool.id + '-' + timestamp + (results.length > 1 ? '-' + (index + 1) : '') + '.pdf'
        copies.push(await savePdf(name, bytes))
      }
    } catch (error) {
      for (const copy of copies) removeTemporary(copy.uri)
      throw error
    }
    onFiles(copies)
  }

  async function saveImages(batch) {
    const folder = await Directory.pickDirectoryAsync()
    const images = files.filter(file => file.batch === batch)
    for (const [index, image] of images.entries()) {
      setProgress(t('saving') + ' ' + t.number(index + 1) + '/' + t.number(images.length))
      try {
        await new File(image.uri).copy(folder)
      } catch {
        throw localizedError(t('saveError') + ' (' + t.number(index) + '/' + t.number(images.length) + ')')
      }
    }
    Alert.alert(t('saved'), t.number(images.length) + ' × PNG')
  }

  async function saveCopy(file) {
    const folder = await Directory.pickDirectoryAsync()
    await new File(file.uri).copy(folder)
    Alert.alert(t('saved'), file.name)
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

  const controls = (
      <View style={styles.panel}>
        {id === 'lock' || id === 'unlock' ? (
          <PdfPasswordTool lock={id === 'lock'} initialFile={tool.file} Action={Action}
            busy={busy} run={run} onFiles={onFiles} setProgress={setProgress} />
        ) : id === 'sign' ? (
          <SignTool Action={Action} busy={busy} run={run} onFiles={onFiles} setDragging={setDragging} />
        ) : id === 'ocr' ? (
          <OcrTool Action={Action} busy={busy} run={run} onPrint={printText} setProgress={setProgress} />
        ) : toImages && !pdfImagesAvailable ? (
          <Text style={styles.body}>{t('native')}</Text>
        ) : edit ? (
          <>
            <Text style={styles.body}>{toImages ? t('pdfImageHint') : id === 'merge' ? t(edit[0]) : t('copyHint')}</Text>
            <Action label={t(id === 'merge' ? 'pickPdfs' : 'pickPdf')} disabled={busy} onPress={() => run(pick)} />
            {inputs.map(({ name, count }, i) => (
              <Text key={i} style={styles.title}>{name} · {t('pages')} {t.number(count)}</Text>
            ))}
            {inputs.length > 0 && id !== 'merge' && (
              <>
                <Text style={styles.body}>{t(edit[0])}</Text>
                <TextInput editable={!busy} style={styles.input} accessibilityLabel={t(edit[0])} placeholder={edit[1]}
                  placeholderTextColor={colors.files.placeholder} value={pages} onChangeText={setPages} />
              </>
            )}
            {inputs.length > 0 && <Action label={t(toImages ? 'png' : id === 'split' ? 'split' : 'createPdf')}
              disabled={busy} onPress={() => run(create)} />}
          </>
        ) : id === 'web' ? (
          <WebPrintTool Action={Action} busy={busy} run={run} />
        ) : id === 'email' || id === 'drive' ? (
          <CloudFiles service={id} Action={Action} busy={busy} run={run} pick={pick}
            setProgress={setProgress} onFiles={onFiles} />
        ) : entryHints[id] ? (
          <>
            <Text style={styles.body}>{t(entryHints[id])}</Text>
            {id === 'contacts' && <Action label={t('pickContact')} disabled={busy} onPress={() => run(pickContact)} />}
            <TextInput accessibilityLabel={t(tool.title)} style={[styles.input, styles.editor]}
              value={entry} onChangeText={setEntry} multiline editable={!busy} autoCorrect={id !== 'contacts'}
              placeholder={t(tool.title)} placeholderTextColor={colors.files.placeholder} />
            <Action label={t('print')} disabled={busy || !entry.trim()} onPress={() => run(() => printText(entry))} />
          </>
        ) : id === 'photo' || id === 'imagePdf' ? (
          <>
            <Text style={styles.body}>{t(id === 'photo' ? 'onePerPage' : 'imagePdfHint')}</Text>
            <Action label={t('pickPhotos')} disabled={busy} onPress={() => run(pickPhotos)} />
          </>
        ) : camera ? (
          <>
            <Text style={styles.body}>{t('cameraHint')}</Text>
            <Action label={t('camera')} disabled={busy} onPress={() => run(capture)} />
          </>
        ) : browser ? (
          <>
            <Text style={styles.body}>{t(fileHints[id] || 'tempFiles')}</Text>
            <Action label={t('pickFile')} disabled={busy} onPress={() => run(pick)} />
          </>
        ) : (
          <Text style={styles.body}>{t('unavailable')}</Text>
        )}
        {busy && <Text style={styles.body} accessibilityLiveRegion="polite">{progress || t('working')}</Text>}
      </View>
  )

  return (
    <FlatList data={section === 'Files' ? files : []} keyExtractor={file => file.uri}
      contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled"
      scrollEnabled={!dragging} automaticallyAdjustKeyboardInsets initialNumToRender={4} windowSize={5}
      ListHeaderComponent={controls}
      ListFooterComponent={<Action label={t('home')} secondary onPress={onHome} />}
      renderItem={({ item: file, index }) => (
        <View style={styles.panel}>
          {file.batch && file.batch !== files[index - 1]?.batch && (
            <Action label={t(files[index + 1]?.batch === file.batch ? 'saveAll' : 'saveFolder')}
              disabled={busy} onPress={() => run(() => saveImages(file.batch))} />
          )}
          <Text style={styles.title}>{file.name}</Text>
          {(file.batch || (file.signed && file.mimeType === 'image/png')) && <Image source={{ uri: file.uri }} resizeMode="contain" resizeMethod="resize"
            style={styles.preview} accessibilityLabel={file.name} />}
          {file.passwordCopy && <Text style={styles.body}>{t(file.locked ? 'locked' : 'unlocked')}</Text>}
          {(file.signed || file.passwordCopy) && <Action label={t('saveFolder')}
            disabled={busy} onPress={() => run(() => saveCopy(file))} />}
          <View style={styles.actions}>
            {file.locked
              ? <Action label={t('unlock')} disabled={busy} onPress={() => onUnlock(file)} />
              : <Action label={t('print')} disabled={busy} onPress={() => run(() => printFile(file))} />}
            <Action label={t('share')} secondary disabled={busy} onPress={() => run(() => Sharing.shareAsync(file.uri))} />
          </View>
        </View>
      )} />
  )
}

const styles = StyleSheet.create({
  page: { padding: 18, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' },
  panel: { borderRadius: 18, padding: 18, gap: 14, backgroundColor: colors.surface },
  preview: { width: '100%', height: 180, backgroundColor: colors.files.secondaryBackground },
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

