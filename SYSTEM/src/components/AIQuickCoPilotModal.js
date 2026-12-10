// ==========================================================================
// TECH TRIBE SOLUTIONS - AI EXECUTIVE QUICK CO-PILOT INTERACTIVE MODAL & DOLL
// Premium Liquid Glass Design System • Real-Time AI Interaction Without Page Hop
// ==========================================================================

import { formatCurrency } from '../utils/helpers.js';
import { 
  generateExecutiveBriefing, 
  processAiQuery, 
  getAdminDisplayName 
} from '../utils/aiAssistantEngine.js';
import { aiVoiceEngine } from '../utils/aiVoiceEngine.js';

/**
 * Computes an intelligent, concise daily reminder message for the floating liquid bubble
 */
export function getDailyReminderMessage(store) {
  if (!store) return 'Good day! Tap me for your daily AI briefing.';

  const products = Array.isArray(store.products) ? store.products : [];
  const orders = Array.isArray(store.orders) ? store.orders : [];
  const customers = Array.isArray(store.customers) ? store.customers : [];
  const quotations = Array.isArray(store.quotations) ? store.quotations : [];
  const curr = store.settings?.currencySymbol || 'Rs.';

  const lowStock = products.filter(p => (p.stock || 0) <= (p.minStockAlert || 5));
  if (lowStock.length > 0) {
    return `Restock Alert: ${lowStock.length} product${lowStock.length > 1 ? 's' : ''} running low today`;
  }

  const grossRevenue = orders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
  const collected = orders.reduce((sum, o) => sum + (o.paidAmount || 0), 0);
  const dues = Math.max(0, grossRevenue - collected);
  if (dues > 0) {
    return `Cash Flow: ${curr} ${formatCurrency(dues)} pending customer dues to collect`;
  }

  const pendingQuotes = quotations.filter(q => q.status === 'Issued' || q.status === 'Draft' || !q.status);
  if (pendingQuotes.length > 0) {
    return `Client Pipeline: ${pendingQuotes.length} quotation${pendingQuotes.length > 1 ? 's' : ''} awaiting approval`;
  }

  const adminName = getAdminDisplayName(store);
  return `Good day, ${adminName}! Systems running smoothly. Tap to talk.`;
}

/**
 * High-End Vector 3D Cyber Doll / Executive Android Companion
 */
export function renderCyberDollSvg(size = 38) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" class="ai-doll-svg" style="display: block; overflow: visible;">
      <defs>
        <!-- Metallic Shell Gradient -->
        <linearGradient id="dollHeadGrad" x1="12" y1="6" x2="36" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="45%" stop-color="#F1F5F9"/>
          <stop offset="85%" stop-color="#E2E8F0"/>
          <stop offset="100%" stop-color="#CBD5E1"/>
        </linearGradient>

        <!-- Visor Dark Mirror Glass -->
        <linearGradient id="dollVisorGrad" x1="16" y1="16" x2="32" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#0F172A"/>
          <stop offset="60%" stop-color="#1E293B"/>
          <stop offset="100%" stop-color="#0A0F1D"/>
        </linearGradient>

        <!-- Neon Pink Cyber Ear Lights -->
        <linearGradient id="dollPinkNeon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FF2D92"/>
          <stop offset="100%" stop-color="#D9116F"/>
        </linearGradient>

        <!-- Cyber Visor Eye Glow -->
        <filter id="eyeGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.2" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
        
        <!-- Soft Doll Shadow -->
        <radialGradient id="dollShadowGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="rgba(15, 23, 42, 0.35)"/>
          <stop offset="100%" stop-color="rgba(15, 23, 42, 0)"/>
        </radialGradient>
      </defs>

      <!-- Levitation Shadow -->
      <ellipse cx="24" cy="44" rx="11" ry="2.5" fill="url(#dollShadowGrad)" class="ai-doll-shadow-elem"/>

      <!-- Floating Doll Body Group -->
      <g class="ai-doll-floating-group">
        <!-- Floating Antenna Crown with Star Gem -->
        <path d="M24 7V10" stroke="#94A3B8" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="24" cy="6" r="2.2" fill="url(#dollPinkNeon)"/>
        <circle cx="24" cy="6" r="1" fill="#FFFFFF"/>

        <!-- Cyber Ear Pod Left -->
        <rect x="7" y="18" width="3.5" height="9" rx="1.75" fill="#475569"/>
        <rect x="8" y="20" width="2" height="5" rx="1" fill="url(#dollPinkNeon)"/>

        <!-- Cyber Ear Pod Right -->
        <rect x="37.5" y="18" width="3.5" height="9" rx="1.75" fill="#475569"/>
        <rect x="38" y="20" width="2" height="5" rx="1" fill="url(#dollPinkNeon)"/>

        <!-- Main Head Base (Cute Rounded Executive Android Head) -->
        <rect x="9.5" y="10" width="29" height="25" rx="12.5" fill="url(#dollHeadGrad)" stroke="rgba(255,255,255,0.95)" stroke-width="1.2"/>

        <!-- Visor Frame (Glossy Deep Black/Navy) -->
        <rect x="14" y="16" width="20" height="13.5" rx="6.75" fill="url(#dollVisorGrad)" stroke="#334155" stroke-width="0.8"/>

        <!-- Visor Glass Specular Light Arc -->
        <path d="M16 18C18 17 21 16.5 24 16.5" stroke="rgba(255,255,255,0.45)" stroke-width="1" stroke-linecap="round"/>

        <!-- Animated Cyber Eyes (Glowing Cyan / Electric Sky) -->
        <g class="ai-doll-eyes" filter="url(#eyeGlow)">
          <!-- Left Eye -->
          <ellipse cx="19.5" cy="22.5" rx="2.4" ry="2.8" fill="#38BDF8"/>
          <circle cx="20.2" cy="21.5" r="0.9" fill="#FFFFFF"/>
          
          <!-- Right Eye -->
          <ellipse cx="28.5" cy="22.5" rx="2.4" ry="2.8" fill="#38BDF8"/>
          <circle cx="29.2" cy="21.5" r="0.9" fill="#FFFFFF"/>
        </g>

        <!-- Cute Cyber Rosy Cheeks -->
        <ellipse cx="15.5" cy="26.5" rx="1.2" ry="0.8" fill="rgba(255, 45, 146, 0.45)"/>
        <ellipse cx="32.5" cy="26.5" rx="1.2" ry="0.8" fill="rgba(255, 45, 146, 0.45)"/>

        <!-- Neck Collar Ring -->
        <path d="M20 34.5H28" stroke="#94A3B8" stroke-width="1.8" stroke-linecap="round"/>

        <!-- Lower Android Body Pod & Energy Core -->
        <path d="M16 36C16 35 20 34.5 24 34.5C28 34.5 32 35 32 36L30.5 40.5C30.5 41.5 27.5 42 24 42C20.5 42 17.5 41.5 17.5 40.5L16 36Z" fill="url(#dollHeadGrad)" stroke="#CBD5E1" stroke-width="0.8"/>
        
        <!-- Energy Core Diamond (Pulse) -->
        <circle cx="24" cy="38" r="1.6" fill="url(#dollPinkNeon)" class="ai-doll-core-pulse"/>
      </g>
    </svg>
  `;
}

let _copilotEscHandler = null;

/**
 * Closes the AI Quick Co-Pilot Modal if open
 */
export function closeAIQuickCoPilotModal() {
  if (_copilotEscHandler) {
    document.removeEventListener('keydown', _copilotEscHandler);
    _copilotEscHandler = null;
  }
  const existing = document.getElementById('ai-quick-copilot-modal-root');
  if (existing) {
    existing.classList.remove('active');
    setTimeout(() => {
      existing.remove();
    }, 280);
  }
}

/**
 * Opens the AI Quick Co-Pilot Interactive Drawer / Modal on top of the dashboard
 * allowing the Admin to interact directly without navigating away!
 */
export function openAIQuickCoPilotModal(store, onNavigate) {
  closeAIQuickCoPilotModal();

  const adminName = getAdminDisplayName(store);
  const curr = store.settings?.currencySymbol || 'Rs.';
  const briefing = generateExecutiveBriefing(store);

  // Modal Container
  const modalRoot = document.createElement('div');
  modalRoot.id = 'ai-quick-copilot-modal-root';
  modalRoot.className = 'ai-quick-copilot-backdrop';

  modalRoot.innerHTML = `
    <div class="ai-quick-copilot-panel" role="dialog" aria-modal="true" aria-label="TribeAI Executive Co-Pilot">
      
      <!-- Liquid Background Aurora Glow -->
      <div class="ai-copilot-aurora-bg"></div>

      <!-- Header Row -->
      <div class="ai-copilot-header">
        <div class="ai-copilot-header-left">
          <div class="ai-copilot-avatar-wrap">
            ${renderCyberDollSvg(42)}
            <span class="ai-copilot-online-dot" title="TribeAI Online"></span>
          </div>
          <div>
            <div class="ai-copilot-title-row">
              <h3 class="ai-copilot-title">TribeAI Executive Co-Pilot</h3>
              <span class="ai-copilot-badge">LIVE ERP INTELLIGENCE</span>
            </div>
            <div class="ai-copilot-subtitle">
              Instant assistant for <strong>${adminName}</strong> • CCTV &amp; IT Hub
            </div>
          </div>
        </div>

        <div class="ai-copilot-header-actions">
          <!-- Voice Narration Button -->
          <button id="ai-copilot-voice-btn" class="ai-copilot-icon-btn ${aiVoiceEngine.isVoiceEnabled() ? 'active' : ''}" title="Toggle Voice Narration">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
            </svg>
          </button>

          <!-- Expand to Full Page -->
          <button id="ai-copilot-expand-btn" class="ai-copilot-icon-btn" title="Open Full AI Assistant Workspace">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 3 21 3 21 9"></polyline>
              <polyline points="9 21 3 21 3 15"></polyline>
              <line x1="21" y1="3" x2="14" y2="10"></line>
              <line x1="3" y1="21" x2="10" y2="14"></line>
            </svg>
          </button>

          <!-- Close Modal -->
          <button id="ai-copilot-close-btn" class="ai-copilot-icon-btn close" title="Close (Esc)">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>

      <!-- Quick Executive KPI Health Bar -->
      <div class="ai-copilot-kpi-bar">
        <div class="ai-copilot-kpi-pill">
          <span class="label">Health Score</span>
          <span class="value" style="color: ${briefing.healthColor || '#10b981'}; font-weight: 800;">
            ${briefing.healthScore}/100
          </span>
        </div>
        <div class="ai-copilot-kpi-pill">
          <span class="label">Low Stock</span>
          <span class="value" style="color: ${briefing.metrics.lowStockCount > 0 ? '#f43f5e' : '#10b981'};">
            ${briefing.metrics.lowStockCount} items
          </span>
        </div>
        <div class="ai-copilot-kpi-pill">
          <span class="label">Pending Dues</span>
          <span class="value" style="color: ${briefing.metrics.pendingCustomerDues > 0 ? '#f59e0b' : '#10b981'};">
            ${curr} ${formatCurrency(briefing.metrics.pendingCustomerDues)}
          </span>
        </div>
        <div class="ai-copilot-kpi-pill">
          <span class="label">Orders</span>
          <span class="value">
            ${store.orders?.length || 0}
          </span>
        </div>
      </div>

      <!-- Conversation Messages Body -->
      <div id="ai-copilot-messages-container" class="ai-copilot-messages">
        
        <!-- Welcome Briefing Message -->
        <div class="ai-msg-row assistant">
          <div class="ai-msg-avatar">
            ${renderCyberDollSvg(28)}
          </div>
          <div class="ai-msg-bubble">
            <div class="ai-msg-header">
              <span class="ai-msg-sender">TribeAI Doll</span>
              <span class="ai-msg-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div class="ai-msg-content">
              <p><strong>Hello ${adminName}!</strong> I'm your interactive executive companion.</p>
              <p>Today's business health diagnosis is <strong>${briefing.healthBadgeText}</strong> (${briefing.healthScore}/100). ${briefing.healthSummary}</p>
              ${briefing.metrics.lowStockCount > 0 
                ? `<div class="ai-msg-alert warning"><strong>${briefing.metrics.lowStockCount} items</strong> have fallen below safe inventory thresholds.</div>`
                : `<div class="ai-msg-alert success">All inventory catalog items have healthy stock levels.</div>`}
              <p style="margin-top: 6px; font-size: 12px; color: #64748b;">
                Ask me any questions below, or tap one of the quick executive actions!
              </p>
            </div>
          </div>
        </div>

      </div>

      <!-- Quick Action Prompt Chips -->
      <div class="ai-copilot-prompt-chips">
        <button class="ai-copilot-chip" data-prompt="low stock report">
          Low Stock Alert
        </button>
        <button class="ai-copilot-chip" data-prompt="customer dues">
          Pending Customer Dues
        </button>
        <button class="ai-copilot-chip" data-prompt="today sales revenue">
          Today's Sales
        </button>
        <button class="ai-copilot-chip" data-prompt="inventory valuation">
          Stock Valuation
        </button>
        <button class="ai-copilot-chip" data-prompt="briefing">
          Full Executive Briefing
        </button>
      </div>

      <!-- Chat Input Area -->
      <div class="ai-copilot-footer">
        <form id="ai-copilot-form" class="ai-copilot-input-form" onsubmit="return false;">
          <input 
            type="text" 
            id="ai-copilot-input" 
            class="ai-copilot-input" 
            placeholder="Ask TribeAI about products, sales, cash flow, stock alerts..." 
            autocomplete="off"
            maxlength="280"
          />
          <button type="submit" id="ai-copilot-send-btn" class="ai-copilot-send-btn" title="Send Question">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </form>
      </div>

    </div>
  `;

  document.body.appendChild(modalRoot);

  // Trigger enter animation
  requestAnimationFrame(() => {
    modalRoot.classList.add('active');
    const input = modalRoot.querySelector('#ai-copilot-input');
    if (input) input.focus();
  });

  // Wire up modal listeners
  const closeBtn = modalRoot.querySelector('#ai-copilot-close-btn');
  if (closeBtn) closeBtn.onclick = () => closeAIQuickCoPilotModal();

  modalRoot.onclick = (e) => {
    if (e.target === modalRoot) closeAIQuickCoPilotModal();
  };

  if (_copilotEscHandler) {
    document.removeEventListener('keydown', _copilotEscHandler);
  }
  _copilotEscHandler = (e) => {
    if (e.key === 'Escape') {
      closeAIQuickCoPilotModal();
    }
  };
  document.addEventListener('keydown', _copilotEscHandler);

  // Expand to full page
  const expandBtn = modalRoot.querySelector('#ai-copilot-expand-btn');
  if (expandBtn) {
    expandBtn.onclick = () => {
      closeAIQuickCoPilotModal();
      if (typeof onNavigate === 'function') {
        onNavigate('ai_chat');
      }
    };
  }

  // Voice toggle
  const voiceBtn = modalRoot.querySelector('#ai-copilot-voice-btn');
  if (voiceBtn) {
    voiceBtn.onclick = () => {
      const nowEnabled = aiVoiceEngine.toggleVoice();
      voiceBtn.classList.toggle('active', nowEnabled);
      if (nowEnabled) {
        aiVoiceEngine.speak('Voice co-pilot enabled. Ready to assist, Admin.');
      }
    };
  }

  // Quick Action Chips Click
  const msgContainer = modalRoot.querySelector('#ai-copilot-messages-container');
  const inputEl = modalRoot.querySelector('#ai-copilot-input');
  const formEl = modalRoot.querySelector('#ai-copilot-form');

  modalRoot.querySelectorAll('.ai-copilot-chip').forEach(chip => {
    chip.onclick = () => {
      const prompt = chip.getAttribute('data-prompt');
      if (prompt) {
        handleUserMessage(prompt);
      }
    };
  });

  // Form Submit
  if (formEl) {
    formEl.onsubmit = (e) => {
      e.preventDefault();
      const val = inputEl.value.trim();
      if (!val) return;
      inputEl.value = '';
      handleUserMessage(val);
    };
  }

  // Handler for posting user messages and generating answers
  function handleUserMessage(userText) {
    if (!userText || !msgContainer) return;

    // 1. Append User Message
    const userRow = document.createElement('div');
    userRow.className = 'ai-msg-row user';
    userRow.innerHTML = `
      <div class="ai-msg-bubble">
        <div class="ai-msg-header">
          <span class="ai-msg-sender">${adminName}</span>
          <span class="ai-msg-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        <div class="ai-msg-content">${escapeHtml(userText)}</div>
      </div>
    `;
    msgContainer.appendChild(userRow);
    msgContainer.scrollTop = msgContainer.scrollHeight;

    // 2. Append Thinking Indicator
    const thinkingRow = document.createElement('div');
    thinkingRow.className = 'ai-msg-row assistant thinking';
    thinkingRow.id = 'ai-copilot-thinking-row';
    thinkingRow.innerHTML = `
      <div class="ai-msg-avatar">
        ${renderCyberDollSvg(28)}
      </div>
      <div class="ai-msg-bubble">
        <div class="ai-copilot-wave-dots">
          <span></span><span></span><span></span>
        </div>
      </div>
    `;
    msgContainer.appendChild(thinkingRow);
    msgContainer.scrollTop = msgContainer.scrollHeight;

    // 3. Process Response
    setTimeout(() => {
      thinkingRow.remove();

      let answerHtml = '';
      let cleanSpeech = '';

      if (userText.toLowerCase().includes('briefing') || userText.toLowerCase().includes('executive')) {
        const liveBrief = generateExecutiveBriefing(store);
        answerHtml = `
          <p><strong>Executive Health Briefing:</strong></p>
          <p>${liveBrief.healthSummary}</p>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; margin: 8px 0; font-size: 12px;">
            <div>• <strong>Valuation:</strong> ${curr} ${formatCurrency(liveBrief.metrics.totalValuation)}</div>
            <div>• <strong>Low Stock Alert:</strong> ${liveBrief.metrics.lowStockCount} items</div>
            <div>• <strong>Pending Customer Dues:</strong> ${curr} ${formatCurrency(liveBrief.metrics.pendingCustomerDues)}</div>
            <div>• <strong>Open Quotes:</strong> ${liveBrief.metrics.pendingQuotesCount} (${curr} ${formatCurrency(liveBrief.metrics.pendingQuotesValue)})</div>
          </div>
          <p><em>Tip: You can expand to the full AI Assistant page for deep strategy roadmaps!</em></p>
        `;
        cleanSpeech = liveBrief.speechText;
      } else {
        const rawAnswer = processAiQuery(userText, store);
        answerHtml = formatMarkdownForChat(rawAnswer);
        cleanSpeech = rawAnswer.replace(/[*#_`]/g, '').trim();
      }

      const answerRow = document.createElement('div');
      answerRow.className = 'ai-msg-row assistant';
      answerRow.innerHTML = `
        <div class="ai-msg-avatar">
          ${renderCyberDollSvg(28)}
        </div>
        <div class="ai-msg-bubble">
          <div class="ai-msg-header">
            <span class="ai-msg-sender">TribeAI Doll</span>
            <span class="ai-msg-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          <div class="ai-msg-content">${answerHtml}</div>
        </div>
      `;
      msgContainer.appendChild(answerRow);
      msgContainer.scrollTop = msgContainer.scrollHeight;

      // Speak if voice enabled
      if (aiVoiceEngine.isVoiceEnabled() && cleanSpeech) {
        try {
          aiVoiceEngine.speak(cleanSpeech);
        } catch (_) {}
      }
    }, 450);
  }
}

/**
 * Basic markdown formatter for chat bubbles
 */
function formatMarkdownForChat(text) {
  if (!text) return '';
  let res = escapeHtml(text);
  // Bold
  res = res.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  // Italic
  res = res.replace(/\*(.*?)\*/g, '<em>$1</em>');
  // Newlines to <br> or paragraphs
  res = res.split('\n\n').map(p => `<p style="margin: 0 0 6px 0;">${p.replace(/\n/g, '<br>')}</p>`).join('');
  return res;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
