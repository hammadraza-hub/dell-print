import { Platform } from 'react-native'
import { requireOptionalNativeModule } from 'expo'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as NativePrint from 'expo-print'
import { File } from 'expo-file-system'

const native = Platform.OS === 'android' ? requireOptionalNativeModule('DellUsbPrint') : null
const key = 'dellPrint.usbDestination.v1'
let sending = false
let cancelled = false
export const usbAvailable = Boolean(native)
export const usbUnavailableReason = Platform.OS !== 'android'
  ? 'USB cable printing is available on Android only.'
  : 'USB printing needs an Android app build containing the USB module. It is not available in Expo Go or an older build.'
function module() {
  if (!native) throw new Error(usbUnavailableReason)
  return native
}
export const listUsbPrinters = () => module().list()
export async function connectUsbPrinter(device, paper = 'A4') {
  if (sending) throw new Error('Wait for the USB print job to finish before changing printers.')
  if (!await module().requestPermission(device.name)) throw new Error('USB access was denied. Allow access to use this printer.')
  const capabilities = await module().probe(device.name)
  if (!capabilities.language) throw new Error('This printer does not report supported PCL 5 or PostScript. It needs a model-specific driver.')
  const selection = { ...device, language: capabilities.language, paper }
  await AsyncStorage.setItem(key, JSON.stringify(selection))
  return selection
}
export async function usbDestination() {
  const stored = await AsyncStorage.getItem(key)
  if (!stored) return null
  const value = JSON.parse(stored)
  if (!value || typeof value.name !== 'string' || !Number.isInteger(value.vendorId) || !Number.isInteger(value.productId) || !['A4', 'Letter'].includes(value.paper)) {
    throw new Error('Saved USB printer settings are invalid. Select a printer again or switch to system printing.')
  }
  return value
}
export const useSystemPrinting = async () => {
  if (sending) throw new Error('Wait for the USB print job to stop before changing destinations.')
  await AsyncStorage.removeItem(key)
}
export function cancelUsbPrint() { cancelled = true; native?.cancel() }
export function onUsbProgress(listener) {
  const subscription = native?.addListener('onProgress', listener)
  return () => subscription?.remove()
}
export async function printWithDestination(options, forceSystem = false) {
  const target = Platform.OS === 'android' && !forceSystem ? await usbDestination() : null
  if (!target) {
    await NativePrint.printAsync(options)
    return { transport: 'system' }
  }
  if (sending) throw new Error('A USB print job is already running.')
  const driver = module()
  sending = true
  cancelled = false
  let temporaryUri
  try {
    // Re-authorize after reconnect; never silently route a USB job to another destination.
    const devices = await driver.list()
    const found = devices.find(d => d.name === target.name && d.vendorId === target.vendorId && d.productId === target.productId)
    if (!found) throw new Error('USB printer disconnected. Reconnect it and select it in Printer setup.')
    if (!await driver.requestPermission(target.name)) throw new Error('USB printer permission was denied.')
    let uri = options.uri
    if (options.html) {
      const pdf = await NativePrint.printToFileAsync({ html: options.html })
      temporaryUri = pdf.uri
      uri = pdf.uri
    }
    if (!uri) throw new Error('Choose a PDF or a document to print.')
    if (cancelled) throw new Error('USB job cancelled before transfer.')
    const result = await driver.printPdf(target.name, target.vendorId, target.productId, uri, target.paper)
    return { transport: 'usb', ...result }
  } finally {
    sending = false
    if (temporaryUri) { try { new File(temporaryUri).delete() } catch {} }
  }
}
