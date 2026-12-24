package expo.modules.dellusb

import java.util.Locale

/** Only select command sets actually advertised by the USB printer. PCL XL is not PCL 5. */
object RasterDriver {
  fun language(deviceId: String): String? {
    val commands = deviceId.split(';').mapNotNull {
      val pair = it.split(':', limit = 2)
      if (pair.size == 2 && pair[0].trim().uppercase(Locale.ROOT) in setOf("CMD", "COMMAND SET")) pair[1] else null
    }.flatMap { it.split(',') }.map { it.trim().uppercase(Locale.ROOT).replace(" ", "") }.toSet()
    return when {
      commands.any { it in setOf("POSTSCRIPT", "POSTSCRIPT2", "POSTSCRIPT3", "POSTSCRIPTLEVEL2", "POSTSCRIPTLEVEL3", "PS", "PS2", "PS3") } -> "postscript"
      commands.any { it in setOf("PCL", "PCL5", "PCL5E", "PCL5C") } -> "pcl5"
      else -> null
    }
  }

  // Ordered dithering preserves gray photos without a full second page-sized bitmap.
  private val bayer = intArrayOf(0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5)
  fun row(pixels: IntArray, y: Int): ByteArray {
    val packed = ByteArray((pixels.size + 7) / 8)
    pixels.forEachIndexed { x, argb ->
      val luminance = (((argb ushr 16) and 255) * 299 + ((argb ushr 8) and 255) * 587 + (argb and 255) * 114) / 1000
      if (luminance < bayer[(y % 4) * 4 + x % 4] * 16 + 8) {
        packed[x / 8] = (packed[x / 8].toInt() or (0x80 ushr (x % 8))).toByte()
      }
    }
    return packed
  }

  fun ascii(text: String) = text.toByteArray(Charsets.US_ASCII)
  fun start(language: String): ByteArray = ascii(if (language == "postscript") "%!PS-Adobe-3.0\n%%Creator: Dell Print\n" else "\u001bE")
  fun pageStart(language: String, paper: String, width: Int, height: Int, page: Int): ByteArray {
    val pw = if (paper == "Letter") 612 else 595
    val ph = if (paper == "Letter") 792 else 842
    return if (language == "postscript") {
      ascii("%%Page: $page $page\n<< /PageSize [$pw $ph] /NumCopies 1 /Duplex false >> setpagedevice\ngsave\n18 18 translate\n${pw - 36} ${ph - 36} scale\n/rowbuf ${(width + 7) / 8} string def\n$width $height 1 [$width 0 0 -$height 0 $height]\n{currentfile rowbuf readhexstring pop} image\n")
    } else {
      // 150 dpi, portrait, one copy, simplex, 1/4-inch margins, no compression.
      ascii("\u001bE\u001b&l${if (paper == "Letter") 2 else 26}A\u001b&l0O\u001b&l1X\u001b&l0S\u001b&l0E\u001b&u150D\u001b*p38X\u001b*p38Y\u001b*t150R\u001b*r${width}S\u001b*r${height}T\u001b*b0M\u001b*r1A")
    }
  }
  fun encodedRow(language: String, blackBits: ByteArray): ByteArray {
    if (language == "pcl5") return ascii("\u001b*b${blackBits.size}W") + blackBits
    // PostScript image uses 0=black and 1=white, the inverse of PCL raster bits.
    val digits = "0123456789ABCDEF"
    val hex = StringBuilder(blackBits.size * 2 + 1)
    for (b in blackBits) {
      val v = b.toInt().inv() and 255
      hex.append(digits[v ushr 4]).append(digits[v and 15])
    }
    return ascii(hex.append('\n').toString())
  }
  fun pageEnd(language: String) = ascii(if (language == "postscript") "grestore\nshowpage\n" else "\u001b*rB\u000c")
  fun end(language: String) = ascii(if (language == "postscript") "%%EOF\n\u0004" else "\u001bE")
}
