// ==========================================================================
// NINTAVUR CHESS UNION — EXECUTIVE WHITE SPLIT-SCREEN LOGIN VIEW
// ==========================================================================
import { cloudflareLogin, cloudflareGoogleLogin, getCloudflareConfig, isCloudflareConfigured } from '../store/cloudflareService.js';

let activeLoginTab = 'company'; // 'company' | 'google'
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
          background: #ffffff !important;
          color: #0f172a !important;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          display: grid;
          grid-template-columns: 1.08fr 1fr;
          min-height: 100vh;
          width: 100vw;
          overflow-x: hidden;
          overflow-y: auto;
        }
        .pk-login-left,
        html[data-theme="dark"] .erp-login-overlay .pk-login-left,
        body.dark-theme .erp-login-overlay .pk-login-left {
          position: relative;
          overflow: hidden;
          background-color: #03081e !important;
          background-image:
            linear-gradient(155deg, rgba(2, 8, 28, 0.56) 0%, rgba(5, 16, 52, 0.68) 55%, rgba(8, 22, 68, 0.74) 100%),
            url('/assets/ncu-electric-wave-bg.jpg') !important;
          background-size: cover !important;
          background-position: center !important;
          border-right: 1px solid rgba(56, 189, 248, 0.28);
          padding: 40px 44px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          color: #f8fafc !important;
        }
        .ncu-login-wave-stage {
          position: absolute;
          inset: -24%;
          pointer-events: none;
          z-index: 0;
          transform: rotate(-35deg);
          overflow: hidden;
        }
        .ncu-wave-lane {
          position: absolute;
          left: -35%;
          width: 170%;
          height: 76px;
          display: flex;
          align-items: center;
          will-change: transform;
          filter: drop-shadow(0 0 10px rgba(0, 240, 255, 0.45));
        }
        .ncu-wave-lane.l1 { top: 12%; animation: ncuWaveFlowA 6.4s ease-in-out infinite; }
        .ncu-wave-lane.l2 { top: 29%; animation: ncuWaveFlowB 5.1s linear infinite; animation-delay: -1.4s; }
        .ncu-wave-lane.l3 { top: 47%; animation: ncuWaveFlowA 7.2s ease-in-out infinite; animation-delay: -3.1s; }
        .ncu-wave-lane.l4 { top: 65%; animation: ncuWaveFlowB 5.7s linear infinite; animation-delay: -2.2s; }
        .ncu-wave-lane.l5 { top: 82%; animation: ncuWaveFlowA 6.0s ease-in-out infinite; animation-delay: -0.8s; }
        @keyframes ncuWaveFlowA {
          0%   { transform: translate3d(-16%, 0px, 0) scaleY(1); opacity: 0.72; }
          50%  { transform: translate3d(0%, -14px, 0) scaleY(1.12); opacity: 0.98; }
          100% { transform: translate3d(16%, 0px, 0) scaleY(1); opacity: 0.72; }
        }
        @keyframes ncuWaveFlowB {
          0%   { transform: translate3d(-20%, 6px, 0); opacity: 0.65; }
          50%  { transform: translate3d(0%, -8px, 0); opacity: 0.95; }
          100% { transform: translate3d(20%, 6px, 0); opacity: 0.65; }
        }
        .ncu-login-scanlines {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 1;
          background: repeating-linear-gradient(
            to bottom,
            rgba(56, 189, 248, 0.045) 0px,
            rgba(56, 189, 248, 0.045) 1px,
            transparent 2px,
            transparent 4px
          );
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
        .pk-login-right {
          background: #ffffff !important;
          padding: 36px 24px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .pk-login-form-wrap {
          width: 100%;
          max-width: 400px;
        }
        .pk-login-mobile-hdr {
          display: none;
          align-items: center;
          gap: 10px;
          margin-bottom: 20px;
        }
        .pk-login-tabs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: #f1f5f9;
          padding: 4px;
          border-radius: 10px;
          margin: 18px 0 16px;
        }
        .pk-login-tab {
          border: none;
          background: transparent;
          padding: 8px 10px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          color: #475569 !important;
          cursor: pointer;
        }
        .pk-login-tab.is-active {
          background: #ffffff !important;
          color: #0f172a !important;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
        }
        .pk-login-input,
        html[data-theme="dark"] .erp-login-overlay .pk-login-input,
        body.dark-theme .erp-login-overlay .pk-login-input {
          width: 100%;
          height: 42px;
          padding: 0 12px;
          border-radius: 10px;
          border: 1px solid #cbd5e1 !important;
          background: #ffffff !important;
          color: #0f172a !important;
          font-size: 14px;
          box-sizing: border-box;
        }
        .pk-login-input::placeholder {
          color: #94a3b8 !important;
          opacity: 1 !important;
        }
        .pk-login-input:focus {
          outline: none;
          border-color: #2563eb !important;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.16) !important;
        }
        .pk-login-submit,
        html[data-theme="dark"] .erp-login-overlay .pk-login-submit,
        body.dark-theme .erp-login-overlay .pk-login-submit {
          width: 100%;
          height: 44px;
          border: none !important;
          border-radius: 10px;
          background: linear-gradient(135deg, #071942 0%, #1d4ed8 58%, #0284c7 100%) !important;
          color: #ffffff !important;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          box-shadow: 0 8px 20px -4px rgba(29, 78, 216, 0.42);
        }
        .pk-login-submit span,
        html[data-theme="dark"] .erp-login-overlay .pk-login-submit span,
        body.dark-theme .erp-login-overlay .pk-login-submit span {
          color: #ffffff !important;
        }
        .pk-login-submit:hover:not(:disabled),
        html[data-theme="dark"] .erp-login-overlay .pk-login-submit:hover:not(:disabled) {
          background: linear-gradient(135deg, #0a2259 0%, #2563eb 58%, #0ea5e9 100%) !important;
        }
        .pk-login-submit:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }
        .erp-login-overlay .pk-login-right h1,
        .erp-login-overlay .pk-login-right h2,
        .erp-login-overlay .pk-login-right h3,
        .erp-login-overlay .pk-login-right b,
        .erp-login-overlay .pk-login-right strong,
        html[data-theme="dark"] .erp-login-overlay .pk-login-right h1,
        html[data-theme="dark"] .erp-login-overlay .pk-login-right h2,
        html[data-theme="dark"] .erp-login-overlay .pk-login-right h3,
        html[data-theme="dark"] .erp-login-overlay .pk-login-right b,
        html[data-theme="dark"] .erp-login-overlay .pk-login-right strong,
        body.dark-theme .erp-login-overlay .pk-login-right h1,
        body.dark-theme .erp-login-overlay .pk-login-right h2,
        body.dark-theme .erp-login-overlay .pk-login-right h3,
        body.dark-theme .erp-login-overlay .pk-login-right b,
        body.dark-theme .erp-login-overlay .pk-login-right strong {
          color: #0f172a !important;
        }
        .erp-login-overlay .pk-login-right p,
        .erp-login-overlay .pk-login-right label,
        html[data-theme="dark"] .erp-login-overlay .pk-login-right p,
        html[data-theme="dark"] .erp-login-overlay .pk-login-right label,
        body.dark-theme .erp-login-overlay .pk-login-right p,
        body.dark-theme .erp-login-overlay .pk-login-right label {
          color: #475569 !important;
        }
        .erp-login-overlay .pk-login-left h1,
        .erp-login-overlay .pk-login-left h2,
        .erp-login-overlay .pk-login-left h3,
        html[data-theme="dark"] .erp-login-overlay .pk-login-left h1,
        html[data-theme="dark"] .erp-login-overlay .pk-login-left h2,
        html[data-theme="dark"] .erp-login-overlay .pk-login-left h3,
        body.dark-theme .erp-login-overlay .pk-login-left h1,
        body.dark-theme .erp-login-overlay .pk-login-left h2,
        body.dark-theme .erp-login-overlay .pk-login-left h3 {
          color: #ffffff !important;
        }
        .erp-login-overlay .pk-login-left p,
        html[data-theme="dark"] .erp-login-overlay .pk-login-left p,
        body.dark-theme .erp-login-overlay .pk-login-left p {
          color: #cbd5e1 !important;
        }
        .pk-login-google-btn,
        .pk-login-google-btn span,
        html[data-theme="dark"] .erp-login-overlay .pk-login-google-btn,
        html[data-theme="dark"] .erp-login-overlay .pk-login-google-btn span,
        body.dark-theme .erp-login-overlay .pk-login-google-btn,
        body.dark-theme .erp-login-overlay .pk-login-google-btn span {
          width: 100%;
          height: 44px;
          border-radius: 10px;
          border: 1px solid #cbd5e1 !important;
          background: #ffffff !important;
          color: #0f172a !important;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
        }
        @media (max-width: 920px) {
          .erp-login-overlay,
          html[data-theme="dark"] .erp-login-overlay,
          body.dark-theme .erp-login-overlay {
            grid-template-columns: 1fr;
          }
          .pk-login-left {
            display: none !important;
          }
          .pk-login-mobile-hdr {
            display: flex !important;
          }
        }
      </style>

      <!-- Left Showcase Panel (Desktop — Electric Dark-Blue + Animated Waving Neon Arrows) -->
      <div class="pk-login-left">
        <div class="ncu-login-wave-stage" aria-hidden="true">
          <svg width="0" height="0" style="position:absolute;">
            <defs>
              <linearGradient id="ncuLoginPrism" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#1d4ed8" stop-opacity="0.05" />
                <stop offset="28%" stop-color="#00f0ff" stop-opacity="0.95" />
                <stop offset="56%" stop-color="#ffffff" stop-opacity="0.9" />
                <stop offset="78%" stop-color="#ec4899" stop-opacity="0.82" />
                <stop offset="100%" stop-color="#1d4ed8" stop-opacity="0.05" />
              </linearGradient>
              <linearGradient id="ncuLoginCyan" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#0284c7" stop-opacity="0.05" />
                <stop offset="45%" stop-color="#38bdf8" stop-opacity="0.92" />
                <stop offset="75%" stop-color="#818cf8" stop-opacity="0.85" />
                <stop offset="100%" stop-color="#0284c7" stop-opacity="0.05" />
              </linearGradient>
            </defs>
          </svg>

          <div class="ncu-wave-lane l1">
            <svg width="100%" height="72" viewBox="0 0 1200 72" preserveAspectRatio="none" fill="none">
              <path d="M0 36 C 140 8, 260 64, 400 36 C 540 8, 660 64, 800 36 C 940 8, 1060 64, 1200 36" stroke="url(#ncuLoginPrism)" stroke-width="3.2" stroke-dasharray="14 10" />
              <g stroke="#00f0ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M170 23 L187 36 L170 49 M192 23 L209 36 L192 49 M214 23 L231 36 L214 49" />
                <path d="M610 23 L627 36 L610 49 M632 23 L649 36 L632 49 M654 23 L671 36 L654 49" />
                <path d="M990 23 L1007 36 L990 49 M1012 23 L1029 36 L1012 49" />
              </g>
            </svg>
          </div>

          <div class="ncu-wave-lane l2">
            <svg width="100%" height="72" viewBox="0 0 1200 72" preserveAspectRatio="none" fill="none">
              <path d="M0 36 C 150 64, 270 10, 420 36 C 570 64, 690 10, 840 36 C 990 64, 1090 10, 1200 36" stroke="url(#ncuLoginCyan)" stroke-width="2.6" />
              <path d="M0 44 C 150 70, 270 18, 420 44 C 570 70, 690 18, 840 44 C 990 70, 1090 18, 1200 44" stroke="url(#ncuLoginPrism)" stroke-width="1.6" stroke-dasharray="4 9" opacity="0.85" />
              <g stroke="#f472b6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M310 24 L326 36 L310 48 M332 24 L348 36 L332 48" />
                <path d="M760 24 L776 36 L760 48 M782 24 L798 36 L782 48 M804 24 L820 36 L804 48" />
              </g>
            </svg>
          </div>

          <div class="ncu-wave-lane l3">
            <svg width="100%" height="72" viewBox="0 0 1200 72" preserveAspectRatio="none" fill="none">
              <path d="M0 36 C 130 12, 260 60, 390 36 C 520 12, 650 60, 780 36 C 910 12, 1040 60, 1200 36" stroke="url(#ncuLoginPrism)" stroke-width="3.4" />
              <g stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.9">
                <path d="M230 22 L248 36 L230 50 M254 22 L272 36 L254 50 M278 22 L296 36 L278 50" />
                <path d="M690 22 L708 36 L690 50 M714 22 L732 36 L714 50 M738 22 L756 36 L738 50" />
              </g>
            </svg>
          </div>

          <div class="ncu-wave-lane l4">
            <svg width="100%" height="72" viewBox="0 0 1200 72" preserveAspectRatio="none" fill="none">
              <path d="M0 36 C 160 62, 300 10, 460 36 C 620 62, 760 10, 920 36 C 1040 58, 1120 18, 1200 36" stroke="url(#ncuLoginCyan)" stroke-width="2.8" stroke-dasharray="8 8" />
              <g stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M410 23 L427 36 L410 49 M432 23 L449 36 L432 49" />
                <path d="M860 23 L877 36 L860 49 M882 23 L899 36 L882 49 M904 23 L921 36 L904 49" />
              </g>
            </svg>
          </div>

          <div class="ncu-wave-lane l5">
            <svg width="100%" height="72" viewBox="0 0 1200 72" preserveAspectRatio="none" fill="none">
              <path d="M0 36 C 140 10, 280 62, 420 36 C 560 10, 700 62, 840 36 C 980 10, 1100 62, 1200 36" stroke="url(#ncuLoginPrism)" stroke-width="2.6" />
              <g stroke="#00f0ff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M140 24 L156 36 L140 48 M162 24 L178 36 L162 48" />
                <path d="M540 24 L556 36 L540 48 M562 24 L578 36 L562 48 M584 24 L600 36 L584 48" />
                <path d="M950 24 L966 36 L950 48 M972 24 L988 36 L972 48" />
              </g>
            </svg>
          </div>
        </div>
        <div class="ncu-login-scanlines" aria-hidden="true"></div>

        <div class="pk-login-left-content">
          <div style="display:flex;align-items:center;gap:14px;">
            <div style="width:52px;height:52px;border-radius:13px;background:rgba(6,18,52,0.78);border:1px solid rgba(212,175,55,0.55);padding:3px;display:flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 6px 20px rgba(0,0,0,0.42),0 0 16px rgba(56,189,248,0.22);backdrop-filter:blur(8px);">
              <img src="/assets/nintavur_chess_union_logo.png" alt="NINTAVUR CHESS UNION" style="width:100%;height:100%;object-fit:contain;display:block;" />
            </div>
            <div>
              <div style="font-size:15.5px;font-weight:800;color:#ffffff;letter-spacing:0.03em;text-shadow:0 2px 10px rgba(0,0,0,0.5);">NINTAVUR CHESS UNION</div>
              <div style="font-size:12px;color:#7dd3fc;font-weight:600;">Management, 3D Campus &amp; Fee Billing Suite</div>
            </div>
          </div>

          <div style="margin:24px 0;">
            <h2 style="font-size:28px;font-weight:800;line-height:1.22;color:#ffffff;margin:0 0 10px;text-shadow:0 2px 16px rgba(2,6,23,0.75);">
              Manage branches, students, tournaments &amp; fees in one place.
            </h2>
            <p style="font-size:14px;color:#dbeafe;margin:0 0 20px;line-height:1.58;text-shadow:0 1px 8px rgba(2,6,23,0.65);">
              Real-time 3D Academy Campus, monthly fee tracking with instant A4 bills, FIDE Swiss pairings, and Cloudflare D1 cloud sync.
            </p>
            <div style="border-radius:16px;overflow:hidden;border:1px solid rgba(56,189,248,0.42);background:rgba(4,12,38,0.72);box-shadow:0 20px 42px -10px rgba(2,6,23,0.75),0 0 24px rgba(37,99,235,0.25);backdrop-filter:blur(10px);">
              <img src="/og-preview.jpg?v=3" alt="Nintavur Chess Union Dashboard Preview" style="width:100%;height:auto;display:block;max-height:240px;object-fit:cover;" onerror="this.style.display='none'" />
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px;">
              <span style="padding:6px 13px;border-radius:999px;background:rgba(6,18,52,0.72);border:1px solid rgba(56,189,248,0.38);font-size:12px;font-weight:600;color:#f8fafc;backdrop-filter:blur(8px);">3D Academy Campus</span>
              <span style="padding:6px 13px;border-radius:999px;background:rgba(6,18,52,0.72);border:1px solid rgba(56,189,248,0.38);font-size:12px;font-weight:600;color:#f8fafc;backdrop-filter:blur(8px);">Branch Fees &amp; Receipts</span>
              <span style="padding:6px 13px;border-radius:999px;background:rgba(6,18,52,0.72);border:1px solid rgba(56,189,248,0.38);font-size:12px;font-weight:600;color:#f8fafc;backdrop-filter:blur(8px);">Cloudflare D1 Sync</span>
            </div>
          </div>

          <div style="font-size:12px;color:#bfdbfe;font-weight:500;">
            NINTAVUR CHESS UNION © 2026 • Sri Lanka
          </div>
        </div>
      </div>

      <!-- Right White Sign-In Form -->
      <div class="pk-login-right">
        <div class="pk-login-form-wrap">
          <div class="pk-login-mobile-hdr">
            <img src="/assets/nintavur_chess_union_logo.png" alt="Nintavur Chess Union" style="width:42px;height:42px;border-radius:10px;object-fit:contain;padding:2px;background:#0b1f47;border:1px solid #cbd5e1;" />
            <div>
              <div style="font-size:14px;font-weight:800;color:#0f172a;">NINTAVUR CHESS UNION</div>
              <div style="font-size:11.5px;color:#64748b;">Management &amp; Billing Terminal</div>
            </div>
          </div>

          <h1 style="font-size:22px;font-weight:800;color:#0f172a;margin:0 0 4px;">Sign in to your account</h1>
          <p style="font-size:13.5px;color:#64748b;margin:0;">Enter your academy credentials or sign in with Google.</p>

          <div class="pk-login-tabs" role="tablist">
            <button type="button" id="tab-company-login" class="pk-login-tab ${activeLoginTab === 'company' ? 'is-active' : ''}">Company Email</button>
            <button type="button" id="tab-google-login" class="pk-login-tab ${activeLoginTab === 'google' ? 'is-active' : ''}">Google Sign-In</button>
          </div>

          ${errorMessage ? `
            <div style="padding:10px 12px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;color:#dc2626;font-size:12.5px;margin-bottom:14px;">
              ${errorMessage}
            </div>
          ` : ''}

          ${activeLoginTab === 'company' ? `
            <form id="form-company-login" style="display:flex;flex-direction:column;gap:14px;">
              <div>
                <label style="display:block;font-size:12.5px;font-weight:600;color:#334155;margin-bottom:5px;">Company Email</label>
                <input id="input-company-email" type="email" class="pk-login-input" placeholder="admin@nintavurchess.lk" required autocomplete="username" />
              </div>
              <div>
                <label style="display:block;font-size:12.5px;font-weight:600;color:#334155;margin-bottom:5px;">Password</label>
                <div style="position:relative;">
                  <input id="input-company-password" type="password" class="pk-login-input" placeholder="Enter password" required autocomplete="current-password" style="padding-right:40px;" />
                  <button type="button" id="btn-toggle-login-pwd" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);background:transparent;border:none;color:#64748b;cursor:pointer;padding:4px;display:inline-flex;align-items:center;" title="Show or hide password">${eyeOpenSvg}</button>
                </div>
              </div>
              <button type="submit" class="pk-login-submit" ${isSubmitting ? 'disabled' : ''}>
                <span>${isSubmitting ? 'Signing in...' : 'Sign In'}</span>
              </button>
              <div style="padding:10px 12px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:11.5px;color:#475569;line-height:1.5;">
                <div><b>Protected Academy Terminal:</b> Sign in with your staff email or allowlisted Google account.</div>
              </div>
            </form>
          ` : `
            <div style="display:flex;flex-direction:column;gap:12px;">
              ${getCloudflareConfig().googleClientId ? `
                <div id="pk-google-gsi-wrap" style="display:flex;flex-direction:column;gap:10px;">
                  <div id="pk-google-gsi-btn" style="display:flex;justify-content:center;min-height:44px;"></div>
                  <button type="button" id="btn-google-signin" class="pk-login-google-btn" ${isSubmitting ? 'disabled' : ''}>
                    <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"/></svg>
                    <span>${isSubmitting ? 'Verifying Google account...' : 'Continue with Google'}</span>
                  </button>
                </div>
              ` : `
                <div style="padding:12px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12.5px;line-height:1.5;">
                  <b>Google OAuth Client ID not configured yet.</b><br/>
                  Sign in as Admin with <b>Company Email</b>, open <b>Settings → Data &amp; Backup</b>, and paste your Google OAuth Client ID (or set <code>VITE_GOOGLE_CLIENT_ID</code>).
                </div>
              `}
              <p style="font-size:12px;color:#64748b;margin:0;line-height:1.45;">
                Google Sign-In authenticates against your Cloudflare D1 allowlisted staff accounts. Admins can add staff Gmail accounts in <b>Settings → Users &amp; Access</b>.
              </p>
            </div>
          `}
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
        window.google.accounts.id.renderButton(gsiSlot, {
          theme: 'outline',
          size: 'large',
          width: Math.min(380, gsiSlot.parentElement?.clientWidth || 360),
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
        if (initGsi() || tries > 15) clearInterval(timer);
      }, 250);
    }
  }

  const googleBtn = container.querySelector('#btn-google-signin');
  if (googleBtn) {
    googleBtn.onclick = async () => {
      const { googleClientId } = getCloudflareConfig();
      if (!isCloudflareConfigured() || !googleClientId) {
        errorMessage = 'Cloudflare Worker URL & Google Client ID are not configured yet. Sign in with Company Email and configure in Settings -> Data & Backup.';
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
            errorMessage = 'Google popup was blocked or dismissed. Allow popups or use the Google button above.';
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
            }
          } catch (cfErr) {
            // Fall back to local credentials if offline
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
