/**
 * Shared utilities for all tool pages
 */
const AppUtils = {
  $(sel) { return document.querySelector(sel); },
  $$(sel) { return document.querySelectorAll(sel); },

  showToast(msg, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  },

  showLoading(text = 'Processing...') {
    let overlay = document.getElementById('loading');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'loading';
      overlay.className = 'loading-overlay';
      overlay.innerHTML = '<div class="spinner"></div><p class="loading-text">Processing...</p>';
      document.body.appendChild(overlay);
    }
    overlay.querySelector('.loading-text').textContent = text;
    overlay.classList.remove('hidden');
  },

  hideLoading() {
    const el = document.getElementById('loading');
    if (el) el.classList.add('hidden');
  },

  readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  },

  normalizeSitemapUrl(input) {
    let url = input.trim();
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    try {
      const parsed = new URL(url);
      if (parsed.pathname === '/' || parsed.pathname === '') {
        return {
          primary: parsed.origin + '/sitemap.xml',
          fallbacks: [parsed.origin + '/sitemap_index.xml'],
          wasBareDomain: true
        };
      }
      return { primary: url, fallbacks: [], wasBareDomain: false };
    } catch {
      return { primary: url, fallbacks: [], wasBareDomain: false };
    }
  },

  async fetchSitemapFromAPI(url) {
    const resp = await fetch('/api/fetch-sitemap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      if (resp.status === 404) throw new Error('API endpoint not found. Check deployment.');
      throw new Error(`Unexpected response (HTTP ${resp.status}).`);
    }
    const data = await resp.json();
    if (!data.success) throw new Error(data.error || 'Failed to fetch sitemap');
    return data.data;
  },

  setupDropZone(zoneId, inputId, onFile) {
    const zone = this.$(zoneId);
    const input = this.$(inputId);
    if (!zone || !input) return;

    zone.addEventListener('click', () => input.click());
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      if (e.dataTransfer.files.length > 0) onFile(e.dataTransfer.files);
    });
    input.addEventListener('change', () => { if (input.files.length > 0) onFile(input.files); });
  },

  setupInputToggle() {
    this.$$('.toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.$$('.toggle-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.$$('.input-section').forEach(s => s.classList.remove('active'));
        const target = this.$(`#input-${btn.dataset.input}`);
        if (target) target.classList.add('active');
      });
    });
  },

  validateXml(text) {
    const trimmed = text.trimStart();
    if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html') || trimmed.startsWith('<HTML')) {
      throw new Error('Received an HTML page instead of XML. Check the URL.');
    }
    if (!trimmed.startsWith('<')) {
      throw new Error('Response is not valid XML.');
    }
  }
};
