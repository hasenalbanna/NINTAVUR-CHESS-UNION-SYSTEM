// ==========================================================================
// TECH TRIBE SOLUTIONS - AI VOICE SYNTHESIS ENGINE
// ==========================================================================

class AiVoiceEngine {
  constructor() {
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.currentUtterance = null;
    this._speaking = false;
    this._listeners = new Set();
    this.cachedVoice = null;

    if (this.synth) {
      // Chrome/Edge load voices asynchronously
      if (typeof this.synth.onvoiceschanged !== 'undefined') {
        this.synth.onvoiceschanged = () => {
          this.cachedVoice = this.pickBestVoice();
        };
      }
    }
  }

  isSupported() {
    return !!(this.synth && typeof SpeechSynthesisUtterance !== 'undefined');
  }

  isVoiceEnabled() {
    if (typeof localStorage === 'undefined') return true;
    return localStorage.getItem('tts_ai_voice_enabled') !== 'false';
  }

  setVoiceEnabled(enabled) {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('tts_ai_voice_enabled', enabled ? 'true' : 'false');
    }
    if (!enabled) {
      this.stop();
    }
    this._notifyStateChange();
  }

  toggleVoice() {
    const next = !this.isVoiceEnabled();
    this.setVoiceEnabled(next);
    return next;
  }

  pickBestVoice() {
    if (!this.synth) return null;
    const voices = this.synth.getVoices() || [];
    if (!voices.length) return null;

    // 1. Prefer high-quality English voices
    const preferredNames = [
      'google uk english male',
      'google uk english female',
      'google us english',
      'microsoft ryan online',
      'microsoft guy online',
      'microsoft jenny online',
      'microsoft george',
      'daniel',
      'samantha',
      'karen',
      'moira'
    ];

    for (const name of preferredNames) {
      const match = voices.find(v => v.name && v.name.toLowerCase().includes(name));
      if (match) return match;
    }

    // 2. Fallback to any English voice
    const enVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('en'));
    return enVoice || voices[0] || null;
  }

  cleanTextForSpeech(rawText) {
    if (!rawText) return '';
    let text = String(rawText);

    // Remove markdown code blocks
    text = text.replace(/```[\s\S]*?```/g, '');
    text = text.replace(/`([^`]+)`/g, '$1');

    // Remove HTML tags
    text = text.replace(/<[^>]+>/g, ' ');

    // Remove Markdown links [Label](url)
    text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

    // Remove markdown formatting (*, _, #, ~)
    text = text.replace(/[*_#~]/g, '');

    // Pronunciation replacements for natural audio
    text = text.replace(/\bLKR\b/gi, 'Rupees');
    text = text.replace(/\bRs\.?\b/gi, 'Rupees');
    text = text.replace(/\bCCTV\b/g, 'C.C.T.V.');
    text = text.replace(/\bDVR\b/g, 'D.V.R.');
    text = text.replace(/\bNVR\b/g, 'N.V.R.');
    text = text.replace(/\bPC\b/g, 'P.C.');
    text = text.replace(/\bSKU\b/g, 'S.K.U.');
    text = text.replace(/\bPOS\b/g, 'P.O.S.');
    text = text.replace(/\bCRM\b/g, 'C.R.M.');
    text = text.replace(/\bAI\b/g, 'A.I.');
    text = text.replace(/\bERP\b/g, 'E.R.P.');
    text = text.replace(/\bAMC\b/g, 'A.M.C.');

    // Remove emojis & special pictographs
    text = text.replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF])/g, '');

    // Clean up excessive whitespace, bullets and line breaks
    text = text.replace(/^[\s•\-\*]+/gm, '');
    text = text.replace(/\n+/g, '. ');
    text = text.replace(/\s+/g, ' ').trim();

    return text;
  }

  speak(rawText, options = {}) {
    if (!this.isSupported()) return false;
    if (!this.isVoiceEnabled() && !options.force) return false;

    this.stop();

    const cleanText = this.cleanTextForSpeech(rawText);
    if (!cleanText) return false;

    this._lastSpokenText = cleanText;

    try {
      const utter = new SpeechSynthesisUtterance(cleanText);
      const voice = this.pickBestVoice();
      if (voice) utter.voice = voice;

      utter.rate = options.rate || 1.0;
      utter.pitch = options.pitch || 1.0;
      utter.volume = options.volume || 1.0;

      utter.onstart = () => {
        this._speaking = true;
        this.currentUtterance = utter;
        if (typeof options.onStart === 'function') options.onStart();
        this._notifyStateChange();
      };

      utter.onend = () => {
        this._speaking = false;
        this.currentUtterance = null;
        if (typeof options.onEnd === 'function') options.onEnd();
        this._notifyStateChange();
      };

      utter.onerror = (err) => {
        console.warn('[AiVoiceEngine] Speech error:', err);
        this._speaking = false;
        this.currentUtterance = null;
        if (typeof options.onError === 'function') options.onError(err);
        this._notifyStateChange();
      };

      this.currentUtterance = utter;
      this.synth.speak(utter);
      return true;
    } catch (e) {
      console.warn('[AiVoiceEngine] Failed to initiate speech synthesis:', e);
      this._speaking = false;
      this._notifyStateChange();
      return false;
    }
  }

  stop() {
    if (!this.synth) return;
    try {
      this.synth.cancel();
    } catch (_) {}
    this._speaking = false;
    this.currentUtterance = null;
    this._notifyStateChange();
  }

  pause() {
    if (!this.synth) return;
    try {
      this.synth.pause();
    } catch (_) {}
    this._notifyStateChange();
  }

  resume() {
    if (!this.synth) return;
    try {
      this.synth.resume();
    } catch (_) {}
    this._notifyStateChange();
  }

  isSpeaking() {
    return this._speaking || (this.synth ? this.synth.speaking : false);
  }

  subscribe(listener) {
    if (typeof listener === 'function') {
      this._listeners.add(listener);
      return () => this._listeners.delete(listener);
    }
    return () => {};
  }

  _notifyStateChange() {
    const state = {
      isSpeaking: this.isSpeaking(),
      isVoiceEnabled: this.isVoiceEnabled(),
      isSupported: this.isSupported(),
      text: this._speaking ? (this._lastSpokenText || '') : ''
    };
    for (const fn of this._listeners) {
      try { fn(state); } catch (_) {}
    }
  }
}

export const aiVoiceEngine = new AiVoiceEngine();
