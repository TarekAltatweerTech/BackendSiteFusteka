// Festeka admin panel customization.
//
// Strapi v5 lets us override admin-UI translation strings at boot. We use this
// to rebrand every visible "Strapi" mention to "Festeka" — login page, sidebar,
// notifications, browser tab title, "powered by" footer, etc.
//
// Note: this only renames the UI. The framework name on disk and in package.json
// stays "Strapi" (touching either would break upgrades and node_modules).

const FESTEKA = 'Fusteka';

// Common UI strings that mention "Strapi" verbatim. The key is the i18n key,
// the value is the rebranded label. Anything we don't override falls back to
// the upstream English text — so a future Strapi release that adds new
// "Strapi"-bearing keys will still leak through; the safety net below catches
// those at render time.
const overridesFor = (lang) => {
  const isAr = lang === 'ar';

  return {
    // Browser tab / login page
    'app.components.LeftMenu.navbrand.title': FESTEKA,
    'app.components.LeftMenu.navbrand.workplace': isAr ? 'لوحة الإدارة' : 'Admin Panel',
    'Auth.form.welcome.title': isAr ? `أهلاً بك في ${FESTEKA}` : `Welcome to ${FESTEKA}`,
    'Auth.form.welcome.subtitle': isAr
      ? 'سجّل الدخول إلى حسابك'
      : 'Log in to your account',
    'Auth.form.register.subtitle': isAr
      ? `مرحباً بك في لوحة إدارة ${FESTEKA}. أنشئ حسابك الأول لإدارة المحتوى.`
      : `Welcome to the ${FESTEKA} admin panel. Create your first account to manage content.`,
    'Auth.form.welcomeLogin.title': isAr ? `أهلاً بك في ${FESTEKA}!` : `Welcome to ${FESTEKA}!`,
    'app.components.HomePage.welcome': isAr ? `مرحباً بك في ${FESTEKA}` : `Welcome to ${FESTEKA}`,
    'app.components.HomePage.welcome.again': isAr ? `أهلاً بعودتك إلى ${FESTEKA}` : `Welcome back to ${FESTEKA}`,
    'app.components.HomePage.welcomeBlock.content': isAr
      ? `أهلاً بك في لوحة إدارة ${FESTEKA}.`
      : `Welcome to the ${FESTEKA} admin panel.`,
    'Settings.application.description': isAr
      ? `إعدادات لوحة إدارة ${FESTEKA}`
      : `Configure the ${FESTEKA} admin panel`,
    'Settings.application.strapiVersion': isAr ? `إصدار ${FESTEKA}` : `${FESTEKA} version`,
    'global.name': FESTEKA,
  };
};

const config = {
  locales: ['en', 'ar'],

  // Browser tab title (shown in window/tab and most tooltips)
  head: {
    title: `${FESTEKA} Admin`,
  },

  // Replace the wordmark on the login screen and in the sidebar with the
  // project name. (Drop a custom SVG/PNG into ./extensions or src/admin/assets
  // and import it here to use a real logo file.)
  auth: {
    // logo: require('./assets/festeka-logo.svg'),
  },
  menu: {
    // logo: require('./assets/festeka-logo.svg'),
  },

  translations: {
    en: overridesFor('en'),
    ar: overridesFor('ar'),
  },

  // Hide upstream marketing surface and Strapi-branded UI elements.
  notifications: { releases: false },
  tutorials: false,
};

// =====================================================================
// "Download CV" button — Content Manager edit view of career-application
// =====================================================================
//
// Career-application records are read-only at the data layer (lifecycle
// hooks reject Update/Delete). To keep HR's workflow usable, we surface a
// floating button on every career-application edit view that downloads
// the attached CV.
//
// Download flow (signed-URL pattern):
//   1. The button POSTs to /api/career-applications/<docId>/cv/sign with
//      the admin JWT in the Authorization header. The server verifies the
//      admin, then returns a 5-minute HMAC-signed URL — the admin JWT is
//      NOT echoed into the URL.
//   2. We `window.open()` the returned URL. The browser sends no auth
//      header on the navigation, but the URL itself carries the HMAC
//      signature which the server verifies.
//
// This replaces an earlier Referer-based fallback. A same-origin /admin
// Referer does NOT prove the user is authenticated (the login page lives
// at /admin/auth/login), so we no longer accept it.
//
// The button is injected via a DOM observer so it survives upgrades to
// Strapi's internal injection-zone APIs.
const CAREER_TYPE_UID = 'api::career-application.career-application';
const BUTTON_ID = 'festeka-cv-download-btn';

const readAdminJwt = () => {
  // Strapi v5 stores the admin JWT in one of three places depending on the
  // login flow and "Remember me" choice:
  //   - non-httpOnly cookie `jwtToken` (default session login)
  //   - localStorage `jwtToken` ("Remember me" checked)
  //   - sessionStorage `jwtToken` (older / fallback)
  // The value is sometimes JSON-encoded (`"abc..."`) and sometimes a raw string.
  const sources = [];

  // 1. Cookie — Strapi uses `js-cookie` which is NOT httpOnly, so readable here.
  const cookieMatch = document.cookie.match(/(?:^|;\s*)jwtToken=([^;]+)/);
  if (cookieMatch) sources.push(decodeURIComponent(cookieMatch[1]));

  // 2. localStorage
  const fromLocal = localStorage.getItem('jwtToken');
  if (fromLocal) sources.push(fromLocal);

  // 3. sessionStorage
  const fromSession = sessionStorage.getItem('jwtToken');
  if (fromSession) sources.push(fromSession);

  for (const raw of sources) {
    if (!raw) continue;
    let value = raw;
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'string') value = parsed;
    } catch {
      /* not JSON — use as-is */
    }
    value = value.replace(/^"|"$/g, '').trim();
    // A valid Strapi JWT is three dot-separated base64 segments. Tiny sanity check.
    if (value && value.split('.').length === 3) return value;
  }
  return null;
};

const extractDocumentId = () => {
  // Matches /admin/content-manager/collection-types/<uid>/<documentId>
  const m = window.location.pathname.match(
    /\/content-manager\/collection-types\/([^/]+)\/([^/?#]+)/
  );
  if (!m) return null;
  const [, uid, documentId] = m;
  if (decodeURIComponent(uid) !== CAREER_TYPE_UID) return null;
  if (documentId === 'create') return null;
  return documentId;
};

// Build the standard headers/credentials for an authenticated admin call.
// `credentials: 'include'` sends ALL cookies (httpOnly ones included), so
// even when the JWT isn't readable from JS, the admin session still goes
// through. If we DO have a readable JWT, we add it as a Bearer header.
const adminFetch = (url, init = {}) => {
  const jwt = readAdminJwt();
  const headers = { ...(init.headers || {}) };
  if (jwt) headers.Authorization = `Bearer ${jwt}`;
  return fetch(url, { ...init, headers, credentials: 'include' });
};

// Ask the server to mint a 5-minute signed download URL. The request
// carries the admin JWT in Authorization; the response carries an HMAC
// signature, not the JWT. Returns { url, expiresAt } on success or
// { error } on failure.
const requestSignedCvUrl = async (documentId, { inline = false } = {}) => {
  let res;
  try {
    res = await adminFetch(
      `/api/career-applications/${encodeURIComponent(documentId)}/cv/sign`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' } }
    );
  } catch (e) {
    return { error: 'network', detail: e?.message || String(e) };
  }

  if (res.status === 401) return { error: 401 };
  if (res.status === 403) return { error: 403 };
  if (res.status === 404) return { error: 'no-resume' };
  if (!res.ok) return { error: res.status };

  const body = await res.json().catch(() => null);
  if (!body || typeof body.url !== 'string') return { error: 'malformed' };

  // Optionally tack on ?inline=1 — the server preserves any other query
  // params, so adding it to the signed URL doesn't break the signature.
  return {
    url: inline ? `${body.url}&inline=1` : body.url,
    expiresAt: body.expiresAt,
  };
};

const triggerDownload = async () => {
  const docId = extractDocumentId();
  if (!docId) return;

  const minted = await requestSignedCvUrl(docId, { inline: false });

  if (minted.error === 401 || minted.error === 403) {
    alert('Your admin session is not authenticated. Please log out and log in to the admin again, then retry.');
    return;
  }
  if (minted.error === 'no-resume') {
    alert('No resume file is attached to this application.');
    return;
  }
  if (minted.error) {
    // eslint-disable-next-line no-console
    console.error('[festeka-cv-download] mint failed', minted);
    alert('Could not generate a download link. See console for details.');
    return;
  }

  // The minted URL carries the HMAC; the browser navigation needs no
  // headers. Authorization header is intentionally NOT attached here —
  // we don't want an admin JWT in the referrer or browser history.
  window.open(minted.url, '_blank', 'noopener,noreferrer');
};

const ensureButton = () => {
  const isCareerEditView = !!extractDocumentId();
  const existing = document.getElementById(BUTTON_ID);

  if (!isCareerEditView) {
    if (existing) existing.remove();
    return;
  }
  if (existing) return;

  const btn = document.createElement('button');
  btn.id = BUTTON_ID;
  btn.type = 'button';
  btn.textContent = 'Download CV';
  btn.title = 'Download the candidate\'s resume securely';
  Object.assign(btn.style, {
    position: 'fixed',
    right: '24px',
    bottom: '24px',
    zIndex: '9999',
    padding: '12px 20px',
    borderRadius: '999px',
    border: 'none',
    background: '#0a1b3d',
    color: '#ffffff',
    fontWeight: '700',
    fontSize: '13px',
    letterSpacing: '0.04em',
    boxShadow: '0 10px 30px rgba(10, 27, 61, 0.35)',
    cursor: 'pointer',
    fontFamily: 'inherit',
  });
  btn.addEventListener('mouseenter', () => {
    btn.style.transform = 'translateY(-2px)';
    btn.style.boxShadow = '0 14px 32px rgba(10, 27, 61, 0.45)';
  });
  btn.addEventListener('mouseleave', () => {
    btn.style.transform = '';
    btn.style.boxShadow = '0 10px 30px rgba(10, 27, 61, 0.35)';
  });
  btn.addEventListener('click', triggerDownload);
  document.body.appendChild(btn);
};

const installCvDownloadButton = () => {
  // Re-check on every route change. Strapi uses SPA routing, so we listen to
  // both pushState/replaceState and popstate, and also poll lightly on URL change.
  let lastPath = '';
  const tick = () => {
    if (window.location.pathname !== lastPath) {
      lastPath = window.location.pathname;
      ensureButton();
    }
  };
  setInterval(tick, 500);

  // Also re-check whenever the page DOM is rebuilt (entering an edit view).
  const observer = new MutationObserver(() => ensureButton());
  observer.observe(document.body, { childList: true, subtree: false });

  ensureButton();
};

const bootstrap = (app) => {
  // Safety net: regex-rename any remaining "Strapi" mention emitted by upstream
  // translation files we didn't override above. This runs after the translation
  // manager loads, so it patches the in-memory message catalog directly.
  try {
    const catalogs = app?.translationsManager?.translations || app?.translations;
    if (catalogs && typeof catalogs === 'object') {
      for (const locale of Object.keys(catalogs)) {
        const dict = catalogs[locale];
        if (!dict) continue;
        for (const key of Object.keys(dict)) {
          const v = dict[key];
          if (typeof v === 'string' && /Strapi/.test(v)) {
            dict[key] = v.replace(/Strapi/g, FESTEKA);
          }
        }
      }
    }
  } catch (e) {
    // Non-fatal — branding-leak is cosmetic, never block the admin from loading.
    // eslint-disable-next-line no-console
    console.warn('[festeka-rebrand] catalog patch skipped:', e?.message);
  }

  // Install the floating "Download CV" button on career-application edit pages.
  if (typeof window !== 'undefined') {
    try {
      installCvDownloadButton();
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('[festeka-cv-download] install failed:', e?.message);
    }
  }
};

export default {
  config,
  bootstrap,
};
