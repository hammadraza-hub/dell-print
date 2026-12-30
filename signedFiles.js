import { File, Paths } from 'expo-file-system'
import { loadPdf } from './pdfPages'
import { pdfImagesAvailable, renderPdfPage } from './pdfImages'
import { photoDocument, stampPage } from './signature'
import { removeTemporary } from './imageFiles'

export async function signedCopy(source, index, ink, placement) {
  const bytes = await new File(source.uri).bytes()
  const pdf = source.photo ? await photoDocument(bytes) : await loadPdf(bytes)
  if (pdf.getPageCount() !== source.count) throw new Error('Check the PDF and choose it again.')
  stampPage(pdf.getPage(index), ink, placement)

  const base = 'Signed-' + Date.now()
  const file = new File(Paths.cache, base + '.pdf')
  file.create()
  let keepPdf = false
  try {
    await file.write(await pdf.save({ updateFieldAppearances: false }))
    if (!source.photo || !pdfImagesAvailable) {
      keepPdf = true
      return { uri: file.uri, name: file.name, mimeType: 'application/pdf', signed: true }
    }
    const image = await renderPdfPage(file.uri, 0)
    const output = new File(image.uri)
    try {
      output.rename(base + '.png')
      return { uri: output.uri, name: output.name, mimeType: 'image/png', signed: true }
    } catch (error) {
      removeTemporary(image.uri)
      throw error
    }
  } finally {
    if (!keepPdf) removeTemporary(file.uri)
  }
}
