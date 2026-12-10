// ==========================================================================
// TECH TRIBE SOLUTIONS - REALTIME AI ASSISTANT ROBOT (DASHBOARD REALTIME TALKER)
// Exact match with official AI Assistant Robot standard (Royal Suit + Equalizer)
// Real-time synchronization with aiVoiceEngine and aiAssistantEngine
// ==========================================================================

import { aiVoiceEngine } from '../utils/aiVoiceEngine.js';
import { 
  generateExecutiveBriefing, 
  processAiQuery, 
  getAdminDisplayName 
} from '../utils/aiAssistantEngine.js';
import { formatCurrency } from '../utils/helpers.js';
import { openAIQuickCoPilotModal } from './AIQuickCoPilotModal.js';

let activeRobotInstance = null;

export class DashboardRobotAssistant {
  constructor(store, onNavigate) {
    this.store = store;
    this.onNavigate = onNavigate;
    this.container = null;
    this.state = 'idle'; // idle | listening | thinking | speaking
    this.isMinimized = false;
    this.isMuted = !aiVoiceEngine.isVoiceEnabled();
    this.currentText = '';
    this.animFrameId = null;
    this.bars = [];
    this.t0 = performance.now();
    this.level = 0.2;
    this.target = 0.2;
    this.nextPick = 0;
    this.voiceUnsubscribe = null;
    this.ball = null;
    this.statusEl = null;
    this.speechBubble = null;
    this.speechTextEl = null;
    this.stateBadge = null;
    this.isDestroyed = false;
    this.isAnimRunning = false;
    this.isAwakeForHover = false;
    this.wakeTimer = null;
    this.visibilityHandler = null;
  }

  mount(targetParent = document.body) {
    this.destroy(); // Cleanup any existing instance
    activeRobotInstance = this;

    const adminName = getAdminDisplayName(this.store);
    const briefing = generateExecutiveBriefing(this.store);
    this.currentText = `Hello ${adminName}! Systems operational (${briefing.healthBadgeText}). Tap Speak Briefing to hear your real-time report.`;

    const widget = document.createElement('div');
    widget.id = 'tts-dashboard-robot-widget';
    widget.className = 'tts-dashboard-robot-container';
    widget.innerHTML = this.renderHtml(adminName, briefing);

    targetParent.appendChild(widget);
    this.container = widget;

    this.initSvgElements();
    this.bindEvents();
    this.initVoiceSync();
    this.startAnimation();

    // Expose global controller
    if (typeof window !== 'undefined') {
      window.robot = {
        setState: (s) => this.setState(s),
        speak: (text) => this.speak(text),
        stop: () => this.stopSpeaking(),
        getState: () => this.state,
        getInstance: () => this
      };
    }
  }

  renderHtml(adminName, briefing) {
    const isVoiceOn = aiVoiceEngine.isVoiceEnabled();

    return `
      <style>
        .tts-dashboard-robot-container {
          position: fixed;
          bottom: 18px;
          right: 20px;
          z-index: 9999;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          pointer-events: none;
          max-width: 290px;
          width: calc(100vw - 36px);
          transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease;
        }
        .tts-dashboard-robot-container * {
          box-sizing: border-box;
          pointer-events: auto;
        }

        /* Ultra-Transparent Crystal Liquid Glass Card */
        .tts-robot-speech-card {
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.14) 0%, rgba(15, 23, 42, 0.16) 100%);
          backdrop-filter: blur(18px) saturate(190%);
          -webkit-backdrop-filter: blur(18px) saturate(190%);
          border: 1px solid rgba(255, 255, 255, 0.18);
          border-top: 1px solid rgba(255, 255, 255, 0.4);
          border-radius: 14px;
          padding: 10px 12px;
          color: #f8fafc;
          box-shadow: 
            0 12px 30px -6px rgba(0, 0, 0, 0.25),
            0 0 16px rgba(56, 189, 248, 0.1),
            inset 0 1px 1px rgba(255, 255, 255, 0.3),
            inset 0 -1px 1px rgba(0, 0, 0, 0.15);
          margin-bottom: 8px;
          width: 100%;
          position: relative;
          transition: all 0.22s cubic-bezier(0.16, 1, 0.3, 1);
          animation: ttsRobotFadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
          overflow: hidden;
        }
        @keyframes ttsRobotFadeIn {
          from { opacity: 0; transform: translateY(8px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        /* Ambient Liquid Top Beam */
        .tts-robot-speech-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 1px;
          background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.7) 25%, rgba(127, 252, 240, 0.85) 50%, rgba(255, 255, 255, 0.7) 75%, transparent 100%);
          pointer-events: none;
        }

        .tts-robot-speech-card::after {
          content: '';
          position: absolute;
          bottom: -5px;
          right: 48px;
          width: 10px;
          height: 10px;
          background: rgba(15, 23, 42, 0.18);
          border-right: 1px solid rgba(255, 255, 255, 0.18);
          border-bottom: 1px solid rgba(255, 255, 255, 0.18);
          transform: rotate(45deg);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
        }

        .tts-robot-speech-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 7px;
          padding-bottom: 5px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        }
        .tts-robot-brand-tag {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 9.5px;
          font-weight: 800;
          color: #7ffcf0;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }
        .tts-robot-live-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #22c9d8;
          box-shadow: 0 0 8px #22c9d8;
          display: inline-block;
          animation: ttsRobotPulse 1.8s infinite ease-in-out;
        }
        @keyframes ttsRobotPulse {
          0%, 100% { transform: scale(0.9); opacity: 0.8; }
          50% { transform: scale(1.3); opacity: 1; box-shadow: 0 0 10px #7ffcf0; }
        }

        .tts-robot-state-badge {
          font-size: 8.5px;
          font-weight: 800;
          padding: 1.5px 6px;
          border-radius: 999px;
          background: rgba(34, 201, 216, 0.15);
          border: 1px solid rgba(34, 201, 216, 0.35);
          color: #7ffcf0;
          text-transform: uppercase;
          letter-spacing: 0.4px;
          backdrop-filter: blur(8px);
        }
        .tts-robot-state-badge.speaking {
          background: rgba(16, 185, 129, 0.22);
          border-color: #10b981;
          color: #34d399;
          box-shadow: 0 0 10px rgba(16, 185, 129, 0.3);
        }
        .tts-robot-state-badge.thinking {
          background: rgba(245, 158, 11, 0.22);
          border-color: #f59e0b;
          color: #fbbf24;
          box-shadow: 0 0 10px rgba(245, 158, 11, 0.3);
        }

        .tts-robot-glass-close-btn {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.16);
          color: #cbd5e1;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: all 0.16s ease;
          padding: 0;
          line-height: 1;
        }
        .tts-robot-glass-close-btn:hover {
          background: rgba(239, 68, 68, 0.3);
          border-color: rgba(239, 68, 68, 0.6);
          color: #ffffff;
          transform: rotate(90deg) scale(1.08);
        }

        .tts-robot-speech-text {
          font-size: 11px;
          line-height: 1.45;
          color: #f8fafc;
          margin: 0 0 8px 0;
          max-height: 85px;
          overflow-y: auto;
          word-break: break-word;
          display: flex;
          align-items: flex-start;
          gap: 6px;
        }
        .tts-robot-welcome-gem {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 15px;
          height: 15px;
          border-radius: 4px;
          background: rgba(56, 189, 248, 0.16);
          border: 1px solid rgba(56, 189, 248, 0.35);
          color: #38bdf8;
          flex-shrink: 0;
          margin-top: 1px;
        }

        /* Parallel Liquid Glass Action Grid (Compact 2x2) */
        .tts-robot-actions-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
          width: 100%;
        }
        .tts-robot-glass-btn {
          height: 28px;
          padding: 0 7px;
          border-radius: 7px;
          font-size: 10px;
          font-weight: 700;
          font-family: inherit;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.16s ease;
          background: rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-top: 1px solid rgba(255, 255, 255, 0.28);
          color: #f1f5f9;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.18);
        }
        .tts-robot-glass-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.3);
        }
        .tts-robot-glass-btn:active {
          transform: translateY(0);
        }
        .tts-robot-glass-btn.primary {
          background: linear-gradient(135deg, rgba(29, 104, 240, 0.35) 0%, rgba(14, 165, 233, 0.22) 100%);
          border: 1px solid rgba(56, 189, 248, 0.38);
          border-top: 1px solid rgba(125, 211, 252, 0.6);
          color: #ffffff;
          box-shadow: 0 2px 8px rgba(14, 165, 233, 0.18), inset 0 1px 1px rgba(255, 255, 255, 0.32);
        }
        .tts-robot-glass-btn.primary:hover {
          background: linear-gradient(135deg, rgba(29, 104, 240, 0.5) 0%, rgba(14, 165, 233, 0.35) 100%);
          border-color: #38bdf8;
          box-shadow: 0 4px 14px rgba(14, 165, 233, 0.3), inset 0 1px 1px rgba(255, 255, 255, 0.45);
        }
        .tts-robot-glass-btn.warning:hover {
          background: rgba(245, 158, 11, 0.18);
          border-color: rgba(245, 158, 11, 0.45);
          color: #fef3c7;
        }
        .tts-robot-glass-btn.success:hover {
          background: rgba(16, 185, 129, 0.18);
          border-color: rgba(16, 185, 129, 0.45);
          color: #d1fae5;
        }
        .tts-robot-glass-btn.accent:hover {
          background: rgba(168, 85, 247, 0.18);
          border-color: rgba(168, 85, 247, 0.45);
          color: #f3e8ff;
        }

        /* Robot Floating Stage (Compact) */
        .tts-robot-stage {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 8px;
          position: relative;
        }

        .tts-robot-character-wrap {
          width: 110px;
          height: 165px;
          cursor: pointer;
          filter: drop-shadow(0 10px 22px rgba(10, 36, 71, 0.4));
          transition: transform 0.25s ease, filter 0.25s ease;
          position: relative;
        }
        .tts-robot-character-wrap:hover {
          transform: scale(1.04) translateY(-3px);
          filter: drop-shadow(0 16px 28px rgba(34, 201, 216, 0.35));
        }

        /* Quick Action Toolbar beside Robot */
        .tts-robot-side-controls {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        .tts-robot-tool-btn {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(15, 23, 42, 0.25) 100%);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.16);
          border-top: 1px solid rgba(255, 255, 255, 0.35);
          color: #e2e8f0;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2), inset 0 1px 1px rgba(255, 255, 255, 0.25);
          transition: all 0.16s ease;
        }
        .tts-robot-tool-btn:hover {
          background: rgba(34, 201, 216, 0.22);
          border-color: #7ffcf0;
          color: #7ffcf0;
          transform: scale(1.08);
          box-shadow: 0 6px 16px rgba(34, 201, 216, 0.25);
        }
        .tts-robot-tool-btn.active {
          background: linear-gradient(135deg, rgba(16, 185, 129, 0.45) 0%, rgba(5, 150, 105, 0.35) 100%);
          border-color: #34d399;
          color: #ffffff;
          box-shadow: 0 0 12px rgba(16, 185, 129, 0.3);
        }

        /* Animations from official SVG */
        .tts-robot-float {
          animation: ttsRobotFloatAnim 3.6s ease-in-out infinite;
        }
        @keyframes ttsRobotFloatAnim {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-7px); }
        }

        .tts-robot-ant {
          transform-origin: 135px 100px;
          animation: ttsRobotAntAnim 2.4s ease-in-out infinite;
        }
        @keyframes ttsRobotAntAnim {
          0%, 100% { transform: rotate(-3deg); }
          50% { transform: rotate(3deg); }
        }

        .tts-robot-glow {
          animation: ttsRobotGlowAnim 2.8s ease-in-out infinite;
        }
        @keyframes ttsRobotGlowAnim {
          0%, 100% { opacity: 0.35; }
          50% { opacity: 0.7; }
        }

        /* Minimized Floating Orb State */
        .tts-robot-minimized-orb {
          display: none;
          align-items: center;
          gap: 8px;
          padding: 6px 12px 6px 8px;
          border-radius: 999px;
          background: rgba(10, 20, 42, 0.75);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(127, 252, 240, 0.45);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4), 0 0 12px rgba(34, 201, 216, 0.25);
          cursor: pointer;
          transition: all 0.2s ease;
          color: #ffffff;
        }
        .tts-robot-minimized-orb:hover {
          transform: scale(1.05);
          border-color: #7ffcf0;
        }

        .tts-dashboard-robot-container.is-minimized .tts-robot-speech-card,
        .tts-dashboard-robot-container.is-minimized .tts-robot-stage {
          display: none !important;
        }
        .tts-dashboard-robot-container.is-minimized .tts-robot-minimized-orb {
          display: inline-flex !important;
        }

        @media (max-width: 640px) {
          .tts-dashboard-robot-container {
            right: 12px;
            bottom: 68px;
            max-width: calc(100vw - 24px);
          }
          .tts-robot-character-wrap {
            width: 95px;
            height: 140px;
          }
        }

        @media print {
          .tts-dashboard-robot-container {
            display: none !important;
          }
        }
      </style>

      <!-- 1. Holographic Interactive Liquid Glass Speech Bubble -->
      <div id="tts-robot-speech-card" class="tts-robot-speech-card">
        <div class="tts-robot-speech-header">
          <div class="tts-robot-brand-tag">
            <span class="tts-robot-live-dot"></span>
            <span>TechTribe AI Assistant</span>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span id="tts-robot-state-badge" class="tts-robot-state-badge">Idle</span>
            <button id="tts-robot-btn-close-bubble" class="tts-robot-glass-close-btn" title="Hide speech bubble">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>

        <p id="tts-robot-speech-text" class="tts-robot-speech-text">
          <span class="tts-robot-welcome-gem">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          </span>
          <span id="tts-robot-speech-inner-text">${this.currentText}</span>
        </p>

        <!-- Parallel Liquid Glass Action Grid (No Emojis, Dedicated Premium Vector Icons) -->
        <div class="tts-robot-actions-grid">
          <!-- 1. Speak Briefing -->
          <button id="tts-robot-btn-speak-briefing" class="tts-robot-glass-btn primary" title="Read aloud today's live business briefing">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              <line x1="12" y1="19" x2="12" y2="22"/>
            </svg>
            <span>Speak Briefing</span>
          </button>

          <!-- 2. Low Stock Alert -->
          <button id="tts-robot-btn-stock-alert" class="tts-robot-glass-btn warning" title="Speak low stock alert">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
              <line x1="12" y1="9" x2="12" y2="13"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
            <span>Low Stock</span>
          </button>

          <!-- 3. Receivables & Dues -->
          <button id="tts-robot-btn-dues" class="tts-robot-glass-btn success" title="Speak customer dues and receivables">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
              <rect width="20" height="14" x="2" y="5" rx="2"/>
              <line x1="2" x2="22" y1="10" y2="10"/>
              <circle cx="16" cy="15" r="1.5" fill="currentColor"/>
            </svg>
            <span>Receivables</span>
          </button>

          <!-- 4. Ask AI Co-Pilot -->
          <button id="tts-robot-btn-open-copilot" class="tts-robot-glass-btn accent" title="Open full conversational AI window">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
              <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>
            </svg>
            <span>Ask AI</span>
          </button>
        </div>
      </div>

      <!-- 2. Robot Character & Side Controls Stage -->
      <div class="tts-robot-stage">
        
        <!-- Side Quick Tools (Mute Voice, Minimize, Stop Speech) -->
        <div class="tts-robot-side-controls">
          <button id="tts-robot-tool-voice-toggle" class="tts-robot-tool-btn ${isVoiceOn ? 'active' : ''}" title="${isVoiceOn ? 'Voice Narration ON (Click to mute)' : 'Voice Narration MUTED (Click to enable)'}">
            ${isVoiceOn ? `
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            ` : `
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="1" y1="1" x2="23" y2="23"/><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M23 9l-6 6"/><path d="M17 9l6 6"/></svg>
            `}
          </button>

          <button id="tts-robot-tool-stop-speech" class="tts-robot-tool-btn" title="Stop Speaking">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>
          </button>

          <button id="tts-robot-tool-minimize" class="tts-robot-tool-btn" title="Minimize Robot">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
        </div>

        <!-- Animated SVG Robot Container -->
        <div id="tts-robot-character" class="tts-robot-character-wrap" title="Tech Tribe AI Realtime Talker - Tap me to talk!">
          ${this.getRobotSvgHtml()}
        </div>

      </div>

      <!-- 3. Minimized Floating Orb (Shown when collapsed) -->
      <div id="tts-robot-minimized-orb" class="tts-robot-minimized-orb" title="Click to summon Tech Tribe AI Robot">
        <div style="width: 24px; height: 24px; border-radius: 50%; background: linear-gradient(135deg, #22c9d8, #0c1448); display: flex; align-items: center; justify-content: center; box-shadow: 0 0 8px #7ffcf0;">
          <span style="display: block; width: 8px; height: 8px; border-radius: 50%; background: #ffffff;" class="tts-robot-live-dot"></span>
        </div>
        <div style="font-size: 11.5px; font-weight: 800; color: #7ffcf0; letter-spacing: 0.3px;">
          Tribe AI Assistant
        </div>
        <span style="font-size: 10px; background: rgba(34, 201, 216, 0.2); padding: 1px 6px; border-radius: 10px; border: 1px solid #22c9d8;">Online</span>
      </div>
    `;
  }

  getRobotSvgHtml() {
    return `
      <svg id="tts-robot-svg" viewBox="0 0 270 400" role="img" aria-label="Animated AI assistant robot" style="width: 100%; height: 100%; overflow: visible; display: block;">
        <defs>
          <linearGradient id="tts-shell" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#fbe3dc"/><stop offset=".45" stop-color="#f4f4f7"/><stop offset="1" stop-color="#d4eef0"/>
          </linearGradient>
          <linearGradient id="tts-screen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#14447a"/><stop offset="1" stop-color="#0a2447"/>
          </linearGradient>
          <linearGradient id="tts-bar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#7ffcf0"/><stop offset="1" stop-color="#22c9d8"/>
          </linearGradient>
          <linearGradient id="tts-jacket" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22349a"/><stop offset="1" stop-color="#0c1448"/></linearGradient>
          <linearGradient id="tts-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe596"/><stop offset=".5" stop-color="#d4a62f"/><stop offset="1" stop-color="#9c6f12"/></linearGradient>
          <filter id="tts-blur"><feGaussianBlur stdDeviation="5"/></filter>
          <clipPath id="tts-scr"><rect x="73" y="118" width="124" height="74" rx="30"/></clipPath>
        </defs>

        <ellipse cx="135" cy="390" rx="70" ry="6" fill="#12365f" opacity=".12"/>

        <g class="tts-robot-float">
          <g class="tts-robot-ant">
            <line x1="135" y1="100" x2="135" y2="72" stroke="#123e6e" stroke-width="3" stroke-linecap="round"/>
            <circle id="tts-robot-ball" cx="135" cy="67" r="9" fill="#123e6e"/>
          </g>
          <rect x="118" y="95" width="34" height="8" rx="4" fill="#123e6e"/>

          <!-- Royal Suit -->
          <rect x="118" y="208" width="34" height="30" rx="6" fill="#0f2f57"/>
          <ellipse cx="56" cy="334" rx="12" ry="14" fill="url(#tts-shell)"/>
          <ellipse cx="214" cy="334" rx="12" ry="14" fill="url(#tts-shell)"/>
          <path d="M72 234 Q46 240 36 270 L40 318 L72 314 L84 290 L86 240 Z" fill="url(#tts-jacket)" stroke="url(#tts-gold)" stroke-width="1.5" stroke-linejoin="round"/>
          <path d="M198 234 Q224 240 234 270 L230 318 L198 314 L186 290 L184 240 Z" fill="url(#tts-jacket)" stroke="url(#tts-gold)" stroke-width="1.5" stroke-linejoin="round"/>
          <line x1="40" y1="317" x2="72" y2="313" stroke="url(#tts-gold)" stroke-width="6" stroke-linecap="round"/>
          <line x1="230" y1="317" x2="198" y2="313" stroke="url(#tts-gold)" stroke-width="6" stroke-linecap="round"/>
          <path d="M66 246 Q68 230 98 228 L172 228 Q202 230 204 246 L198 372 Q135 384 72 372 Z" fill="url(#tts-jacket)" stroke="url(#tts-gold)" stroke-width="2" stroke-linejoin="round"/>
          <path d="M110 229 L160 229 L135 289 Z" fill="#f7f9ff"/>
          <path d="M102 228 L135 291 L119 300 L82 252 Z" fill="#14246b" stroke="url(#tts-gold)" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M168 228 L135 291 L151 300 L188 252 Z" fill="#14246b" stroke="url(#tts-gold)" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M135 241 L115 231 L115 252 Z M135 241 L155 231 L155 252 Z" fill="url(#tts-gold)"/>
          <rect x="129" y="234" width="12" height="13" rx="3" fill="url(#tts-gold)"/>
          <circle cx="100" cy="266" r="4.5" fill="url(#tts-gold)"/>
          <circle cx="100" cy="266" r="1.8" fill="#7ffcf0"/>
          <rect x="88" y="304" width="94" height="60" rx="8" fill="#0a1148" stroke="url(#tts-gold)" stroke-width="2.5"/>
          <rect x="92" y="308" width="86" height="52" rx="5" fill="none" stroke="url(#tts-gold)" stroke-width=".8" opacity=".6"/>
          <g font-family="Georgia,'Times New Roman',serif" font-weight="700" text-anchor="middle" fill="#ffffff">
            <text x="135" y="328" font-size="17" letter-spacing="3">TECH</text>
            <text x="135" y="346" font-size="17" letter-spacing="3" fill="url(#tts-gold)">TRIBE</text>
            <text x="135" y="357" font-size="10" letter-spacing="2.2">SOLUTION</text>
          </g>

          <!-- Ear Pods -->
          <path d="M62 130 q-18 4 -16 28 q2 22 22 24 z" fill="#123e6e"/>
          <path d="M208 130 q18 4 16 28 q-2 22 -22 24 z" fill="#123e6e"/>
          <path d="M62 130 q-18 4 -16 28 q2 22 22 24" fill="none" stroke="url(#tts-gold)" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M208 130 q18 4 16 28 q-2 22 -22 24" fill="none" stroke="url(#tts-gold)" stroke-width="1.6" stroke-linecap="round"/>

          <!-- Shell -->
          <path d="M135 100 C80 100 50 130 50 165 C50 192 80 205 135 205 C190 205 220 192 220 165 C220 130 190 100 135 100 Z" fill="url(#tts-shell)"/>
          <path d="M100 108 Q135 114 170 108" fill="none" stroke="#c9d2de" stroke-width="1.5"/>
          <line x1="135" y1="205" x2="135" y2="214" stroke="#123e6e" stroke-width="2"/>
          <path d="M95 205 Q135 220 175 205 Q135 212 95 205Z" fill="#123e6e"/>

          <!-- Screen Faceplate -->
          <rect x="66" y="112" width="138" height="86" rx="34" fill="#cfe9ee"/>
          <rect x="73" y="118" width="124" height="74" rx="30" fill="url(#tts-screen)"/>
          <g clip-path="url(#tts-scr)">
            <g id="tts-robot-scan" opacity=".16" stroke="#7ffcf0" stroke-width="1"></g>
            <ellipse class="tts-robot-glow" cx="135" cy="155" rx="50" ry="26" fill="#22e0e0" filter="url(#tts-blur)"/>
            <g id="tts-robot-bars"></g>
          </g>
          <path d="M88 126 q20 -8 44 -8" stroke="#fff" stroke-width="2.5" stroke-linecap="round" fill="none" opacity=".18"/>
        </g>
      </svg>
    `;
  }

  initSvgElements() {
    if (!this.container) return;
    const NS = "http://www.w3.org/2000/svg", N = 7, W = 7, GAP = 9, CX = 135;
    const g = this.container.querySelector("#tts-robot-bars");
    const scan = this.container.querySelector("#tts-robot-scan");

    if (scan) {
      scan.innerHTML = '';
      for (let y = 122; y < 192; y += 4) {
        const l = document.createElementNS(NS, "line");
        l.setAttribute("x1", 73);
        l.setAttribute("x2", 197);
        l.setAttribute("y1", y);
        l.setAttribute("y2", y);
        scan.appendChild(l);
      }
    }

    this.bars = [];
    if (g) {
      g.innerHTML = '';
      for (let i = 0; i < N; i++) {
        const r = document.createElementNS(NS, "rect");
        r.setAttribute("width", W);
        r.setAttribute("rx", W / 2);
        r.setAttribute("fill", "url(#tts-bar)");
        r.setAttribute("x", CX - (N * W + (N - 1) * GAP) / 2 + i * (W + GAP));
        g.appendChild(r);
        this.bars.push(r);
      }
    }

    this.ball = this.container.querySelector("#tts-robot-ball");
    this.speechBubble = this.container.querySelector("#tts-robot-speech-card");
    this.speechTextEl = this.container.querySelector("#tts-robot-speech-text");
    this.stateBadge = this.container.querySelector("#tts-robot-state-badge");
  }

  startAnimation() {
    if (this.isDestroyed) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (this.isAnimRunning) return;
    this.isAnimRunning = true;

    const N = 7, CY = 155, MAXH = 52, MINH = 7;
    const self = this;

    function setH(i, h) {
      if (!self.bars[i]) return;
      h = Math.max(MINH, Math.min(MAXH, h));
      self.bars[i].setAttribute("height", h);
      self.bars[i].setAttribute("y", CY - h / 2);
    }

    function setIdleRestingBars() {
      for (let i = 0; i < N; i++) {
        const c = 1 - Math.abs(i - (N - 1) / 2) / (N / 2 + 0.5);
        const h = 12 + c * 10;
        setH(i, h);
      }
      if (self.ball) {
        self.ball.setAttribute("fill", "#123e6e");
      }
    }

    function frame(now) {
      if (self.isDestroyed || (typeof document !== 'undefined' && document.hidden)) {
        self.isAnimRunning = false;
        self.animFrameId = null;
        return;
      }

      // If robot is in idle state and not temporarily awakened by hover
      if (self.state === 'idle' && !self.isAwakeForHover) {
        setIdleRestingBars();
        self.isAnimRunning = false;
        self.animFrameId = null;
        return;
      }

      if (self.state === 'idle' && !self.isAwakeForHover) {
        // Throttle idle robot waves to 15 FPS to conserve RAM & CPU
        if (now - (self._lastFrameTime || 0) < 66) {
          self.animFrameId = requestAnimationFrame(frame);
          return;
        }
      }
      self._lastFrameTime = now;

      const t = (now - self.t0) / 1000;
      if (now > self.nextPick) {
        self.target = Math.random() * 0.8 + 0.2;
        self.nextPick = now + 90 + Math.random() * 130;
      }
      self.level += (self.target - self.level) * 0.2;

      for (let i = 0; i < N; i++) {
        const c = 1 - Math.abs(i - (N - 1) / 2) / (N / 2 + 0.5);
        let h;

        if (self.state === "idle") {
          h = 12 + c * 10 + Math.sin(t * 1.6 + i * 0.7) * (3 + c * 3);
        } else if (self.state === "listening") {
          h = 10 + c * 30 * (0.35 + self.level) + Math.sin(t * 9 + i * 1.3) * 4 * self.level;
        } else if (self.state === "thinking") {
          const p = (Math.sin(t * 4 - i * 0.8) + 1) / 2;
          h = 10 + p * 34;
        } else {
          // speaking
          h = 10 + c * 40 * (0.3 + self.level) + Math.abs(Math.sin(t * 11 + i * 1.9)) * 14 * self.level;
        }
        setH(i, h);
      }

      if (self.ball) {
        self.ball.setAttribute("fill", self.state === "idle" ? "#123e6e" : (Math.sin(t * 6) > 0 ? "#22c9d8" : "#123e6e"));
      }

      self.animFrameId = requestAnimationFrame(frame);
    }

    this.animFrameId = requestAnimationFrame(frame);
  }

  setState(newState) {
    if (this.state === newState) return;
    this.state = newState;

    if (this.stateBadge) {
      this.stateBadge.textContent = newState.charAt(0).toUpperCase() + newState.slice(1);
      this.stateBadge.className = `tts-robot-state-badge ${newState}`;
    }

    if (newState === 'idle') {
      if (this.ball) {
        this.ball.setAttribute("fill", "#123e6e");
      }
    } else {
      this.startAnimation();
    }
  }

  setSpeechText(text) {
    this.currentText = text;
    const innerTextEl = this.container?.querySelector("#tts-robot-speech-inner-text");
    if (innerTextEl) {
      innerTextEl.textContent = text;
    } else if (this.speechTextEl) {
      this.speechTextEl.textContent = text;
    }
    if (this.speechBubble && this.speechBubble.style.display === 'none') {
      this.speechBubble.style.display = 'block';
    }
  }

  speak(text) {
    if (!text) return;
    this.setSpeechText(text);

    // If voice disabled or muted, show visual talking state for reading duration
    const duration = Math.min(18000, Math.max(3000, text.length * 65));
    this.setState('speaking');

    const spoken = aiVoiceEngine.speak(text, {
      onStart: () => {
        this.setState('speaking');
      },
      onEnd: () => {
        this.setState('idle');
      },
      onError: () => {
        this.setState('idle');
      }
    });

    if (!spoken) {
      // Audio wasn't played (muted or unsupported), animate for readable duration
      setTimeout(() => {
        if (this.state === 'speaking') {
          this.setState('idle');
        }
      }, duration);
    }
  }

  stopSpeaking() {
    aiVoiceEngine.stop();
    this.setState('idle');
  }

  initVoiceSync() {
    // Listen to changes in the global voice engine (e.g. from AIChat or Copilot Modal)
    this.voiceUnsubscribe = aiVoiceEngine.subscribe((voiceState) => {
      if (this.isDestroyed) return;

      if (voiceState.isSpeaking) {
        this.setState('speaking');
        if (voiceState.text) {
          this.setSpeechText(voiceState.text);
        }
      } else if (this.state === 'speaking') {
        this.setState('idle');
      }

      const voiceBtn = this.container?.querySelector('#tts-robot-tool-voice-toggle');
      if (voiceBtn) {
        voiceBtn.classList.toggle('active', voiceState.isVoiceEnabled);
      }
    });
  }

  bindEvents() {
    if (!this.container) return;

    // 1. Robot Character Click -> Speaks Greeting & Briefing snapshot
    const robotChar = this.container.querySelector('#tts-robot-character');
    if (robotChar) {
      robotChar.onclick = () => {
        const briefing = generateExecutiveBriefing(this.store);
        const adminName = getAdminDisplayName(this.store);
        const text = `Hello ${adminName}! Systems are running at ${briefing.healthBadgeText}. You have ${briefing.metrics.lowStockCount} low stock alerts and ${formatCurrency(briefing.metrics.pendingCustomerDues)} pending customer dues. Tap Speak Briefing for full audio!`;
        this.speak(text);
      };
    }

    // 2. Speak Full Briefing Button
    const briefingBtn = this.container.querySelector('#tts-robot-btn-speak-briefing');
    if (briefingBtn) {
      briefingBtn.onclick = () => {
        const briefing = generateExecutiveBriefing(this.store);
        this.speak(briefing.speechText);
      };
    }

    // 3. Low Stock Alert Button
    const stockBtn = this.container.querySelector('#tts-robot-btn-stock-alert');
    if (stockBtn) {
      stockBtn.onclick = () => {
        const curr = this.store.settings?.currencySymbol || 'LKR';
        const lowStock = (this.store.products || []).filter(p => (p.stock || 0) <= (p.minStockAlert || 5));
        if (lowStock.length === 0) {
          this.speak("Great news! All products currently have healthy inventory levels. No items require immediate restocking.");
        } else {
          const sampleNames = lowStock.slice(0, 3).map(p => `${p.name} with ${p.stock} units remaining`).join(', ');
          const text = `Attention! We currently have ${lowStock.length} items running low on stock. Priority items include ${sampleNames}. Head to Add Purchase to restock.`;
          this.speak(text);
        }
      };
    }

    // 4. Receivables / Dues Button
    const duesBtn = this.container.querySelector('#tts-robot-btn-dues');
    if (duesBtn) {
      duesBtn.onclick = () => {
        const curr = this.store.settings?.currencySymbol || 'LKR';
        const orders = this.store.orders || [];
        const grossRevenue = orders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
        const collected = orders.reduce((sum, o) => sum + (o.paidAmount || 0), 0);
        const dues = Math.max(0, grossRevenue - collected);

        const owingCustomers = (this.store.customers || []).filter(c => (c.dueBalance || 0) > 0);
        if (dues <= 0) {
          this.speak("Cash flow looks fantastic! All customer accounts are fully paid with zero outstanding receivables.");
        } else {
          const text = `Current outstanding customer receivables total ${curr} ${formatCurrency(dues)} across ${owingCustomers.length} accounts. Use the Customers view to send 1-click WhatsApp payment reminders.`;
          this.speak(text);
        }
      };
    }

    // 5. Open AI Quick Co-Pilot Drawer / Modal
    const copilotBtn = this.container.querySelector('#tts-robot-btn-open-copilot');
    if (copilotBtn) {
      copilotBtn.onclick = () => {
        openAIQuickCoPilotModal(this.store, this.onNavigate);
      };
    }

    // 6. Voice On/Off Toggle
    const voiceToggleBtn = this.container.querySelector('#tts-robot-tool-voice-toggle');
    if (voiceToggleBtn) {
      voiceToggleBtn.onclick = () => {
        const currentlyOn = aiVoiceEngine.isVoiceEnabled();
        const nextState = !currentlyOn;
        aiVoiceEngine.setVoiceEnabled(nextState);
        voiceToggleBtn.classList.toggle('active', nextState);
        if (nextState) {
          this.speak("Voice narration activated. I am ready to speak your updates.");
        } else {
          this.stopSpeaking();
          this.setSpeechText("Voice narration muted. Robot will operate in visual waveform mode.");
        }
      };
    }

    // 7. Stop Speech Button
    const stopBtn = this.container.querySelector('#tts-robot-tool-stop-speech');
    if (stopBtn) {
      stopBtn.onclick = () => {
        this.stopSpeaking();
      };
    }

    // 8. Minimize / Maximize Toggle
    const minBtn = this.container.querySelector('#tts-robot-tool-minimize');
    const orb = this.container.querySelector('#tts-robot-minimized-orb');

    if (minBtn) {
      minBtn.onclick = () => {
        this.container.classList.add('is-minimized');
      };
    }

    if (orb) {
      orb.onclick = () => {
        this.container.classList.remove('is-minimized');
      };
    }

    // 9. Close Speech Bubble (temporary hide)
    const closeBubbleBtn = this.container.querySelector('#tts-robot-btn-close-bubble');
    if (closeBubbleBtn && this.speechBubble) {
      closeBubbleBtn.onclick = () => {
        this.speechBubble.style.display = 'none';
      };
    }

    // 10. Interactive hover wake-up & sleep
    this.container.addEventListener('mouseenter', () => {
      if (this.state === 'idle') {
        this.isAwakeForHover = true;
        this.startAnimation();
        if (this.wakeTimer) clearTimeout(this.wakeTimer);
        this.wakeTimer = setTimeout(() => {
          this.isAwakeForHover = false;
        }, 3000);
      }
    });

    // 11. Visibility pause/resume
    this.visibilityHandler = () => {
      if (typeof document !== 'undefined') {
        if (document.hidden) {
          if (this.animFrameId) {
            cancelAnimationFrame(this.animFrameId);
            this.animFrameId = null;
          }
          this.isAnimRunning = false;
        } else if (this.state !== 'idle') {
          this.startAnimation();
        }
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  destroy() {
    this.isDestroyed = true;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    this.isAnimRunning = false;
    this.isAwakeForHover = false;
    if (this.wakeTimer) {
      clearTimeout(this.wakeTimer);
      this.wakeTimer = null;
    }
    if (typeof document !== 'undefined' && this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    if (typeof this.voiceUnsubscribe === 'function') {
      this.voiceUnsubscribe();
      this.voiceUnsubscribe = null;
    }
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
      this.container = null;
    }
    if (activeRobotInstance === this) {
      activeRobotInstance = null;
    }
  }
}

/**
 * Convenience helper to mount the robot on the Dashboard view
 */
export function mountDashboardRobot(container, store, onNavigate) {
  // Strict Settings Gate: If AI robot is disabled in settings, NEVER mount and ensure cleanup
  if (store && store.settings && store.settings.enableAiRobot === false) {
    unmountDashboardRobot();
    return null;
  }

  // Check if already mounted
  const existing = document.getElementById('tts-dashboard-robot-widget');
  if (existing) {
    existing.remove();
  }

  const robot = new DashboardRobotAssistant(store, onNavigate);
  robot.mount(container || document.body);
  return robot;
}

export function unmountDashboardRobot() {
  if (activeRobotInstance) {
    try {
      activeRobotInstance.destroy();
    } catch (_) {}
    activeRobotInstance = null;
  }
  if (typeof document !== 'undefined') {
    const existing = document.getElementById('tts-dashboard-robot-widget');
    if (existing) {
      existing.remove();
    }
  }
  if (typeof window !== 'undefined' && window.robot) {
    try {
      window.robot.stop?.();
      delete window.robot;
    } catch (_) {}
  }
}
