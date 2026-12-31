// Single continuous background music manager with iOS unlock, mute,
// pause-during-video & resume-on-close, and graceful fallback.

export class AudioManager {
  constructor(bgSrc) {
    this.bg = new Audio();
    // encodeURI handles spaces and brackets in the real MP3 filename safely
    this.bg.src = encodeURI(bgSrc);
    this.bg.loop = true;
    this.bg.preload = 'auto';
    this.bg.volume = 0;

    this.bgAvailable = true;
    this.muted = false;
    this.pausedForVideo = false;
    this.unlocked = false;

    this.bg.addEventListener('error', () => {
      this.bgAvailable = false;
    });
  }

  unlockAndStartBg() {
    this.unlocked = true;
    if (!this.bgAvailable || this.pausedForVideo) return;
    this.bg.volume = this.muted ? 0 : 0.48;
    const p = this.bg.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  }

  pauseForVideo() {
    this.pausedForVideo = true;
    if (this.bgAvailable && !this.bg.paused) {
      this.bg.pause();
    }
  }

  resumeAfterVideo() {
    this.pausedForVideo = false;
    if (!this.bgAvailable || !this.unlocked) return;
    this.bg.volume = this.muted ? 0 : 0.48;
    const p = this.bg.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.bgAvailable) {
      this.bg.volume = this.muted ? 0 : 0.48;
    }
    return this.muted;
  }

  // Tiny cheerful sparkle chime when collecting a star (Web Audio API)
  playStarChime() {
    if (this.muted) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this._ctx) this._ctx = new AudioCtx();
      const ctx = this._ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.14);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);
    } catch {
      // Ignore if audio context is blocked
    }
  }
}
