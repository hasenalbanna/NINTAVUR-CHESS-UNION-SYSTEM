// ==========================================================================
// TECH TRIBE SOLUTIONS - AI ERP ASSISTANT & EXECUTIVE VOICE CO-PILOT VIEW
// ==========================================================================
import { aiVoiceEngine } from '../utils/aiVoiceEngine.js';
import { 
  generateExecutiveBriefing, 
  renderExecutiveBriefingHtml, 
  processAiQuery, 
  getAdminDisplayName 
} from '../utils/aiAssistantEngine.js';

export function renderAIChatView(container, store, switchTab = null) {
  if (!container || !store) return;

  // Ensure chat threads are initialized
  if (typeof store.ensureChatThreads === 'function') {
    store.ensureChatThreads();
  } else if (!Array.isArray(store.chatThreads) || store.chatThreads.length === 0) {
    store.chatThreads = [];
    store.createChatThread('Executive Briefing');
  }

  const threads = store.chatThreads || [];
  const activeThread = threads.find(t => t.id === store.activeThreadId) || threads[0];
  const adminName = getAdminDisplayName(store);
  const curr = store.settings?.currencySymbol || 'LKR';

  // Compute live business briefing
  const briefing = generateExecutiveBriefing(store);

  // If active thread has no messages or only 1 old welcome message, ensure the executive briefing is present
  if (activeThread && (!activeThread.messages || activeThread.messages.length === 0)) {
    activeThread.messages = [
      {
        id: 'msg-exec-briefing-' + Date.now(),
        sender: 'assistant',
        isBriefing: true,
        text: briefing.speechText,
        speechText: briefing.speechText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ];
    activeThread.title = `Executive Briefing (${adminName})`;
    store.persist(false);
  }

  // Auto-speak briefing when entering page if voice is enabled
  const voiceEnabled = aiVoiceEngine.isVoiceEnabled();
  let speechTriggered = false;
  if (voiceEnabled && activeThread && activeThread.messages && activeThread.messages.length > 0) {
    const firstMsg = activeThread.messages[0];
    const scriptToSpeak = firstMsg.speechText || briefing.speechText;
    setTimeout(() => {
      try {
        speechTriggered = aiVoiceEngine.speak(scriptToSpeak);
      } catch (_) {}
    }, 350);
  }

  const isSpeakingNow = aiVoiceEngine.isSpeaking();

  container.innerHTML = `
    <div class="ai-chat-layout" style="display: flex; gap: 1.25rem; height: calc(100vh - 110px); min-height: 600px; max-width: 100%; box-sizing: border-box; overflow-x: hidden;">
      
      <!-- LEFT PANEL: Multi-Chat Thread Sidebar -->
      <div class="ai-chat-sidebar" style="width: 290px; min-width: 290px; background: #ffffff; border: 1px solid var(--card-border, #e2e8f0); border-radius: 16px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 4px 20px -2px rgba(15, 23, 42, 0.05); box-sizing: border-box;">
        
        <!-- Header & New Chat Trigger -->
        <div style="padding: 1.1rem; border-bottom: 1px solid #f1f5f9; background: #f8fafc;">
          <button id="ai-btn-new-chat" class="erp-btn erp-btn-primary" style="width: 100%; justify-content: center; gap: 0.5rem; font-weight: 700; padding: 0.7rem 1rem; border-radius: 10px; box-shadow: 0 4px 12px rgba(29, 104, 240, 0.25);">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            <span>+ New AI Chat</span>
          </button>
        </div>

        <!-- Chat Threads List -->
        <div style="flex: 1; overflow-y: auto; padding: 0.75rem; box-sizing: border-box;">
          <div style="font-size: 0.72rem; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.06em; padding: 0.25rem 0.5rem 0.65rem 0.5rem;">
            Conversations (${threads.length})
          </div>
          
          <div id="ai-threads-list" style="display: flex; flex-direction: column; gap: 0.4rem;">
            ${threads.map(t => {
              const isActive = t.id === activeThread.id;
              const rawLastMsg = t.messages && t.messages.length > 0 ? t.messages[t.messages.length - 1].text : 'No messages yet';
              const cleanSubtitle = cleanPreviewText(rawLastMsg);

              return `
                <div class="ai-thread-item ${isActive ? 'active' : ''}" data-thread-id="${t.id}" style="display: flex; align-items: center; justify-content: space-between; padding: 0.7rem 0.85rem; border-radius: 10px; cursor: pointer; transition: all 0.15s ease; background: ${isActive ? '#eff6ff' : 'transparent'}; border: 1px solid ${isActive ? '#bfdbfe' : 'transparent'}; border-left: 4px solid ${isActive ? '#2563eb' : 'transparent'};">
                  <div style="display: flex; align-items: center; gap: 0.65rem; overflow: hidden; flex: 1;">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="${isActive ? '#2563eb' : '#64748b'}" stroke-width="2" style="min-width: 17px;"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                    <div style="overflow: hidden; width: 100%;">
                      <div style="font-size: 0.84rem; font-weight: ${isActive ? '700' : '600'}; color: ${isActive ? '#1e40af' : '#1e293b'}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                        ${escapeHtml(t.title || 'Chat')}
                      </div>
                      <div style="font-size: 0.72rem; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px;">
                        ${escapeHtml(cleanSubtitle)}
                      </div>
                    </div>
                  </div>
                  
                  <button class="ai-thread-delete-btn" data-thread-id="${t.id}" title="Delete chat" style="background: none; border: none; color: #94a3b8; cursor: pointer; padding: 4px; border-radius: 4px; display: flex; align-items: center; justify-content: center; opacity: 0.7; transition: opacity 0.2s;">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Sidebar Footer Status -->
        <div style="padding: 0.85rem 1.1rem; border-top: 1px solid #f1f5f9; background: #f8fafc; display: flex; align-items: center; justify-content: space-between; font-size: 0.75rem; color: #64748b;">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="width: 8px; height: 8px; border-radius: 50%; background: #22c55e; display: inline-block; box-shadow: 0 0 6px #22c55e;"></span>
            <span>Voice & ERP Sync</span>
          </div>
          <span style="font-weight: 700; color: #0f172a;">Online</span>
        </div>
      </div>

      <!-- RIGHT PANEL: Chat Conversation View -->
      <div class="ai-chat-main" style="flex: 1; background: #ffffff; border: 1px solid var(--card-border, #e2e8f0); border-radius: 16px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 4px 20px -2px rgba(15, 23, 42, 0.05); box-sizing: border-box; max-width: 100%;">
        
        <!-- Top Chat Header & Executive Voice Command Bar -->
        <div style="padding: 0.85rem 1.25rem; border-bottom: 1px solid #f1f5f9; background: #ffffff; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; box-sizing: border-box;">
          
          <!-- AI Brand & Diagnostic Status -->
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <div style="width: 44px; height: 44px; border-radius: 12px; background: linear-gradient(135deg, #090e1a, #1d4ed8); color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 1.4rem; box-shadow: 0 4px 12px rgba(29, 78, 216, 0.25);">
              
            </div>
            <div>
              <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap;">
                <h3 style="font-size: 1.05rem; font-weight: 800; color: #0f172a; margin: 0; letter-spacing: -0.01em;">
                  Tech Tribe AI
                </h3>
                <span style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; font-size: 0.7rem; font-weight: 700; padding: 2px 8px; border-radius: 12px;">
                  Co-Pilot for ${escapeHtml(adminName)}
                </span>
                <span style="background: ${briefing.healthScore >= 80 ? '#f0fdf4' : '#fffbeb'}; color: ${briefing.healthColor}; border: 1px solid ${briefing.healthScore >= 80 ? '#bbf7d0' : '#fde68a'}; font-size: 0.7rem; font-weight: 700; padding: 2px 8px; border-radius: 12px;">
                  ${briefing.healthBadgeText} (${briefing.healthScore}/100)
                </span>
              </div>
              <span style="font-size: 0.75rem; color: #64748b;">Autonomous Business Intelligence & Voice Co-Pilot</span>
            </div>
          </div>

          <!-- Voice & Action Controls -->
          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
            
            <!-- Voice Wave Status Box -->
            <div id="ai-voice-status-box" style="display: flex; align-items: center; gap: 6px; background: #f8fafc; border: 1px solid #e2e8f0; padding: 5px 12px; border-radius: 20px; font-size: 0.75rem; color: #334155;">
              <div class="ai-voice-wave ${isSpeakingNow ? 'active' : ''}" id="ai-voice-wave-anim">
                <span></span><span></span><span></span><span></span>
              </div>
              <span id="ai-voice-status-text" style="font-weight: 700; color: ${isSpeakingNow ? '#1d4ed8' : '#475569'};">
                ${isSpeakingNow ? 'Speaking Briefing...' : (voiceEnabled ? 'Voice Ready' : 'Voice Muted')}
              </span>
            </div>

            <!-- Play Voice Button -->
            <button id="ai-btn-speak-briefing" class="erp-btn erp-btn-secondary erp-btn-sm" style="font-size: 0.78rem; gap: 0.35rem; font-weight: 700; padding: 5px 12px; border-radius: 8px;" title="Speak executive briefing aloud">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
              <span>Play Voice</span>
            </button>

            <!-- Stop Voice Button -->
            <button id="ai-btn-stop-voice" class="erp-btn erp-btn-secondary erp-btn-sm" style="font-size: 0.78rem; gap: 0.35rem; padding: 5px 10px; border-radius: 8px;" title="Stop ongoing voice audio">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="2"></rect></svg>
              <span>Stop</span>
            </button>

            <!-- Voice ON/OFF Toggle Button -->
            <button id="ai-btn-toggle-voice" class="erp-btn erp-btn-sm ${voiceEnabled ? 'erp-btn-primary' : 'erp-btn-secondary'}" style="font-size: 0.78rem; gap: 0.35rem; font-weight: 700; padding: 5px 12px; border-radius: 8px;" title="Toggle automatic voice synthesis">
              <span>${voiceEnabled ? 'Voice ON' : 'Voice OFF'}</span>
            </button>

            <!-- Refresh Health Audit Button -->
            <button id="ai-btn-refresh-audit" class="erp-btn erp-btn-secondary erp-btn-sm" style="font-size: 0.78rem; gap: 0.35rem; padding: 5px 11px; border-radius: 8px;" title="Run live health audit of current sales, stocks & dues">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>
              <span>Re-Audit</span>
            </button>

            <!-- Clear Messages Button -->
            <button id="ai-btn-clear-history" class="erp-btn erp-btn-secondary erp-btn-sm" style="font-size: 0.78rem; gap: 0.35rem; padding: 5px 10px; border-radius: 8px;" title="Clear message history">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path></svg>
              <span>Clear</span>
            </button>
          </div>
        </div>

        <!-- Autoplay Invitation Pill Banner (Floating) -->
        <div id="ai-autoplay-banner" style="display: flex; align-items: center; justify-content: space-between; padding: 0.55rem 1.25rem; background: linear-gradient(90deg, #1e3a8a, #2563eb); color: #ffffff; font-size: 0.8rem; font-weight: 600; box-shadow: inset 0 -1px 0 rgba(255,255,255,0.15); box-sizing: border-box;">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span></span>
            <span>Tech Tribe AI is ready to speak with you, <strong>${escapeHtml(adminName)}</strong>! Click to hear your Live Business Health Briefing.</span>
          </div>
          <div style="display: flex; gap: 0.5rem; align-items: center;">
            <button id="ai-btn-banner-listen" style="background: #ffffff; color: #1e40af; border: none; padding: 4px 12px; border-radius: 12px; font-size: 0.76rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 4px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <span>▶Listen Now</span>
            </button>
            <button id="ai-btn-banner-close" style="background: none; border: none; color: rgba(255,255,255,0.8); cursor: pointer; padding: 2px 6px; font-size: 1.1rem; line-height: 1;">×</button>
          </div>
        </div>

        <!-- Quick Prompt Chips -->
        <div style="padding: 0.65rem 1.25rem; background: #f8fafc; border-bottom: 1px solid #f1f5f9; display: flex; gap: 0.5rem; overflow-x: auto; align-items: center; box-sizing: border-box;">
          <span style="font-size: 0.72rem; font-weight: 800; color: #94a3b8; white-space: nowrap; margin-right: 0.25rem; text-transform: uppercase;">Quick Prompts:</span>
          <button class="ai-chip-btn" data-query="What is our business health status and core strategies?">Health & Strategies</button>
          <button class="ai-chip-btn" data-query="Which customers have pending payments and overdue dues?">Pending Customer Dues</button>
          <button class="ai-chip-btn" data-query="Which items are low in stock and need restocking?">Low Stock Reorders</button>
          <button class="ai-chip-btn" data-query="Show me sales revenue and total completed invoices.">Sales & Revenue</button>
          <button class="ai-chip-btn" data-query="What is the total estimated stock valuation of our inventory?">Stock Valuation</button>
          <button class="ai-chip-btn" data-query="What is the current status of open quotations and proposals?">Quotations Pipeline</button>
        </div>

        <!-- Messages Conversation Stream -->
        <div id="ai-messages-stream" style="flex: 1; overflow-y: auto; overflow-x: hidden !important; padding: 1.25rem; display: flex; flex-direction: column; gap: 1rem; background: #f8fafc; box-sizing: border-box; max-width: 100%;">
          ${(activeThread.messages || []).map((msg, idx) => renderMessageBubble(msg, idx, briefing, curr)).join('')}
        </div>

        <!-- Bottom Chat Input Capsule -->
        <div style="padding: 0.9rem 1.25rem; background: #ffffff; border-top: 1px solid #f1f5f9; box-sizing: border-box;">
          <div style="display: flex; gap: 0.65rem; align-items: center; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 4px 6px 4px 14px; transition: all 0.2s ease; box-shadow: 0 1px 3px rgba(0,0,0,0.02);" id="ai-input-capsule">
            <input 
              id="ai-chat-input" 
              type="text" 
              placeholder="Ask Tech Tribe AI about business strategies, health status, pending dues, or low stock..." 
              style="flex: 1; background: transparent; border: none; outline: none; font-size: 0.92rem; color: #0f172a; padding: 0.6rem 0;"
              autocomplete="off"
            />
            <button 
              id="ai-btn-send" 
              class="erp-btn erp-btn-primary" 
              style="gap: 0.4rem; padding: 0.6rem 1.25rem; font-weight: 700; border-radius: 8px; box-shadow: 0 2px 6px rgba(29, 104, 240, 0.25);"
            >
              <span>Send</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
            </button>
          </div>
        </div>

      </div>
    </div>
  `;

  // Focus capsule visual border on input focus
  const chatInput = container.querySelector('#ai-chat-input');
  const inputCapsule = container.querySelector('#ai-input-capsule');
  if (chatInput && inputCapsule) {
    chatInput.addEventListener('focus', () => {
      inputCapsule.style.borderColor = '#2563eb';
      inputCapsule.style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.12)';
      inputCapsule.style.background = '#ffffff';
    });
    chatInput.addEventListener('blur', () => {
      inputCapsule.style.borderColor = '#cbd5e1';
      inputCapsule.style.boxShadow = '0 1px 3px rgba(0,0,0,0.02)';
      inputCapsule.style.background = '#f8fafc';
    });
  }

  // -------------------------------------------------------------
  // ATTACH DOM LISTENERS & INTERACTIVE BEHAVIORS
  // -------------------------------------------------------------

  // 1. Voice State Subscription
  const waveAnim = container.querySelector('#ai-voice-wave-anim');
  const voiceStatusText = container.querySelector('#ai-voice-status-text');

  const unsubscribeVoice = aiVoiceEngine.subscribe(({ isSpeaking, isVoiceEnabled }) => {
    if (waveAnim) {
      if (isSpeaking) waveAnim.classList.add('active');
      else waveAnim.classList.remove('active');
    }
    if (voiceStatusText) {
      voiceStatusText.textContent = isSpeaking 
        ? 'Speaking Briefing...' 
        : (isVoiceEnabled ? 'Voice Ready' : 'Voice Muted');
      voiceStatusText.style.color = isSpeaking ? '#1d4ed8' : '#475569';
    }
  });

  // 2. Play / Speak Executive Briefing
  const playBtn = container.querySelector('#ai-btn-speak-briefing');
  if (playBtn) {
    playBtn.addEventListener('click', () => {
      const script = briefing.speechText;
      aiVoiceEngine.speak(script);
    });
  }

  // 3. Stop Voice Button
  const stopBtn = container.querySelector('#ai-btn-stop-voice');
  if (stopBtn) {
    stopBtn.addEventListener('click', () => {
      aiVoiceEngine.stop();
    });
  }

  // 4. Voice Toggle Button
  const toggleBtn = container.querySelector('#ai-btn-toggle-voice');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const newState = aiVoiceEngine.toggleVoice();
      toggleBtn.innerHTML = `<span>${newState ? 'Voice ON' : 'Voice OFF'}</span>`;
      toggleBtn.className = `erp-btn erp-btn-sm ${newState ? 'erp-btn-primary' : 'erp-btn-secondary'}`;
      if (voiceStatusText) {
        voiceStatusText.textContent = newState ? 'Voice Ready' : 'Voice Muted';
      }
      if (newState) {
        aiVoiceEngine.speak(`Tech Tribe voice assistant enabled, ${adminName}.`);
      } else {
        aiVoiceEngine.stop();
      }
    });
  }

  // 5. Re-Audit Button
  const refreshAuditBtn = container.querySelector('#ai-btn-refresh-audit');
  if (refreshAuditBtn) {
    refreshAuditBtn.addEventListener('click', () => {
      const freshBriefing = generateExecutiveBriefing(store);
      activeThread.messages.push({
        id: 'msg-exec-audit-' + Date.now(),
        sender: 'assistant',
        isBriefing: true,
        text: freshBriefing.speechText,
        speechText: freshBriefing.speechText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
      store.persist(false);
      renderAIChatView(container, store, switchTab);

      if (aiVoiceEngine.isVoiceEnabled()) {
        setTimeout(() => {
          aiVoiceEngine.speak(freshBriefing.speechText);
        }, 150);
      }
    });
  }

  // 6. Clear History
  const clearBtn = container.querySelector('#ai-btn-clear-history');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (confirm('Clear message history for this conversation?')) {
        activeThread.messages = [];
        store.persist(false);
        renderAIChatView(container, store, switchTab);
      }
    });
  }

  // 7. Autoplay Banner Actions
  const banner = container.querySelector('#ai-autoplay-banner');
  const bannerListenBtn = container.querySelector('#ai-btn-banner-listen');
  const bannerCloseBtn = container.querySelector('#ai-btn-banner-close');

  if (bannerListenBtn && banner) {
    bannerListenBtn.addEventListener('click', () => {
      aiVoiceEngine.speak(briefing.speechText);
      banner.style.display = 'none';
    });
  }
  if (bannerCloseBtn && banner) {
    bannerCloseBtn.addEventListener('click', () => {
      banner.style.display = 'none';
    });
  }

  // 8. New Chat Button
  const newChatBtn = container.querySelector('#ai-btn-new-chat');
  if (newChatBtn) {
    newChatBtn.addEventListener('click', () => {
      const newThread = store.createChatThread(`Executive Chat ${threads.length + 1}`);
      renderAIChatView(container, store, switchTab);
    });
  }

  // 9. Select Thread Items
  container.querySelectorAll('.ai-thread-item').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.ai-thread-delete-btn')) return;
      const tid = el.getAttribute('data-thread-id');
      if (tid) {
        store.selectChatThread(tid);
        renderAIChatView(container, store, switchTab);
      }
    });
  });

  // 10. Delete Thread Buttons
  container.querySelectorAll('.ai-thread-delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const tid = btn.getAttribute('data-thread-id');
      if (tid && confirm('Delete this conversation?')) {
        store.deleteChatThread(tid);
        renderAIChatView(container, store, switchTab);
      }
    });
  });

  // 11. Quick Prompt Chips
  container.querySelectorAll('.ai-chip-btn').forEach(chip => {
    chip.addEventListener('click', () => {
      const q = chip.getAttribute('data-query');
      if (q) {
        const inputEl = container.querySelector('#ai-chat-input');
        if (inputEl) {
          inputEl.value = q;
          triggerSendMessage();
        }
      }
    });
  });

  // 12. Strategic Action Jump Buttons (e.g., [Open Customers CRM →])
  container.querySelectorAll('.ai-action-jump-btn').forEach(jumpBtn => {
    jumpBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const targetTab = jumpBtn.getAttribute('data-tab');
      if (targetTab) {
        if (typeof switchTab === 'function') {
          switchTab(targetTab);
        } else if (typeof window._switchTab === 'function') {
          window._switchTab(targetTab);
        } else {
          // Fallback: click corresponding sidebar navigation link
          const navLink = document.querySelector(`[data-tab="${targetTab}"]`);
          if (navLink) navLink.click();
        }
      }
    });
  });

  // 13. Bubble "Read Aloud" Buttons
  container.querySelectorAll('.ai-speak-bubble-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const textToRead = btn.getAttribute('data-speech');
      if (textToRead) {
        btn.classList.add('speaking');
        aiVoiceEngine.speak(textToRead);
        setTimeout(() => {
          btn.classList.remove('speaking');
        }, 4000);
      }
    });
  });

  // 14. Message Submission Engine
  const sendBtn = container.querySelector('#ai-btn-send');
  const inputEl = container.querySelector('#ai-chat-input');
  const messagesStream = container.querySelector('#ai-messages-stream');

  // Auto-scroll to bottom of stream
  if (messagesStream) {
    messagesStream.scrollTop = messagesStream.scrollHeight;
  }

  function triggerSendMessage() {
    if (!inputEl) return;
    const userText = inputEl.value.trim();
    if (!userText) return;

    inputEl.value = '';

    // Record user message
    activeThread.messages.push({
      id: 'msg-user-' + Date.now(),
      sender: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    store.persist(false);
    renderAIChatView(container, store, switchTab);

    // AI Processing Simulation
    setTimeout(() => {
      const aiReplyText = processAiQuery(userText, store);
      const isVoiceOn = aiVoiceEngine.isVoiceEnabled();

      activeThread.messages.push({
        id: 'msg-ai-' + Date.now(),
        sender: 'assistant',
        text: aiReplyText,
        speechText: aiReplyText.replace(/<[^>]+>/g, ''), // clean speech text
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
      renderAIChatView(container, store, switchTab);

      // Auto-narrate reply if voice is enabled
      if (isVoiceOn) {
        setTimeout(() => {
          aiVoiceEngine.speak(aiReplyText);
        }, 150);
      }
    }, 200);
  }

  if (sendBtn) {
    sendBtn.addEventListener('click', triggerSendMessage);
  }

  if (inputEl) {
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        triggerSendMessage();
      }
    });
  }
}

/**
 * Clean message preview text for sidebar
 */
function cleanPreviewText(str) {
  if (!str) return 'No messages yet';
  return String(str)
    .replace(/<[^>]+>/g, '')
    .replace(/[*_#`~>]/g, '')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 42);
}

/**
 * Renders individual chat message bubble
 */
function renderMessageBubble(msg, idx, briefing, curr) {
  const isUser = msg.sender === 'user';

  // 1. User Message
  if (isUser) {
    return `
      <div style="display: flex; justify-content: flex-end; margin-bottom: 0.25rem; max-width: 100%; box-sizing: border-box;">
        <div style="max-width: 78%; background: linear-gradient(135deg, #1d4ed8, #2563eb); color: #ffffff; padding: 0.85rem 1.15rem; border-radius: 16px 16px 2px 16px; box-shadow: 0 4px 12px rgba(29, 78, 216, 0.2); font-size: 0.92rem; line-height: 1.5; word-break: break-word; overflow-wrap: anywhere; box-sizing: border-box;">
          <div>${escapeHtml(msg.text)}</div>
          <div style="font-size: 0.68rem; color: rgba(255,255,255,0.75); text-align: right; margin-top: 4px;">${escapeHtml(msg.timestamp || '')}</div>
        </div>
      </div>
    `;
  }

  // 2. Executive Briefing Message (Hero Card + KPI Grid + Strategy Roadmap)
  const isBriefing = msg.isBriefing || idx === 0 || (typeof msg.text === 'string' && (msg.text.includes('ai-executive-briefing-wrap') || msg.text.includes('Hello Admin, I am Tech Tribe AI') || msg.text.includes('Operational Health')));

  if (isBriefing) {
    const speechPayload = escapeAttribute(msg.speechText || briefing.speechText || '');
    return `
      <div style="display: flex; gap: 0.75rem; align-items: flex-start; max-width: 100%; margin-bottom: 0.25rem; box-sizing: border-box; overflow-x: hidden;">
        <div style="width: 36px; height: 36px; border-radius: 10px; background: linear-gradient(135deg, #090e1a, #1d4ed8); color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 1.1rem; min-width: 36px; box-shadow: 0 2px 8px rgba(0,0,0,0.15); margin-top: 2px;">
          
        </div>
        <div style="flex: 1; background: #ffffff; border: 1px solid #e2e8f0; padding: 1.25rem 1.4rem; border-radius: 4px 18px 18px 18px; box-shadow: 0 4px 20px -2px rgba(15, 23, 42, 0.05); color: #1e293b; max-width: 100%; box-sizing: border-box; overflow-x: hidden;">
          
          <!-- Bubble Header with Read Aloud -->
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem; padding-bottom: 0.5rem; border-bottom: 1px solid #f1f5f9;">
            <div style="font-size: 0.75rem; font-weight: 800; color: #1e40af; display: flex; align-items: center; gap: 0.35rem; text-transform: uppercase; letter-spacing: 0.05em;">
              <span>Executive Briefing & Strategy Co-Pilot</span>
            </div>
            <button class="ai-speak-bubble-btn" data-speech="${speechPayload}" title="Read this briefing aloud">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
              <span>Read Aloud</span>
            </button>
          </div>

          <!-- Rich Visual Briefing Dashboard Component -->
          ${renderExecutiveBriefingHtml(briefing, curr)}

          <div style="font-size: 0.68rem; color: #94a3b8; margin-top: 10px; text-align: right;">${escapeHtml(msg.timestamp || '')}</div>
        </div>
      </div>
    `;
  }

  // 3. Regular AI Assistant Message
  const speechPayload = escapeAttribute(msg.speechText || msg.text || '');
  const textHtml = typeof msg.text === 'string' && msg.text.startsWith('<div')
    ? msg.text
    : formatMarkdownText(msg.text);

  return `
    <div style="display: flex; gap: 0.75rem; align-items: flex-start; max-width: 100%; margin-bottom: 0.25rem; box-sizing: border-box; overflow-x: hidden;">
      <div style="width: 36px; height: 36px; border-radius: 10px; background: linear-gradient(135deg, #090e1a, #1d4ed8); color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 1.1rem; min-width: 36px; box-shadow: 0 2px 8px rgba(0,0,0,0.15); margin-top: 2px;">
        
      </div>
      <div class="ai-message-bubble-body" style="flex: 1; background: #ffffff; border: 1px solid #e2e8f0; padding: 1.1rem 1.35rem; border-radius: 4px 18px 18px 18px; box-shadow: 0 4px 20px -2px rgba(15, 23, 42, 0.05); font-size: 0.92rem; line-height: 1.65; color: #1e293b; max-width: 100%; box-sizing: border-box; overflow-x: hidden;">
        
        <!-- Bubble Header with Read Aloud Action -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem; padding-bottom: 0.5rem; border-bottom: 1px solid #f1f5f9;">
          <div style="font-size: 0.75rem; font-weight: 800; color: #1e40af; display: flex; align-items: center; gap: 0.35rem; text-transform: uppercase; letter-spacing: 0.05em;">
            <span>Tech Tribe AI Assistant</span>
          </div>
          <button class="ai-speak-bubble-btn" data-speech="${speechPayload}" title="Read this response aloud">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
            <span>Read Aloud</span>
          </button>
        </div>

        <div style="word-break: break-word; overflow-wrap: anywhere; box-sizing: border-box; max-width: 100%;">${textHtml}</div>
        <div style="font-size: 0.68rem; color: #94a3b8; margin-top: 8px; text-align: right;">${escapeHtml(msg.timestamp || '')}</div>
      </div>
    </div>
  `;
}

function formatMarkdownText(str) {
  if (!str) return '';
  let s = escapeHtml(str);

  // Markdown headings
  s = s.replace(/### (.*?)(<br\/>|\n|$)/g, '<h4 style="font-size: 1.05rem; font-weight: 800; color: #0f172a; margin: 0.75rem 0 0.4rem 0;">$1</h4>');
  s = s.replace(/#### (.*?)(<br\/>|\n|$)/g, '<h5 style="font-size: 0.92rem; font-weight: 700; color: #1e40af; margin: 0.6rem 0 0.3rem 0;">$1</h5>');

  // Bold & Italics
  s = s.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*(.*?)\*/g, '<em>$1</em>');

  // Code snippets
  s = s.replace(/`([^`]+)`/g, '<code style="background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-family: monospace; font-size: 0.85em; color: #1d4ed8; font-weight: 600;">$1</code>');

  // Line breaks
  s = s.replace(/\n/g, '<br/>');

  return s;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeAttribute(str) {
  if (!str) return '';
  return String(str)
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
