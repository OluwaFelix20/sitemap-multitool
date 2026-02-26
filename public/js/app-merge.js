/**
 * Merge Page Controller
 */
(function () {
  'use strict';
  const U = AppUtils;
  const state = { files: [], merged: null };

  U.setupDropZone('#merge-dropzone', '#merge-file-input', async (files) => {
    for (const file of files) {
      if (!file.name.endsWith('.xml')) continue;
      const text = await U.readFile(file);
      try {
        const result = SitemapParser.parse(text);
        if (result.type === 'sitemap') state.files.push({ name: file.name, entries: result.entries });
      } catch (e) { U.showToast(`Error: ${file.name}: ${e.message}`, 'error'); }
    }
    renderList();
  });

  function renderList() {
    const el = U.$('#merge-file-list');
    if (state.files.length === 0) {
      el.classList.add('hidden'); U.$('#merge-options').classList.add('hidden'); U.$('#merge-btn').classList.add('hidden');
      return;
    }
    el.classList.remove('hidden'); U.$('#merge-options').classList.remove('hidden'); U.$('#merge-btn').classList.remove('hidden');
    el.innerHTML = state.files.map((f, i) =>
      `<div class="merge-file-item"><span><strong>${f.name}</strong> — ${f.entries.length} URLs</span><button class="file-remove" data-idx="${i}" title="Remove">✕</button></div>`
    ).join('');
    el.querySelectorAll('.file-remove').forEach(btn => {
      btn.addEventListener('click', () => { state.files.splice(parseInt(btn.dataset.idx), 1); renderList(); });
    });
  }

  U.$('#merge-btn').addEventListener('click', () => {
    if (state.files.length < 2) { U.showToast('Upload at least 2 sitemaps', 'error'); return; }
    U.showLoading('Merging...');
    setTimeout(() => {
      const result = Merger.merge(state.files, {
        removeDuplicates: U.$('#merge-dedup').checked,
        sortByPriority: U.$('#merge-sort').checked
      });
      state.merged = result.entries;
      U.$('#merge-total').textContent = result.totalInput.toLocaleString();
      U.$('#merge-unique').textContent = result.uniqueCount.toLocaleString();
      U.$('#merge-dupes').textContent = result.duplicatesRemoved.toLocaleString();
      U.$('#merge-results').classList.remove('hidden');
      U.hideLoading();
      U.showToast(`Merged ${result.uniqueCount} unique URLs`, 'success');
    }, 100);
  });

  U.$('#download-merged').addEventListener('click', () => {
    if (!state.merged) return;
    Converter.download(Converter.toXML(state.merged), 'merged-sitemap.xml', 'application/xml');
    U.showToast('Merged sitemap downloaded', 'success');
  });
})();
