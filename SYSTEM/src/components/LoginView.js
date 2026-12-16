// ==========================================================================
// NINTAVUR CHESS UNION — FROZEN CHRISTMAS ICEBERG LOGIN VIEW
// Google Sign-In First (Big Animated Hero) • Glacial Iceberg & Snowfall Theme
// ==========================================================================
import { cloudflareLogin, cloudflareGoogleLogin, getCloudflareConfig, isCloudflareConfigured } from '../store/cloudflareService.js';

let activeLoginTab = 'google'; // 'google' FIRST by default | 'company'
let isSubmitting = false;
let errorMessage = '';

export function renderLoginView(container, store, onLoginSuccess, onBackToHub) {
  const eyeOpenSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
  const eyeOffSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;

  container.innerHTML = `
    <div class="erp-login-overlay">
      <style>
        .erp-login-overlay,
        html[data-theme="dark"] .erp-login-overlay,
        body.dark-theme .erp-login-overlay {
          color-scheme: light !important;
          position: fixed;
          inset: 0;
          z-index: 999999;
          background: linear-gradient(160deg, #041426 0%, #0a2a4a 42%, #0e4a6e 76%, #071e38 100%) !important;
          color: #0f172a !important;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          display: grid;
          grid-template-columns: 1.08fr 1fr;
          min-height: 100vh;
          width: 100vw;
          overflow-x: hidden;
          overflow-y: auto;
        }
        /* Frozen Hanging Icicles Fringe across the very top of Login Screen (no falling snow) */
        .ncu-ice-top-icicles {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 54px;
          pointer-events: none;
          z-index: 10;
          background-repeat: repeat-x;
          background-position: top left;
          background-size: 360px 54px;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='360' height='54' viewBox='0 0 360 54'%3E%3Cdefs%3E%3ClinearGradient id='ig' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0%25' stop-color='%23f8fafc' stop-opacity='0.98'/%3E%3Cstop offset='35%25' stop-color='%2393c5fd' stop-opacity='0.88'/%3E%3Cstop offset='100%25' stop-color='%230284c7' stop-opacity='0.52'/%3E%3C/linearGradient%3E%3ClinearGradient id='ih' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23ffffff' stop-opacity='0.96'/%3E%3Cstop offset='100%25' stop-color='%23e0f2fe' stop-opacity='0.3'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M0,0 L360,0 L360,8 L350,30 L342,9 L332,44 L323,8 L314,23 L306,7 L296,51 L286,9 L277,27 L268,8 L259,40 L250,7 L241,21 L232,9 L222,48 L212,8 L203,31 L194,7 L185,37 L176,8 L167,22 L158,7 L148,53 L138,9 L129,26 L120,8 L111,42 L102,7 L93,20 L84,8 L74,47 L64,8 L55,30 L46,7 L37,39 L28,8 L19,24 L10,7 L3,35 L0,11 Z' fill='url(%23ig)'/%3E%3Cpath d='M148,53 L145,9 L151,9 Z M296,51 L293,9 L299,9 Z M222,48 L219,8 L225,8 Z M74,47 L71,8 L77,8 Z M332,44 L329,8 L335,8 Z M111,42 L108,8 L114,8 Z M259,40 L256,8 L262,8 Z M37,39 L34,8 L40,8 Z' fill='url(%23ih)'/%3E%3C/svg%3E");
          filter: drop-shadow(0 4px 8px rgba(2, 132, 199, 0.3));
        }
        /* Left Frozen Iceberg Showcase Panel */
        .pk-login-left,
        html[data-theme="dark"] .erp-login-overlay .pk-login-left,
        body.dark-theme .erp-login-overlay .pk-login-left {
          position: relative;
          overflow: hidden;
          background: radial-gradient(circle at 24% 14%, rgba(56, 189, 248, 0.28), transparent 48%),
                      radial-gradient(circle at 82% 22%, rgba(52, 211, 153, 0.2), transparent 44%),
                      linear-gradient(160deg, #031120 0%, #07223d 52%, #0c3b5e 100%) !important;
          border-right: 1px solid rgba(186, 230, 253, 0.22);
          padding: 40px 44px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          color: #f8fafc !important;
        }
        .ncu-iceberg-svg {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          width: 100%;
          height: 220px;
          pointer-events: none;
          z-index: 1;
          opacity: 0.72;
        }
        .pk-login-left-content {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          min-height: 100%;
          gap: 20px;
        }
        /* Right Frosted Ice Crystal Panel */
        .pk-login-right {
          position: relative;
          z-index: 2;
          background: linear-gradient(180deg, rgba(224, 242, 254, 0.94) 0%, rgba(240, 249, 255, 0.95) 55%, rgba(219, 234, 254, 0.94) 100%) !important;
          padding: 28px 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }
        .ncu-ice-card {
          position: relative;
          width: 100%;
          max-width: 430px;
          background: rgba(255, 255, 255, 0.86) !important;
          backdrop-filter: blur(22px) saturate(160%);
          -webkit-backdrop-filter: blur(22px) saturate(160%);
          border: 1.5px solid rgba(255, 255, 255, 0.92) !important;
          border-radius: 26px;
          padding: 28px 24px 22px;
          box-shadow: 0 24px 60px rgba(3, 35, 68, 0.18), 0 0 0 1px rgba(125, 211, 252, 0.45), inset 0 1px 0 rgba(255, 255, 255, 1);
          overflow: hidden;
        }
        .ncu-icicle-trim {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          width: 100%;
          height: 22px;
          pointer-events: none;
          opacity: 0.85;
        }
        .pk-login-mobile-hdr {
          display: none;
          align-items: center;
          gap: 10px;
          margin-bottom: 14px;
        }
        .ncu-winter-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 11px;
          border-radius: 999px;
          background: linear-gradient(135deg, rgba(14, 165, 233, 0.14), rgba(56, 189, 248, 0.22));
          border: 1px solid rgba(56, 189, 248, 0.42);
          color: #0369a1 !important;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.03em;
          margin-bottom: 10px;
        }
        .pk-login-tabs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: rgba(186, 230, 253, 0.42);
          border: 1px solid rgba(125, 211, 252, 0.5);
          padding: 4px;
          border-radius: 14px;
          margin: 16px 0 16px;
        }
        .pk-login-tab {
          border: none;
          background: transparent;
          padding: 9px 10px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 700;
          color: #0369a1 !important;
          cursor: pointer;
          transition: all 0.18s ease;
        }
        .pk-login-tab.is-active {
          background: #ffffff !important;
          color: #0c4a6e !important;
          box-shadow: 0 4px 12px rgba(14, 116, 144, 0.14);
        }
        /* Big Animated Frosted-Ice Google Sign-In Hero */
        .ncu-google-hero-box {
          position: relative;
          padding: 18px 14px 16px;
          border-radius: 20px;
          background: linear-gradient(145deg, rgba(224, 242, 254, 0.92) 0%, rgba(255, 255, 255, 0.96) 55%, rgba(186, 230, 253, 0.85) 100%);
          border: 2px solid rgba(56, 189, 248, 0.55);
          box-shadow: 0 12px 30px rgba(2, 132, 199, 0.18), 0 0 0 0 rgba(56, 189, 248, 0.45);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          overflow: hidden;
          animation: ncuIcePulse 2.6s ease-in-out infinite;
        }
        .ncu-google-hero-box::before {
          content: '';
          position: absolute;
          top: 0;
          left: -75%;
          width: 55%;
          height: 100%;
          background: linear-gradient(120deg, transparent 0%, rgba(255, 255, 255, 0.72) 50%, transparent 100%);
          transform: skewX(-22deg);
          animation: ncuIceSheen 3.4s ease-in-out infinite;
          pointer-events: none;
        }
        @keyframes ncuIcePulse {
          0%, 100% { box-shadow: 0 12px 30px rgba(2, 132, 199, 0.18), 0 0 0 0 rgba(56, 189, 248, 0.42); transform: translateY(0px); }
          50%      { box-shadow: 0 16px 36px rgba(2, 132, 199, 0.28), 0 0 0 7px rgba(56, 189, 248, 0); transform: translateY(-2px); }
        }
        @keyframes ncuIceSheen {
          0%   { left: -75%; }
          55%  { left: 135%; }
          100% { left: 135%; }
        }
        .ncu-gsi-scale {
          width: 100%;
          display: flex;
          justify-content: center;
          min-height: 48px;
          transform: scale(1.06);
          transform-origin: center;
        }
        .pk-login-google-btn,
        .pk-login-google-btn span,
        html[data-theme="dark"] .erp-login-overlay .pk-login-google-btn,
        html[data-theme="dark"] .erp-login-overlay .pk-login-google-btn span,
        body.dark-theme .erp-login-overlay .pk-login-google-btn,
        body.dark-theme .erp-login-overlay .pk-login-google-btn span {
          width: 100%;
          min-height: 52px;
          border-radius: 999px;
          border: none !important;
          background: linear-gradient(135deg, #0284c7 0%, #2563eb 55%, #0ea5e9 100%) !important;
          color: #ffffff !important;
          font-size: 15.5px;
          font-weight: 800;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          box-shadow: 0 10px 24px rgba(37, 99, 235, 0.35);
          transition: transform 0.16s ease, box-shadow 0.16s ease;
        }
        .pk-login-google-btn:hover { transform: scale(1.02); }
        .pk-login-google-btn:active { transform: scale(0.97); }
        .pk-login-input,
        html[data-theme="dark"] .erp-login-overlay .pk-login-input,
        body.dark-theme .erp-login-overlay .pk-login-input {
          width: 100%;
          height: 44px;
          padding: 0 14px;
          border-radius: 12px;
          border: 1.5px solid rgba(125, 211, 252, 0.7) !important;
          background: rgba(255, 255, 255, 0.95) !important;
          color: #0f172a !important;
          font-size: 14px;
          box-sizing: border-box;
        }
        .pk-login-input::placeholder { color: #64748b !important; opacity: 1 !important; }
        .pk-login-input:focus {
          outline: none;
          border-color: #0284c7 !important;
          box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.2) !important;
        }
        .pk-login-submit,
        html[data-theme="dark"] .erp-login-overlay .pk-login-submit,
        body.dark-theme .erp-login-overlay .pk-login-submit {
          width: 100%;
          height: 46px;
          border: none !important;
          border-radius: 12px;
          background: linear-gradient(135deg, #0369a1 0%, #0284c7 52%, #2563eb 100%) !important;
          color: #ffffff !important;
          font-size: 14.5px;
          font-weight: 800;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          box-shadow: 0 10px 22px -4px rgba(2, 132, 199, 0.45);
        }
        .pk-login-submit span { color: #ffffff !important; }
        .pk-login-submit:disabled { opacity: 0.65; cursor: not-allowed; }
        .erp-login-overlay .pk-login-right h1,
        .erp-login-overlay .pk-login-right h2,
        .erp-login-overlay .pk-login-right h3,
        .erp-login-overlay .pk-login-right b,
        .erp-login-overlay .pk-login-right strong {
          color: #0c4a6e !important;
        }
        .erp-login-overlay .pk-login-right p,
        .erp-login-overlay .pk-login-right label {
          color: #334155 !important;
        }
        .erp-login-overlay .pk-login-left h1,
        .erp-login-overlay .pk-login-left h2,
        .erp-login-overlay .pk-login-left h3 {
          color: #ffffff !important;
        }
        .erp-login-overlay .pk-login-left p {
          color: #bae6fd !important;
        }
        @media (max-width: 920px) {
          .erp-login-overlay,
          html[data-theme="dark"] .erp-login-overlay,
          body.dark-theme .erp-login-overlay {
            grid-template-columns: 1fr;
          }
          .pk-login-left { display: none !important; }
          .pk-login-right {
            background: radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.32), transparent 55%),
                        linear-gradient(180deg, #07223d 0%, #0e4a6e 50%, #e0f2fe 100%) !important;
            padding: 20px 14px;
          }
          .pk-login-mobile-hdr { display: flex !important; }
          .ncu-ice-card { padding: 24px 18px 20px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .ncu-ice-snow-layer, .ncu-google-hero-box, .ncu-google-hero-box::before { animation: none !important; }
        }
      </style>

      <div class="ncu-ice-top-icicles" aria-hidden="true"></div>

      <!-- Left Frozen Arctic Iceberg Showcase Panel (Desktop) -->
      <div class="pk-login-left">
        <svg class="ncu-iceberg-svg" viewBox="0 0 1200 220" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="iceGradA" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.88" />
              <stop offset="55%" stop-color="#7dd3fc" stop-opacity="0.52" />
              <stop offset="100%" stop-color="#0c4a6e" stop-opacity="0.18" />
            </linearGradient>
            <linearGradient id="iceGradB" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92" />
              <stop offset="65%" stop-color="#bae6fd" stop-opacity="0.45" />
              <stop offset="100%" stop-color="#0369a1" stop-opacity="0.15" />
            </linearGradient>
          </defs>
          <polygon points="0,220 120,95 250,155 410,48 560,145 730,72 890,150 1050,58 1200,140 1200,220" fill="url(#iceGradA)" />
          <polygon points="0,220 90,145 210,180 350,105 490,175 660,112 810,185 980,100 1130,175 1200,155 1200,220" fill="url(#iceGradB)" />
        </svg>

        <div class="pk-login-left-content">
          <div style="display:flex;align-items:center;gap:14px;">
            <div style="width:54px;height:54px;border-radius:15px;background:rgba(224,242,254,0.16);border:1.5px solid rgba(186,230,253,0.55);padding:4px;display:flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 8px 24px rgba(0,0,0,0.35),0 0 18px rgba(56,189,248,0.35);backdrop-filter:blur(10px);">
              <img src="/assets/nintavur_chess_union_logo.png" alt="NINTAVUR CHESS UNION" style="width:100%;height:100%;object-fit:contain;display:block;" />
            </div>
            <div>
              <div style="font-size:16px;font-weight:900;color:#ffffff;letter-spacing:0.03em;text-shadow:0 2px 12px rgba(0,0,0,0.45);">NINTAVUR CHESS UNION</div>
              <div style="font-size:12px;color:#7dd3fc;font-weight:700;">❄️ Winter Edition · Student, Coach &amp; Academy Portal</div>
            </div>
          </div>

          <div style="margin:20px 0;">
            <div style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,0.14);border:1px solid rgba(186,230,253,0.45);color:#e0f2fe;font-size:11.5px;font-weight:800;margin-bottom:14px;backdrop-filter:blur(8px);">
              <span>🎄❄️ Season’s Greetings · Frozen Iceberg Edition</span>
            </div>
            <h2 style="font-size:30px;font-weight:900;line-height:1.18;color:#ffffff;margin:0 0 12px;text-shadow:0 4px 18px rgba(2,6,23,0.6);">
              Instant 1-Tap Google Sign-In for Students, Coaches &amp; Admins.
            </h2>
            <p style="font-size:14px;color:#bae6fd;margin:0 0 20px;line-height:1.58;">
              Track daily chess classes, FIDE progress, monthly fee receipts, NCU Shopping, and live coach feedback — all synced in real time.
            </p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
              <span style="padding:6px 13px;border-radius:999px;background:rgba(224,242,254,0.15);border:1px solid rgba(186,230,253,0.38);font-size:12px;font-weight:700;color:#f0f9ff;backdrop-filter:blur(8px);">❄️ 30-Day Stay Signed In</span>
              <span style="padding:6px 13px;border-radius:999px;background:rgba(224,242,254,0.15);border:1px solid rgba(186,230,253,0.38);font-size:12px;font-weight:700;color:#f0f9ff;backdrop-filter:blur(8px);">♟️ Live Class Timetable</span>
              <a href="#/ncu_history" onclick="window.location.hash='#/ncu_history';window.location.reload();" style="padding:6px 14px;border-radius:999px;background:linear-gradient(135deg,rgba(217,119,6,0.88),rgba(180,83,9,0.92));border:1px solid rgba(251,191,36,0.75);font-size:12px;font-weight:800;color:#fffbeb;text-decoration:none;box-shadow:0 4px 14px rgba(217,119,6,0.35);">📜 Explore NCU History (Public) →</a>
            </div>
          </div>

          <div style="font-size:12px;color:#e0f2fe;font-weight:600;text-shadow:0 1px 6px rgba(2,6,23,0.6);">
            NINTAVUR CHESS UNION © 2026 • Sri Lanka · Created by <strong style="color:#ffffff;">MOYLOXOR SYNDICATE</strong>
          </div>
        </div>
      </div>

      <!-- Right Frosted Crystal Login Card -->
      <div class="pk-login-right">
        <div class="ncu-ice-card">
          <!-- Delicate SVG Icicle Frost Trim along top edge -->
          <svg class="ncu-icicle-trim" viewBox="0 0 430 22" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,0 L430,0 L430,6 Q415,18 405,6 Q390,21 378,7 Q360,16 346,6 Q326,20 310,5 Q292,15 278,6 Q256,22 240,6 Q220,16 204,5 Q186,19 170,6 Q150,15 136,5 Q114,21 98,6 Q78,17 62,6 Q42,20 26,6 Q12,15 0,6 Z" fill="rgba(186,230,253,0.72)" />
          </svg>

          <div class="pk-login-mobile-hdr">
            <img src="/assets/nintavur_chess_union_logo.png" alt="Nintavur Chess Union" style="width:44px;height:44px;border-radius:12px;object-fit:contain;padding:3px;background:#07223d;border:1.5px solid rgba(125,211,252,0.6);" />
            <div>
              <div style="font-size:14.5px;font-weight:900;color:#0c4a6e;">NINTAVUR CHESS UNION</div>
              <div style="font-size:11.5px;color:#0284c7;font-weight:700;">❄️ Student &amp; Coach Portal</div>
            </div>
          </div>

          <div class="ncu-winter-pill">❄️🎄 Season’s Greetings · Winter Edition</div>
          <h1 style="font-size:23px;font-weight:900;color:#0c4a6e;margin:0 0 4px;">Welcome Back! ♟️</h1>
          <p style="font-size:13.5px;color:#334155;margin:0;">Tap Google Sign-In for instant access to your profile.</p>

          <!-- Google Sign-In FIRST, Email Login Second -->
          <div class="pk-login-tabs" role="tablist">
            <button type="button" id="tab-google-login" class="pk-login-tab ${activeLoginTab === 'google' ? 'is-active' : ''}">❄️ Google Sign-In</button>
            <button type="button" id="tab-company-login" class="pk-login-tab ${activeLoginTab === 'company' ? 'is-active' : ''}">Email Login</button>
          </div>

          ${errorMessage ? `
            <div style="padding:10px 12px;border-radius:12px;background:#fef2f2;border:1px solid #fecaca;color:#dc2626;font-size:12.5px;margin-bottom:14px;font-weight:600;">
              ${errorMessage}
            </div>
          ` : ''}

          ${activeLoginTab === 'google' ? `
            <div style="display:flex;flex-direction:column;gap:12px;">
              ${getCloudflareConfig().googleClientId ? `
                <div class="ncu-google-hero-box">
                  <div style="font-size:12px;font-weight:800;color:#0369a1;letter-spacing:0.02em;">⚡ Fast 1-Tap Sign-In (Stays Logged In 30 Days)</div>
                  <div id="pk-google-gsi-btn" class="ncu-gsi-scale"></div>
                  <button type="button" id="btn-google-signin" class="pk-login-google-btn" ${isSubmitting ? 'disabled' : ''}>
                    <span style="width:28px;height:28px;border-radius:999px;background:#ffffff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                      <svg width="17" height="17" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"/></svg>
                    </span>
                    <span>${isSubmitting ? 'Signing in...' : 'Continue with Google'}</span>
                  </button>
                </div>
              ` : `
                <div style="padding:12px;border-radius:12px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12.5px;line-height:1.5;">
                  <b>Google OAuth Client ID not configured yet.</b><br/>
                  Sign in as Admin with <b>Email Login</b>, open <b>Settings → Data &amp; Backup</b>, and paste your Google OAuth Client ID.
                </div>
              `}
              <p style="font-size:12px;color:#475569;margin:0;line-height:1.45;text-align:center;">
                Use your registered Google account to open your Nintavur Chess Union Student, Coach, or Admin portal.
              </p>
            </div>
          ` : `
            <form id="form-company-login" style="display:flex;flex-direction:column;gap:14px;">
              <div>
                <label style="display:block;font-size:12.5px;font-weight:700;color:#0c4a6e;margin-bottom:5px;">Email Address</label>
                <input id="input-company-email" type="email" class="pk-login-input" placeholder="Enter your email address" required autocomplete="username" />
              </div>
              <div>
                <label style="display:block;font-size:12.5px;font-weight:700;color:#0c4a6e;margin-bottom:5px;">Password</label>
                <div style="position:relative;">
                  <input id="input-company-password" type="password" class="pk-login-input" placeholder="Enter password" required autocomplete="current-password" style="padding-right:40px;" />
                  <button type="button" id="btn-toggle-login-pwd" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);background:transparent;border:none;color:#0284c7;cursor:pointer;padding:4px;display:inline-flex;align-items:center;" title="Show or hide password">${eyeOpenSvg}</button>
                </div>
              </div>
              <button type="submit" class="pk-login-submit" ${isSubmitting ? 'disabled' : ''}>
                <span>${isSubmitting ? 'Signing in...' : 'Sign In'}</span>
              </button>
            </form>
          `}

          <div style="margin-top:20px;padding-top:12px;border-top:1px solid rgba(125,211,252,0.45);text-align:center;font-size:11px;color:#475569;letter-spacing:0.04em;">
            ❄️ Created by <strong style="color:#0c4a6e;">MOYLOXOR SYNDICATE</strong>
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#tab-google-login')?.addEventListener('click', () => {
    activeLoginTab = 'google';
    errorMessage = '';
    renderLoginView(container, store, onLoginSuccess, onBackToHub);
  });

  container.querySelector('#tab-company-login')?.addEventListener('click', () => {
    activeLoginTab = 'company';
    errorMessage = '';
    renderLoginView(container, store, onLoginSuccess, onBackToHub);
  });

  const pwdInput = container.querySelector('#input-company-password');
  const togglePwdBtn = container.querySelector('#btn-toggle-login-pwd');
  if (pwdInput && togglePwdBtn) {
    togglePwdBtn.onclick = () => {
      if (pwdInput.type === 'password') {
        pwdInput.type = 'text';
        togglePwdBtn.innerHTML = eyeOffSvg;
      } else {
        pwdInput.type = 'password';
        togglePwdBtn.innerHTML = eyeOpenSvg;
      }
    };
  }

  const handleGoogleCredential = async (credential) => {
    if (!credential) {
      errorMessage = 'Google did not return an ID credential.';
      renderLoginView(container, store, onLoginSuccess, onBackToHub);
      return;
    }
    try {
      isSubmitting = true;
      errorMessage = '';
      renderLoginView(container, store, onLoginSuccess, onBackToHub);
      const cfRes = await cloudflareGoogleLogin(credential);
      const loggedUser = store.loginGoogleUser({ ...(cfRes?.user || {}), authProvider: 'google_d1' });
      if (store.refreshCloudBootstrap) {
        await store.refreshCloudBootstrap().catch(() => {});
      }
      isSubmitting = false;
      if (onLoginSuccess) onLoginSuccess(loggedUser);
    } catch (err) {
      isSubmitting = false;
      errorMessage = err.message || 'Google Sign-In failed.';
      renderLoginView(container, store, onLoginSuccess, onBackToHub);
    }
  };

  if (activeLoginTab === 'google') {
    const { googleClientId } = getCloudflareConfig();
    const gsiSlot = container.querySelector('#pk-google-gsi-btn');
    const fallbackBtn = container.querySelector('#btn-google-signin');
    const initGsi = () => {
      if (!googleClientId || !window.google?.accounts?.id) return false;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: (resp) => handleGoogleCredential(resp?.credential)
      });
      if (gsiSlot) {
        gsiSlot.innerHTML = '';
        const targetW = Math.min(340, Math.max(240, (gsiSlot.parentElement?.clientWidth || 320) - 24));
        window.google.accounts.id.renderButton(gsiSlot, {
          theme: 'filled_blue',
          size: 'large',
          shape: 'pill',
          width: targetW,
          text: 'continue_with'
        });
        if (fallbackBtn) fallbackBtn.style.display = 'none';
      }
      return true;
    };
    if (googleClientId && !initGsi()) {
      let tries = 0;
      const timer = setInterval(() => {
        tries += 1;
        if (initGsi() || tries > 35) clearInterval(timer);
      }, 80);
    }
  }

  const googleBtn = container.querySelector('#btn-google-signin');
  if (googleBtn) {
    googleBtn.onclick = async () => {
      const { googleClientId } = getCloudflareConfig();
      if (!isCloudflareConfigured() || !googleClientId) {
        errorMessage = 'Cloudflare Worker URL & Google Client ID are not configured yet. Sign in with Email Login and configure in Settings -> Data & Backup.';
        renderLoginView(container, store, onLoginSuccess, onBackToHub);
        return;
      }
      if (window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: (resp) => handleGoogleCredential(resp?.credential)
        });
        window.google.accounts.id.prompt((notification) => {
          if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
            errorMessage = 'Google popup was blocked or dismissed. Allow popups or tap the Google button above.';
            renderLoginView(container, store, onLoginSuccess, onBackToHub);
          }
        });
      } else {
        errorMessage = 'Google Identity script is still loading. Please try again in a moment.';
        renderLoginView(container, store, onLoginSuccess, onBackToHub);
      }
    };
  }

  const companyForm = container.querySelector('#form-company-login');
  if (companyForm) {
    companyForm.onsubmit = async (e) => {
      e.preventDefault();
      const email = container.querySelector('#input-company-email')?.value || '';
      const password = container.querySelector('#input-company-password')?.value || '';
      try {
        isSubmitting = true;
        errorMessage = '';
        renderLoginView(container, store, onLoginSuccess, onBackToHub);

        let loggedUser = null;
        if (isCloudflareConfigured()) {
          try {
            const cfRes = await cloudflareLogin(email, password);
            if (cfRes?.user) {
              loggedUser = store.loginGoogleUser({ ...cfRes.user, authProvider: 'cloudflare' });
              if (store.refreshCloudBootstrap) {
                await store.refreshCloudBootstrap().catch(() => {});
              }
            }
          } catch (cfErr) {
            if (!String(cfErr.message || '').toLowerCase().includes('invalid') && !String(cfErr.message || '').toLowerCase().includes('locked')) {
              loggedUser = await store.loginCompanyEmail(email, password);
            } else {
              throw cfErr;
            }
          }
        } else {
          loggedUser = await store.loginCompanyEmail(email, password);
        }
        isSubmitting = false;
        if (onLoginSuccess) onLoginSuccess(loggedUser);
      } catch (err) {
        isSubmitting = false;
        errorMessage = err.message || 'Invalid email or password.';
        renderLoginView(container, store, onLoginSuccess, onBackToHub);
      }
    };
  }
}
