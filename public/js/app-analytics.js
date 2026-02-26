/**
 * Analytics Page Controller
 */
(function () {
  'use strict';
  const U = AppUtils;

  async function processForAnalytics(xmlText) {
    U.validateXml(xmlText);
    const result = SitemapParser.parse(xmlText);
    let entries = [];
    if (result.type === 'index') {
      for (const sm of result.sitemaps) {
        try {
          U.showLoading(`Fetching ${sm.loc}...`);
          const subXml = await U.fetchSitemapFromAPI(sm.loc);
          const sub = SitemapParser.parse(subXml);
          if (sub.type === 'sitemap') entries = entries.concat(sub.entries);
        } catch {}
      }
    } else {
      entries = result.entries;
    }
    if (entries.length === 0) throw new Error('No URLs found.');
    return entries;
  }

  async function loadAndAnalyze(xmlText, sourceName) {
    try {
      const entries = await processForAnalytics(xmlText);
      U.$('#url-count').textContent = entries.length.toLocaleString();
      U.$('#converter-file-info').classList.remove('hidden');
      const stats = Analytics.analyze(entries);
      Analytics.render(stats);
      U.hideLoading();
      U.showToast(`Analyzed ${entries.length} URLs`, 'success');
    } catch (err) {
      U.hideLoading();
      U.showToast(err.message, 'error');
    }
  }

  U.setupInputToggle();
  U.setupDropZone('#converter-dropzone', '#converter-file-input', async (files) => {
    if (!files[0].name.endsWith('.xml')) { U.showToast('Please upload an XML file', 'error'); return; }
    U.showLoading('Analyzing...');
    const text = await U.readFile(files[0]);
    await loadAndAnalyze(text, files[0].name);
  });

  const fetchBtn = U.$('#fetch-url-btn');
  if (fetchBtn) {
    fetchBtn.addEventListener('click', async () => {
      const raw = U.$('#sitemap-url').value.trim();
      if (!raw) { U.showToast('Enter a URL', 'error'); return; }
      const { primary, fallbacks, wasBareDomain } = U.normalizeSitemapUrl(raw);
      U.showLoading('Fetching...');
      try {
        const xml = await U.fetchSitemapFromAPI(primary);
        await loadAndAnalyze(xml, primary);
      } catch (err) {
        if (wasBareDomain) {
          for (const fb of fallbacks) {
            try { const xml = await U.fetchSitemapFromAPI(fb); await loadAndAnalyze(xml, fb); return; } catch {}
          }
        }
        U.hideLoading();
        U.showToast(err.message, 'error');
      }
    });
    U.$('#sitemap-url').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); fetchBtn.click(); } });
  }
})();
