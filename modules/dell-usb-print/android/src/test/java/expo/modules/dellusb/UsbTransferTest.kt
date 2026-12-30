package expo.modules.dellusb

import org.junit.Assert.*
import org.junit.Test
import java.io.ByteArrayOutputStream

class UsbTransferTest {
  @Test fun partialWritesPreserveBytesAndOffset() {
    val bytes = ByteArray(40000) { (it % 251).toByte() }
    val out = ByteArrayOutputStream()
    var total = 0
    UsbTransfer.writeFully(bytes, 7, 35000, {}, { data, offset, count ->
      assertTrue(count <= 16384)
      val written = minOf(count, 701)
      out.write(data, offset, written)
      written
    }, { total += it })
    assertEquals(35000, total)
    assertArrayEquals(bytes.copyOfRange(7,35007), out.toByteArray())
  }
  @Test fun timeoutIsNotRetried() {
    var calls = 0
    try {
      UsbTransfer.writeFully(ByteArray(50), 0, 50, {}, { _, _, _ -> calls++; -1 }, {})
      fail("Expected failure")
    } catch (_: IllegalStateException) { assertEquals(1, calls) }
  }
  @Test fun cancellationStopsBeforeNextChunk() {
    var calls = 0
    try {
      UsbTransfer.writeFully(ByteArray(40000), 0, 40000, { check(calls == 0) }, { _, _, count -> calls++; count }, {})
      fail("Expected cancellation")
    } catch (_: IllegalStateException) { assertEquals(1, calls) }
  }
}
