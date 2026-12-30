package expo.modules.imageocr

import android.graphics.BitmapFactory
import android.net.Uri
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.devanagari.DevanagariTextRecognizerOptions
import com.google.mlkit.vision.text.japanese.JapaneseTextRecognizerOptions
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

class ImageOcrModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ImageOcr")

    AsyncFunction("recognize") Coroutine { uri: String, script: String ->
      withContext(Dispatchers.IO) {
        val source = Uri.parse(uri)
        require(source.scheme == "file")
        val file = File(requireNotNull(source.path)).canonicalFile
        val cache = requireNotNull(appContext.reactContext).cacheDir.canonicalFile
        require(file.path.startsWith(cache.path + File.separator))

        // The picker image is normalized and downsampled before reaching this module.
        val bitmap = requireNotNull(BitmapFactory.decodeFile(file.path)) { "Unreadable image" }
        try {
          val client = when (script) {
            "devanagari" -> TextRecognition.getClient(DevanagariTextRecognizerOptions.Builder().build())
            "japanese" -> TextRecognition.getClient(JapaneseTextRecognizerOptions.Builder().build())
            "latin" -> TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
            else -> error("Unsupported script")
          }
          try {
            Tasks.await(client.process(InputImage.fromBitmap(bitmap, 0))).text
          } finally {
            client.close()
          }
        } finally {
          bitmap.recycle()
        }
      }
    }
  }
}
