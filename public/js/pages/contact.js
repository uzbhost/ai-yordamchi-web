import { getDict, escapeHtml, pickLocalized, sanitizeUrl } from '../i18n/index.js';
import { state } from '../state.js';
import { icon } from '../icons.js';

export function renderContactPage() {
  const t = getDict(state.lang);
  const c = t.channels || t.contact.channels;
  const botUrl = escapeHtml(state.config.botUrl || 'https://t.me/AiYordamci_bot');
  const supportTg = sanitizeUrl(state.config.contact?.supportTelegram);
  const supportEmail = String(state.config.contact?.supportEmail || '').trim();
  const supportHours = pickLocalized(state.config.contact?.supportHours, state.lang);

  return `
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="/" data-link>${escapeHtml(t.nav.home)}</a>
          <span class="breadcrumb-sep">/</span>
          <span>${escapeHtml(t.nav.contact)}</span>
        </nav>
        <span class="eyebrow">${escapeHtml(t.contact.eyebrow)}</span>
        <h1>${escapeHtml(t.contact.title)}</h1>
        <p>${escapeHtml(t.contact.lead)}</p>
      </div>
    </section>

    <section class="section">
      <div class="container contact-layout">
        <div class="contact-channel-list">
          <div class="channel-card">
            <div class="card-icon">${icon('telegram')}</div>
            <div>
              <h3>${escapeHtml(c.botTitle)}</h3>
              <p>${escapeHtml(c.botDesc)}</p>
              <a href="${botUrl}" class="text-link" target="_blank" rel="noopener noreferrer">${escapeHtml(state.config.botHandle || '@AiYordamci_bot')}</a>
            </div>
          </div>

          <div class="channel-card">
            <div class="card-icon">${icon('shield')}</div>
            <div>
              <h3>${escapeHtml(c.supportTitle)}</h3>
              <p>${escapeHtml(c.supportDesc)}</p>
              ${supportTg
                ? `<a href="${escapeHtml(supportTg)}" class="text-link" target="_blank" rel="noopener noreferrer">${escapeHtml(supportTg)}</a>`
                : `<span class="badge badge--neutral">${escapeHtml(t.common.configuredByAdmin)}</span>`}
            </div>
          </div>

          <div class="channel-card">
            <div class="card-icon">${icon('mail')}</div>
            <div>
              <h3>${escapeHtml(c.emailTitle)}</h3>
              <p>${escapeHtml(c.emailDesc)}</p>
              ${supportEmail
                ? `<a href="mailto:${escapeHtml(supportEmail)}" class="text-link">${escapeHtml(supportEmail)}</a>`
                : `<span class="badge badge--neutral">${escapeHtml(t.common.configuredByAdmin)}</span>`}
              ${supportHours ? `<div style="margin-top:0.5rem;font-size:0.82rem;color:var(--ink-muted);">${escapeHtml(c.hoursLabel)}: ${escapeHtml(supportHours)}</div>` : ''}
            </div>
          </div>

          <div class="channel-card">
            <div class="card-icon">${icon('help')}</div>
            <div>
              <h3>${escapeHtml(c.faqTitle)}</h3>
              <p>${escapeHtml(c.faqDesc)}</p>
              <a href="/faq" class="text-link" data-link>${escapeHtml(t.nav.faq)} →</a>
            </div>
          </div>
        </div>

        <div class="card">
          <h2 style="font-size:1.4rem;margin-bottom:0.4rem;">${escapeHtml(t.contact.formTitle)}</h2>
          <p class="card-text" style="margin-bottom:1.5rem;">${escapeHtml(t.contact.formDesc)}</p>

          <form id="contact-form" novalidate>
            <div class="form-grid form-grid--2">
              <div class="field">
                <label for="contact-name" class="field-label">${escapeHtml(t.contact.fields.name)}</label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  class="input"
                  required
                  minlength="2"
                  maxlength="120"
                  placeholder="${escapeHtml(t.contact.fields.namePlaceholder)}"
                />
                <span class="field-error" data-error="name"></span>
              </div>

              <div class="field">
                <label for="contact-reply" class="field-label">${escapeHtml(t.contact.fields.contact)}</label>
                <input
                  id="contact-reply"
                  name="contact"
                  type="text"
                  class="input"
                  required
                  maxlength="160"
                  placeholder="${escapeHtml(t.contact.fields.contactPlaceholder)}"
                />
                <span class="field-error" data-error="contact"></span>
              </div>
            </div>

            <div class="field" style="margin-top:1rem;">
              <label for="contact-type" class="field-label">${escapeHtml(t.contact.fields.type)}</label>
              <select id="contact-type" name="type" class="select">
                <option value="support">${escapeHtml(t.contact.fields.types.support)}</option>
                <option value="bug">${escapeHtml(t.contact.fields.types.bug)}</option>
                <option value="suggestion">${escapeHtml(t.contact.fields.types.suggestion)}</option>
                <option value="security">${escapeHtml(t.contact.fields.types.security)}</option>
              </select>
            </div>

            <div class="field" style="margin-top:1rem;">
              <label for="contact-message" class="field-label">${escapeHtml(t.contact.fields.message)}</label>
              <textarea
                id="contact-message"
                name="message"
                class="textarea"
                required
                minlength="10"
                maxlength="3000"
                placeholder="${escapeHtml(t.contact.fields.messagePlaceholder)}"
              ></textarea>
              <span class="field-error" data-error="message"></span>
            </div>

            <!-- Simple spam honeypot -->
            <div class="sr-only" aria-hidden="true">
              <label for="contact-website">Website</label>
              <input id="contact-website" name="website" type="text" tabindex="-1" autocomplete="off" />
            </div>

            <div id="contact-status" style="margin-top:1rem;"></div>

            <div style="margin-top:1.25rem;display:flex;flex-direction:column;gap:0.7rem;">
              <button type="submit" id="contact-submit-btn" class="btn btn--primary btn--full">
                <span>${escapeHtml(t.contact.fields.submit)}</span>
                ${icon('arrowRight')}
              </button>
              <p class="field-hint">${escapeHtml(t.contact.privacyHint)} <a href="/privacy" class="text-link" data-link>${escapeHtml(t.nav.privacy)}</a></p>
            </div>
          </form>
        </div>
      </div>
    </section>
  `;
}
