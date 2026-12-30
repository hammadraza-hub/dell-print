import { PDFDocument } from 'pdf-lib'

// Keep the picker order, with one photo centered on each portrait or landscape page.
export async function photosToPdf(photos) {
  const pdf = await PDFDocument.create()
  for (const { base64 } of photos) {
    if (!base64) throw new Error('Choose a JPEG or PNG photo.')
    const image = base64.startsWith('iVBOR') ? await pdf.embedPng(base64) : await pdf.embedJpg(base64)
    const [width, height] = image.width > image.height ? [842, 595] : [595, 842]
    const fit = image.scaleToFit(width - 44, height - 44)
    pdf.addPage([width, height]).drawImage(image, {
      x: (width - fit.width) / 2, y: (height - fit.height) / 2, ...fit,
    })
  }
  return pdf.save()
}

// Convert localized page numbers without changing document text or filenames.
function pageInput(text) {
  return text.replace(/[٠-٩۰-۹०-९০-৯௦-௯౦-౯๐-๙０-９]/g, digit => {
    const code = digit.charCodeAt(0)
    const zero = [0x660, 0x6f0, 0x966, 0x9e6, 0xbe6, 0xc66, 0xe50, 0xff10].find(base => code >= base && code < base + 10)
    return String(code - zero)
  }).replace(/[،，、]/g, ',').replace(/[－–]/g, '-')
}

export function pageIndexes(text, total) {
  const result = new Set()
  for (const part of pageInput(text).split(',')) {
    const range = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/)
    if (!range) throw new Error('Enter page numbers separated by commas, or a range like 2-4.')
    const start = Number(range[1])
    const end = Number(range[2] ?? start)
    if (start < 1 || start > end || end > total) throw new Error('Select pages within this document.')
    for (let page = start; page <= end; page++) result.add(page - 1)
  }
  return Array.from(result)
}

async function copyPages(sources) {
  const output = await PDFDocument.create()
  for (const { pdf, pages } of sources) {
    const copies = await output.copyPages(pdf, pages)
    for (const page of copies) output.addPage(page)
  }
  return output.save()
}

export async function loadPdf(bytes) {
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false })
  } catch {
    throw new Error('Choose a readable PDF without password protection.')
  }
}

export async function preparePages(action, documents, text) {
  if (!documents.length) throw new Error('Choose a PDF first.')
  if (action === 'merge') {
    if (documents.length < 2) throw new Error('Select at least two PDFs to merge.')
    return [await copyPages(documents.map(pdf => ({ pdf, pages: pdf.getPageIndices() })))]
  }
  const pdf = documents[0]
  const all = pdf.getPageIndices()
  const make = pages => copyPages([{ pdf, pages }])
  if (action === 'split') {
    const at = Number(pageInput(text))
    if (!Number.isInteger(at) || at < 1 || at >= all.length) {
      throw new Error('Enter a page number before the last page.')
    }
    return [await make(all.slice(0, at)), await make(all.slice(at))]
  }
  const selected = pageIndexes(text, all.length)
  if (action === 'layout') return [await make(selected)]
  if (action !== 'delete') throw new Error('Unknown PDF action.')
  const removed = new Set(selected)
  const remaining = all.filter(index => !removed.has(index))
  if (!remaining.length) throw new Error('Keep at least one page in the PDF.')
  return [await make(remaining)]
}
