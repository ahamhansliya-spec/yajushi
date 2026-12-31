// Single continuous background music manager with iOS unlock, mute,
// video ducking, and graceful fallback if the MP3 file is missing.

export class AudioManager {
  constructor(bgSrc) {
    this.bg = new Audio();
    this.bg.src = bgSrc;
    this.bg.loop = true;
    this.bg.preload = 'auto';
    this.bg.volume = 0;

    this.bgAvailable = true;
    this.muted = false;
    this.ducked = false;
    this.unlocked = false;

    this.bg.addEventListener('error', () => {
      this.bgAvailable = false;
    });
  }

  unlockAndStartBg() {
    this.unlocked = true;
    if (!this.bgAvailable) return;
    this.bg.volume = this.getTargetVolume();
    const p = this.bg.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  }

  getTargetVolume() {
    if (this.muted) return 0;
    return this.ducked ? 0.14 : 0.48;
  }

  setDucked(isDucked) {
    this.ducked = isDucked;
    if (this.bgAvailable) {
      this.bg.volume = this.getTargetVolume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.bgAvailable) {
      this.bg.volume = this.getTargetVolume();
    }
    return this.muted;
  }
}
