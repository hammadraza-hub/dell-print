package expo.modules.dellusb

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.pdf.PdfRenderer
import android.hardware.usb.*
import android.net.Uri
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.functions.Coroutine
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeout
import java.io.File
import java.io.BufferedOutputStream
import java.io.OutputStream
import java.util.UUID
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.min

class DellUsbPrintModule : Module() {
  private val printing = AtomicBoolean(false)
  private val cancelled = AtomicBoolean(false)
  private val context: Context get() = requireNotNull(appContext.reactContext) { "App context unavailable" }
  private val manager: UsbManager get() = context.getSystemService(Context.USB_SERVICE) as UsbManager

  override fun definition() = ModuleDefinition {
    Name("DellUsbPrint")
    Events("onProgress")
    AsyncFunction("list") Coroutine { -> withContext(Dispatchers.IO) {
      manager.deviceList.values.filter { printerInterface(it) != null }.map { device ->
        mapOf("name" to device.deviceName, "vendorId" to device.vendorId, "productId" to device.productId,
          "label" to (device.productName ?: "USB printer"), "permission" to manager.hasPermission(device))
      }
    } }
    AsyncFunction("requestPermission") Coroutine { name: String ->
      requestAccess(findDevice(name))
    }
    AsyncFunction("probe") Coroutine { name: String -> withContext(Dispatchers.IO) {
      check(!printing.get()) { "Wait for the current USB print job." }
      withPrinter(name) { _, connection, intf, _ ->
        val id = readDeviceId(connection, intf)
        mapOf("deviceId" to id, "language" to RasterDriver.language(id))
      }
    } }
    AsyncFunction("printPdf") Coroutine { name: String, vendorId: Int, productId: Int, uri: String, paper: String ->
      withContext(Dispatchers.IO) { printPdf(name, vendorId, productId, uri, paper) }
    }
    Function("cancel") { cancelled.set(true) }
    OnDestroy { cancelled.set(true) }
  }

  private fun findDevice(name: String): UsbDevice = manager.deviceList[name]
    ?: error("Printer disconnected. Reconnect the USB cable and select the printer again.")

  private fun printerInterface(device: UsbDevice): UsbInterface? = (0 until device.interfaceCount)
    .map { device.getInterface(it) }
    .filter { it.interfaceClass == UsbConstants.USB_CLASS_PRINTER && it.interfaceSubclass == 1 && it.interfaceProtocol in 1..2 }
    .sortedBy { it.alternateSetting }
    .firstOrNull { i -> (0 until i.endpointCount).any { n ->
      i.getEndpoint(n).type == UsbConstants.USB_ENDPOINT_XFER_BULK && i.getEndpoint(n).direction == UsbConstants.USB_DIR_OUT
    } }

  private suspend fun requestAccess(device: UsbDevice): Boolean {
    if (manager.hasPermission(device)) return true
    val ctx = context
    val action = "${ctx.packageName}.USB_PERMISSION.${UUID.randomUUID()}"
    val result = CompletableDeferred<Boolean>()
    val receiver = object : BroadcastReceiver() {
      override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == action) result.complete(manager.hasPermission(device))
      }
    }
    if (Build.VERSION.SDK_INT >= 33) ctx.registerReceiver(receiver, IntentFilter(action), Context.RECEIVER_NOT_EXPORTED)
    else @Suppress("DEPRECATION") ctx.registerReceiver(receiver, IntentFilter(action))
    val pending = PendingIntent.getBroadcast(ctx, 0, Intent(action).setPackage(ctx.packageName), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    return try {
      manager.requestPermission(device, pending)
      withTimeout(60000) { result.await() }
    } finally { ctx.unregisterReceiver(receiver); pending.cancel() }
  }

  private fun <T> withPrinter(name: String, block: (UsbDevice, UsbDeviceConnection, UsbInterface, UsbEndpoint) -> T): T {
    val device = findDevice(name)
    check(manager.hasPermission(device)) { "USB permission is required. Select the printer and allow access." }
    val intf = printerInterface(device) ?: error("This USB printer interface is not supported (requires USB printer class protocol 1 or 2).")
    val endpoint = (0 until intf.endpointCount).map { intf.getEndpoint(it) }
      .first { it.type == UsbConstants.USB_ENDPOINT_XFER_BULK && it.direction == UsbConstants.USB_DIR_OUT }
    val connection = manager.openDevice(device) ?: error("Could not open USB printer.")
    try {
      check(connection.claimInterface(intf, true)) { "USB printer is busy in another app." }
      if (intf.alternateSetting != 0) check(connection.setInterface(intf)) { "Could not select USB printer interface." }
      return block(device, connection, intf, endpoint)
    } finally { connection.releaseInterface(intf); connection.close() }
  }

  private fun readDeviceId(connection: UsbDeviceConnection, intf: UsbInterface): String {
    val bytes = ByteArray(4096)
    // USB Printer Class 1.1: configuration index 0; interface in high byte, alternate in low byte.
    val count = connection.controlTransfer(0xA1, 0, 0, (intf.id shl 8) or intf.alternateSetting, bytes, bytes.size, 3000)
    check(count > 2) { "Printer did not report its supported languages. Automatic USB printing is unavailable." }
    val length = ((bytes[0].toInt() and 255) shl 8) or (bytes[1].toInt() and 255)
    check(length in 3..count) { "Printer returned an incomplete device ID. Cannot select a driver." }
    return String(bytes, 2, length - 2, Charsets.US_ASCII).trim('\u0000')
  }

  private fun printPdf(name: String, vendorId: Int, productId: Int, uri: String, paper: String): Map<String, Any> {
    check(printing.compareAndSet(false, true)) { "A USB print job is already running." }
    cancelled.set(false)
    try {
      require(paper in setOf("A4", "Letter")) { "Choose A4 or Letter paper." }
      val parsed = Uri.parse(uri)
      require(parsed.scheme == "file") { "Choose a local PDF copied into the app first." }
      val file = File(requireNotNull(parsed.path)).canonicalFile
      val cache = context.cacheDir.canonicalFile
      val files = context.filesDir.canonicalFile
      require(file.path.startsWith(cache.path + File.separator) || file.path.startsWith(files.path + File.separator)) { "PDF must be in app storage." }
      require(file.length() in 1..(50L * 1024 * 1024)) { "Choose a PDF smaller than 50 MB." }
      context.contentResolver.openFileDescriptor(Uri.fromFile(file), "r").use { descriptor ->
        PdfRenderer(requireNotNull(descriptor)).use { renderer ->
          require(renderer.pageCount in 1..100) { "USB jobs support 1 to 100 pages." }
          return withPrinter(name) { device, connection, intf, endpoint ->
            check(device.vendorId == vendorId && device.productId == productId) { "The connected device changed. Select the printer again." }
            val language = RasterDriver.language(readDeviceId(connection, intf))
              ?: error("Printer does not advertise supported PCL 5 or PostScript. A model-specific driver is required.")
            var bytesSent = 0L
            val transport = object : OutputStream() {
              override fun write(b: Int) { write(byteArrayOf(b.toByte()), 0, 1) }
              override fun write(bytes: ByteArray, off: Int, len: Int) {
                UsbTransfer.writeFully(bytes, off, len, {
                  check(!cancelled.get()) { "USB job cancelled. Pages already sent may still print. Cancel the job on the printer if it stays busy." }
                  check(manager.deviceList.containsKey(name)) { "USB printer disconnected; some pages may have been sent. Check the printer before retrying." }
                }, { buffer, offset, count -> connection.bulkTransfer(endpoint, buffer, offset, count, 5000) }, { bytesSent += it })
              }
            }
            val out = BufferedOutputStream(transport, 16384)
            // Never flush a partially prepared buffer after an error or cancellation.
            out.write(RasterDriver.start(language))
            val pw = if (paper == "Letter") 612 else 595
            val ph = if (paper == "Letter") 792 else 842
            val width = ((pw - 36) * 150.0 / 72).toInt()
            val height = ((ph - 36) * 150.0 / 72).toInt()
            for (index in 0 until renderer.pageCount) {
              check(!cancelled.get()) { "USB job cancelled. Pages already sent may still print." }
              renderer.openPage(index).use { page ->
                val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
                try {
                  bitmap.eraseColor(Color.WHITE)
                  val scale = min(width.toFloat() / page.width, height.toFloat() / page.height)
                  val matrix = Matrix().apply {
                    setScale(scale, scale)
                    postTranslate((width - page.width * scale) / 2, (height - page.height * scale) / 2)
                  }
                  page.render(bitmap, null, matrix, PdfRenderer.Page.RENDER_MODE_FOR_PRINT)
                  out.write(RasterDriver.pageStart(language, paper, width, height, index + 1))
                  val pixels = IntArray(width)
                  for (y in 0 until height) {
                    check(!cancelled.get()) { "USB job cancelled. Pages already sent may still print." }
                    bitmap.getPixels(pixels, 0, width, 0, y, width, 1)
                    out.write(RasterDriver.encodedRow(language, RasterDriver.row(pixels, y)))
                  }
                  out.write(RasterDriver.pageEnd(language)); out.flush()
                } finally { bitmap.recycle() }
              }
              sendEvent("onProgress", mapOf("page" to index + 1, "total" to renderer.pageCount))
            }
            out.write(RasterDriver.end(language)); out.flush()
            mapOf("pages" to renderer.pageCount, "bytesSent" to bytesSent.toDouble(), "language" to language)
          }
        }
      }
    } finally { printing.set(false) }
  }
}
