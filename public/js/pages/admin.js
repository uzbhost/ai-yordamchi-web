import { getDict, escapeHtml, formatDate, pickLocalized, sanitizeUrl } from '../i18n/index.js';
import { state, apiFetch, loadConfig, loadNews, showToast } from '../state.js';
import { icon } from '../icons.js';

const adminState = {
  loaded: false,
  configured: false,
  authenticated: false,
  username: '',
  tab: 'news',
  newsItems: [],
  inquiries: [],
  editingId: null,
  editLang: 'uz',
  pendingCover: null, // data URL or '' to clear, null means unchanged
  error: '',
};

const NEWS_CATEGORIES = ['updates', 'features', 'announcements', 'guides', 'maintenance'];

export async function loadAdminContext() {
  adminState.error = '';
  try {
    const me = await apiFetch('/api/auth/me');
    adminState.configured = Boolean(me.configured);
    adminState.authenticated = Boolean(me.authenticated);
    adminState.username = me.username || '';
    if (adminState.authenticated) {
      await Promise.all([loadAdminNews(), loadAdminInquiries()]);
    }
  } catch (err) {
    adminState.error = err.message || 'error';
  } finally {
    adminState.loaded = true;
  }
}

async function loadAdminNews() {
  const data = await apiFetch('/api/admin/news');
  adminState.newsItems = Array.isArray(data?.items) ? data.items : [];
}

async function loadAdminInquiries() {
  const data = await apiFetch('/api/admin/inquiries');
  adminState.inquiries = Array.isArray(data?.items) ? data.items : [];
}

function emptyDraft() {
  return {
    id: null,
    category: 'updates',
    status: 'draft',
    featured: false,
    publishAt: new Date().toISOString().slice(0, 16),
    coverImage: '',
    title: { uz: '', ru: '', en: '' },
    excerpt: { uz: '', ru: '', en: '' },
    body: { uz: '', ru: '', en: '' },
  };
}

function renderNewsEditor(t) {
  const isNew = adminState.editingId === 'new';
  const draft = isNew
    ? emptyDraft()
    : (adminState.newsItems.find((x) => x.id === adminState.editingId) || null);
  if (!draft) return '';

  const cover = adminState.pendingCover !== null ? adminState.pendingCover : (draft.coverImage || '');
  const publishVal = draft.publishAt ? new Date(draft.publishAt).toISOString().slice(0, 16) : '';

  return `
    <div class="card" style="margin-top:1.25rem;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:1.25rem;flex-wrap:wrap;">
        <h3 style="font-size:1.2rem;">${escapeHtml(isNew ? t.admin.news.newTitle : t.admin.news.editTitle)}</h3>
        <button type="button" class="btn btn--ghost btn--sm" data-action="admin-cancel-edit">${escapeHtml(t.common.cancel)}</button>
      </div>

      <form id="admin-news-form" data-id="${escapeHtml(draft.id || '')}">
        <div class="form-grid form-grid--2">
          <div class="field">
            <label for="an-category" class="field-label">${escapeHtml(t.admin.news.category)}</label>
            <select id="an-category" name="category" class="select">
              ${NEWS_CATEGORIES.map((c) => `<option value="${c}"${draft.category === c ? ' selected' : ''}>${escapeHtml(t.news.categories[c] || c)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="an-status" class="field-label">${escapeHtml(t.admin.news.status)}</label>
            <select id="an-status" name="status" class="select">
              <option value="draft"${draft.status === 'draft' ? ' selected' : ''}>${escapeHtml(t.common.draft)}</option>
              <option value="published"${draft.status === 'published' ? ' selected' : ''}>${escapeHtml(t.common.published)}</option>
              <option value="scheduled"${draft.status === 'scheduled' ? ' selected' : ''}>${escapeHtml(t.common.scheduled)}</option>
            </select>
          </div>
        </div>

        <div class="form-grid form-grid--2" style="margin-top:1rem;">
          <div class="field">
            <label for="an-publishAt" class="field-label">${escapeHtml(t.admin.news.publishAt)}</label>
            <input id="an-publishAt" name="publishAt" type="datetime-local" class="input" value="${escapeHtml(publishVal)}" />
          </div>
          <div class="field" style="justify-content:flex-end;">
            <label style="display:inline-flex;align-items:center;gap:0.55rem;cursor:pointer;font-size:0.9rem;font-weight:500;padding:0.65rem 0;">
              <input type="checkbox" name="featured"${draft.featured ? ' checked' : ''} />
              <span>${escapeHtml(t.admin.news.featured)}</span>
            </label>
          </div>
        </div>

        <div class="field" style="margin-top:1rem;">
          <label for="an-cover" class="field-label">${escapeHtml(t.admin.news.cover)}</label>
          <input id="an-cover" type="file" accept="image/jpeg,image/png,image/webp" class="input" data-action="admin-cover-file" />
          ${cover ? `
            <div style="display:flex;align-items:center;gap:1rem;margin-top:0.5rem;flex-wrap:wrap;">
              <img src="${escapeHtml(cover)}" alt="Preview" style="width:140px;height:80px;object-fit:cover;border-radius:8px;border:1px solid var(--border);" />
              <button type="button" class="btn btn--danger btn--sm" data-action="admin-remove-cover">${escapeHtml(t.admin.news.removeCover)}</button>
            </div>
          ` : ''}
        </div>

        <div class="admin-lang-pane">
          <div class="tab-row" style="margin-bottom:1rem;">
            ${['uz', 'ru', 'en'].map((code) => `
              <button type="button" class="tab-btn${adminState.editLang === code ? ' is-active' : ''}" data-action="admin-edit-lang" data-lang="${code}">${code.toUpperCase()}</button>
            `).join('')}
          </div>

          ${['uz', 'ru', 'en'].map((code) => `
            <div data-lang-fields="${code}"${adminState.editLang === code ? '' : ' hidden'}>
              <div class="field">
                <label class="field-label">${escapeHtml(t.admin.news.langTitle)} (${code.toUpperCase()})</label>
                <input type="text" class="input" name="title_${code}" value="${escapeHtml(draft.title?.[code] || '')}" maxlength="200" />
              </div>
              <div class="field" style="margin-top:0.85rem;">
                <label class="field-label">${escapeHtml(t.admin.news.langExcerpt)} (${code.toUpperCase()})</label>
                <textarea class="textarea" style="min-height:74px;" name="excerpt_${code}" maxlength="500">${escapeHtml(draft.excerpt?.[code] || '')}</textarea>
              </div>
              <div class="field" style="margin-top:0.85rem;">
                <label class="field-label">${escapeHtml(t.admin.news.langBody)} (${code.toUpperCase()})</label>
                <textarea class="textarea" style="min-height:150px;" name="body_${code}" maxlength="20000">${escapeHtml(draft.body?.[code] || '')}</textarea>
              </div>
            </div>
          `).join('')}
        </div>

        <div style="margin-top:1.25rem;display:flex;gap:0.75rem;flex-wrap:wrap;">
          <button type="submit" class="btn btn--primary">${icon('check')}<span>${escapeHtml(t.common.save)}</span></button>
          <button type="button" class="btn btn--secondary" data-action="admin-cancel-edit">${escapeHtml(t.common.cancel)}</button>
        </div>
      </form>
    </div>
  `;
}

function renderNewsTab(t) {
  return `
    <div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;margin-bottom:1.25rem;">
        <h2 style="font-size:1.35rem;">${escapeHtml(t.admin.tabs.news)} (${adminState.newsItems.length})</h2>
        <button type="button" class="btn btn--primary btn--sm" data-action="admin-new-news">
          ${icon('plus')}
          <span>${escapeHtml(t.admin.news.addBtn)}</span>
        </button>
      </div>

      ${adminState.editingId ? renderNewsEditor(t) : ''}

      <div style="margin-top:1.25rem;">
        ${adminState.newsItems.length ? adminState.newsItems.map((item) => {
          const title = pickLocalized(item.title, state.lang) || '(Untitled)';
          const badgeClass = item.status === 'published' ? 'badge--success' : (item.status === 'scheduled' ? 'badge--accent' : 'badge--neutral');
          return `
            <div class="admin-list-item">
              <div style="min-width:0;flex:1;">
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.45rem;margin-bottom:0.35rem;">
                  <span class="badge ${badgeClass}">${escapeHtml(t.common[item.status] || item.status)}</span>
                  ${item.featured ? `<span class="badge badge--warning">${escapeHtml(t.common.important)}</span>` : ''}
                  <span class="badge badge--neutral">${escapeHtml(t.news.categories[item.category] || item.category)}</span>
                  <span style="font-size:0.78rem;color:var(--ink-muted);">${escapeHtml(formatDate(item.publishAt, state.lang))}</span>
                </div>
                <div style="font-weight:600;color:var(--ink);">${escapeHtml(title)}</div>
              </div>
              <div style="display:flex;gap:0.5rem;">
                <button type="button" class="btn btn--secondary btn--sm" data-action="admin-edit-news" data-id="${escapeHtml(item.id)}">
                  ${icon('edit')}<span>${escapeHtml(t.common.edit)}</span>
                </button>
                <button type="button" class="btn btn--danger btn--sm" data-action="admin-delete-news" data-id="${escapeHtml(item.id)}">
                  ${icon('trash')}<span>${escapeHtml(t.common.delete)}</span>
                </button>
              </div>
            </div>
          `;
        }).join('') : `<div class="empty-state" style="padding:2rem;"><p style="margin:0;">${escapeHtml(t.admin.news.empty)}</p></div>`}
      </div>
    </div>
  `;
}

function renderConfigTab(t) {
  const cfg = state.config;
  const plans = cfg.plans?.length ? cfg.plans : t.pricing.fallbackPlans;

  return `
    <form id="admin-config-form" class="card">
      <h2 style="font-size:1.35rem;margin-bottom:1.25rem;">${escapeHtml(t.admin.config.title)}</h2>

      <label style="display:inline-flex;align-items:center;gap:0.6rem;cursor:pointer;font-weight:500;margin-bottom:1.5rem;">
        <input type="checkbox" name="videoGenerationAvailable"${cfg.features?.videoGenerationAvailable ? ' checked' : ''} />
        <span>${escapeHtml(t.admin.config.videoFlag)}</span>
      </label>

      <div class="form-grid form-grid--2">
        <div class="field">
          <label for="cfg-tg" class="field-label">${escapeHtml(t.admin.config.supportTelegram)}</label>
          <input id="cfg-tg" name="supportTelegram" type="url" class="input" placeholder="https://t.me/..." value="${escapeHtml(cfg.contact?.supportTelegram || '')}" />
        </div>
        <div class="field">
          <label for="cfg-email" class="field-label">${escapeHtml(t.admin.config.supportEmail)}</label>
          <input id="cfg-email" name="supportEmail" type="email" class="input" placeholder="support@example.com" value="${escapeHtml(cfg.contact?.supportEmail || '')}" />
        </div>
      </div>

      <div class="field" style="margin-top:1rem;">
        <label for="cfg-hours" class="field-label">${escapeHtml(t.admin.config.supportHours)}</label>
        <input id="cfg-hours" name="supportHours" type="text" class="input" value="${escapeHtml(pickLocalized(cfg.contact?.supportHours, state.lang))}" />
      </div>

      <h3 style="font-size:1.1rem;margin:1.75rem 0 1rem;">${escapeHtml(t.admin.config.plansTitle)}</h3>
      <div style="display:flex;flex-direction:column;gap:1rem;">
        ${plans.slice(0, 3).map((plan, idx) => `
          <div class="admin-lang-pane" style="margin-top:0;">
            <div class="form-grid form-grid--2">
              <div class="field">
                <label class="field-label">${escapeHtml(t.admin.config.planName)} #${idx + 1}</label>
                <input name="plan_name_${idx}" type="text" class="input" value="${escapeHtml(pickLocalized(plan.name, state.lang))}" />
              </div>
              <div class="field">
                <label class="field-label">${escapeHtml(t.admin.config.planPrice)}</label>
                <input name="plan_price_${idx}" type="text" class="input" value="${escapeHtml(plan.price ? pickLocalized(plan.price, state.lang) : '')}" />
              </div>
            </div>
            <div class="form-grid form-grid--2" style="margin-top:0.75rem;">
              <div class="field">
                <label class="field-label">${escapeHtml(t.admin.config.planDuration)}</label>
                <input name="plan_duration_${idx}" type="text" class="input" value="${escapeHtml(plan.duration ? pickLocalized(plan.duration, state.lang) : '')}" />
              </div>
              <div class="field">
                <label class="field-label">${escapeHtml(t.pricing.labels.textLimit)}</label>
                <input name="plan_text_${idx}" type="text" class="input" value="${escapeHtml(plan.limits?.text ? pickLocalized(plan.limits.text, state.lang) : '')}" />
              </div>
              <div class="field">
                <label class="field-label">${escapeHtml(t.pricing.labels.imageLimit)}</label>
                <input name="plan_image_${idx}" type="text" class="input" value="${escapeHtml(plan.limits?.image ? pickLocalized(plan.limits.image, state.lang) : '')}" />
              </div>
              <div class="field">
                <label class="field-label">${escapeHtml(t.pricing.labels.sttLimit)}</label>
                <input name="plan_stt_${idx}" type="text" class="input" value="${escapeHtml(plan.limits?.stt ? pickLocalized(plan.limits.stt, state.lang) : '')}" />
              </div>
              <div class="field">
                <label class="field-label">${escapeHtml(t.pricing.labels.ttsLimit)}</label>
                <input name="plan_tts_${idx}" type="text" class="input" value="${escapeHtml(plan.limits?.tts ? pickLocalized(plan.limits.tts, state.lang) : '')}" />
              </div>
            </div>
          </div>
        `).join('')}
      </div>

      <div style="margin-top:1.5rem;">
        <button type="submit" class="btn btn--primary">${icon('check')}<span>${escapeHtml(t.common.save)}</span></button>
      </div>
    </form>
  `;
}

function renderInquiriesTab(t) {
  return `
    <div>
      <h2 style="font-size:1.35rem;margin-bottom:1.25rem;">${escapeHtml(t.admin.inquiries.title)} (${adminState.inquiries.length})</h2>
      ${adminState.inquiries.length ? adminState.inquiries.map((inq) => `
        <div class="card" style="margin-bottom:0.85rem;padding:1.15rem 1.35rem;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem;margin-bottom:0.5rem;">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem;">
              <strong>${escapeHtml(inq.name)}</strong>
              <span class="badge badge--accent">${escapeHtml(t.contact.fields.types[inq.type] || inq.type)}</span>
              <span class="mono" style="font-size:0.82rem;color:var(--ink-muted);">${escapeHtml(inq.contact)}</span>
            </div>
            <span style="font-size:0.78rem;color:var(--ink-muted);">${escapeHtml(formatDate(inq.createdAt, state.lang))}</span>
          </div>
          <p style="font-size:0.935rem;white-space:pre-wrap;">${escapeHtml(inq.message)}</p>
        </div>
      `).join('') : `<div class="empty-state" style="padding:2rem;"><p style="margin:0;">${escapeHtml(t.admin.inquiries.empty)}</p></div>`}
    </div>
  `;
}

export function renderAdminPage() {
  const t = getDict(state.lang);

  let body = '';
  if (!adminState.loaded) {
    body = `<div class="skeleton-grid"><div class="skeleton-card"></div></div>`;
  } else if (!adminState.configured) {
    body = `
      <div class="card" style="max-width:780px;margin-inline:auto;">
        <div class="notice notice--warning" style="margin-bottom:1.5rem;">
          ${icon('lock', 'notice-icon')}
          <div>
            <strong>${escapeHtml(t.admin.notConfiguredTitle)}</strong>
            <p style="margin-top:0.35rem;color:var(--ink-secondary);">${escapeHtml(t.admin.notConfiguredDesc)}</p>
          </div>
        </div>
        <h2 style="font-size:1.25rem;margin-bottom:0.85rem;">${escapeHtml(t.admin.setupStepsTitle)}</h2>
        <pre class="code-block">npm run hash-password -- "your-strong-password"

export ADMIN_USERNAME="admin"
export ADMIN_PASSWORD_HASH="scrypt:..."
export SESSION_SECRET="$(openssl rand -hex 32)"
npm start</pre>
        <p style="margin-top:1rem;font-size:0.88rem;color:var(--ink-muted);">
          REST API endpoints ready for production integration:
          <span class="mono">GET /api/config</span>,
          <span class="mono">GET /api/news</span>,
          <span class="mono">POST /api/auth/login</span>,
          <span class="mono">/api/admin/news</span>,
          <span class="mono">/api/admin/config</span>,
          <span class="mono">/api/admin/inquiries</span>.
        </p>
      </div>
    `;
  } else if (!adminState.authenticated) {
    body = `
      <div class="card" style="max-width:440px;margin-inline:auto;">
        <h2 style="font-size:1.4rem;margin-bottom:0.35rem;">${escapeHtml(t.admin.loginTitle)}</h2>
        <p class="card-text" style="margin-bottom:1.5rem;">${escapeHtml(t.admin.loginDesc)}</p>
        <form id="admin-login-form">
          <div class="field">
            <label for="admin-user" class="field-label">${escapeHtml(t.admin.usernameLabel)}</label>
            <input id="admin-user" name="username" type="text" class="input" required autocomplete="username" />
          </div>
          <div class="field" style="margin-top:1rem;">
            <label for="admin-pass" class="field-label">${escapeHtml(t.admin.passwordLabel)}</label>
            <input id="admin-pass" name="password" type="password" class="input" required autocomplete="current-password" />
          </div>
          <div id="admin-login-error" style="margin-top:0.85rem;"></div>
          <button type="submit" class="btn btn--primary btn--full" style="margin-top:1.25rem;">${escapeHtml(t.admin.loginBtn)}</button>
        </form>
      </div>
    `;
  } else {
    body = `
      <div class="admin-shell">
        <div class="admin-topbar">
          <div class="admin-tabs">
            <button type="button" class="tab-btn${adminState.tab === 'news' ? ' is-active' : ''}" data-action="admin-tab" data-tab="news">${escapeHtml(t.admin.tabs.news)}</button>
            <button type="button" class="tab-btn${adminState.tab === 'config' ? ' is-active' : ''}" data-action="admin-tab" data-tab="config">${escapeHtml(t.admin.tabs.config)}</button>
            <button type="button" class="tab-btn${adminState.tab === 'inquiries' ? ' is-active' : ''}" data-action="admin-tab" data-tab="inquiries">${escapeHtml(t.admin.tabs.inquiries)}</button>
          </div>
          <div style="display:flex;align-items:center;gap:0.75rem;">
            <span class="badge badge--success">${escapeHtml(adminState.username)}</span>
            <button type="button" class="btn btn--secondary btn--sm" data-action="admin-logout">
              ${icon('logout')}
              <span>${escapeHtml(t.admin.logoutBtn)}</span>
            </button>
          </div>
        </div>

        ${adminState.tab === 'news' ? renderNewsTab(t) : ''}
        ${adminState.tab === 'config' ? renderConfigTab(t) : ''}
        ${adminState.tab === 'inquiries' ? renderInquiriesTab(t) : ''}
      </div>
    `;
  }

  return `
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="/" data-link>${escapeHtml(t.nav.home)}</a>
          <span class="breadcrumb-sep">/</span>
          <span>${escapeHtml(t.nav.admin)}</span>
        </nav>
        <span class="eyebrow">${escapeHtml(t.admin.eyebrow)}</span>
        <h1>${escapeHtml(t.admin.title)}</h1>
        <p>${escapeHtml(t.admin.lead)}</p>
      </div>
    </section>

    <section class="section">
      <div class="container" id="admin-root">
        ${body}
      </div>
    </section>
  `;
}

export async function handleAdminAction(action, el, rerender) {
  const t = getDict(state.lang);

  if (action === 'admin-tab') {
    adminState.tab = el.dataset.tab || 'news';
    rerender();
  } else if (action === 'admin-logout') {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    adminState.authenticated = false;
    adminState.editingId = null;
    rerender();
  } else if (action === 'admin-new-news') {
    adminState.editingId = 'new';
    adminState.editLang = state.lang;
    adminState.pendingCover = '';
    rerender();
  } else if (action === 'admin-edit-news') {
    adminState.editingId = el.dataset.id;
    adminState.editLang = state.lang;
    adminState.pendingCover = null;
    rerender();
  } else if (action === 'admin-cancel-edit') {
    adminState.editingId = null;
    adminState.pendingCover = null;
    rerender();
  } else if (action === 'admin-edit-lang') {
    adminState.editLang = el.dataset.lang;
    const form = document.getElementById('admin-news-form');
    if (form) {
      form.querySelectorAll('[data-action="admin-edit-lang"]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.lang === adminState.editLang);
      });
      form.querySelectorAll('[data-lang-fields]').forEach((pane) => {
        pane.hidden = pane.dataset.langFields !== adminState.editLang;
      });
    }
  } else if (action === 'admin-remove-cover') {
    adminState.pendingCover = '';
    rerender();
  } else if (action === 'admin-delete-news') {
    if (!window.confirm(t.admin.news.confirmDelete)) return;
    await apiFetch(`/api/admin/news/${encodeURIComponent(el.dataset.id)}`, { method: 'DELETE' });
    await Promise.all([loadAdminNews(), loadNews({ force: true })]);
    showToast(t.admin.news.deleted);
    rerender();
  }
}

export function handleAdminCoverChange(input, rerender) {
  const file = input.files?.[0];
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    showToast('JPG, PNG, or WebP only', 'danger');
    input.value = '';
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    showToast('Max 2 MB', 'danger');
    input.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    adminState.pendingCover = String(reader.result || '');
    const imgWrap = input.parentElement?.querySelector('img');
    if (imgWrap) imgWrap.src = adminState.pendingCover;
    else rerender();
  };
  reader.readAsDataURL(file);
}

export async function handleAdminSubmit(form, rerender) {
  const t = getDict(state.lang);

  if (form.id === 'admin-login-form') {
    const errBox = document.getElementById('admin-login-error');
    const fd = new FormData(form);
    try {
      await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          username: String(fd.get('username') || '').trim(),
          password: String(fd.get('password') || ''),
        }),
      });
      await loadAdminContext();
      rerender();
    } catch (err) {
      if (errBox) {
        errBox.innerHTML = `<div class="notice notice--danger">${escapeHtml(err.message)}</div>`;
      }
    }
  } else if (form.id === 'admin-news-form') {
    const fd = new FormData(form);
    const id = form.dataset.id || null;
    const payload = {
      category: String(fd.get('category') || 'updates'),
      status: String(fd.get('status') || 'draft'),
      featured: Boolean(fd.get('featured')),
      publishAt: fd.get('publishAt') ? new Date(String(fd.get('publishAt'))).toISOString() : new Date().toISOString(),
      title: {
        uz: String(fd.get('title_uz') || '').trim(),
        ru: String(fd.get('title_ru') || '').trim(),
        en: String(fd.get('title_en') || '').trim(),
      },
      excerpt: {
        uz: String(fd.get('excerpt_uz') || '').trim(),
        ru: String(fd.get('excerpt_ru') || '').trim(),
        en: String(fd.get('excerpt_en') || '').trim(),
      },
      body: {
        uz: String(fd.get('body_uz') || '').trim(),
        ru: String(fd.get('body_ru') || '').trim(),
        en: String(fd.get('body_en') || '').trim(),
      },
    };
    if (adminState.pendingCover !== null) {
      payload.coverImageData = adminState.pendingCover;
    }

    try {
      if (id) {
        await apiFetch(`/api/admin/news/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/admin/news', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      adminState.editingId = null;
      adminState.pendingCover = null;
      await Promise.all([loadAdminNews(), loadNews({ force: true })]);
      showToast(t.admin.news.saved);
      rerender();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  } else if (form.id === 'admin-config-form') {
    const fd = new FormData(form);
    const existingPlans = state.config.plans?.length ? state.config.plans : t.pricing.fallbackPlans;
    const plans = existingPlans.slice(0, 3).map((plan, idx) => {
      const updated = structuredClone(plan);
      const mergeLoc = (field, raw) => {
        const base = typeof field === 'object' && field ? { ...field } : { uz: '', ru: '', en: '' };
        base[state.lang] = String(raw || '').trim();
        return base;
      };
      const priceVal = String(fd.get(`plan_price_${idx}`) || '').trim();
      const durVal = String(fd.get(`plan_duration_${idx}`) || '').trim();
      updated.name = mergeLoc(plan.name, fd.get(`plan_name_${idx}`));
      updated.price = priceVal ? mergeLoc(plan.price, priceVal) : null;
      updated.duration = durVal ? mergeLoc(plan.duration, durVal) : null;
      updated.limits = {
        text: String(fd.get(`plan_text_${idx}`) || '').trim() ? mergeLoc(plan.limits?.text, fd.get(`plan_text_${idx}`)) : null,
        image: String(fd.get(`plan_image_${idx}`) || '').trim() ? mergeLoc(plan.limits?.image, fd.get(`plan_image_${idx}`)) : null,
        stt: String(fd.get(`plan_stt_${idx}`) || '').trim() ? mergeLoc(plan.limits?.stt, fd.get(`plan_stt_${idx}`)) : null,
        tts: String(fd.get(`plan_tts_${idx}`) || '').trim() ? mergeLoc(plan.limits?.tts, fd.get(`plan_tts_${idx}`)) : null,
      };
      return updated;
    });

    const hoursVal = String(fd.get('supportHours') || '').trim();
    const hoursObj = { ...(state.config.contact?.supportHours || { uz: '', ru: '', en: '' }) };
    hoursObj[state.lang] = hoursVal;

    const payload = {
      features: {
        videoGenerationAvailable: Boolean(fd.get('videoGenerationAvailable')),
      },
      contact: {
        supportTelegram: String(fd.get('supportTelegram') || '').trim(),
        supportEmail: String(fd.get('supportEmail') || '').trim(),
        supportHours: hoursObj,
      },
      plans,
    };

    try {
      await apiFetch('/api/admin/config', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      await loadConfig();
      showToast(t.admin.config.saved);
      rerender();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  }
}
