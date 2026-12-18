// ==========================================================================
// NINTAVUR CHESS UNION — INTERNATIONAL TEACHING EXPERIENCE & COUNTRY FLAGS
// Shared catalog, flag renderer (FlagCDN + offline code-badge fallback),
// compact profile badge strip, and Super Admin country picker widget.
// ==========================================================================
import { escapeHtml } from './helpers.js';

export const QUICK_INTL_COUNTRY_CODES = ['LK', 'IN', 'AE', 'QA', 'SA', 'GB', 'US', 'SG', 'MY', 'AU', 'CA', 'DE', 'MV'];

export const WORLD_COUNTRIES = [
  { code: 'AF', name: 'Afghanistan' },
  { code: 'AL', name: 'Albania' },
  { code: 'DZ', name: 'Algeria' },
  { code: 'AR', name: 'Argentina' },
  { code: 'AM', name: 'Armenia' },
  { code: 'AU', name: 'Australia' },
  { code: 'AT', name: 'Austria' },
  { code: 'AZ', name: 'Azerbaijan' },
  { code: 'BH', name: 'Bahrain' },
  { code: 'BD', name: 'Bangladesh' },
  { code: 'BY', name: 'Belarus' },
  { code: 'BE', name: 'Belgium' },
  { code: 'BT', name: 'Bhutan' },
  { code: 'BO', name: 'Bolivia' },
  { code: 'BA', name: 'Bosnia & Herzegovina' },
  { code: 'BR', name: 'Brazil' },
  { code: 'BN', name: 'Brunei' },
  { code: 'BG', name: 'Bulgaria' },
  { code: 'KH', name: 'Cambodia' },
  { code: 'CM', name: 'Cameroon' },
  { code: 'CA', name: 'Canada' },
  { code: 'CL', name: 'Chile' },
  { code: 'CN', name: 'China' },
  { code: 'CO', name: 'Colombia' },
  { code: 'CR', name: 'Costa Rica' },
  { code: 'HR', name: 'Croatia' },
  { code: 'CU', name: 'Cuba' },
  { code: 'CY', name: 'Cyprus' },
  { code: 'CZ', name: 'Czechia' },
  { code: 'DK', name: 'Denmark' },
  { code: 'DO', name: 'Dominican Republic' },
  { code: 'EC', name: 'Ecuador' },
  { code: 'EG', name: 'Egypt' },
  { code: 'EE', name: 'Estonia' },
  { code: 'ET', name: 'Ethiopia' },
  { code: 'FI', name: 'Finland' },
  { code: 'FR', name: 'France' },
  { code: 'GE', name: 'Georgia' },
  { code: 'DE', name: 'Germany' },
  { code: 'GH', name: 'Ghana' },
  { code: 'GR', name: 'Greece' },
  { code: 'HK', name: 'Hong Kong' },
  { code: 'HU', name: 'Hungary' },
  { code: 'IS', name: 'Iceland' },
  { code: 'IN', name: 'India' },
  { code: 'ID', name: 'Indonesia' },
  { code: 'IR', name: 'Iran' },
  { code: 'IQ', name: 'Iraq' },
  { code: 'IE', name: 'Ireland' },
  { code: 'IL', name: 'Israel' },
  { code: 'IT', name: 'Italy' },
  { code: 'JM', name: 'Jamaica' },
  { code: 'JP', name: 'Japan' },
  { code: 'JO', name: 'Jordan' },
  { code: 'KZ', name: 'Kazakhstan' },
  { code: 'KE', name: 'Kenya' },
  { code: 'KW', name: 'Kuwait' },
  { code: 'KG', name: 'Kyrgyzstan' },
  { code: 'LA', name: 'Laos' },
  { code: 'LV', name: 'Latvia' },
  { code: 'LB', name: 'Lebanon' },
  { code: 'LY', name: 'Libya' },
  { code: 'LT', name: 'Lithuania' },
  { code: 'LU', name: 'Luxembourg' },
  { code: 'MY', name: 'Malaysia' },
  { code: 'MV', name: 'Maldives' },
  { code: 'MT', name: 'Malta' },
  { code: 'MU', name: 'Mauritius' },
  { code: 'MX', name: 'Mexico' },
  { code: 'MD', name: 'Moldova' },
  { code: 'MN', name: 'Mongolia' },
  { code: 'ME', name: 'Montenegro' },
  { code: 'MA', name: 'Morocco' },
  { code: 'MM', name: 'Myanmar' },
  { code: 'NP', name: 'Nepal' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'NZ', name: 'New Zealand' },
  { code: 'NG', name: 'Nigeria' },
  { code: 'NO', name: 'Norway' },
  { code: 'OM', name: 'Oman' },
  { code: 'PK', name: 'Pakistan' },
  { code: 'PS', name: 'Palestine' },
  { code: 'PE', name: 'Peru' },
  { code: 'PH', name: 'Philippines' },
  { code: 'PL', name: 'Poland' },
  { code: 'PT', name: 'Portugal' },
  { code: 'QA', name: 'Qatar' },
  { code: 'RO', name: 'Romania' },
  { code: 'RU', name: 'Russia' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'RS', name: 'Serbia' },
  { code: 'SG', name: 'Singapore' },
  { code: 'SK', name: 'Slovakia' },
  { code: 'SI', name: 'Slovenia' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'KR', name: 'South Korea' },
  { code: 'ES', name: 'Spain' },
  { code: 'LK', name: 'Sri Lanka' },
  { code: 'SE', name: 'Sweden' },
  { code: 'CH', name: 'Switzerland' },
  { code: 'TW', name: 'Taiwan' },
  { code: 'TJ', name: 'Tajikistan' },
  { code: 'TZ', name: 'Tanzania' },
  { code: 'TH', name: 'Thailand' },
  { code: 'TN', name: 'Tunisia' },
  { code: 'TR', name: 'Turkey' },
  { code: 'TM', name: 'Turkmenistan' },
  { code: 'AE', name: 'UAE' },
  { code: 'UG', name: 'Uganda' },
  { code: 'UA', name: 'Ukraine' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
  { code: 'UY', name: 'Uruguay' },
  { code: 'UZ', name: 'Uzbekistan' },
  { code: 'VE', name: 'Venezuela' },
  { code: 'VN', name: 'Vietnam' },
  { code: 'YE', name: 'Yemen' },
  { code: 'ZM', name: 'Zambia' },
  { code: 'ZW', name: 'Zimbabwe' }
];

const COUNTRY_NAME_BY_CODE = new Map(WORLD_COUNTRIES.map(c => [c.code, c.name]));

export function resolveCountryName(code) {
  const up = String(code || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(up)) return up;
  if (COUNTRY_NAME_BY_CODE.has(up)) return COUNTRY_NAME_BY_CODE.get(up);
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
      const dn = new Intl.DisplayNames(['en'], { type: 'region' });
      const resolved = dn.of(up);
      if (resolved && resolved !== up) return resolved;
    }
  } catch (_) {}
  return up;
}

export function normalizeInternationalCountries(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  list.forEach((item) => {
    const rawCode = typeof item === 'string' ? item : (item?.code || item?.countryCode || '');
    const code = String(rawCode || '').trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code) || seen.has(code)) return;
    seen.add(code);
    const name = String((typeof item === 'object' && item?.name) || resolveCountryName(code)).trim();
    const note = typeof item === 'object' ? String(item?.note || '').trim().slice(0, 120) : '';
    out.push({ code, name, note });
  });
  return out;
}

export function renderFlagImgHtml(code, name = '', { width = 20, height = 14, radius = '3px' } = {}) {
  const up = String(code || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(up)) return '';
  const lower = up.toLowerCase();
  const label = escapeHtml(name || resolveCountryName(up));
  return `<span style="position:relative;display:inline-flex;align-items:center;justify-content:center;width:${width}px;height:${height}px;border-radius:${radius};overflow:hidden;flex-shrink:0;box-shadow:0 0 0 1px rgba(15,23,42,0.16);background:#1e293b;color:#ffffff;font-size:${Math.max(8, Math.round(height * 0.58))}px;font-weight:800;letter-spacing:0.02em;line-height:1;" title="${label}"><img src="https://flagcdn.com/w40/${lower}.png" alt="${label}" loading="lazy" style="position:relative;z-index:1;width:100%;height:100%;object-fit:cover;display:block;" onerror="this.style.display='none'" /><span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:0;">${up}</span></span>`;
}

export function renderInternationalFlagsBadgeHtml(countries, { compact = true, maxVisible = 6 } = {}) {
  const list = normalizeInternationalCountries(countries);
  if (list.length === 0) return '';
  const namesTitle = `International coaching experience — taught students from: ${list.map(c => c.name).join(', ')}`;

  if (compact) {
    const shown = list.slice(0, maxVisible);
    const extra = list.length - shown.length;
    return `
      <div class="ncu-intl-flags-strip" title="${escapeHtml(namesTitle)}" style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;padding:3px 8px;border-radius:9999px;background:rgba(36,86,201,0.1);border:1px solid rgba(36,86,201,0.22);max-width:100%;">
        <span style="font-size:10.5px;font-weight:700;color:var(--info,#2456c9);letter-spacing:0.02em;white-space:nowrap;">🌍 Intl (${list.length})</span>
        <span style="display:inline-flex;align-items:center;gap:3px;flex-wrap:wrap;">
          ${shown.map(c => renderFlagImgHtml(c.code, c.name, { width: 18, height: 13, radius: '2.5px' })).join('')}
          ${extra > 0 ? `<span style="font-size:10.5px;font-weight:700;color:var(--text-secondary,#64748b);">+${extra}</span>` : ''}
        </span>
      </div>
    `;
  }

  return `
    <div style="display:flex;flex-wrap:wrap;gap:6px;" title="${escapeHtml(namesTitle)}">
      ${list.map(c => `
        <span style="display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:9999px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border,#d0d2d7);font-size:12px;font-weight:600;color:var(--text-primary,#0e0e10);">
          ${renderFlagImgHtml(c.code, c.name, { width: 18, height: 13, radius: '3px' })}
          <span>${escapeHtml(c.name)}</span>
          ${c.note ? `<span style="font-size:11px;font-weight:500;color:var(--text-secondary,#64748b);">· ${escapeHtml(c.note)}</span>` : ''}
        </span>
      `).join('')}
    </div>
  `;
}

export function renderInternationalEditorSectionHtml({ containerId = 'ncu-intl-editor', countries = [], canEdit = true } = {}) {
  const list = normalizeInternationalCountries(countries);
  if (!canEdit) {
    if (list.length === 0) return '';
    return `
      <div style="border:1px solid var(--border,#d0d2d7);border-radius:14px;padding:12px;background:var(--surface-raised,#f2f3f5);display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:13px;color:var(--text-primary);">🌍 International Teaching Experience (Verified by Super Admin)</strong>
          <span class="ds-badge primary" style="font-size:11px;">${list.length} Countr${list.length === 1 ? 'y' : 'ies'}</span>
        </div>
        ${renderInternationalFlagsBadgeHtml(list, { compact: false })}
      </div>
    `;
  }

  return `
    <div id="${escapeHtml(containerId)}" style="border:1.5px solid rgba(36,86,201,0.28);border-radius:14px;padding:12px 14px;background:var(--surface-raised,#f2f3f5);display:flex;flex-direction:column;gap:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <div>
          <strong style="font-size:13.5px;color:var(--text-primary);">🌍 International Student Experience (Super Admin)</strong>
          <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">Add country flags representing where this coach has taught international students.</div>
        </div>
        <span class="ds-badge primary" data-intl-count style="font-size:11px;">${list.length} Countr${list.length === 1 ? 'y' : 'ies'}</span>
      </div>

      <div data-intl-chips style="display:flex;flex-wrap:wrap;gap:6px;min-height:26px;"></div>

      <div style="display:grid;grid-template-columns:1.2fr 1fr auto;gap:8px;align-items:center;">
        <select data-intl-select class="ds-select">
          <option value="">Select country to add...</option>
          ${WORLD_COUNTRIES.map(c => `<option value="${escapeHtml(c.code)}">${escapeHtml(c.name)} (${escapeHtml(c.code)})</option>`).join('')}
        </select>
        <input data-intl-note type="text" class="ds-input" placeholder="Optional note (e.g., Online / U14 Students)" maxlength="100" />
        <button type="button" data-intl-add class="ds-btn ds-btn-primary ds-btn-sm" style="height:40px;white-space:nowrap;">+ Add Flag</button>
      </div>

      <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
        <span style="font-size:11px;font-weight:700;color:var(--text-secondary);">Quick add:</span>
        ${QUICK_INTL_COUNTRY_CODES.map(code => {
          const nm = resolveCountryName(code);
          return `<button type="button" data-intl-quick="${escapeHtml(code)}" class="ds-btn ds-btn-secondary" style="min-height:28px;height:28px;padding:2px 8px;font-size:11.5px;display:inline-flex;align-items:center;gap:5px;">${renderFlagImgHtml(code, nm, { width: 15, height: 11, radius: '2px' })}<span>${escapeHtml(nm)}</span></button>`;
        }).join('')}
      </div>
    </div>
  `;
}

export function renderChessCreatorBadgeHtml(coach, { compact = true } = {}) {
  if (!coach || !coach.isContentCreator) return '';
  const channel = String(coach.contentCreatorChannel || '').trim();
  const rawUrl = String(coach.contentCreatorUrl || '').trim();
  const safeUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : (rawUrl && !/\s/.test(rawUrl) ? `https://${rawUrl}` : '');
  const titleText = channel ? `Chess Content Creator · ${channel}` : 'Official Chess Content Creator';
  const filmSvg = `<svg width="${compact ? 11 : 13}" height="${compact ? 11 : 13}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>`;

  if (compact) {
    return `
      <span class="ncu-creator-badge" title="${escapeHtml(titleText)}" style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:9999px;background:var(--action-bg,#111113);color:var(--action-text,#ffffff);font-size:11px;font-weight:600;letter-spacing:0.01em;white-space:nowrap;">
        ${filmSvg}<span>Chess Content Creator</span>
      </span>
    `;
  }

  const inner = `${filmSvg}<span>Chess Content Creator${channel ? ` · ${escapeHtml(channel)}` : ''}</span>`;
  if (safeUrl) {
    return `
      <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(titleText)}" style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:9999px;background:var(--action-bg,#111113);color:var(--action-text,#ffffff);font-size:12px;font-weight:600;text-decoration:none;white-space:nowrap;">
        ${inner}<span style="opacity:0.75;">↗</span>
      </a>
    `;
  }
  return `
    <span title="${escapeHtml(titleText)}" style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:9999px;background:var(--action-bg,#111113);color:var(--action-text,#ffffff);font-size:12px;font-weight:600;white-space:nowrap;">
      ${inner}
    </span>
  `;
}

export function renderContentCreatorEditorHtml({ prefix = 'ncu-cc', isContentCreator = false, contentCreatorChannel = '', contentCreatorUrl = '', canEdit = true } = {}) {
  if (!canEdit) return '';
  return `
    <div id="${escapeHtml(prefix)}-wrap" style="border:1px solid var(--border,#d0d2d7);border-radius:14px;padding:12px 14px;background:var(--surface-raised,#f2f3f5);display:flex;flex-direction:column;gap:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <div>
          <strong style="font-size:13.5px;color:var(--text-primary);">🎬 Chess Content Creator Badge (Super Admin)</strong>
          <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">Award this badge to coaches who create chess videos, analysis streams, lessons, or educational chess content.</div>
        </div>
        <label style="display:inline-flex;align-items:center;gap:7px;font-size:12.5px;font-weight:600;color:var(--text-primary);cursor:pointer;">
          <input id="${escapeHtml(prefix)}-enabled" type="checkbox" ${isContentCreator ? 'checked' : ''} />
          <span>Active Creator Badge</span>
        </label>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;">
        <div>
          <label class="ds-caption" style="display:block;font-weight:600;margin-bottom:4px;">Platform / Channel Handle (optional)</label>
          <input id="${escapeHtml(prefix)}-channel" type="text" class="ds-input" value="${escapeHtml(contentCreatorChannel || '')}" placeholder="e.g., YouTube @NCUChess · Lichess Studies" maxlength="120" />
        </div>
        <div>
          <label class="ds-caption" style="display:block;font-weight:600;margin-bottom:4px;">Channel / Video Link (optional)</label>
          <input id="${escapeHtml(prefix)}-url" type="url" class="ds-input" value="${escapeHtml(contentCreatorUrl || '')}" placeholder="https://youtube.com/@..." maxlength="300" />
        </div>
      </div>
    </div>
  `;
}

export function bindInternationalEditor(rootEl, { containerId = 'ncu-intl-editor', initialCountries = [], onChange = null } = {}) {
  const wrap = rootEl?.querySelector(`#${containerId}`);
  if (!wrap) return { getCountries: () => normalizeInternationalCountries(initialCountries) };
  let items = normalizeInternationalCountries(initialCountries);

  const renderChips = () => {
    const chipsBox = wrap.querySelector('[data-intl-chips]');
    const countEl = wrap.querySelector('[data-intl-count]');
    if (countEl) countEl.textContent = `${items.length} Countr${items.length === 1 ? 'y' : 'ies'}`;
    if (!chipsBox) return;
    if (items.length === 0) {
      chipsBox.innerHTML = `<span style="font-size:12px;color:var(--text-secondary);">No international student countries added yet. Pick a country below or click Quick add.</span>`;
      return;
    }
    chipsBox.innerHTML = items.map((c, idx) => `
      <span style="display:inline-flex;align-items:center;gap:6px;padding:4px 8px 4px 9px;border-radius:9999px;background:var(--surface,#e6e7ea);border:1px solid var(--border,#d0d2d7);font-size:12px;font-weight:600;color:var(--text-primary);">
        ${renderFlagImgHtml(c.code, c.name, { width: 18, height: 13, radius: '2.5px' })}
        <span>${escapeHtml(c.name)}</span>
        ${c.note ? `<span style="font-size:11px;font-weight:500;color:var(--text-secondary);">· ${escapeHtml(c.note)}</span>` : ''}
        <button type="button" data-intl-remove="${idx}" aria-label="Remove ${escapeHtml(c.name)}" style="background:none;border:none;color:var(--danger,#c02b22);font-weight:800;font-size:13px;cursor:pointer;padding:0 3px;line-height:1;">×</button>
      </span>
    `).join('');

    chipsBox.querySelectorAll('[data-intl-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.intlRemove);
        if (!Number.isNaN(idx)) {
          items.splice(idx, 1);
          renderChips();
          if (typeof onChange === 'function') onChange([...items]);
        }
      });
    });
  };

  const addCountry = (code, note = '') => {
    const up = String(code || '').trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(up)) return;
    const cleanNote = String(note || '').trim().slice(0, 120);
    const existingIdx = items.findIndex(x => x.code === up);
    if (existingIdx >= 0) {
      if (cleanNote) items[existingIdx].note = cleanNote;
    } else {
      items.push({ code: up, name: resolveCountryName(up), note: cleanNote });
    }
    renderChips();
    if (typeof onChange === 'function') onChange([...items]);
  };

  wrap.querySelector('[data-intl-add]')?.addEventListener('click', () => {
    const sel = wrap.querySelector('[data-intl-select]');
    const noteInp = wrap.querySelector('[data-intl-note]');
    const code = sel?.value;
    if (!code) return;
    addCountry(code, noteInp?.value || '');
    if (sel) sel.value = '';
    if (noteInp) noteInp.value = '';
  });

  wrap.querySelectorAll('[data-intl-quick]').forEach(btn => {
    btn.addEventListener('click', () => {
      const noteInp = wrap.querySelector('[data-intl-note]');
      addCountry(btn.dataset.intlQuick, noteInp?.value || '');
      if (noteInp) noteInp.value = '';
    });
  });

  renderChips();
  return {
    getCountries: () => items.map(x => ({ ...x }))
  };
}
