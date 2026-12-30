import { useEffect, useRef, useState } from 'react'
import { Image, Modal, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import * as DocumentPicker from 'expo-document-picker'
import * as ImagePicker from 'expo-image-picker'
import colors from './colors'
import { inspectPdf, pdfImagesAvailable, renderPdfPage } from './pdfImages'
import { clamp, makeSignature, penWidth, signatureBox, strokePath } from './signature'
import { preparePhoto, removeTemporary } from './imageFiles'
import { signedCopy } from './signedFiles'

const initialPlacement = { x: 0.7, y: 0.85, size: 0.35 }

function Ink({ path }) {
  return <Path d={path} fill="none" stroke={colors.files.signature} strokeWidth={penWidth}
    strokeLinecap="round" strokeLinejoin="round" />
}

function SignaturePad({ Action, onClose, onUse }) {
  const [strokes, setStrokes] = useState([])
  const bounds = useRef({})
  const ink = makeSignature(strokes)

  function draw({ nativeEvent }, start) {
    const { width, height } = bounds.current
    if (!width || !height) return
    const point = {
      x: Math.round(clamp(nativeEvent.locationX, 0, width)),
      y: Math.round(clamp(nativeEvent.locationY, 0, height)),
    }
    setStrokes(lines => {
      if (start || !lines.length) return [...lines, [point]]
      const last = lines[lines.length - 1]
      const prev = last[last.length - 1]
      if (point.x === prev.x && point.y === prev.y) return lines
      return [...lines.slice(0, -1), [...last, point]]
    })
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.sheet}>
        <Text style={styles.title}>Draw your signature</Text>
        <View style={styles.pad} accessibilityLabel="Signature drawing area"
          onLayout={e => { bounds.current = e.nativeEvent.layout }}
          onStartShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
          onResponderGrant={e => draw(e, true)} onResponderMove={e => draw(e, false)}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%">
              {strokes.map((line, i) => <Ink key={i} path={strokePath(line)} />)}
            </Svg>
          </View>
        </View>
        <View style={styles.row}>
          <Action secondary label="Undo" disabled={!strokes.length} onPress={() => setStrokes(lines => lines.slice(0, -1))} />
          <Action secondary label="Clear" disabled={!strokes.length} onPress={() => setStrokes([])} />
          <Action secondary label="Cancel" onPress={onClose} />
        </View>
        <Action label="Use signature" disabled={!ink} onPress={() => onUse(ink)} />
      </SafeAreaView>
    </Modal>
  )
}

function PagePreview({ preview, ink, placement, setPlacement, setDragging, busy }) {
  const [width, setWidth] = useState(0)
  const ratio = preview.width / preview.height
  const w = Math.min(width, 420 * ratio)
  const h = w / ratio
  const box = ink && signatureBox(ink, placement, w, h)
  const offset = useRef({ x: 0, y: 0 })

  function move({ nativeEvent: e }, start) {
    const x = e.locationX, y = e.locationY
    if (start) {
      setDragging(true)
      const inside = x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height
      offset.current = inside ? { x: box.x + box.width / 2 - x, y: box.y + box.height / 2 - y } : { x: 0, y: 0 }
    }
    setPlacement({
      ...placement,
      x: clamp(x + offset.current.x, box.width / 2, w - box.width / 2) / w,
      y: clamp(y + offset.current.y, box.height / 2, h - box.height / 2) / h,
    })
  }

  return (
    <View style={styles.frame} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <View style={{ width: w, height: h }} accessibilityLabel="Tap or drag to position the signature"
          onStartShouldSetResponder={() => Boolean(ink) && !busy}
          onResponderGrant={e => move(e, true)} onResponderMove={e => move(e, false)}
          onResponderTerminationRequest={() => false}
          onResponderRelease={() => setDragging(false)} onResponderTerminate={() => setDragging(false)}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Image source={{ uri: preview.uri }} style={StyleSheet.absoluteFill} resizeMode="stretch" />
            {box && (
              <View style={{ position: 'absolute', left: box.x, top: box.y, width: box.width, height: box.height }}>
                <Svg width="100%" height="100%" viewBox={`0 0 ${ink.width} ${ink.height}`}>
                  <Ink path={ink.path} />
                </Svg>
              </View>
            )}
          </View>
        </View>
      )}
    </View>
  )
}

export default function SignTool({ Action, busy, run, onFiles, setDragging }) {
  const [source, setSource] = useState(null)
  const [index, setIndex] = useState(0)
  const [preview, setPreview] = useState(null)
  const [ink, setInk] = useState(null)
  const [drawing, setDrawing] = useState(false)
  const [placement, setPlacement] = useState(initialPlacement)
  const closed = useRef(false)
  useEffect(() => {
    closed.current = false
    return () => { closed.current = true }
  }, [])
  useEffect(() => () => {
    if (preview) removeTemporary(preview.uri)
  }, [preview])

  async function showPage(document, page) {
    const image = document.photo ? document : await renderPdfPage(document.uri, page)
    try {
      const size = await Image.getSize(image.uri)
      if (closed.current) return removeTemporary(image.uri)
      setPreview({ uri: image.uri, ...size })
      setIndex(page)
      setSource(document)
    } catch {
      removeTemporary(image.uri)
      throw new Error('Could not preview this page. Choose another file.')
    }
  }

  async function pick(photo) {
    const result = photo
      ? await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 })
      : await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true })
    if (result.canceled || closed.current) return
    const document = photo ? await preparePhoto(result.assets[0]) : await inspectPdf(result.assets[0])
    await showPage(document, 0)
    setInk(null)
    setPlacement(initialPlacement)
  }

  async function save() {
    const copy = await signedCopy(source, index, ink, placement)
    if (closed.current) return removeTemporary(copy.uri)
    onFiles([copy])
  }

  return (
    <>
      <Text style={styles.body}>Add a handwritten signature to a copy. The original stays unchanged.</Text>
      <View style={styles.row}>
        <Action label="Choose PDF" disabled={busy || !pdfImagesAvailable} onPress={() => run(() => pick(false))} />
        <Action label="Choose photo" secondary disabled={busy} onPress={() => run(() => pick(true))} />
      </View>
      {!pdfImagesAvailable && <Text style={styles.body}>PDF previews require the latest native app build. Photos can be signed and saved as PDF here.</Text>}
      {source && (
        <>
          <Text style={styles.title} numberOfLines={2}>{source.name}</Text>
          {source.count > 1 && (
            <View style={styles.row}>
              <Action label="Previous" secondary disabled={busy || !index} onPress={() => run(() => showPage(source, index - 1))} />
              <Text style={styles.body}>{index + 1} / {source.count}</Text>
              <Action label="Next" secondary disabled={busy || index + 1 === source.count} onPress={() => run(() => showPage(source, index + 1))} />
            </View>
          )}
          {ink && <Text style={styles.body}>Tap or drag to place your signature on this page.</Text>}
          <PagePreview {...{ preview, ink, placement, setPlacement, setDragging, busy }} />
          <View style={styles.row}>
            <Action label={ink ? 'Redraw' : 'Draw signature'} secondary={!!ink} disabled={busy} onPress={() => setDrawing(true)} />
            {ink && [-1, 1].map(step => (
              <Action key={step} label={step < 0 ? 'Smaller' : 'Larger'} secondary
                disabled={busy || (step < 0 ? placement.size <= 0.1 : placement.size >= 0.9)}
                onPress={() => setPlacement(p => ({ ...p, size: clamp((Math.round(p.size * 20) + step) / 20, 0.1, 0.9) }))} />
            ))}
          </View>
          {ink && <Action label={source.photo && pdfImagesAvailable ? 'Create signed image' : 'Create signed PDF'}
            disabled={busy} onPress={() => run(save)} />}
        </>
      )}
      {drawing && <SignaturePad Action={Action} onClose={() => setDrawing(false)}
        onUse={mark => { setInk(mark); setDrawing(false) }} />}
    </>
  )
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.surface, padding: 18, gap: 14, justifyContent: 'center' },
  pad: { flex: 1, maxHeight: 320, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.files.secondaryBackground },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  frame: { alignItems: 'center', backgroundColor: colors.files.secondaryBackground, outlineWidth: 1, outlineColor: colors.files.border },
  title: { fontSize: 17, fontWeight: '600', color: colors.files.title },
  body: { fontSize: 15, lineHeight: 22, color: colors.files.body },
})
