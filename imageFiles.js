import { File } from 'expo-file-system'

export function removeTemporary(uri) {
  try { new File(uri).delete() } catch { /* The cache may already be clear. */ }
}

export async function preparePhoto(asset) {
  const { ImageManipulator, SaveFormat } = require('expo-image-manipulator')
  const context = ImageManipulator.manipulate(asset.uri, { maxWidth: 2400, maxHeight: 2400 })
  let image
  try {
    image = await context.renderAsync()
    const copy = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.95 })
    return { uri: copy.uri, name: asset.fileName || 'Photo', count: 1, photo: true }
  } finally {
    image?.release()
    context.release()
  }
}
