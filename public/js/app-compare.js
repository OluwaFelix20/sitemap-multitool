/**
 * Compare Page Controller
 */
(function () {
  'use strict';
  const U = AppUtils;
  const state = { old: null, new: null, results: null };

  async function loadSide(side, files) {
    const file = files[0];
    if (!file.name.endsWith('.xml')) { U.showToast('Upload an XML file', 'error'); return; }
    const text = await U.readFile(file);
    const result = SitemapParser.parse(text);
    if (result.type !== 'sitemap') { U.showToast('Sitemap index comparison not supported', 'error'); return; }
    state[side] = result.entries;
    U.$(`#compare-${side}-name`).textContent = file.name;
    U.$(`#compare-${side}-count`).textContent = result.entries.length;
    U.$(`#compare-${side}-info`).classList.remove('hidden');
    U.$(`#compare-drop-${side}`).classList.add('has-file');
    U.$('#compare-btn').disabled = !(state.old && state.new);
  }

  U.setupDropZone('#compare-drop-old', '#compare-old-input', (f) => loadSide('old', f));
  U.setupDropZone('#compare-drop-new', '#compare-new-input', (f) => loadSide('new', f));

  U.$('#compare-btn').addEventListener('click', () => {
    if (!state.old || !state.new) return;
    U.showLoading('Comparing...');
    setTimeout(() => {
      state.results = Comparer.compare(state.old, state.new);
      Comparer.render(state.results);
      U.hideLoading();
      U.showToast('Comparison complete', 'success');
    }, 100);
  });

  U.$('#download-compare-report').addEventListener('click', () => {
    if (!state.results) return;
    Converter.download(Comparer.generateReport(state.results), 'sitemap-comparison-report.md', 'text/markdown');
    U.showToast('Report downloaded', 'success');
  });
})();
