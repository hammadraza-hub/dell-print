package expo.modules.pdfimages;

import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.pdf.PdfRenderer;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

final class PdfPages {
  static File cachedFile(File cache, String uri) throws IOException {
    Uri source = Uri.parse(uri);
    if (!"file".equals(source.getScheme()) || source.getPath() == null) {
      throw new IOException("Choose a local PDF.");
    }
    File pdf = new File(source.getPath()).getCanonicalFile();
    if (!pdf.getPath().startsWith(cache.getCanonicalPath() + File.separator)) {
      throw new IOException("Choose a cached PDF.");
    }
    return pdf;
  }

  private static PdfRenderer open(File cache, String uri) throws IOException {
    ParcelFileDescriptor fd = ParcelFileDescriptor.open(cachedFile(cache, uri), ParcelFileDescriptor.MODE_READ_ONLY);
    try {
      return new PdfRenderer(fd); // The renderer owns the descriptor on success.
    } catch (IOException | RuntimeException error) {
      fd.close();
      throw error;
    }
  }

  static int pageCount(File cache, String uri) throws IOException {
    try (PdfRenderer pdf = open(cache, uri)) {
      return pdf.getPageCount();
    }
  }

  static String renderPage(File cache, String uri, int index, String name) throws IOException {
    if (!name.matches("PDF-[0-9]+-page-[0-9]+[.]png")) throw new IOException("Invalid image name.");
    File output = new File(cache, name);
    try (PdfRenderer pdf = open(cache, uri); PdfRenderer.Page page = pdf.openPage(index)) {
      // Render at 144 dpi, bounding memory even for oversized PDF pages.
      int w = page.getWidth(), h = page.getHeight();
      if (w <= 0 || h <= 0) throw new IOException("Invalid page size.");
      double scale = Math.min(2.0, 2400.0 / Math.max(w, h));
      Bitmap bitmap = Bitmap.createBitmap(Math.max(1, (int) Math.round(w * scale)),
          Math.max(1, (int) Math.round(h * scale)), Bitmap.Config.ARGB_8888);
      try {
        bitmap.eraseColor(Color.WHITE);
        page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
        if (!output.createNewFile()) throw new IOException("Image already exists.");
        try (FileOutputStream stream = new FileOutputStream(output)) {
          if (!bitmap.compress(Bitmap.CompressFormat.PNG, 100, stream)) {
            throw new IOException("Failed to encode PNG.");
          }
        } catch (IOException | RuntimeException error) {
          output.delete();
          throw error;
        }
      } finally {
        bitmap.recycle();
      }
    }
    return Uri.fromFile(output).toString();
  }
}
