import ExpoModulesCore
import PDFKit
import UIKit

public final class PdfImagesModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PdfImages")

    AsyncFunction("passwordCopy") { (uri: String, password: String, lock: Bool) -> String in
      guard let cache = self.appContext?.config.cacheDirectory,
            let source = URL(string: uri), source.isFileURL,
            source.resolvingSymlinksInPath().path.hasPrefix(cache.resolvingSymlinksInPath().path + "/"),
            let pdf = PDFDocument(url: source) else { return "invalidPdf" }
      guard !password.isEmpty else { return "invalidPassword" }
      var options: [PDFDocumentWriteOption: Any] = [:]
      if lock {
        guard !pdf.isEncrypted else { return "alreadyLocked" }
        guard password.canBeConverted(to: .ascii), password.utf8.count <= 32 else { return "invalidPassword" }
        options[.ownerPasswordOption] = password
        options[.userPasswordOption] = password
      } else {
        guard pdf.isEncrypted else { return "alreadyOpen" }
        guard pdf.isLocked else { return "alreadyOpen" }
        guard pdf.unlock(withPassword: password), !pdf.isLocked else { return "wrongPassword" }
        guard pdf.permissionsStatus == .owner ||
              (pdf.allowsDocumentChanges && pdf.allowsCopying && pdf.allowsPrinting &&
               pdf.allowsCommenting && pdf.allowsFormFieldEntry && pdf.allowsDocumentAssembly &&
               pdf.allowsContentAccessibility) else { return "ownerRequired" }
      }
      let count = pdf.pageCount
      guard count > 0 else { return "invalidPdf" }
      let name = (lock ? "Locked-" : "Unlocked-") + UUID().uuidString + ".pdf"
      let output = cache.appendingPathComponent(name)
      var verified = false
      defer { if !verified { try? FileManager.default.removeItem(at: output) } }
      guard pdf.write(to: output, withOptions: options),
            let check = PDFDocument(url: output),
            check.isEncrypted == lock, check.isLocked == lock,
            !lock || check.unlock(withPassword: password),
            check.pageCount == count else { return "writeFailed" }
      verified = true
      return output.absoluteString
    }

    AsyncFunction("pageCount") { (uri: String) -> Int in
      return try self.open(uri).numberOfPages
    }

    AsyncFunction("renderPage") { (uri: String, index: Int, name: String) -> String in
      let pdf = try self.open(uri)
      guard let cache = self.appContext?.config.cacheDirectory,
            name.range(of: #"^PDF-[0-9]+-page-[0-9]+\.png$"#, options: .regularExpression) != nil,
            index >= 0, index < pdf.numberOfPages,
            let page = pdf.page(at: index + 1) else {
        throw CocoaError(.fileReadCorruptFile)
      }

      let box = page.getBoxRect(.cropBox)
      let rotated = page.rotationAngle % 180 != 0
      let width = rotated ? box.height : box.width
      let height = rotated ? box.width : box.height
      guard width.isFinite, height.isFinite, width > 0, height > 0 else {
        throw CocoaError(.fileReadCorruptFile)
      }
      let scale = min(2, 2400 / max(width, height))
      let size = CGSize(width: max(1, (width * scale).rounded()),
                        height: max(1, (height * scale).rounded()))
      let bounds = CGRect(origin: .zero, size: size)
      let format = UIGraphicsImageRendererFormat()
      format.scale = 1
      format.opaque = true
      let renderer = UIGraphicsImageRenderer(size: size, format: format)
      let data = renderer.pngData { context in
        let cg = context.cgContext
        cg.setFillColor(UIColor.white.cgColor)
        cg.fill(bounds)
        cg.translateBy(x: 0, y: size.height)
        cg.scaleBy(x: 1, y: -1)
        cg.concatenate(page.getDrawingTransform(.cropBox, rect: bounds, rotate: 0, preserveAspectRatio: true))
        cg.drawPDFPage(page)
      }
      let output = cache.appendingPathComponent(name)
      try data.write(to: output, options: .atomic)
      return output.absoluteString
    }
  }

  private func open(_ uri: String) throws -> CGPDFDocument {
    guard let cache = appContext?.config.cacheDirectory,
          let url = URL(string: uri), url.isFileURL,
          url.resolvingSymlinksInPath().path.hasPrefix(cache.resolvingSymlinksInPath().path + "/"),
          let pdf = CGPDFDocument(url as CFURL), pdf.isUnlocked else {
      throw CocoaError(.fileReadCorruptFile)
    }
    return pdf
  }
}
