import ExpoModulesCore
import UIKit
import WebKit

public final class WebPrintModule: Module {
  private func webView(_ view: UIView) -> WKWebView? {
    if let page = view as? WKWebView { return page }
    for child in view.subviews {
      if let page = webView(child) { return page }
    }
    return nil
  }

  public func definition() -> ModuleDefinition {
    Name("WebPrint")
    AsyncFunction("printPage") { (tag: Int, promise: Promise) in
      guard let root = self.appContext?.findView(withTag: tag, ofType: UIView.self),
            let page = self.webView(root), UIPrintInteractionController.isPrintingAvailable else {
        promise.reject("PRINT_UNAVAILABLE", "Unable to print this page.")
        return
      }
      let controller = UIPrintInteractionController.shared
      controller.printFormatter = page.viewPrintFormatter()
      let finish = { (_: UIPrintInteractionController, completed: Bool, error: Error?) in
        if let error = error { promise.reject(error) } else { promise.resolve(completed) }
      }
      let opened = UIDevice.current.userInterfaceIdiom == .pad
        ? controller.present(from: root.bounds, in: root, animated: true, completionHandler: finish)
        : controller.present(animated: true, completionHandler: finish)
      if !opened { promise.reject("PRINT_UNAVAILABLE", "Could not open printing.") }
    }.runOnQueue(.main)
  }
}
