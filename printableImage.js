import { Asset } from 'expo-asset'
import { File } from 'expo-file-system'

const imageTypes = { jpg: 'jpeg', jpeg: 'jpeg', png: 'png', webp: 'webp' }

export async function printableHtml(item, caption = '') {
  let asset = Asset.fromModule(item.image)
  // An installed Android app may return a drawable name as an already
  // downloaded asset. Ask Expo to copy that resource to a readable file.
  if (asset.localUri && !asset.localUri.includes(':')) {
    asset = new Asset({ name: asset.name, type: asset.type, uri: asset.localUri })
  }
  await asset.downloadAsync()
  const type = imageTypes[asset.type]
  if (!type || !asset.localUri) throw new Error('Image unavailable')
  const data = await new File(asset.localUri).base64()
  const message = item.personalize ? caption.trim()
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') : ''
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { margin: 0 }
    body { margin: 0 }
    img { display: block; width: 100%; height: ${message ? 88 : 98}vh; object-fit: contain }
    p { margin: 1vh 5%; font: 2.6vh/1.2 sans-serif; text-align: center; overflow-wrap: anywhere }
  </style></head><body><img src="data:image/${type};base64,${data}">
  ${message ? '<p dir="auto">' + message + '</p>' : ''}</body></html>`
}
