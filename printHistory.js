import AsyncStorage from '@react-native-async-storage/async-storage'
import { printWithDestination } from './usbPrinting'

const key = 'dellPrint.history.v1'
let queue = Promise.resolve()
const listeners = new Set()
export const subscribeHistory = listener => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export async function readHistory() {
  await queue.catch(() => {})
  return readStored()
}
async function readStored() {
  // Let storage errors propagate so a failed read never overwrites valid history.
  const raw = await AsyncStorage.getItem(key)
  if (!raw) return []
  let data
  try { data = JSON.parse(raw) } catch { return [] }
  if (!Array.isArray(data)) return []
  return data.filter(item => item && typeof item.title === 'string' && typeof item.id === 'string')
}
function enqueueWrite(getNext) {
  const task = queue.catch(() => {}).then(async () => {
    const next = await getNext()
    await AsyncStorage.setItem(key, JSON.stringify(next))
    listeners.forEach(listener => listener(next))
  })
  queue = task
  return task
}
export const clearHistory = () => enqueueWrite(() => [])

export async function printAsync(options, title, forceSystem = false) {
  const result = await printWithDestination(options, forceSystem)
  // Android reports that the dialog opened, not that a physical print completed.
  const name = title || (options.uri ? options.uri.split('/').pop() : { key: 'document' })
  await recordPrint(name, result.transport)
}

export async function recordPrint(title, transport) {
  const label = typeof title === 'string' ? { title } : { title: title.key, titleKey: title.key }
  const item = { id: Date.now() + '-' + Math.random().toString(36).slice(2), ...label, created: Date.now(), transport }
  try { await enqueueWrite(async () => [item, ...await readStored()].slice(0, 200)) }
  catch { /* A history storage failure must not turn a completed print request into an error. */ }
}
