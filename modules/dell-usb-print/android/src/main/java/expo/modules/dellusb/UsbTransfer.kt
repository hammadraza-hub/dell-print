package expo.modules.dellusb

object UsbTransfer {
  fun writeFully(bytes: ByteArray, offset: Int, length: Int, checkActive: () -> Unit,
    send: (ByteArray, Int, Int) -> Int, sent: (Int) -> Unit) {
    var done = 0
    while (done < length) {
      checkActive()
      val count = minOf(16384, length - done)
      val actual = send(bytes, offset + done, count)
      // A timeout may have partially reached the printer. Never replay that chunk.
      check(actual in 1..count) { "USB transfer stopped; some data may have been sent. Check or cancel the job on the printer before retrying." }
      done += actual
      sent(actual)
    }
  }
}
