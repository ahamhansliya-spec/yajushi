// Handles background & proposal music with iOS unlock, mute, video ducking,
// zero-overlap fade, and graceful fallback when MP3 files are missing.

export class AudioManager {
  constructor(bgSrc, proposalSrc) {
    this.bg = new Audio();
    this.bg.src = bgSrc;
    this.bg.loop = true;
    this.bg.preload = 'auto';
    this.bg.volume = 0;

    this.proposal = new Audio();
    this.proposal.src = proposalSrc;
    this.proposal.loop = true;
    this.proposal.preload = 'auto';
    this.proposal.volume = 0;

    this.bgAvailable = true;
    this.proposalAvailable = true;
    this.muted = false;
    this.ducked = false;
    this.unlocked = false;
    this.activeTrack = null; // 'bg' | 'proposal' | null
    this.fadeTimer = null;

    this.bg.addEventListener('error', () => {
      this.bgAvailable = false;
    });
    this.proposal.addEventListener('error', () => {
      this.proposalAvailable = false;
    });
  }

  // Must be called from the "Tap to begin" click/touch handler so iOS unlocks both tracks.
  unlockAndStartBg() {
    if (this.unlocked) {
      this.playBg();
      return;
    }
    this.unlocked = true;

    // Unlock proposal track silently on the user gesture
    if (this.proposalAvailable) {
      this.proposal.volume = 0;
      const p = this.proposal.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          this.proposal.pause();
          this.proposal.currentTime = 0;
        }).catch(() => {
          // Ignore missing file or autoplay block gracefully
        });
      }
    }

    this.playBg();
  }

  getTargetBgVolume() {
    if (this.muted) return 0;
    return this.ducked ? 0.14 : 0.45;
  }

  getTargetProposalVolume() {
    if (this.muted) return 0;
    return 0.65;
  }

  playBg() {
    this.activeTrack = 'bg';
    this.stopProposalImmediate();
    if (!this.bgAvailable) return;
    this.bg.volume = this.getTargetBgVolume();
    const p = this.bg.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  }

  fadeOutBg(durationMs = 1800) {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    return new Promise((resolve) => {
      if (!this.bgAvailable || this.bg.paused || this.bg.volume <= 0.01) {
        this.bg.pause();
        this.bg.volume = 0;
        resolve();
        return;
      }
      const startVol = this.bg.volume;
      const steps = 20;
      const stepTime = Math.max(30, durationMs / steps);
      let current = 0;

      this.fadeTimer = setInterval(() => {
        current++;
        const t = current / steps;
        this.bg.volume = Math.max(0, startVol * (1 - t));
        if (current >= steps) {
          clearInterval(this.fadeTimer);
          this.fadeTimer = null;
          this.bg.pause();
          this.bg.volume = 0;
          resolve();
        }
      }, stepTime);
    });
  }

  startProposal() {
    // Guarantee zero overlap
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    this.bg.pause();
    this.bg.volume = 0;
    this.activeTrack = 'proposal';

    if (!this.proposalAvailable) return;
    this.proposal.currentTime = 0;
    this.proposal.volume = this.getTargetProposalVolume();
    const p = this.proposal.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  }

  stopProposalImmediate() {
    this.proposal.pause();
    this.proposal.currentTime = 0;
    this.proposal.volume = 0;
  }

  setDucked(isDucked) {
    this.ducked = isDucked;
    if (this.activeTrack === 'bg' && this.bgAvailable) {
      this.bg.volume = this.getTargetBgVolume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.activeTrack === 'bg' && this.bgAvailable) {
      this.bg.volume = this.getTargetBgVolume();
    } else if (this.activeTrack === 'proposal' && this.proposalAvailable) {
      this.proposal.volume = this.getTargetProposalVolume();
    }
    return this.muted;
  }

  resetForReplay() {
    this.stopProposalImmediate();
    this.ducked = false;
    this.playBg();
  }
}
