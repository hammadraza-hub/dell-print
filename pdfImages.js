import { requireOptionalNativeModule } from 'expo'
import { File } from 'expo-file-system'
import { pageIndexes } from './pdfPages'

const renderer = requireOptionalNativeModule('PdfImages')
export const pdfImagesAvailable = Boolean(renderer)

export async function renderPdfPage(uri, index, batch = Date.now()) {
  const name = `PDF-${batch}-page-${index + 1}.png`
  const imageUri = await renderer.renderPage(uri, index, name)
  return { name, uri: imageUri, mimeType: 'image/png', batch }
}

export async function inspectPdf({ name, uri }) {
  try {
    const count = await renderer.pageCount(uri)
    if (count > 0) return { name, uri, count }
  } catch {
    // The platforms report different errors for invalid and locked documents.
  }
  throw new Error('Choose a readable PDF with at least one page and no password.')
}

export async function convertPdf({ uri, count }, pages, onProgress, cancelled) {
  const selected = pages.trim() ? pageIndexes(pages, count) : null
  const total = selected ? selected.length : count
  const batch = Date.now()
  const images = []
  try {
    for (let i = 0; i < total; i++) {
      const index = selected ? selected[i] : i
      onProgress(`Converting page ${i + 1} of ${total}…`)
      images.push(await renderPdfPage(uri, index, batch))
      if (cancelled()) throw new Error('Conversion cancelled.')
    }
    return images
  } catch {
    for (const image of images) {
      try { new File(image.uri).delete() } catch { /* Cache may have been cleared. */ }
    }
    if (cancelled()) return []
    const failed = selected ? selected[images.length] : images.length
    throw new Error(`Could not convert page ${failed + 1}. Check the PDF and available storage.`)
  }
}
