import {
  degrees, LineCapStyle, LineJoinStyle, PDFDocument, popGraphicsState,
  pushGraphicsState, rgb, setLineJoin,
} from 'pdf-lib'

export const penWidth = 3
export const clamp = (value, low, high) => Math.min(high, Math.max(low, value))

export function strokePath(points, offsetX = 0, offsetY = 0) {
  const line = points.map(({ x, y }) => (x + offsetX) + ' ' + (y + offsetY)).join('L')
  // A tiny line with a round cap also preserves individual dots.
  return 'M' + line + (points.length === 1 ? 'l0.1 0' : '')
}

// Keep the same cropped, top-left coordinate system in the pad, preview and PDF.
export function makeSignature(strokes) {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  for (const stroke of strokes) {
    for (const { x, y } of stroke) {
      left = Math.min(left, x)
      top = Math.min(top, y)
      right = Math.max(right, x)
      bottom = Math.max(bottom, y)
    }
  }
  if (Math.max(right - left, bottom - top) < 5) return null
  const paths = strokes.map(stroke => strokePath(stroke, penWidth - left, penWidth - top))
  return { path: paths.join(''), width: right - left + 2 * penWidth, height: bottom - top + 2 * penWidth }
}

export function signatureBox(ink, placement, width, height) {
  const scale = Math.min(width * placement.size / ink.width, height * 0.8 / ink.height)
  const w = ink.width * scale, h = ink.height * scale
  return {
    x: clamp(width * placement.x - w / 2, 0, width - w),
    y: clamp(height * placement.y - h / 2, 0, height - h),
    width: w, height: h, scale,
  }
}

export async function photoDocument(jpeg) {
  const pdf = await PDFDocument.create()
  const image = await pdf.embedJpg(jpeg)
  // The native renderer uses two pixels per point.
  const width = Math.max(1, Math.round(image.width / 2))
  const height = Math.max(1, Math.round(image.height / 2))
  pdf.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height })
  return pdf
}

export function stampPage(page, ink, placement) {
  if (!ink) throw new Error('Draw your signature first.')
  const { x, y, width, height } = page.getCropBox()
  const angle = (page.getRotation().angle % 360 + 360) % 360
  const sideways = angle === 90 || angle === 270
  const box = signatureBox(ink, placement, sideways ? height : width, sideways ? width : height)
  // PDF user space starts at the bottom left, before the viewer applies /Rotate.
  const origins = {
    0: [x + box.x, y + height - box.y],
    90: [x + box.y, y + box.x],
    180: [x + width - box.x, y + box.y],
    270: [x + width - box.y, y + height - box.x],
  }
  const [startX, startY] = origins[angle]
  page.pushOperators(pushGraphicsState(), setLineJoin(LineJoinStyle.Round))
  page.drawSvgPath(ink.path, {
    x: startX, y: startY, scale: box.scale, rotate: degrees(angle),
    borderWidth: penWidth, borderColor: rgb(0.06, 0.15, 0.35), borderLineCap: LineCapStyle.Round,
  })
  page.pushOperators(popGraphicsState())
}
