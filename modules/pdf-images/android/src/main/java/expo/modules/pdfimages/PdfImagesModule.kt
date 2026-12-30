package expo.modules.pdfimages

import android.net.Uri
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.util.UUID

class PdfImagesModule : Module() {
  private val cache get() = requireNotNull(appContext.reactContext).cacheDir

  override fun definition() = ModuleDefinition {
    Name("PdfImages")

    AsyncFunction("passwordCopy") { uri: String, password: String, lock: Boolean ->
      PDFBoxResourceLoader.init(requireNotNull(appContext.reactContext).applicationContext)
      val input = PdfPages.cachedFile(cache, uri)
      val prefix = if (lock) "Locked-" else "Unlocked-"
      val output = File(cache, prefix + UUID.randomUUID() + ".pdf")
      PdfPasswords.writeCopy(input, output, password, lock) ?: Uri.fromFile(output).toString()
    }

    AsyncFunction("pageCount") { uri: String ->
      PdfPages.pageCount(cache, uri)
    }

    AsyncFunction("renderPage") { uri: String, index: Int, name: String ->
      PdfPages.renderPage(cache, uri, index, name)
    }
  }
}
