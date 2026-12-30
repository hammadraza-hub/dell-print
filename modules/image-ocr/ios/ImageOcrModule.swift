import ExpoModulesCore
import Foundation
import Vision

public final class ImageOcrModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ImageOcr")

    AsyncFunction("recognize") { (uri: String, _: String) -> String in
      guard let cache = self.appContext?.config.cacheDirectory,
            let url = URL(string: uri), url.isFileURL,
            url.resolvingSymlinksInPath().path.hasPrefix(cache.resolvingSymlinksInPath().path + "/") else {
        throw CocoaError(.fileReadNoPermission)
      }

      let request = VNRecognizeTextRequest()
      request.recognitionLevel = .accurate
      request.usesLanguageCorrection = true
      request.automaticallyDetectsLanguage = true
      let handler = VNImageRequestHandler(url: url, options: [:])
      try handler.perform([request])
      return (request.results ?? []).compactMap { observation in
        observation.topCandidates(1).first?.string
      }.joined(separator: "\n")
    }
  }
}
