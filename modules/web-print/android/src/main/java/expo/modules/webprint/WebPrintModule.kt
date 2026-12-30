package expo.modules.webprint

import android.content.Context
import android.print.PrintManager
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class WebPrintModule : Module() {
  private fun webView(view: View?): WebView? {
    if (view is WebView) return view
    if (view is ViewGroup) {
      for (i in 0 until view.childCount) {
        webView(view.getChildAt(i))?.let { return it }
      }
    }
    return null
  }

  override fun definition() = ModuleDefinition {
    Name("WebPrint")
    AsyncFunction("printPage") { root: View ->
      val page = requireNotNull(webView(root)) { "Open a page first." }
      val activity = requireNotNull(appContext.currentActivity)
      val printer = activity.getSystemService(Context.PRINT_SERVICE) as PrintManager
      val title = page.title?.takeIf { it.isNotBlank() }?.take(100) ?: "Web page"
      printer.print(title, page.createPrintDocumentAdapter(title), null)
      true
    }.runOnQueue(Queues.MAIN)
  }
}
