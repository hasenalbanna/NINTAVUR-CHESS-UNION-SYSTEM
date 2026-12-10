// ==========================================================================
// TECH TRIBE SOLUTIONS - CHANGE PASSWORD MODAL
// ==========================================================================

import { showToast } from '../utils/helpers.js';

export function openChangePasswordModal(store) {
  const user = store.currentUser;
  const existing = document.getElementById('change-pw-modal-backdrop');
  if (existing) existing.remove();

  const backdrop = document.createElement('div');
  backdrop.id = 'change-pw-modal-backdrop';
  backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(11,20,40,0.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;z-index:99999;padding:1rem;';

  const isCompanyUser = user && user.authProvider === 'company';
  const roleTitle = !user ? 'User' :
    user.role === 'super_admin' ? 'Super Admin' :
    user.role === 'admin' ? 'Admin' :
    user.role === 'cashier' ? 'Cashier' : 'Manager';
  const roleBg = !user ? '#64748b' :
    user.role === 'super_admin' ? '#f59e0b' :
    user.role === 'admin' ? '#2563eb' :
    user.role === 'cashier' ? '#10b981' : '#8b5cf6';

  backdrop.innerHTML = `
    <div style="width:100%;max-width:440px;background:#ffffff;border-radius:16px;box-shadow:0 30px 60px rgba(0,0,0,0.4);overflow:hidden;animation:pwModalPop 0.2s ease-out;">
      <style>
        @keyframes pwModalPop { from { opacity:0; transform:scale(0.93) translateY(10px); } to { opacity:1; transform:scale(1) translateY(0); } }
        .pw-input-wrap { position:relative; margin-bottom:1rem; }
        .pw-input-wrap input { width:100%; padding:11px 44px 11px 14px; border:1.5px solid #e2e8f0; border-radius:8px; font-size:0.9rem; font-family:Inter,Arial,sans-serif; color:#0f172a; outline:none; transition:border-color 0.2s; box-sizing:border-box; }
        .pw-input-wrap input:focus { border-color:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,0.12); }
        .pw-toggle-btn { position:absolute; right:12px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:#94a3b8; font-size:1rem; padding:2px; }
        .pw-input-wrap label { display:block; font-size:0.78rem; font-weight:700; color:#475569; margin-bottom:6px; letter-spacing:0.02em; }
        .pw-error-msg { color:#ef4444; font-size:0.78rem; font-weight:600; margin-top:-0.6rem; margin-bottom:0.75rem; display:none; }
        .pw-submit-btn { width:100%; padding:13px; background:linear-gradient(135deg,#1d68f0,#2563eb); color:#fff; border:none; border-radius:10px; font-size:0.95rem; font-weight:800; cursor:pointer; font-family:Inter,Arial,sans-serif; }
        .pw-submit-btn:hover { opacity:0.92; }
        .pw-submit-btn:disabled { opacity:0.5; cursor:not-allowed; }
      </style>
      <div style="background:linear-gradient(135deg,#0b1428,#1e293b);padding:1.25rem 1.5rem;display:flex;align-items:center;gap:0.75rem;">
        <div style="width:42px;height:42px;border-radius:50%;background:${roleBg};display:flex;align-items:center;justify-content:center;font-size:0.85rem;font-weight:900;color:#fff;flex-shrink:0;">
          ${user ? (user.avatar || (user.name || 'US').slice(0,2).toUpperCase()) : 'US'}
        </div>
        <div style="flex:1;">
          <div style="font-size:0.95rem;font-weight:800;color:#ffffff;">${user ? user.name : 'User'}</div>
          <div style="font-size:0.72rem;font-weight:700;color:${roleBg};">${roleTitle} &nbsp;&middot;&nbsp; <span style="color:#94a3b8;">${user ? (user.email || '') : ''}</span></div>
        </div>
        <button id="close-pw-modal" style="background:none;border:none;color:#94a3b8;font-size:1.4rem;cursor:pointer;padding:2px 6px;line-height:1;">&times;</button>
      </div>
      <div id="pw-modal-body" style="padding:1.5rem;">
        ${!isCompanyUser ? `
          <div style="text-align:center;padding:1.5rem 0;">
            <div style="font-size:2.5rem;margin-bottom:0.75rem;">&#x1F512;</div>
            <div style="font-size:1rem;font-weight:700;color:#0f172a;margin-bottom:0.5rem;">Password managed by Google</div>
            <div style="font-size:0.83rem;color:#64748b;line-height:1.5;">You signed in with Google. To change your password,<br/>visit <a href="https://myaccount.google.com/security" target="_blank" style="color:#2563eb;font-weight:700;">myaccount.google.com</a></div>
          </div>
        ` : `
          <div style="font-size:1rem;font-weight:800;color:#0f172a;margin-bottom:0.25rem;">Change Your Password</div>
          <div style="font-size:0.78rem;color:#64748b;margin-bottom:1.25rem;">Your email <b style="color:#0f172a;">${user ? user.email : ''}</b> stays the same.</div>
          <div class="pw-input-wrap">
            <label>Current Password</label>
            <input type="password" id="pw-current" placeholder="Enter your current password" autocomplete="current-password" />
            <button class="pw-toggle-btn" data-target="pw-current" tabindex="-1">&#x1F441;</button>
          </div>
          <div class="pw-error-msg" id="pw-current-err"></div>
          <div class="pw-input-wrap">
            <label>New Password</label>
            <input type="password" id="pw-new" placeholder="Minimum 6 characters" autocomplete="new-password" />
            <button class="pw-toggle-btn" data-target="pw-new" tabindex="-1">&#x1F441;</button>
            <div id="pw-strength-bar" style="height:4px;border-radius:2px;margin-top:6px;background:#e2e8f0;width:0%;transition:all 0.3s;"></div>
          </div>
          <div id="pw-strength-label" style="font-size:0.72rem;color:#94a3b8;margin-top:-0.75rem;margin-bottom:0.9rem;"></div>
          <div class="pw-input-wrap">
            <label>Confirm New Password</label>
            <input type="password" id="pw-confirm" placeholder="Re-enter new password" autocomplete="new-password" />
            <button class="pw-toggle-btn" data-target="pw-confirm" tabindex="-1">&#x1F441;</button>
          </div>
          <div class="pw-error-msg" id="pw-match-err">Passwords do not match</div>
          <button class="pw-submit-btn" id="pw-submit-btn">&#x1F511; Update Password</button>
        `}
      </div>
      <div id="pw-success-panel" style="display:none;padding:2rem 1.5rem;text-align:center;">
        <div style="font-size:3rem;margin-bottom:0.75rem;">&#x2705;</div>
        <div style="font-size:1.05rem;font-weight:800;color:#065f46;margin-bottom:0.4rem;">Password Changed!</div>
        <div style="font-size:0.83rem;color:#64748b;">Your new password is active. Use it next time you log in.</div>
        <div style="margin-top:1rem;font-size:0.78rem;color:#94a3b8;">Closing in <span id="pw-countdown">3</span>s</div>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const close = () => backdrop.remove();
  backdrop.querySelector('#close-pw-modal').onclick = close;
  backdrop.addEventListener('click', e => { if (e.target === backdrop) close(); });
  backdrop.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  if (!isCompanyUser) return;

  backdrop.querySelectorAll('.pw-toggle-btn').forEach(btn => {
    btn.onclick = () => {
      const inp = backdrop.querySelector('#' + btn.dataset.target);
      if (!inp) return;
      inp.type = inp.type === 'password' ? 'text' : 'password';
      btn.innerHTML = inp.type === 'password' ? '&#x1F441;' : '&#x1F648;';
    };
  });

  const newInp = backdrop.querySelector('#pw-new');
  const strengthBar = backdrop.querySelector('#pw-strength-bar');
  const strengthLabel = backdrop.querySelector('#pw-strength-label');
  newInp.addEventListener('input', () => {
    const val = newInp.value;
    let score = 0;
    if (val.length >= 6) score++;
    if (val.length >= 10) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    const levels = [
      { w: '0%', bg: '#e2e8f0', label: '' },
      { w: '20%', bg: '#ef4444', label: 'Very weak' },
      { w: '40%', bg: '#f97316', label: 'Weak' },
      { w: '60%', bg: '#f59e0b', label: 'Fair' },
      { w: '80%', bg: '#10b981', label: 'Strong' },
      { w: '100%', bg: '#059669', label: 'Very strong' },
    ];
    const lvl = levels[Math.min(score, 5)];
    strengthBar.style.width = lvl.w;
    strengthBar.style.background = lvl.bg;
    strengthLabel.textContent = lvl.label;
  });

  const submitBtn = backdrop.querySelector('#pw-submit-btn');
  const currentErr = backdrop.querySelector('#pw-current-err');
  const matchErr = backdrop.querySelector('#pw-match-err');

  const doSubmit = async () => {
    const currentPw = backdrop.querySelector('#pw-current').value;
    const newPw = newInp.value;
    const confirmPw = backdrop.querySelector('#pw-confirm').value;
    currentErr.style.display = 'none';
    matchErr.style.display = 'none';
    if (newPw !== confirmPw) { matchErr.style.display = 'block'; return; }
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';
    try {
      await store.changePassword(currentPw, newPw);
      const body = backdrop.querySelector('#pw-modal-body');
      if (body) body.style.display = 'none';
      const successPanel = backdrop.querySelector('#pw-success-panel');
      if (successPanel) successPanel.style.display = 'block';
      let secs = 3;
      const countEl = backdrop.querySelector('#pw-countdown');
      const timer = setInterval(() => {
        secs--;
        if (countEl) countEl.textContent = secs;
        if (secs <= 0) { clearInterval(timer); close(); }
      }, 1000);
    } catch (err) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '&#x1F511; Update Password';
      const msg = err.message || 'Something went wrong.';
      if (msg.toLowerCase().includes('current')) {
        currentErr.textContent = msg;
        currentErr.style.display = 'block';
      } else {
        matchErr.textContent = msg;
        matchErr.style.display = 'block';
      }
    }
  };

  submitBtn.onclick = doSubmit;
  backdrop.addEventListener('keydown', e => { if (e.key === 'Enter' && !submitBtn.disabled) doSubmit(); });
  setTimeout(() => { const f = backdrop.querySelector('#pw-current'); if (f) f.focus(); }, 150);
}
