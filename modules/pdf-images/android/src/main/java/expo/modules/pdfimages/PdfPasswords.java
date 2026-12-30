package expo.modules.pdfimages;

import com.tom_roush.pdfbox.io.MemoryUsageSetting;
import com.tom_roush.pdfbox.pdmodel.PDDocument;
import com.tom_roush.pdfbox.pdmodel.encryption.AccessPermission;
import com.tom_roush.pdfbox.pdmodel.encryption.InvalidPasswordException;
import com.tom_roush.pdfbox.pdmodel.encryption.StandardProtectionPolicy;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

final class PdfPasswords {
  private static PDDocument open(File file, String password) throws IOException {
    return PDDocument.load(file, password, MemoryUsageSetting.setupMixed(16L * 1024 * 1024)
        .setTempDir(file.getParentFile()));
  }

  // Null means the new file was written and successfully reopened.
  static String writeCopy(File input, File output, String password, boolean lock) throws IOException {
    if (password.isEmpty() || (lock && password.getBytes(StandardCharsets.UTF_8).length > 127)) {
      return "invalidPassword";
    }
    int pages;
    boolean created = false;
    boolean verified = false;
    try {
      try (PDDocument pdf = open(input, lock ? "" : password)) {
        if (lock && pdf.isEncrypted()) return "alreadyLocked";
        if (!lock && !pdf.isEncrypted()) return "alreadyOpen";
        if (!lock && !pdf.getCurrentAccessPermission().isOwnerPermission()) return "ownerRequired";
        pages = pdf.getNumberOfPages();
        if (pages == 0) return "invalidPdf";
        if (lock) {
          StandardProtectionPolicy policy = new StandardProtectionPolicy(
              password, password, new AccessPermission());
          policy.setEncryptionKeyLength(256);
          pdf.protect(policy);
        } else {
          pdf.setAllSecurityToBeRemoved(true);
        }
        created = output.createNewFile();
        if (!created) return "writeFailed";
        pdf.save(output);
      } catch (InvalidPasswordException error) {
        return lock ? "alreadyLocked" : "wrongPassword";
      }
      try (PDDocument check = open(output, lock ? password : "")) {
        if (check.isEncrypted() != lock || check.getNumberOfPages() != pages) return "writeFailed";
      }
      verified = true;
      return null;
    } finally {
      if (created && !verified) output.delete();
    }
  }
}
