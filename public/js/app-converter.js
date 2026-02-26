/**
 * Converter Page Controller
 */
(function () {
  'use strict';
  const U = AppUtils;
  const state = { entries: [], currentPage: 1, pageSize: 25 };

  async function processXML(xmlText, sourceName) {
    try {
      U.validateXml(xmlText);
      const result = SitemapParser.parse(xmlText);

      if (result.type === 'index') {
        U.showToast(`Sitemap index: ${result.sitemaps.length} sitemaps`, 'info');
        let allEntries = [];
        for (const sm of result.sitemaps) {
          try {
            U.showLoading(`Fetching ${sm.loc}...`);
            const subXml = await U.fetchSitemapFromAPI(sm.loc);
            const sub = SitemapParser.parse(subXml);
            if (sub.type === 'sitemap') allEntries = allEntries.concat(sub.entries);
          } catch (e) { console.warn('Sub-sitemap failed:', sm.loc, e); }
        }
        state.entries = allEntries;
      } else {
        state.entries = result.entries;
      }

      if (state.entries.length === 0) throw new Error('No URLs found in sitemap.');

      U.$('#file-name').textContent = sourceName;
      U.$('#url-count').textContent = state.entries.length.toLocaleString();
      U.$('#sitemap-type').textContent = result.type === 'index' ? 'Sitemap Index' : 'Sitemap';
      U.$('#converter-file-info').classList.remove('hidden');
      U.$$('.export-btn').forEach(b => b.disabled = false);

      state.currentPage = 1;
      renderPreview();
      U.$('#data-preview-card').classList.remove('hidden');
      U.hideLoading();
      U.showToast(`Loaded ${state.entries.length} URLs`, 'success');
    } catch (err) {
      U.hideLoading();
      U.showToast(err.message, 'error');
    }
  }

  function renderPreview() {
    const start = (state.currentPage - 1) * state.pageSize;
    const end = Math.min(start + state.pageSize, state.entries.length);
    const pages = Math.ceil(state.entries.length / state.pageSize);
    U.$('#data-tbody').innerHTML = state.entries.slice(start, end).map((e, i) =>
      `<tr><td>${start+i+1}</td><td title="${e.loc}">${e.loc}</td><td>${e.lastmod||'—'}</td><td>${e.changefreq||'—'}</td><td>${e.priority||'—'}</td></tr>`
    ).join('');
    U.$('#page-info').textContent = `Page ${state.currentPage} of ${pages}`;
    U.$('#prev-page').disabled = state.currentPage <= 1;
    U.$('#next-page').disabled = state.currentPage >= pages;
  }

  // Setup
  U.setupInputToggle();
  U.setupDropZone('#converter-dropzone', '#converter-file-input', async (files) => {
    const file = files[0];
    if (!file.name.endsWith('.xml')) { U.showToast('Please upload an XML file', 'error'); return; }
    U.showLoading('Parsing sitemap...');
    const text = await U.readFile(file);
    await processXML(text, file.name);
    U.$('#converter-dropzone').classList.add('has-file');
  });

  U.$('#fetch-url-btn').addEventListener('click', async () => {
    const raw = U.$('#sitemap-url').value.trim();
    if (!raw) { U.showToast('Please enter a URL', 'error'); return; }
    const { primary, fallbacks, wasBareDomain } = U.normalizeSitemapUrl(raw);
    U.showLoading('Fetching sitemap...');
    try {
      const xml = await U.fetchSitemapFromAPI(primary);
      await processXML(xml, primary);
      return;
    } catch (err) {
      if (wasBareDomain) {
        for (const fb of fallbacks) {
          try { U.showLoading(`Trying ${fb}...`); const xml = await U.fetchSitemapFromAPI(fb); await processXML(xml, fb); return; } catch {}
        }
      }
      U.hideLoading();
      U.showToast(wasBareDomain ? `No sitemap found at ${raw}. Provide the full URL.` : err.message, 'error');
    }
  });

  U.$('#sitemap-url').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); U.$('#fetch-url-btn').click(); } });
  U.$('#prev-page').addEventListener('click', () => { if (state.currentPage > 1) { state.currentPage--; renderPreview(); } });
  U.$('#next-page').addEventListener('click', () => { const p = Math.ceil(state.entries.length / state.pageSize); if (state.currentPage < p) { state.currentPage++; renderPreview(); } });

  U.$$('.export-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (state.entries.length === 0) return;
      const fmt = btn.dataset.format;
      try {
        switch (fmt) {
          case 'csv': Converter.download(Converter.toCSV(state.entries), 'sitemap-data.csv', 'text/csv'); break;
          case 'json': Converter.download(Converter.toJSON(state.entries), 'sitemap-data.json', 'application/json'); break;
          case 'xls': Converter.download(Converter.toXLS(state.entries), 'sitemap-data.xls', 'application/vnd.ms-excel'); break;
          case 'xml': Converter.download(Converter.toXML(state.entries), 'sitemap.xml', 'application/xml'); break;
        }
        U.showToast(`Exported as ${fmt.toUpperCase()}`, 'success');
      } catch (e) { U.showToast('Export failed: ' + e.message, 'error'); }
    });
  });
})();
