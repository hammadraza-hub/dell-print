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
  const data = JSON.parse(await AsyncStorage.getItem(key) || '[]')
  if (!Array.isArray(data)) throw new Error('History could not be read.')
  return data.filter(item => item && typeof item.title === 'string' && typeof item.id === 'string')
}
function update(change) {
  const task = queue.catch(() => {}).then(async () => {
    const next = change(await readStored())
    await AsyncStorage.setItem(key, JSON.stringify(next))
    listeners.forEach(listener => listener(next))
  })
  queue = task
  return task
}
export const clearHistory = () => update(() => [])

export async function printAsync(options, title, forceSystem = false) {
  const result = await printWithDestination(options, forceSystem)
  // Android reports that the dialog opened, not that a physical print completed.
  const name = title || (options.uri ? options.uri.split('/').pop() : 'Print document')
  await recordPrint(name, result.transport)
}

export async function recordPrint(title, transport) {
  const item = { id: Date.now() + '-' + Math.random().toString(36).slice(2), title, created: Date.now(), transport }
  try { await update(items => [item, ...items].slice(0, 200)) }
  catch { /* A history storage failure must not turn a completed print request into an error. */ }
}
