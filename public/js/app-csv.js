/**
 * CSV to XML Page Controller
 */
(function () {
  'use strict';
  const U = AppUtils;
  let csvEntries = [];

  U.setupDropZone('#csv-dropzone', '#csv-file-input', async (files) => {
    if (!files[0].name.endsWith('.csv')) { U.showToast('Please upload a CSV file', 'error'); return; }
    const text = await U.readFile(files[0]);
    const result = SitemapParser.parseCSV(text);
    U.$('#csv-file-name').textContent = files[0].name;
    U.$('#csv-url-count').textContent = result.entries.length;
    U.$('#csv-error-count').textContent = result.errors.length;
    if (result.errors.length > 0) {
      const el = U.$('#csv-errors');
      el.innerHTML = result.errors.map(e => `<div>${e}</div>`).join('');
      el.classList.remove('hidden');
    } else { U.$('#csv-errors').classList.add('hidden'); }
    U.$('#csv-info').classList.remove('hidden');
    U.$('#csv-dropzone').classList.add('has-file');
    csvEntries = result.entries;
  });

  U.$('#convert-csv-btn').addEventListener('click', () => {
    if (!csvEntries.length) { U.showToast('No valid URLs to convert', 'error'); return; }
    Converter.download(Converter.toXML(csvEntries), 'sitemap.xml', 'application/xml');
    U.showToast('Sitemap XML generated!', 'success');
  });
})();
