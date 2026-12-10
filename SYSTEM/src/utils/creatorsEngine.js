// ==========================================================================
// NINTAVUR CHESS UNION - CREATORS CREATION ENGINE
// ==========================================================================
// Manages:
// 1. Universal Company / Brand Name, Logo & Dashboard Animation Video Sync
// 2. Per-Page & Global Visual Customizer (Page Colors, Card Colors, Font
//    Colors, Font Style/Family, Font Size, Boldness/Weight, Italic)
// 3. Dynamic Sidebar Page Manager (Add Custom Pages, Edit/Rename Any Page
//    in both Sidebar & Page Header, Delete/Hide Any Page, Restore Pages)
// ==========================================================================

const STORAGE_KEY = 'ncu_creators_config_v1';
const MEDIA_DB_NAME = 'ncu_creators_media_v1';
const MEDIA_STORE_NAME = 'media_assets';

// In-memory cache for large media (e.g. uploaded MP4 dashboard video or high-res logo)
const MEDIA_CACHE = {
  logoUrl: null,
  dashboardVideoUrl: null,
  dashboardVideoType: null,
  hydrated: false
};

function openMediaDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('No IndexedDB'));
    const req = indexedDB.open(MEDIA_DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(MEDIA_STORE_NAME)) {
        db.createObjectStore(MEDIA_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCreatorsMedia(key, value) {
  MEDIA_CACHE[key] = value;
  try {
    const db = await openMediaDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
      const st = tx.objectStore(MEDIA_STORE_NAME);
      if (value === null || value === undefined || value === '') {
        st.delete(key);
      } else {
        st.put(value, key);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.warn('[CreatorsEngine] Media DB save notice:', e);
  }
}

export async function loadCreatorsMedia(key) {
  if (MEDIA_CACHE[key]) return MEDIA_CACHE[key];
  try {
    const db = await openMediaDb();
    const val = await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE_NAME, 'readonly');
      const st = tx.objectStore(MEDIA_STORE_NAME);
      const r = st.get(key);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => reject(r.error);
    });
    if (val) MEDIA_CACHE[key] = val;
    return val;
  } catch (_) {
    return null;
  }
}

export async function hydrateCreatorsMedia(store) {
  try {
    const [logoUrl, videoUrl, videoType] = await Promise.all([
      loadCreatorsMedia('logoUrl'),
      loadCreatorsMedia('dashboardVideoUrl'),
      loadCreatorsMedia('dashboardVideoType')
    ]);
    if (logoUrl) {
      MEDIA_CACHE.logoUrl = logoUrl;
      if (store && store.settings) {
        store.settings.logoUrl = logoUrl;
        store.settings.companyLogoLeftUrl = logoUrl;
      }
    }
    if (videoUrl) {
      MEDIA_CACHE.dashboardVideoUrl = videoUrl;
      MEDIA_CACHE.dashboardVideoType = videoType || 'video/mp4';
      if (store && store.settings) {
        store.settings.dashboardVideoUrl = videoUrl;
        store.settings.dashboardVideoType = MEDIA_CACHE.dashboardVideoType;
      }
    }
    MEDIA_CACHE.hydrated = true;
    applyCreatorsBrandAndPageStyle(store);
  } catch (_) {}
}

export const AVAILABLE_FONTS = [
  { label: 'Default (Inter)', value: "'Inter', sans-serif" },
  { label: 'Plus Jakarta Sans', value: "'Plus Jakarta Sans', sans-serif" },
  { label: 'Outfit (Modern Geometric)', value: "'Outfit', sans-serif" },
  { label: 'Cinzel (Royal Chess Serif)', value: "'Cinzel', serif" },
  { label: 'Playfair Display (Editorial)', value: "'Playfair Display', serif" },
  { label: 'Cormorant Garamond (Classic)', value: "'Cormorant Garamond', serif" },
  { label: 'JetBrains Mono (Technical)', value: "'JetBrains Mono', monospace" },
  { label: 'Fira Code', value: "'Fira Code', monospace" },
  { label: 'Georgia (Classic Serif)', value: "Georgia, serif" },
  { label: 'System Sans-Serif', value: "system-ui, -apple-system, sans-serif" }
];

export const AVAILABLE_ICONS = [
  { id: 'layout-dashboard', label: 'Dashboard Grid' },
  { id: 'users', label: 'People / Students' },
  { id: 'file-text', label: 'Document / Sheet' },
  { id: 'boxes', label: 'Boxes / Inventory' },
  { id: 'shopping-cart', label: 'Cart / POS' },
  { id: 'receipt', label: 'Invoice / Receipt' },
  { id: 'credit-card', label: 'Payments / Card' },
  { id: 'package-plus', label: 'Add Package' },
  { id: 'bar-chart-3', label: 'Analytics Chart' },
  { id: 'trending-up', label: 'Growth / Trend' },
  { id: 'sparkles', label: 'Sparkles / Star' },
  { id: 'truck', label: 'Delivery / Supplier' },
  { id: 'settings', label: 'Settings Gear' }
];

export function getCompanyLogoUrl(store) {
  const cfg = getCreatorsConfig(store);
  const raw =
    MEDIA_CACHE.logoUrl ||
    cfg?.brand?.logoUrl ||
    store?.settings?.logoUrl ||
    store?.settings?.companyLogoLeftUrl ||
    '';
  if (!raw || raw.includes('group_of_company_logo') || raw.includes('pro_knights_logo') || raw === '/favicon.svg') {
    return '/assets/nintavur_chess_union_logo.png';
  }
  return raw;
}

export function getDashboardVideoConfig(store) {
  const cfg = getCreatorsConfig(store);
  const url =
    MEDIA_CACHE.dashboardVideoUrl ||
    cfg?.brand?.dashboardVideoUrl ||
    store?.settings?.dashboardVideoUrl ||
    '';
  const type =
    MEDIA_CACHE.dashboardVideoType ||
    cfg?.brand?.dashboardVideoType ||
    store?.settings?.dashboardVideoType ||
    (url.startsWith('data:image/') || /\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(url) ? 'image' : 'video/mp4');
  return { url, type };
}

export function getCreatorsConfig(store) {
  let saved = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch (_) {}

  const fromStore = store?.settings?.creatorsConfig || {};
  const activeSource = saved || fromStore || {};
  const merged = {
    brand: {
      companyName: activeSource?.brand?.companyName || store?.settings?.companyName || 'NINTAVUR CHESS UNION',
      subtitle: activeSource?.brand?.subtitle || store?.settings?.brandSubtitle || 'ACADEMY MANAGEMENT',
      hubBadge: activeSource?.brand?.hubBadge || store?.settings?.brandHubBadge || 'ACADEMY HUB',
      welcomeTagline: activeSource?.brand?.welcomeTagline || store?.settings?.brandWelcomeTagline || 'Live Academy, Inventory & Billing Management System',
      adminName: activeSource?.brand?.adminName || store?.currentUser?.name || 'Nintavur Chess Admin',
      avatarInitials: (activeSource?.brand?.avatarInitials && activeSource.brand.avatarInitials !== 'PK' ? activeSource.brand.avatarInitials : '') || (store?.currentUser?.avatar && store.currentUser.avatar !== 'PK' ? store.currentUser.avatar : '') || 'NC',
      whatsappNumber: activeSource?.brand?.whatsappNumber || store?.settings?.whatsappNumber || store?.settings?.phone || '',
      whatsappRouteMode: activeSource?.brand?.whatsappRouteMode || store?.settings?.whatsappRouteMode || 'recipient_or_default',
      logoUrl: MEDIA_CACHE.logoUrl || activeSource?.brand?.logoUrl || store?.settings?.logoUrl || '',
      dashboardVideoUrl: MEDIA_CACHE.dashboardVideoUrl || activeSource?.brand?.dashboardVideoUrl || store?.settings?.dashboardVideoUrl || '',
      dashboardVideoType: MEDIA_CACHE.dashboardVideoType || activeSource?.brand?.dashboardVideoType || store?.settings?.dashboardVideoType || ''
    },
    pageOverrides: { ...(fromStore?.pageOverrides || {}), ...(saved?.pageOverrides || {}) },
    customPages: Array.isArray(activeSource?.customPages) ? [...activeSource.customPages] : [],
    pageOrder: Array.isArray(activeSource?.pageOrder) ? [...activeSource.pageOrder] : [],
    groupOrder: Array.isArray(activeSource?.groupOrder) ? [...activeSource.groupOrder] : [],
    pageStyles: { ...(fromStore?.pageStyles || {}), ...(saved?.pageStyles || {}) }
  };
  return merged;
}

export function resolveWhatsAppTargetPhone(recipientPhone, store) {
  const effectiveStore = store || (typeof window !== 'undefined' ? window.__ttsStore : null);
  const cfg = getCreatorsConfig(effectiveStore);
  const masterPhone = String(cfg?.brand?.whatsappNumber || effectiveStore?.settings?.whatsappNumber || '').trim();
  const mode = cfg?.brand?.whatsappRouteMode || effectiveStore?.settings?.whatsappRouteMode || 'recipient_or_default';
  const rec = String(recipientPhone || '').trim();
  if (mode === 'always_default' && masterPhone) {
    return masterPhone;
  }
  return rec || masterPhone;
}

export function saveCreatorsConfig(store, config) {
  if (!config) return;

  // Create a lightweight copy for localStorage so huge base64 videos don't exceed localStorage 5MB quota
  const storageCopy = JSON.parse(JSON.stringify(config));
  if (storageCopy.brand) {
    if (storageCopy.brand.logoUrl && storageCopy.brand.logoUrl.length > 350000) {
      MEDIA_CACHE.logoUrl = storageCopy.brand.logoUrl;
      saveCreatorsMedia('logoUrl', storageCopy.brand.logoUrl);
      storageCopy.brand.logoUrl = '__IDB_LOGO__';
    } else if (storageCopy.brand.logoUrl !== undefined && storageCopy.brand.logoUrl !== '__IDB_LOGO__') {
      MEDIA_CACHE.logoUrl = storageCopy.brand.logoUrl;
      saveCreatorsMedia('logoUrl', storageCopy.brand.logoUrl);
    }

    if (storageCopy.brand.dashboardVideoUrl && storageCopy.brand.dashboardVideoUrl.length > 250000) {
      MEDIA_CACHE.dashboardVideoUrl = storageCopy.brand.dashboardVideoUrl;
      MEDIA_CACHE.dashboardVideoType = storageCopy.brand.dashboardVideoType || 'video/mp4';
      saveCreatorsMedia('dashboardVideoUrl', storageCopy.brand.dashboardVideoUrl);
      saveCreatorsMedia('dashboardVideoType', MEDIA_CACHE.dashboardVideoType);
      storageCopy.brand.dashboardVideoUrl = '__IDB_VIDEO__';
    } else if (storageCopy.brand.dashboardVideoUrl !== undefined && storageCopy.brand.dashboardVideoUrl !== '__IDB_VIDEO__') {
      MEDIA_CACHE.dashboardVideoUrl = storageCopy.brand.dashboardVideoUrl;
      MEDIA_CACHE.dashboardVideoType = storageCopy.brand.dashboardVideoType || '';
      saveCreatorsMedia('dashboardVideoUrl', storageCopy.brand.dashboardVideoUrl);
      saveCreatorsMedia('dashboardVideoType', MEDIA_CACHE.dashboardVideoType);
    }
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storageCopy));
  } catch (e) {
    console.warn('[CreatorsEngine] LocalStorage save notice:', e);
  }

  if (store) {
    if (!store.settings) store.settings = {};
    store.settings.creatorsConfig = storageCopy;
    if (config.brand) {
      if (config.brand.companyName) {
        store.settings.companyName = config.brand.companyName;
        store.settings.compName = config.brand.companyName;
      }
      if (config.brand.subtitle !== undefined) {
        store.settings.brandSubtitle = config.brand.subtitle;
      }
      if (config.brand.hubBadge !== undefined) {
        store.settings.brandHubBadge = config.brand.hubBadge;
      }
      if (config.brand.welcomeTagline !== undefined) {
        store.settings.brandWelcomeTagline = config.brand.welcomeTagline;
      }
      if (config.brand.whatsappNumber !== undefined) {
        store.settings.whatsappNumber = config.brand.whatsappNumber;
      }
      if (config.brand.whatsappRouteMode !== undefined) {
        store.settings.whatsappRouteMode = config.brand.whatsappRouteMode;
      }
      const effectiveLogo = MEDIA_CACHE.logoUrl || (config.brand.logoUrl !== '__IDB_LOGO__' ? config.brand.logoUrl : '');
      if (effectiveLogo !== undefined) {
        store.settings.logoUrl = effectiveLogo || '/assets/nintavur_chess_union_logo.png';
        store.settings.companyLogoLeftUrl = effectiveLogo || '/assets/nintavur_chess_union_logo.png';
      }
      if (config.brand.adminName && store.currentUser) {
        store.currentUser.name = config.brand.adminName;
      }
      if (config.brand.avatarInitials && store.currentUser) {
        store.currentUser.avatar = config.brand.avatarInitials;
      }
      if (typeof store.saveCurrentUserSession === 'function' && store.currentUser) {
        store.saveCurrentUserSession(store.currentUser);
      }
    }
    if (typeof store.updateSettings === 'function') {
      store.updateSettings({
        companyName: store.settings.companyName,
        compName: store.settings.compName,
        brandSubtitle: store.settings.brandSubtitle,
        brandHubBadge: store.settings.brandHubBadge,
        brandWelcomeTagline: store.settings.brandWelcomeTagline,
        whatsappNumber: store.settings.whatsappNumber,
        whatsappRouteMode: store.settings.whatsappRouteMode,
        logoUrl: store.settings.logoUrl,
        companyLogoLeftUrl: store.settings.companyLogoLeftUrl,
        creatorsConfig: storageCopy
      });
    } else if (typeof store.persist === 'function') {
      store.persist(true, 'Creators Creation Update');
    }
  }
}

/**
 * Computes the effective sidebar navigation groups after applying:
 * - Renamed page labels (`pageOverrides[id].label`)
 * - Deleted/hidden pages (`pageOverrides[id].deleted === true`)
 * - Newly added custom pages (`customPages`)
 */
export function getEffectiveNavGroups(baseGroups, store) {
  const cfg = getCreatorsConfig(store);
  const overrides = cfg.pageOverrides || {};
  const customPages = cfg.customPages || [];

  const clonedGroups = (baseGroups || []).map(g => ({
    ...g,
    items: (g.items || [])
      .filter(item => !overrides[item.id]?.deleted)
      .map(item => ({
        ...item,
        label: overrides[item.id]?.label || item.label
      }))
  }));

  // Append custom pages into their target groups (or a CUSTOM group)
  customPages.forEach(cp => {
    if (!cp || !cp.id || overrides[cp.id]?.deleted) return;
    const effectiveLabel = overrides[cp.id]?.label || cp.label || 'Custom Page';
    const targetGroupId = (cp.groupId || 'main').toLowerCase();
    let group = clonedGroups.find(g => g.id === targetGroupId);
    if (!group) {
      group = { id: targetGroupId, label: targetGroupId.toUpperCase(), items: [] };
      clonedGroups.push(group);
    }
    if (!group.items.some(i => i.id === cp.id)) {
      group.items.push({
        id: cp.id,
        label: effectiveLabel,
        icon: cp.icon || 'sparkles',
        isCustomPage: true
      });
    }
  });

  // Apply custom page ordering within each group if configured
  const orderList = Array.isArray(cfg.pageOrder) ? cfg.pageOrder : [];
  if (orderList.length > 0) {
    const orderMap = new Map(orderList.map((id, idx) => [id, idx]));
    clonedGroups.forEach(group => {
      if (Array.isArray(group.items) && group.items.length > 1) {
        group.items.sort((a, b) => {
          const ia = orderMap.has(a.id) ? orderMap.get(a.id) : 9999;
          const ib = orderMap.has(b.id) ? orderMap.get(b.id) : 9999;
          return ia - ib;
        });
      }
    });
  }

  // Keep only groups that have at least 1 item
  const nonEmptyGroups = clonedGroups.filter(g => Array.isArray(g.items) && g.items.length > 0);

  // Apply custom sidebar category/group ordering if configured
  const groupOrderList = Array.isArray(cfg.groupOrder) ? cfg.groupOrder : [];
  if (groupOrderList.length > 0) {
    const groupOrderMap = new Map(groupOrderList.map((id, idx) => [id, idx]));
    nonEmptyGroups.sort((a, b) => {
      const ia = groupOrderMap.has(a.id) ? groupOrderMap.get(a.id) : 9999;
      const ib = groupOrderMap.has(b.id) ? groupOrderMap.get(b.id) : 9999;
      return ia - ib;
    });
  }

  return nonEmptyGroups;
}

/**
 * Returns flat list of all active pages (for the Page Style Customizer dropdown and Page Manager)
 */
export function getAllCustomizablePages(baseGroups, store) {
  const effectiveGroups = getEffectiveNavGroups(baseGroups, store);
  const pages = [];
  effectiveGroups.forEach(g => {
    (g.items || []).forEach(item => {
      if (item.isAction) return;
      pages.push({
        id: item.id,
        label: item.label,
        groupId: g.id,
        groupLabel: g.label,
        icon: item.icon || 'boxes',
        isCustomPage: Boolean(item.isCustomPage)
      });
    });
  });
  return pages;
}

/**
 * Builds high-priority CSS rules for a given page style config object
 */
function buildStyleRulesForSelector(selector, st) {
  if (!st || typeof st !== 'object') return '';
  const rules = [];
  const cardRules = [];
  const textRules = [];
  const headingRules = [];
  const btnRules = [];

  if (st.pageBg) {
    rules.push(`background: ${st.pageBg} !important;`);
    rules.push(`background-color: ${st.pageBg} !important;`);
  }
  if (st.fontFamily) {
    rules.push(`font-family: ${st.fontFamily} !important;`);
    textRules.push(`font-family: ${st.fontFamily} !important;`);
    headingRules.push(`font-family: ${st.fontFamily} !important;`);
  }
  if (st.fontSize) {
    rules.push(`font-size: ${st.fontSize}px !important;`);
    textRules.push(`font-size: ${st.fontSize}px !important;`);
  }
  if (st.fontColor) {
    rules.push(`color: ${st.fontColor} !important;`);
    textRules.push(`color: ${st.fontColor} !important;`);
  }
  if (st.fontWeight) {
    rules.push(`font-weight: ${st.fontWeight} !important;`);
    textRules.push(`font-weight: ${st.fontWeight} !important;`);
  }
  if (st.forceBold) {
    rules.push(`font-weight: 700 !important;`);
    textRules.push(`font-weight: 700 !important;`);
    headingRules.push(`font-weight: 800 !important;`);
  }
  if (st.fontStyle && st.fontStyle !== 'normal') {
    rules.push(`font-style: ${st.fontStyle} !important;`);
    textRules.push(`font-style: ${st.fontStyle} !important;`);
    headingRules.push(`font-style: ${st.fontStyle} !important;`);
  }
  if (st.headingColor || st.accentColor) {
    headingRules.push(`color: ${st.headingColor || st.accentColor} !important;`);
  } else if (st.fontColor) {
    headingRules.push(`color: ${st.fontColor} !important;`);
  }
  if (st.cardBg) {
    cardRules.push(`background: ${st.cardBg} !important;`);
    cardRules.push(`background-color: ${st.cardBg} !important;`);
  }
  if (st.accentColor) {
    btnRules.push(`background: ${st.accentColor} !important;`);
    btnRules.push(`border-color: ${st.accentColor} !important;`);
  }

  let css = '';
  if (rules.length > 0) {
    css += `
      ${selector},
      ${selector} .erp-viewport,
      ${selector} #viewport-container,
      ${selector} #viewport-container > div,
      ${selector} .tts-dash-scope,
      ${selector} .tts-settings-scope,
      ${selector} .erp-view-container,
      ${selector} .pos-main-container {
        ${rules.join('\n        ')}
      }
    `;
  }
  if (cardRules.length > 0) {
    css += `
      ${selector} .tts-card,
      ${selector} .tts-dash-card,
      ${selector} . tts-hero-banner-inner,
      ${selector} #hero-banner-visual,
      ${selector} .erp-card,
      ${selector} .pos-card,
      ${selector} .stat-card,
      ${selector} .settings-card,
      ${selector} .NCU-custom-page-card,
      ${selector} .tts-table-wrap,
      ${selector} table tbody tr td {
        ${cardRules.join('\n        ')}
      }
    `;
  }
  if (headingRules.length > 0) {
    css += `
      ${selector} #viewport-container h1:not(#panel-creators_creation *),
      ${selector} #viewport-container h2:not(#panel-creators_creation *),
      ${selector} #viewport-container h3:not(#panel-creators_creation *),
      ${selector} #viewport-container h4:not(#panel-creators_creation *),
      ${selector} #viewport-container .tts-card-title:not(#panel-creators_creation *),
      ${selector} #viewport-container .tts-page-title:not(#panel-creators_creation *) {
        ${headingRules.join('\n        ')}
      }
    `;
  }
  if (textRules.length > 0) {
    css += `
      ${selector} #viewport-container p:not(#panel-creators_creation *),
      ${selector} #viewport-container span:not(.sidebar-badge):not(.badge):not(.tts-badge-pill):not(#panel-creators_creation *),
      ${selector} #viewport-container td:not(#panel-creators_creation *),
      ${selector} #viewport-container th:not(#panel-creators_creation *),
      ${selector} #viewport-container label:not(#panel-creators_creation *),
      ${selector} #viewport-container div:not(#panel-creators_creation *) {
        ${textRules.join('\n        ')}
      }
    `;
  }
  if (btnRules.length > 0) {
    css += `
      ${selector} #viewport-container .tts-btn-primary:not(#panel-creators_creation *),
      ${selector} #viewport-container .tts-btn-navy-primary:not(#panel-creators_creation *),
      ${selector} #viewport-container #hero-open-pos-btn,
      ${selector} #viewport-container button.btn-primary:not(#panel-creators_creation *) {
        ${btnRules.join('\n        ')}
      }
    `;
  }
  return css;
}

/**
 * Applies Universal Brand Names, Logo, Dashboard Animation Video, Page Renames,
 * and Per-Page CSS Styles to the live DOM
 */
export function applyCreatorsBrandAndPageStyle(store, activeTab = null) {
  if (typeof document === 'undefined') return;
  if (!MEDIA_CACHE.hydrated) {
    MEDIA_CACHE.hydrated = true;
    hydrateCreatorsMedia(store);
  }

  const cfg = getCreatorsConfig(store);
  const brand = cfg.brand || {};
  const companyName = brand.companyName || store?.settings?.companyName || 'NINTAVUR CHESS UNION';
  const subtitle = brand.subtitle || store?.settings?.brandSubtitle || 'ACADEMY MANAGEMENT';
  const hubBadge = brand.hubBadge || store?.settings?.brandHubBadge || 'ACADEMY HUB';
  const welcomeTagline = brand.welcomeTagline || store?.settings?.brandWelcomeTagline || 'Live Academy, Inventory & Billing Management System';
  const avatarInitials = (brand.avatarInitials && brand.avatarInitials !== 'PK' ? brand.avatarInitials : '') || (store?.currentUser?.avatar && store.currentUser.avatar !== 'PK' ? store.currentUser.avatar : '') || 'NC';
  const adminName = brand.adminName || store?.currentUser?.name || 'Nintavur Chess Admin';
  const logoUrl = getCompanyLogoUrl(store);
  const videoCfg = getDashboardVideoConfig(store);

  const currentTab = activeTab || document.getElementById('viewport-container')?.getAttribute('data-active-page') || 'dashboard';

  // 1. Sync Browser Document Title & Favicon
  document.title = `${companyName} | ${subtitle}`;
  if (logoUrl) {
    let fav = document.querySelector('link[rel="icon"]');
    if (fav && fav.getAttribute('href') !== logoUrl) {
      fav.setAttribute('href', logoUrl);
    }
  }

  // 2. Sync Sidebar Brand Elements, Logo & Renamed Labels In-Place
  const sbTitle = document.querySelector('#app-erp-sidebar .sidebar-brand-title');
  if (sbTitle) sbTitle.textContent = companyName;
  const sbSub = document.querySelector('#app-erp-sidebar .sidebar-brand-subtitle');
  if (sbSub) sbSub.textContent = subtitle;
  const sbBrandBtn = document.getElementById('sidebar-brand-btn');
  if (sbBrandBtn) sbBrandBtn.setAttribute('title', companyName);
  const sbLogoImg = document.querySelector('#app-erp-sidebar .sidebar-brand-logo img');
  if (sbLogoImg && logoUrl && sbLogoImg.getAttribute('src') !== logoUrl) {
    sbLogoImg.setAttribute('src', logoUrl);
  }
  const sbUserName = document.querySelector('#app-erp-sidebar .sidebar-user-name');
  if (sbUserName) sbUserName.textContent = adminName;
  const sbDropName = document.querySelector('#app-erp-sidebar .dropdown-name');
  if (sbDropName) sbDropName.textContent = adminName;
  const sbAvatar = document.querySelector('#app-erp-sidebar .sidebar-user-avatar');
  if (sbAvatar) sbAvatar.textContent = avatarInitials;
  const sbDropAvatar = document.querySelector('#app-erp-sidebar .dropdown-avatar');
  if (sbDropAvatar) sbDropAvatar.textContent = avatarInitials;

  // Sync TopHeader avatar initials and user name if present
  const topAvatar = document.querySelector('#top-header-container .header-user-avatar, #top-header-container .user-avatar-circle');
  if (topAvatar) topAvatar.textContent = avatarInitials;

  // Sync Dashboard Brand Elements, Logo & Animation Video In-Place
  const dashLogoImg = document.querySelector('#hero-banner-visual img');
  if (dashLogoImg && logoUrl && dashLogoImg.getAttribute('src') !== logoUrl) {
    dashLogoImg.setAttribute('src', logoUrl);
  }
  const dashBadge = document.querySelector('.NCU-dynamic-hub-badge');
  if (dashBadge) dashBadge.textContent = hubBadge;
  const dashTagline = document.querySelector('.NCU-dynamic-welcome-tagline');
  if (dashTagline) {
    const todayFormatted = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    dashTagline.innerHTML = `${todayFormatted} &nbsp;|&nbsp; ${welcomeTagline}`;
  }
  const dashPlat = document.querySelector('.NCU-dynamic-cockpit-platinum');
  if (dashPlat) dashPlat.textContent = `${companyName.toUpperCase()} PLATINUM`;
  const dashTreas = document.querySelector('.NCU-dynamic-cockpit-treasury');
  if (dashTreas) dashTreas.textContent = `${companyName.toUpperCase()} TREASURY`;
  const dashFooter = document.querySelector('.NCU-dynamic-footer-copy');
  if (dashFooter) dashFooter.textContent = `© 2026 ${companyName}. All rights reserved.`;

  // Sync Dashboard Right-Side Animation Video / Banner Card
  const wordmarkCard = document.querySelector('.tts-wordmark-card');
  if (wordmarkCard && videoCfg.url) {
    const currentMediaAttr = wordmarkCard.getAttribute('data-NCU-media-src');
    if (currentMediaAttr !== videoCfg.url) {
      wordmarkCard.setAttribute('data-NCU-media-src', videoCfg.url);
      if (videoCfg.type === 'image') {
        wordmarkCard.innerHTML = `
          <img
            id="tts-corporate-brand-banner-img"
            src="${videoCfg.url}"
            alt="${companyName}"
            style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: 11px; display: block;"
          />
        `;
      } else {
        wordmarkCard.innerHTML = `
          <video
            id="tts-corporate-brand-video"
            src="${videoCfg.url}"
            autoplay
            loop
            muted
            playsinline
            webkit-playsinline
            preload="auto"
            style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: 11px; display: block;"
          >
            <source src="${videoCfg.url}" type="${videoCfg.type || 'video/mp4'}" />
          </video>
        `;
        const vidEl = wordmarkCard.querySelector('video');
        if (vidEl) {
          vidEl.muted = true;
          vidEl.play().catch(() => {});
        }
      }
    }
  }

  // 3. Sync Renamed Page Titles in Left Sidebar AND inside the Active Page Heading
  const overrides = cfg.pageOverrides || {};
  document.querySelectorAll('#app-erp-sidebar .sidebar-nav-item[data-tab]').forEach(btn => {
    const tabId = btn.getAttribute('data-tab');
    if (tabId && overrides[tabId]?.label) {
      const lblEl = btn.querySelector('.sidebar-nav-label');
      if (lblEl) lblEl.textContent = overrides[tabId].label;
      btn.setAttribute('data-title', overrides[tabId].label);
      btn.setAttribute('aria-label', overrides[tabId].label);
    }
  });

  if (currentTab && overrides[currentTab]?.label && currentTab !== 'dashboard' && currentTab !== 'settings') {
    const pageHeading = document.querySelector(
      '#viewport-container .tts-page-title, #viewport-container .view-header h1, #viewport-container .page-header h1, #viewport-container h1, #viewport-container h2'
    );
    if (pageHeading && !pageHeading.closest('#panel-creators_creation')) {
      pageHeading.textContent = overrides[currentTab].label;
    }
  }

  // 4. Set data-active-page attribute on viewport and main wrapper
  const viewport = document.getElementById('viewport-container');
  const mainWrapper = document.querySelector('.erp-main-wrapper');
  if (viewport) viewport.setAttribute('data-active-page', currentTab);
  if (mainWrapper) mainWrapper.setAttribute('data-active-page', currentTab);

  // 5. Build & Inject Dynamic Stylesheet for Global ('__global__' / 'all') + Per-Page styles
  let styleEl = document.getElementById('NCU-creators-dynamic-style');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'NCU-creators-dynamic-style';
    document.head.appendChild(styleEl);
  }

  const allStyles = cfg.pageStyles || {};
  let cssText = '';

  const globalSt = allStyles.__global__ || allStyles.all;
  if (globalSt && Object.keys(globalSt).length > 0) {
    cssText += buildStyleRulesForSelector('.erp-main-wrapper', globalSt);
  }

  Object.keys(allStyles).forEach(pageId => {
    if (pageId === '__global__' || pageId === 'all') return;
    const pageSt = allStyles[pageId];
    if (pageSt && Object.keys(pageSt).length > 0) {
      cssText += buildStyleRulesForSelector(`.erp-main-wrapper[data-active-page="${pageId}"]`, pageSt);
    }
  });

  styleEl.textContent = cssText;
}

/**
 * Renders a user-created custom sidebar page
 */
export function renderCustomCreatedPage(container, store, pageId, onNavigate) {
  const cfg = getCreatorsConfig(store);
  const customPage = (cfg.customPages || []).find(p => p.id === pageId);
  const override = (cfg.pageOverrides || {})[pageId] || {};
  const pageTitle = override.label || customPage?.label || 'Custom Page';
  const pageSubtitle = customPage?.subtitle || `Custom workspace page in ${cfg.brand?.companyName || 'NINTAVUR CHESS UNION'}`;
  const pageContent = customPage?.content || '';

  container.innerHTML = `
    <div class="NCU-custom-page-wrap" style="padding: 1.75rem 2rem; max-width: 1280px; margin: 0 auto;">
      <div class="NCU-custom-page-card tts-card" style="padding: 1.75rem; border-radius: 14px; border: 1px solid rgba(148, 163, 184, 0.22); background: var(--card-bg, #ffffff); box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.25rem; padding-bottom: 1rem; border-bottom: 1px solid rgba(148, 163, 184, 0.18);">
          <div>
            <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; padding: 3px 9px; border-radius: 6px; background: #eff6ff; color: #1d68f0; margin-bottom: 6px;">
              ${(customPage?.groupId || 'CUSTOM').toUpperCase()} PAGE
            </span>
            <h1 class="tts-page-title" style="margin: 0; font-size: 24px; font-weight: 800; color: #0f172a;">${pageTitle}</h1>
            <p style="margin: 4px 0 0 0; font-size: 13px; color: #64748b;">${pageSubtitle}</p>
          </div>
          <div style="display: flex; gap: 0.5rem;">
            <button type="button" id="NCU-custom-page-customize-btn" class="tts-btn-outline" style="padding: 8px 14px; border-radius: 8px; font-size: 12.5px; font-weight: 600; cursor: pointer;">
              Customize Page Style &amp; Settings
            </button>
          </div>
        </div>

        <div style="margin-bottom: 1rem;">
          <label style="display: block; font-size: 12.5px; font-weight: 700; margin-bottom: 6px; color: #334155;">Page Notes / Workspace Content</label>
          <textarea id="NCU-custom-page-notes" rows="10" placeholder="Write content, notes, schedules, or instructions for ${pageTitle}..." style="width: 100%; padding: 12px 14px; border-radius: 10px; border: 1px solid #cbd5e1; font-size: 14px; line-height: 1.5; font-family: inherit; resize: vertical;">${pageContent}</textarea>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 0.5rem;">
          <button type="button" id="NCU-custom-page-save-btn" class="tts-btn-primary" style="padding: 9px 18px; border-radius: 8px; font-size: 13px; font-weight: 700; cursor: pointer; background: #1d68f0; color: #fff; border: none;">
            Save Page Content
          </button>
        </div>
      </div>
    </div>
  `;

  const customizeBtn = container.querySelector('#NCU-custom-page-customize-btn');
  if (customizeBtn) {
    customizeBtn.onclick = () => {
      try {
        sessionStorage.setItem('pkca_selected_style_page', pageId);
      } catch (_) {}
      window.location.hash = '#/settings/creators_creation';
      if (typeof onNavigate === 'function') onNavigate('settings');
    };
  }

  const saveBtn = container.querySelector('#NCU-custom-page-save-btn');
  const notesEl = container.querySelector('#NCU-custom-page-notes');
  if (saveBtn && notesEl) {
    saveBtn.onclick = () => {
      const latestCfg = getCreatorsConfig(store);
      latestCfg.customPages = (latestCfg.customPages || []).map(p =>
        p.id === pageId ? { ...p, content: notesEl.value } : p
      );
      saveCreatorsConfig(store, latestCfg);
      saveBtn.textContent = 'Saved!';
      setTimeout(() => { saveBtn.textContent = 'Save Page Content'; }, 1500);
    };
  }
}
