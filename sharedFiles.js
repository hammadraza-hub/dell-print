import { useEffect } from 'react'
import { Alert, AppState } from 'react-native'
import { File } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { cachedDocument, supportedType } from './cloudDocuments'
import { removeTemporary } from './imageFiles'

export async function copySharedFiles(payloads) {
  const items = []
  for (const payload of payloads) {
    const { contentUri, originalName, contentSize } = payload
    const type = supportedType(payload.contentMimeType || payload.mimeType, originalName || '')
    if (!type || !contentUri?.startsWith('file:/') || contentSize > 50 * 1024 * 1024) continue
    const file = cachedDocument(type)
    try {
      const source = new File(contentUri.replace(/^file:\/+(?=[^/])/, 'file:///'))
      if (!source.size || source.size > 50 * 1024 * 1024) continue
      await source.copy(file)
      items.push({ uri: file.uri, name: originalName || file.name, mimeType: type })
    } catch { removeTemporary(file.uri) }
  }
  return items
}

export function useSharedFiles(onFiles) {
  useEffect(() => {
    let importing = false, closed = false
    async function receive() {
      if (importing || closed) return
      try {
        if (!Sharing.getSharedPayloads().length) return
      } catch { return } // iOS builds without the share extension have no app group.
      importing = true
      try {
        const payloads = await Sharing.getResolvedSharedPayloadsAsync()
        if (closed) return
        // Some senders include a text caption alongside the stream.
        const files = payloads.filter(item => item.mimeType !== 'text/plain')
        const items = await copySharedFiles(files)
        if (closed) return
        Sharing.clearSharedPayloads()
        if (items.length) onFiles(items)
        if (items.length < files.length || !items.length) {
          Alert.alert('Shared files', 'Some items could not be opened. Share PDF, JPEG or PNG files up to 50 MB each.')
        }
      } catch {
        if (!closed) Alert.alert('Shared files', 'Could not import the attachment. Try sharing the file again.')
      } finally {
        importing = false
      }
    }
    receive()
    const listener = AppState.addEventListener('change', state => { if (state === 'active') receive() })
    return () => { closed = true; listener.remove() }
  }, [onFiles])
}
