// Documentation checked 2026-12-23. These are documented capabilities,
// not hardware test results or a complete Dell product inventory.
export const printerResearchDate = '2026-12-23'
const sheets = 'https://i.dell.com/sites/csdocuments/App-Merchandizing_responsive_Shop_SnP_Home_Documents/en/us/'
const guides = 'https://dl.dell.com/manuals/all-products/esuprt_printers_main/'
const sharedNetwork = 'Use the same local network. Dell explicitly excludes AirPrint/Mopria over Wi-Fi Direct for this model.'
export const printerCatalog = [
  { model: 'E310dw', android: 'Mopria documented', note: 'Use the same local network with an enabled compatible print service.', source: sheets + 'Dell-Printer-E310dw-Spec-Sheet.pdf' },
  { model: 'E514dw', android: 'Mopria documented', note: 'Use the same local network with an enabled compatible print service.', source: sheets + 'Dell-Multifunction-Printer-E514dw-Spec-Sheet.pdf' },
  { model: 'E515dw', android: 'Mopria documented', note: 'Use the same local network with an enabled compatible print service.', source: sheets + 'Dell-Multifunction0-Printer-E515dw-Spec-Sheet.pdf' },
  { model: 'H625cdw', android: 'Mopria documented', note: sharedNetwork, source: sheets + 'Dell-Color-Cloud-MFP-H625cdw-Spec-Sheet-US.pdf' },
  { model: 'H825cdw', android: 'Mopria documented', note: sharedNetwork, source: sheets + 'Dell-Color-Cloud-MFP-H825cdw-Spec-Sheet-US.pdf' },
  { model: 'H815dw', android: 'Mopria documented', note: 'Use the same local network with an enabled compatible print service.', source: 'https://i.dell.com/sites/doccontent/app-merchandizing/responsive/Shop/SnP/Home/en/Documents/Dell-Cloud-MFP-H815dw-Spec-Sheet-US.pdf' },
  { model: 'S2825cdn', android: 'Mopria documented', note: sharedNetwork, source: sheets + 'Dell-Color-Smart-MFP-S2825cdn-Spec-Sheet-US.pdf' },
  { model: 'S2815dn', android: 'Mopria documented', note: sharedNetwork, source: sheets + 'Dell-Smart-MFP-S2815dn-Spec-Sheet-US.pdf' },
  { model: 'S3840cdn', android: 'Mopria documented', note: 'Enable Mopria in the printer configuration. Network connection is required.', source: guides + 'esuprt_printers_color_laser/dell-s3840cdn-printer_users-guide_en-us.pdf' },
  { model: 'S3845cdn', android: 'Mopria documented', note: 'Network printing is documented. Check the installed network hardware and printer configuration.', source: sheets + 'Dell-Color-Smart-Multifunction-Printer-S3845cdn-Spec-Sheet-US.pdf' },
  { model: 'E525w', android: 'Android compatibility not verified', note: 'Dell documents AirPrint for iOS. This does not establish Android or USB support in this app.', source: guides + 'esuprt_printers_color_laser/dell-e525w-printer_users-guide_en-us.pdf' },
  { model: 'S2810dn', android: 'Android compatibility not verified', note: 'Dell documents AirPrint for iOS. This does not establish Android or USB support in this app.', source: guides + 'esuprt_printers_mono_laser/dell-s2810dn_User%27s%20Guide_en-us.pdf' },
].sort((a, b) => a.model.localeCompare(b.model))
export const printerSources = {
  mopria: 'https://mopria.org/faq',
  dell: 'https://www.dell.com/support/kbdoc/en-us/000135335/operating-system-compatibility-with-dell-printers',
}
export function searchPrinters(query) {
  const term = query.trim().replace(/^dell\s*/i, '').toLowerCase()
  return printerCatalog.filter(item => item.model.toLowerCase().includes(term))
}
