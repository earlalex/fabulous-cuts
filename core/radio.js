// core/radio.js - Unified Real-Time Audio & Radio Playback Coordinator
// Single source of truth synchronizing all on-page audio players (Podcast, Home, Courses)
// with the persistent bottom <radio-stream-player> sticky bar, and preventing audio/video conflicts.
import { configManager } from './config.js';
import { contentDB } from './db.js';

const DEFAULT_COVER = './assets/sample-media/foundation-sample-podcast-cover.jpg';
const DEFAULT_LIVE_SRC = './assets/sample-media/foundation-sample-radio-jingle.mp3';

export function formatMediaTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function normalizeTrackSrc(src) {
  if (!src || typeof src !== 'string') return '';
  const trimmed = src.trim();
  if (typeof window !== 'undefined' && window.location) {
    try {
      return new URL(trimmed, window.location.href).href;
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

export class RadioCoordinator {
  constructor() {
    this.streamUrl = DEFAULT_LIVE_SRC; // Verified self-hosted fallback audio (override via Admin -> Media -> radioStreamUrl)
    this.includeInRadioStreamOnly = false;
    this.teaserDuration = 45; // Default 45 seconds preview for guests

    this.audio = null;
    this.listeners = new Set();
    this._conflictGuardAttached = false;
    this._mediaAccessCheck = null;
    this._onTeaserLimit = null;

    this.state = {
      id: 'live-stream',
      src: '',
      title: 'Foundation Live Broadcaster',
      artist: 'Sovereign Radio Network',
      cover: DEFAULT_COVER,
      isLive: true,
      source: 'sticky', // 'sticky' | 'page'
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      volume: 0.8,
      muted: false,
      buffering: false,
      error: null
    };
  }

  getLiveStreamUrl() {
    const configured = configManager.current.media?.radioStreamUrl;
    if (configured && !/ice6\.securenetsystems\.net\/DEMOSTN/i.test(configured)) {
      return configured;
    }
    return this.streamUrl;
  }

  getTeaserDuration() {
    return configManager.current.media?.radioTeaserDuration || this.teaserDuration;
  }

  formatTime(seconds) {
    return formatMediaTime(seconds);
  }

  setAccessCallbacks({ isMemberOrAdmin, onTeaserLimit } = {}) {
    if (typeof isMemberOrAdmin === 'function') this._mediaAccessCheck = isMemberOrAdmin;
    if (typeof onTeaserLimit === 'function') this._onTeaserLimit = onTeaserLimit;
  }

  getState() {
    return { ...this.state };
  }

  subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    this.listeners.add(listener);
    try {
      listener(this.getState());
    } catch (err) {
      console.warn('[RadioCoordinator]: Subscriber initial sync failed:', err?.message || err);
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  _emit() {
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      try {
        listener(snapshot);
      } catch (err) {
        console.warn('[RadioCoordinator]: Subscriber notification failed:', err?.message || err);
      }
    }
  }

  _ensureConflictGuard() {
    if (this._conflictGuardAttached || typeof document === 'undefined') return;
    this._conflictGuardAttached = true;

    // Capture-phase listener: whenever ANY standalone <video> or <audio> on the page starts playing,
    // immediately pause the shared coordinator audio so sounds never overlap or conflict.
    document.addEventListener(
      'play',
      (evt) => {
        const target = evt.target;
        if (!target || target === this.audio) return;
        const tag = target.tagName;
        if (tag === 'VIDEO' || tag === 'AUDIO') {
          if (this.audio && !this.audio.paused) {
            this.audio.pause();
          }
        }
      },
      true
    );
  }

  pauseOtherPageMedia() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('video, audio').forEach((mediaEl) => {
      if (mediaEl !== this.audio && !mediaEl.paused && typeof mediaEl.pause === 'function') {
        try {
          mediaEl.pause();
        } catch {
          // Ignore pause errors on detached elements
        }
      }
    });
  }

  ensureAudioElement() {
    this._ensureConflictGuard();
    if (this.audio) return this.audio;
    if (typeof Audio === 'undefined') return null;

    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = this.state.volume;
    audio.muted = this.state.muted;
    this.audio = audio;

    audio.addEventListener('loadedmetadata', () => {
      this.state.duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      this.state.buffering = false;
      this._emit();
    });

    audio.addEventListener('durationchange', () => {
      this.state.duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      this._emit();
    });

    audio.addEventListener('waiting', () => {
      this.state.buffering = true;
      this._emit();
    });

    audio.addEventListener('canplay', () => {
      this.state.buffering = false;
      this._emit();
    });

    audio.addEventListener('timeupdate', () => {
      this.state.currentTime = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        this.state.duration = audio.duration;
      }

      // Enforce teaser limit only on live radio stream for non-members
      if (this.state.isLive && this._mediaAccessCheck && !this._mediaAccessCheck()) {
        const teaserLimit = this.getTeaserDuration();
        if (this.state.currentTime >= teaserLimit) {
          audio.pause();
          this.state.isPlaying = false;
          if (this._onTeaserLimit) this._onTeaserLimit();
        }
      }

      this._emit();
    });

    audio.addEventListener('play', () => {
      this.pauseOtherPageMedia();
      this.state.isPlaying = true;
      this.state.error = null;
      this._emit();
    });

    audio.addEventListener('pause', () => {
      this.state.isPlaying = false;
      this.state.buffering = false;
      this._emit();
    });

    audio.addEventListener('ended', () => {
      this.state.isPlaying = false;
      this.state.buffering = false;
      this._emit();
    });

    audio.addEventListener('volumechange', () => {
      this.state.volume = audio.volume;
      this.state.muted = audio.muted;
      this._emit();
    });

    audio.addEventListener('error', () => {
      this.state.isPlaying = false;
      this.state.buffering = false;
      this.state.error = 'Selected audio stream is currently unreachable.';
      this._emit();
    });

    return audio;
  }

  isSameTrack(track) {
    if (!track) return false;
    if (track.id && this.state.id && track.id === this.state.id) {
      if (!track.src || !this.state.src) return true;
      return normalizeTrackSrc(track.src) === normalizeTrackSrc(this.state.src);
    }
    if (track.src && this.state.src) {
      return normalizeTrackSrc(track.src) === normalizeTrackSrc(this.state.src);
    }
    return false;
  }

  loadTrack(track = {}, { preserveIfPlaying = false } = {}) {
    if (preserveIfPlaying && this.state.isPlaying) {
      return this.getState();
    }

    const audio = this.ensureAudioElement();
    const nextSrc = (track.src || '').trim();
    const sameSrc = nextSrc && normalizeTrackSrc(nextSrc) === normalizeTrackSrc(this.state.src);

    this.state = {
      ...this.state,
      id: track.id || nextSrc || 'custom-track',
      src: nextSrc || this.getLiveStreamUrl(),
      title: track.title || 'Foundation Audio Stream',
      artist: track.artist || 'Foundation Media Network',
      cover: track.cover || DEFAULT_COVER,
      isLive: Boolean(track.isLive),
      source: track.source || 'sticky',
      error: null
    };

    if (audio && !sameSrc) {
      audio.pause();
      this.state.isPlaying = false;
      this.state.currentTime = 0;
      this.state.duration = 0;
      audio.src = this.state.src;
      if (typeof audio.load === 'function') {
        audio.load();
      }
    }

    this._emit();
    return this.getState();
  }

  async playTrack(track = {}) {
    const audio = this.ensureAudioElement();
    this.pauseOtherPageMedia();

    const same = this.isSameTrack(track);
    if (!same) {
      this.loadTrack(track, { preserveIfPlaying: false });
    } else if (track.source) {
      this.state.source = track.source;
      if (track.title) this.state.title = track.title;
      if (track.artist) this.state.artist = track.artist;
      if (track.cover) this.state.cover = track.cover;
      this._emit();
    }

    if (!audio) {
      this.state.isPlaying = true;
      this._emit();
      return true;
    }

    if (!audio.src && this.state.src) {
      audio.src = this.state.src;
    }

    try {
      this.state.buffering = true;
      this._emit();
      await audio.play();
      this.state.isPlaying = true;
      this.state.buffering = false;
      this.state.error = null;
      this._emit();
      return true;
    } catch (err) {
      this.state.isPlaying = false;
      this.state.buffering = false;
      this.state.error = err?.message || 'Playback blocked or stream unreachable.';
      this._emit();
      return false;
    }
  }

  async togglePlay(fallbackTrack = null) {
    const audio = this.ensureAudioElement();
    if (this.state.isPlaying) {
      this.pause();
      return false;
    }
    if (!this.state.src && fallbackTrack) {
      return this.playTrack(fallbackTrack);
    }
    if (!this.state.src) {
      return this.playTrack({
        id: 'live-stream',
        src: this.getLiveStreamUrl(),
        title: 'Foundation Live Broadcaster',
        artist: 'Sovereign Radio Network',
        cover: DEFAULT_COVER,
        isLive: true,
        source: 'sticky'
      });
    }
    if (!audio) {
      this.state.isPlaying = true;
      this._emit();
      return true;
    }
    this.pauseOtherPageMedia();
    if (!audio.src) {
      audio.src = this.state.src;
    }
    try {
      await audio.play();
      this.state.isPlaying = true;
      this.state.error = null;
      this._emit();
      return true;
    } catch (err) {
      this.state.isPlaying = false;
      this.state.error = err?.message || 'Playback blocked or stream unreachable.';
      this._emit();
      return false;
    }
  }

  pause() {
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
    }
    this.state.isPlaying = false;
    this.state.buffering = false;
    this._emit();
  }

  seek(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return;
    const dur = this.state.duration;
    const clamped = dur > 0 ? Math.min(dur, Math.max(0, seconds)) : Math.max(0, seconds);
    if (this.audio && Number.isFinite(this.audio.duration) && this.audio.duration > 0) {
      this.audio.currentTime = clamped;
    }
    this.state.currentTime = clamped;
    this._emit();
  }

  seekPercent(ratio) {
    const clampedRatio = Math.min(1, Math.max(0, Number(ratio) || 0));
    const dur = (this.audio && Number.isFinite(this.audio.duration) && this.audio.duration > 0)
      ? this.audio.duration
      : this.state.duration;
    if (dur > 0) {
      this.seek(clampedRatio * dur);
    }
  }

  setVolume(level) {
    const clamped = Math.min(1, Math.max(0, Number(level)));
    if (!Number.isFinite(clamped)) return;
    this.state.volume = clamped;
    if (this.audio) {
      this.audio.volume = clamped;
      if (clamped > 0 && this.audio.muted) {
        this.audio.muted = false;
        this.state.muted = false;
      }
    }
    this._emit();
  }

  toggleMute() {
    this.state.muted = !this.state.muted;
    if (this.audio) {
      this.audio.muted = this.state.muted;
    }
    this._emit();
  }

  async getRadioPlaylist() {
    const defaultMockPlaylist = [
      {
        id: 'track-1',
        title: 'Foundation Station Broadcast',
        artist: 'Foundation Audio Network',
        src: './assets/sample-media/foundation-sample-radio-jingle.mp3',
        cover: './assets/sample-media/foundation-sample-podcast-cover.jpg'
      },
      {
        id: 'track-2',
        title: 'Zero-Build Deep Dives (Episode 01)',
        artist: 'Foundation Podcast',
        src: './assets/sample-media/foundation-sample-podcast-ep01.mp3',
        cover: './assets/sample-media/foundation-sample-podcast-cover.jpg'
      },
      {
        id: 'track-3',
        title: 'Audio Production Sample',
        artist: 'Sovereign Radio Network',
        src: './assets/sample-media/foundation-sample-audio-music.mp3',
        cover: './assets/sample-media/foundation-sample-logo.jpg'
      }
    ];

    try {
      // Fetch all publications/products and filter items with includeInRadioStream: true
      const allContent = await contentDB.getAllContent();
      if (!Array.isArray(allContent)) return defaultMockPlaylist;

      const playlist = allContent.filter(item => {
        if (!item) return false;
        if (item.status === 'pending_review' || item.status === 'rejected' || item.access?.visibility === 'draft') return false;
        if (item.includeInRadioStream !== true && item.type !== 'podcast' && item.type !== 'radio_show') return false;
        const source = item.audioUrl || item.audio?.src || item.src;
        return typeof source === 'string' && source.trim().length > 0;
      });
      if (playlist.length === 0) return defaultMockPlaylist;

      return playlist.map(item => ({
        id: item.id || `radio-track-${Math.random().toString(36).substr(2, 9)}`,
        title: item.title || 'Untitled Stream Track',
        artist: item.author || 'Foundation Resident',
        src: item.audioUrl || item.audio?.src || item.src,
        cover: item.cover || item.preview?.featuredImage?.src || DEFAULT_COVER
      }));
    } catch (e) {
      // Catches permission-denied ([code=permission-denied]), timeout, network errors
      console.warn('[RadioCoordinator]: Database query failed or permission denied, using default fallback playlist silently.', e?.message || e);
      return defaultMockPlaylist;
    }
  }
}

export const radioCoordinator = new RadioCoordinator();
