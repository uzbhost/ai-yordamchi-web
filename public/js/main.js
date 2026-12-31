import { applyInitialAttributes, state, setLang, toggleTheme, subscribe, loadConfig, loadNews, apiFetch, showToast } from './state.js';
import { getDict, escapeHtml } from './i18n/index.js';
import { renderCurrentRoute, navigate } from './router.js';
import { setDrawerOpen } from './components/header.js';
import { renderShowcaseSection } from './pages/home.js';
import { renderNewsListMarkup } from './pages/news.js';
import { renderFaqResultsMarkup } from './pages/faq.js';
import { handleAdminAction, handleAdminCoverChange, handleAdminSubmit } from './pages/admin.js';

function rerender() {
  renderCurrentRoute({ scrollToTop: false });
}

function validateContactForm(form) {
  const t = getDict(state.lang);
  const name = String(form.elements.name.value || '').trim();
  const contact = String(form.elements.contact.value || '').trim();
  const message = String(form.elements.message.value || '').trim();

  const errors = {
    name: name.length < 2 ? t.contact.validation.nameRequired : '',
    contact: contact.length < 3 ? t.contact.validation.contactRequired : '',
    message: message.length < 10 ? t.contact.validation.messageRequired : '',
  };

  let valid = true;
  for (const [key, msg] of Object.entries(errors)) {
    const errEl = form.querySelector(`[data-error="${key}"]`);
    const input = form.elements[key];
    if (errEl) errEl.textContent = msg;
    if (input) input.classList.toggle('is-invalid', Boolean(msg));
    if (msg) valid = false;
  }
  return { valid, payload: { name, contact, type: form.elements.type.value, message, website: form.elements.website.value } };
}

function bindEvents() {
  // Delegated link navigation
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-link]');
    if (link && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      navigate(link.getAttribute('href'));
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    if (action === 'toggle-theme') {
      toggleTheme();
    } else if (action === 'open-drawer') {
      setDrawerOpen(true);
    } else if (action === 'close-drawer') {
      setDrawerOpen(false);
    } else if (action === 'toggle-accordion') {
      const item = actionEl.closest('[data-accordion]');
      if (item) {
        const willOpen = !item.classList.contains('is-open');
        item.classList.toggle('is-open', willOpen);
        actionEl.setAttribute('aria-expanded', String(willOpen));
      }
    } else if (action === 'showcase-tab') {
      state.activeShowcaseTab = actionEl.dataset.tab || 'text';
      const root = document.getElementById('home-showcase-root');
      if (root) root.innerHTML = renderShowcaseSection();
    } else if (action === 'news-category') {
      state.newsFilterCategory = actionEl.dataset.category || 'all';
      document.querySelectorAll('[data-action="news-category"]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.category === state.newsFilterCategory);
      });
      const root = document.getElementById('news-list-root');
      if (root) root.innerHTML = renderNewsListMarkup();
    } else if (action === 'reset-news-filters') {
      state.newsFilterCategory = 'all';
      state.newsSearch = '';
      rerender();
    } else if (action === 'retry-news') {
      loadNews({ force: true }).then(() => rerender());
    } else if (action === 'faq-category') {
      state.faqFilterCategory = actionEl.dataset.category || 'all';
      document.querySelectorAll('[data-action="faq-category"]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.category === state.faqFilterCategory);
      });
      const root = document.getElementById('faq-results-root');
      if (root) root.innerHTML = renderFaqResultsMarkup();
    } else if (action === 'reset-faq-filters') {
      state.faqFilterCategory = 'all';
      state.faqSearch = '';
      rerender();
    } else if (action === 'copy-url') {
      const url = actionEl.dataset.url || window.location.href;
      navigator.clipboard?.writeText(url).then(() => {
        showToast(getDict(state.lang).common.copied);
      }).catch(() => {
        showToast(url);
      });
    } else if (action.startsWith('admin-')) {
      handleAdminAction(action, actionEl, rerender);
    }
  });

  // Language switcher & file uploads
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset?.action === 'lang-change') {
      setLang(el.value);
    } else if (el.dataset?.action === 'admin-cover-file') {
      handleAdminCoverChange(el, rerender);
    }
  });

  // Live search inputs
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset?.action === 'news-search') {
      state.newsSearch = el.value;
      const root = document.getElementById('news-list-root');
      if (root) root.innerHTML = renderNewsListMarkup();
    } else if (el.dataset?.action === 'faq-search') {
      state.faqSearch = el.value;
      const root = document.getElementById('faq-results-root');
      if (root) root.innerHTML = renderFaqResultsMarkup();
    }
  });

  // Form submissions
  document.addEventListener('submit', async (e) => {
    const form = e.target;
    if (form.id === 'contact-form') {
      e.preventDefault();
      const t = getDict(state.lang);
      const { valid, payload } = validateContactForm(form);
      if (!valid) return;

      const btn = document.getElementById('contact-submit-btn');
      const statusBox = document.getElementById('contact-status');
      if (btn) {
        btn.disabled = true;
        btn.querySelector('span').textContent = t.contact.fields.submitting;
      }
      if (statusBox) statusBox.innerHTML = '';

      try {
        await apiFetch('/api/contact', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        form.reset();
        if (statusBox) {
          statusBox.innerHTML = `<div class="notice notice--success"><div><strong>${escapeHtml(t.contact.successTitle)}</strong><div style="font-size:0.86rem;margin-top:0.2rem;">${escapeHtml(t.contact.successDesc)}</div></div></div>`;
        }
        showToast(t.contact.successTitle);
      } catch (err) {
        if (statusBox) {
          statusBox.innerHTML = `<div class="notice notice--danger">${escapeHtml(err.message || t.common.errorLoad)}</div>`;
        }
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.querySelector('span').textContent = t.contact.fields.submit;
        }
      }
    } else if (form.id?.startsWith('admin-')) {
      e.preventDefault();
      handleAdminSubmit(form, rerender);
    }
  });

  // History back/forward
  window.addEventListener('popstate', () => {
    renderCurrentRoute({ scrollToTop: false, hash: window.location.hash });
  });

  // Keyboard Escape closes mobile drawer
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setDrawerOpen(false);
  });

  // Reactive re-render on language/theme changes
  subscribe((reason) => {
    if (reason === 'lang' || reason === 'theme') {
      renderCurrentRoute({ scrollToTop: false });
    }
  });
}

async function init() {
  applyInitialAttributes();
  bindEvents();
  await loadConfig();
  await renderCurrentRoute({ scrollToTop: false, hash: window.location.hash });
}

init();
