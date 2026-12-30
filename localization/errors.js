// Native modules can also report platform-specific details. Keep the full message
// for English and use localized recovery instructions for other languages.
const rules = [
  [/native (app )?build|Expo Go/i, 'native'],
  [/USB.*denied|USB permission|USB access/i, 'selectPrinter'],
  [/PCL|PostScript/i, 'unverified'],
  [/USB|printer disconnected/i, 'usbError'],
  [/camera access/i, 'cameraPermission'],
  [/access denied|permission|contacts access/i, 'permission'],
  [/Google|download|connect again|sign out|network/i, 'reconnect'],
  [/HTTPS/i, 'webHint'],
  [/at least two PDFs/i, 'atLeastTwo'],
  [/page number|pages within|at least (one|two) page|before the last page/i, 'pageError'],
  [/could not read this image/i, 'ocrError'],
  [/signature/i, 'draw'],
  [/JPEG|PNG/i, 'format'],
  [/save|available storage|could not convert|write|space/i, 'saveError'],
  [/PDF/i, 'invalidPdf'],
  [/print/i, 'printError'],
]

export function errorMessage(t, error, fallback = 'retry') {
  const message = error?.message
  if (!message) return t(fallback)
  if (t.locale === 'en' || error.localized) return message
  if (/50 MB/.test(message)) return t('pickFile') + ' (≤ 50 MB)'
  const rule = rules.find(([pattern]) => pattern.test(message))
  return t(rule?.[1] ?? fallback)
}

export function localizedError(message) {
  return Object.assign(new Error(message), { localized: true })
}
