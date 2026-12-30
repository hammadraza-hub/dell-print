package expo.modules.pdfimages;

import static org.junit.Assert.*;

import com.tom_roush.pdfbox.pdmodel.PDDocument;
import com.tom_roush.pdfbox.pdmodel.PDPage;
import com.tom_roush.pdfbox.pdmodel.encryption.AccessPermission;
import com.tom_roush.pdfbox.pdmodel.encryption.InvalidPasswordException;
import com.tom_roush.pdfbox.pdmodel.encryption.StandardProtectionPolicy;
import java.io.File;
import java.nio.file.Files;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class PdfPasswordsTest {
  @Rule public TemporaryFolder temp = new TemporaryFolder();

  @Test public void passwordRoundTrip() throws Exception {
    File original = temp.newFile("test.pdf");
    File locked = new File(temp.getRoot(), "locked.pdf");
    File unlocked = new File(temp.getRoot(), "unlocked.pdf");
    try (PDDocument pdf = new PDDocument()) {
      pdf.addPage(new PDPage());
      pdf.addPage(new PDPage());
      pdf.save(original);
    }
    byte[] before = Files.readAllBytes(original.toPath());
    String password = "test password 123";
    assertEquals("alreadyOpen", PdfPasswords.writeCopy(original, unlocked, password, false));
    assertEquals("invalidPassword", PdfPasswords.writeCopy(original, locked, "", true));
    assertNull(PdfPasswords.writeCopy(original, locked, password, true));
    assertArrayEquals(before, Files.readAllBytes(original.toPath()));
    assertThrows(InvalidPasswordException.class, () -> PDDocument.load(locked));
    assertEquals("alreadyLocked", PdfPasswords.writeCopy(locked, unlocked, password, true));
    assertEquals("wrongPassword", PdfPasswords.writeCopy(locked, unlocked, "wrong", false));
    assertFalse(unlocked.exists());
    assertNull(PdfPasswords.writeCopy(locked, unlocked, password, false));
    try (PDDocument result = PDDocument.load(unlocked)) {
      assertFalse(result.isEncrypted());
      assertEquals(2, result.getNumberOfPages());
    }
  }

  @Test public void restrictedDocumentNeedsOwner() throws Exception {
    File original = temp.newFile("restricted.pdf");
    File copy = new File(temp.getRoot(), "copy.pdf");
    try (PDDocument pdf = new PDDocument()) {
      pdf.addPage(new PDPage());
      AccessPermission permission = new AccessPermission();
      permission.setCanModify(false);
      StandardProtectionPolicy policy = new StandardProtectionPolicy("owner", "reader", permission);
      policy.setEncryptionKeyLength(128);
      policy.setPreferAES(true);
      pdf.protect(policy);
      pdf.save(original);
    }
    assertEquals("ownerRequired", PdfPasswords.writeCopy(original, copy, "reader", false));
    assertFalse(copy.exists());
    assertNull(PdfPasswords.writeCopy(original, copy, "owner", false));
  }
}
