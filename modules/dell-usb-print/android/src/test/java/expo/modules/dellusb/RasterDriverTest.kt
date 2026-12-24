package expo.modules.dellusb

import org.junit.Assert.*
import org.junit.Test

class RasterDriverTest {
  @Test fun choosesOnlyAdvertisedLanguages() {
    assertEquals("postscript", RasterDriver.language("MFG:Dell;CMD:PCL,POSTSCRIPT,PJL;"))
    assertEquals("pcl5", RasterDriver.language("COMMAND SET: PCL 5e, PJL;"))
    assertNull(RasterDriver.language("MFG:Dell;CMD:PCLXL,PCL6,SPL;"))
    assertNull(RasterDriver.language("MDL:PostScript marketing name;CMD:PDF;"))
    assertNull(RasterDriver.language(""))
  }
  @Test fun packsBlackAndWhiteWithCorrectBitOrder() {
    assertArrayEquals(byteArrayOf(0x80.toByte(), 0x80.toByte()), RasterDriver.row(intArrayOf(-16777216,-1,-1,-1,-1,-1,-1,-1,-16777216), 0))
    assertArrayEquals(byteArrayOf(0), RasterDriver.row(IntArray(8) { -1 }, 0))
    assertArrayEquals(byteArrayOf(0xff.toByte()), RasterDriver.row(IntArray(8) { -16777216 }, 0))
  }
  @Test fun postscriptInvertsBlackBitsAndPadsWhite() {
    assertEquals("7F\n", String(RasterDriver.encodedRow("postscript", byteArrayOf(0x80.toByte()))))
  }
  @Test fun pclDeclaresExactRowLength() {
    assertArrayEquals(byteArrayOf(27,42,98,50,87,0x80.toByte(),0), RasterDriver.encodedRow("pcl5", byteArrayOf(0x80.toByte(),0)))
  }
  @Test fun pageSizesAndJobBoundaries() {
    assertTrue(String(RasterDriver.pageStart("postscript", "A4", 1164, 1679, 2)).contains("/PageSize [595 842]"))
    assertTrue(String(RasterDriver.pageStart("postscript", "Letter", 1200, 1575, 1)).contains("/PageSize [612 792]"))
    assertTrue(String(RasterDriver.pageStart("pcl5", "A4", 1164, 1679, 1)).contains("\u001b&l26A"))
    assertTrue(String(RasterDriver.pageEnd("pcl5")).endsWith("\u000c"))
    assertTrue(String(RasterDriver.end("postscript")).endsWith("\u0004"))
  }
}
