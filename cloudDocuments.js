import { Platform, TurboModuleRegistry } from 'react-native'
import { File, Paths } from 'expo-file-system'
import { removeTemporary } from './imageFiles'

const gmail = 'https://gmail.googleapis.com/gmail/v1/users/me/messages'
const drive = 'https://www.googleapis.com/drive/v3/files'
const pdf = 'application/pdf'
const extensions = { [pdf]: 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' }
const googleDocs = ['document', 'spreadsheet', 'presentation', 'drawing'].map(t => 'application/vnd.google-apps.' + t)
const scopes = { email: 'gmail.readonly', drive: 'drive.readonly' }
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
const maxSize = 50 * 1024 * 1024
const encode = encodeURIComponent

export function supportedType(type, name = '') {
  if (Object.prototype.hasOwnProperty.call(extensions, type)) return type
  if (type && type !== 'application/octet-stream') return null
  if (/\.pdf$/i.test(name)) return pdf
  if (/\.jpe?g$/i.test(name)) return 'image/jpeg'
  if (/\.png$/i.test(name)) return 'image/png'
  return null
}

export function cachedDocument(type) {
  return new File(Paths.cache, 'Import-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + extensions[type])
}

export async function connectGoogle(service) {
  if (!TurboModuleRegistry.get('RNGoogleSignin')) throw new Error('Google sign-in needs the latest native app build.')
  if (Platform.OS === 'ios' && !iosClientId) throw new Error('Google sign-in is not configured in this iOS build. Use Share or Choose file.')
  const { GoogleSignin } = require('@react-native-google-signin/google-signin')
  const scope = 'https://www.googleapis.com/auth/' + scopes[service]
  GoogleSignin.configure({ scopes: [scope], ...(iosClientId ? { iosClientId } : {}) })
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
    let response = await GoogleSignin.signIn()
    if (response.type !== 'success') return
    if (!response.data.scopes.includes(scope)) response = await GoogleSignin.addScopes({ scopes: [scope] })
    if (response?.type !== 'success') return
    if (!response.data.scopes.includes(scope)) throw new Error('Permission required')
    return {
      email: response.data.user.email,
      signOut: () => GoogleSignin.signOut(),
      headers: async () => {
        const { accessToken } = await GoogleSignin.getTokens()
        return { Authorization: 'Bearer ' + accessToken }
      },
    }
  } catch (error) {
    if (error.code === 'SIGN_IN_CANCELLED') return
    if (String(error.code) === '10' || /DEVELOPER_ERROR/.test(error.message)) {
      throw new Error('Google sign-in needs the app signing certificate registered in Google Cloud. You can also use Share or Choose file.')
    }
    throw new Error('Could not connect. Check your connection and allow read access for this tool.')
  }
}

async function readJson(url, headers) {
  const response = await fetch(url, { headers })
  if (response.status === 401) throw new Error('Sign out and connect again to refresh access.')
  if (response.status === 403) throw new Error('Access denied. Check the Google API setup and read permission.')
  if (!response.ok) throw new Error('Could not open this Google item. Try again.')
  return response.json()
}

function attachments(message, part, items) {
  const type = supportedType(part.mimeType, part.filename)
  if (part.filename && type && (part.body?.attachmentId || part.body?.data)) {
    items.push({ id: message + '-' + part.partId, name: part.filename, mimeType: type,
      message, attachment: part.body.attachmentId, data: part.body.data, size: part.body.size })
  }
  for (const child of part.parts || []) attachments(message, child, items)
}

export async function listAttachments(account, id) {
  const message = await readJson(gmail + '/' + encode(id) + '?format=full&fields=payload', await account.headers())
  const items = []
  attachments(id, message.payload, items)
  return items
}

export async function listCloud(service, account, search, pageToken) {
  const headers = await account.headers()
  const page = pageToken ? '&pageToken=' + encode(pageToken) : ''
  if (service === 'email') {
    const q = 'has:attachment {filename:pdf filename:jpg filename:jpeg filename:png} ' + search
    const data = await readJson(gmail + '?maxResults=8&q=' + encode(q) + page, headers)
    const items = await Promise.all((data.messages || []).map(async ({ id }) => {
      const metadata = await readJson(gmail + '/' + encode(id) +
        '?format=metadata&metadataHeaders=Subject&metadataHeaders=From&fields=payload(headers)', headers)
      const header = key => metadata.payload?.headers?.find(h => h.name.toLowerCase() === key)?.value
      return { id, name: header('subject') || 'No subject', detail: header('from'), isMail: true }
    }))
    return { items, next: data.nextPageToken }
  }
  const types = [...Object.keys(extensions), ...googleDocs].map(type => "mimeType='" + type + "'").join(' or ')
  let query = 'trashed=false and (' + types + ')'
  if (search) query += " and name contains '" + search.replace(/[\\']/g, c => '\\' + c) + "'"
  const data = await readJson(drive + '?pageSize=20&orderBy=modifiedTime%20desc&fields=nextPageToken,files(id,name,mimeType,size)&q=' + encode(query) + page, headers)
  return { items: data.files || [], next: data.nextPageToken }
}

export async function importCloud(account, item) {
  if (Number(item.size) > maxSize) throw new Error('Choose a file up to 50 MB.')
  const headers = await account.headers()
  const convert = googleDocs.includes(item.mimeType)
  const mimeType = convert ? pdf : item.mimeType
  const name = convert ? item.name + '.pdf' : item.name
  const file = cachedDocument(mimeType)
  try {
    if (item.message) {
      const body = item.data || (await readJson(gmail + '/' + encode(item.message) + '/attachments/' + encode(item.attachment), headers)).data
      const base64 = body.replace(/-/g, '+').replace(/_/g, '/')
      file.create()
      await file.write(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='), { encoding: 'base64' })
    } else {
      const suffix = convert ? '/export?mimeType=application%2Fpdf' : '?alt=media'
      await File.downloadFileAsync(drive + '/' + encode(item.id) + suffix, file, { headers })
    }
    if (!file.size || file.size > maxSize) throw new Error('Invalid size')
    return { name, uri: file.uri, mimeType }
  } catch {
    removeTemporary(file.uri)
    throw new Error('Could not download the file. Check its size, connection and download permissions.')
  }
}
