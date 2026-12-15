// components/global/RadioStreamPlayer.js
// Persistent bottom sticky media bar synchronized bidirectionally with all on-page players via radioCoordinator.
import { store } from '../../core/store.js';
import { configManager } from '../../core/config.js';
import { radioCoordinator, formatMediaTime } from '../../core/radio.js';

const DEFAULT_COVER = './assets/sample-media/foundation-sample-podcast-cover.jpg';

export class RadioStreamPlayer extends HTMLElement {
  constructor() {
    super();
    this.playlist = [];
    this.activeTrackIndex = -1; // -1 = live radio stream, >= 0 = playlist track, -2 = external on-page track
    this._unsubStore = null;
    this._unsubRadio = null;
    this._isSeeking = false;
    this.onLangChange = () => {
      this.render();
      this.syncFromCoordinator(radioCoordinator.getState());
    };
  }

  async connectedCallback() {
    if (configManager.current.features?.webRadioPlayer === false) {
      this.style.display = 'none';
      this.remove();
      return;
    }
    document.body.classList.add('has-sticky-player');

    window.addEventListener('language-changed', this.onLangChange);
    window.addEventListener('languageChanged', this.onLangChange);

    try {
      this.playlist = await radioCoordinator.getRadioPlaylist();
    } catch (err) {
      console.warn('[RadioStreamPlayer]: Failed to load radio playlist on connect. Falling back to empty/cached list.', err?.message || err);
      this.playlist = [];
    }

    radioCoordinator.setAccessCallbacks({
      isMemberOrAdmin: () => this.isMemberOrAdmin(),
      onTeaserLimit: () => {
        const paywall = this.querySelector('#radio-paywall-gate');
        if (paywall) paywall.style.display = 'flex';
      }
    });

    // Initialize default stream metadata if nothing is loaded yet (without interrupting active playback)
    if (!radioCoordinator.getState().src) {
      radioCoordinator.loadTrack(this.getLiveStreamTrack(), { preserveIfPlaying: true });
    }

    this.render();

    this._unsubRadio = radioCoordinator.subscribe((mediaState) => {
      this.syncFromCoordinator(mediaState);
    });

    this._unsubStore = store.subscribe(() => {
      this.checkAccessAndHidePaywall();
    });
  }

  disconnectedCallback() {
    document.body.classList.remove('has-sticky-player');
    window.removeEventListener('language-changed', this.onLangChange);
    window.removeEventListener('languageChanged', this.onLangChange);

    if (this._unsubStore) this._unsubStore();
    if (this._unsubRadio) this._unsubRadio();
  }

  getLiveStreamTrack() {
    return {
      id: 'live-stream',
      src: radioCoordinator.getLiveStreamUrl(),
      title: 'Foundation Live Broadcaster',
      artist: 'Sovereign Radio Network',
      cover: DEFAULT_COVER,
      isLive: true,
      source: 'sticky'
    };
  }

  getTrackByIndex(idx) {
    if (idx === -1 || !this.playlist[idx]) {
      return this.getLiveStreamTrack();
    }
    const t = this.playlist[idx];
    return {
      id: t.id || `playlist-${idx}`,
      src: t.src,
      title: t.title || 'Untitled Audio Track',
      artist: t.artist || 'Foundation Audio Network',
      cover: t.cover || DEFAULT_COVER,
      isLive: false,
      source: 'sticky'
    };
  }

  getCurrentUserRole() {
    const user = store.state.user;
    const simulatedTier = store.state.simulatedUserTier;
    return simulatedTier || user?.role || 'prospect';
  }

  isMemberOrAdmin() {
    const role = this.getCurrentUserRole();
    if (role === 'prospect' || role === 'subscriber') {
      return false;
    }
    const isAdmin = store.state.user?.isAdmin || window.__FOUNDATION_DEV_BYPASS__;
    return role === 'member' || role === 'affiliate' || role === 'admin' || isAdmin;
  }

  checkAccessAndHidePaywall() {
    if (this.isMemberOrAdmin()) {
      const paywall = this.querySelector('#radio-paywall-gate');
      if (paywall) paywall.style.display = 'none';
    }
  }

  async playStickyIndex(idx) {
    this.activeTrackIndex = idx;
    const track = this.getTrackByIndex(idx);
    const ok = await radioCoordinator.playTrack(track);
    if (!ok) {
      const { toast } = await import('../../utils/toast.js');
      toast.warning('Selected radio stream is currently offline or unreachable. Try another channel!');
    }
  }

  render() {
    const state = radioCoordinator.getState();

    this.innerHTML = `
      <style>
        .radio-sticky-bar {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          background: #0f172a;
          border-top: 1px solid #1e293b;
          padding: 0.6rem 1.25rem;
          color: #f8fafc;
          z-index: 999;
          display: grid;
          grid-template-columns: minmax(190px, 1fr) minmax(240px, 1.6fr) auto;
          align-items: center;
          gap: 1rem;
          box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.28);
          font-family: system-ui, -apple-system, sans-serif;
        }
        .radio-left {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          min-width: 0;
        }
        .radio-cover {
          width: 44px;
          height: 44px;
          flex-shrink: 0;
          border-radius: 6px;
          object-fit: cover;
          background: #1e293b;
          border: 1px solid rgba(255, 255, 255, 0.12);
        }
        .radio-metadata {
          min-width: 0;
          flex: 1;
        }
        .radio-title-row {
          display: flex;
          align-items: center;
          gap: 0.45rem;
          min-width: 0;
        }
        .radio-title {
          font-size: 0.88rem;
          font-weight: 700;
          color: #ffffff;
          margin: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .radio-artist {
          font-size: 0.75rem;
          color: #94a3b8;
          margin: 2px 0 0 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .radio-center {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.3rem;
          min-width: 0;
        }
        .radio-controls-row {
          display: flex;
          align-items: center;
          gap: 0.85rem;
        }
        .radio-progress-row {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          width: 100%;
          max-width: 460px;
        }
        .radio-time {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 0.72rem;
          color: #cbd5e1;
          min-width: 38px;
          text-align: center;
          user-select: none;
        }
        .radio-seek-slider {
          flex: 1;
          height: 5px;
          accent-color: var(--theme-color-primary, #3b82f6);
          cursor: pointer;
          margin: 0;
        }
        .radio-btn {
          background: transparent;
          border: none;
          color: #e2e8f0;
          cursor: pointer;
          font-size: 1.05rem;
          outline: none;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 4px;
          border-radius: 4px;
          transition: opacity 0.15s, transform 0.15s;
        }
        .radio-btn:hover {
          opacity: 0.85;
        }
        .radio-play-btn {
          width: 34px;
          height: 34px;
          background: var(--theme-color-primary, #2b6cb0);
          color: #ffffff;
          border-radius: 50%;
          font-size: 0.95rem;
        }
        .radio-right {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        .volume-container {
          display: flex;
          align-items: center;
          gap: 0.4rem;
        }
        .volume-slider {
          width: 72px;
          accent-color: var(--theme-color-primary, #3b82f6);
          cursor: pointer;
        }
        .live-indicator-badge {
          background: #22c55e;
          color: #ffffff;
          font-size: 0.62rem;
          font-weight: 800;
          text-transform: uppercase;
          padding: 2px 6px;
          border-radius: 4px;
          letter-spacing: 0.04em;
          flex-shrink: 0;
        }
        .live-indicator-badge.page-sync {
          background: #7c3aed;
        }
        .live-indicator-badge.vod {
          background: #475569;
        }
        .playlist-dropdown {
          background: #1e293b;
          color: #f8fafc;
          border: 1px solid #334155;
          padding: 5px 8px;
          border-radius: 6px;
          font-size: 0.78rem;
          max-width: 210px;
          cursor: pointer;
          outline: none;
        }

        /* Embedded Paywall mini prompt */
        .radio-paywall-gate {
          display: none;
          position: absolute;
          top: -48px;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(15, 23, 42, 0.96);
          color: white;
          padding: 0.5rem 1.25rem;
          border-radius: 20px;
          font-size: 0.82rem;
          font-weight: bold;
          align-items: center;
          gap: 0.75rem;
          border: 1px solid var(--theme-color-primary, #3b82f6);
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.35);
          white-space: nowrap;
          z-index: 1000;
        }
        .radio-paywall-upgrade-btn {
          background: var(--theme-color-primary, #2b6cb0);
          border: none;
          color: white;
          font-size: 0.75rem;
          font-weight: bold;
          padding: 4px 10px;
          border-radius: 12px;
          cursor: pointer;
        }

        body {
          padding-bottom: 84px !important;
        }

        @media (max-width: 860px) {
          .radio-sticky-bar {
            grid-template-columns: 1fr auto;
            gap: 0.5rem 0.75rem;
            padding: 0.55rem 0.85rem;
          }
          .radio-center {
            grid-column: 1 / -1;
            order: 3;
          }
          .playlist-dropdown {
            max-width: 150px;
          }
          .volume-container {
            display: none;
          }
          body {
            padding-bottom: 118px !important;
          }
        }
      </style>

      <div class="radio-sticky-bar" role="region" aria-label="Global Audio Player">
        <div class="radio-paywall-gate" id="radio-paywall-gate">
          <span>📻 Teaser Limit Reached. Subscribe to unlock 24/7 Live Radio!</span>
          <button class="radio-paywall-upgrade-btn" id="btn-radio-upgrade">Upgrade ($29/mo)</button>
        </div>

        <div class="radio-left">
          <img class="radio-cover" id="radio-cover-img" src="${state.cover || DEFAULT_COVER}" alt="Cover Art" />
          <div class="radio-metadata">
            <div class="radio-title-row">
              <h5 class="radio-title" id="radio-track-title"></h5>
              <span class="live-indicator-badge" id="live-badge">Live</span>
            </div>
            <p class="radio-artist" id="radio-track-artist"></p>
          </div>
        </div>

        <div class="radio-center">
          <div class="radio-controls-row">
            <button class="radio-btn" id="btn-radio-prev" title="Previous Track" aria-label="Previous Track">⏮</button>
            <button class="radio-btn radio-play-btn" id="btn-radio-play-pause" title="Play / Pause" aria-label="Play or Pause">▶</button>
            <button class="radio-btn" id="btn-radio-next" title="Next Track" aria-label="Next Track">⏭</button>
          </div>
          <div class="radio-progress-row">
            <span class="radio-time" id="radio-current-time">00:00</span>
            <input type="range" id="radio-seek-bar" class="radio-seek-slider" aria-label="Audio Seek Position" min="0" max="1000" step="1" value="0" />
            <span class="radio-time" id="radio-total-time">--:--</span>
          </div>
        </div>

        <div class="radio-right">
          <label for="radio-playlist-selector" class="sr-only">Select Radio Channel</label>
          <select class="playlist-dropdown" id="radio-playlist-selector" aria-label="Select Radio Channel">
            <option value="-1">📡 Live Web Radio Stream</option>
            ${this.playlist.map((track, idx) => `
              <option value="${idx}">🎵 ${track.title}</option>
            `).join('')}
          </select>

          <div class="volume-container">
            <button class="radio-btn" id="btn-radio-mute" style="font-size: 1rem;" aria-label="Toggle Mute">🔊</button>
            <label for="radio-volume" class="sr-only">Radio Stream Volume</label>
            <input type="range" id="radio-volume" class="volume-slider" aria-label="Radio Stream Volume" min="0" max="100" step="5" value="${Math.round((state.volume ?? 0.8) * 100)}" />
          </div>
        </div>
      </div>
    `;

    this.bindEvents();
    this.syncFromCoordinator(state);
  }

  bindEvents() {
    const playPauseBtn = this.querySelector('#btn-radio-play-pause');
    const muteBtn = this.querySelector('#btn-radio-mute');
    const volumeSlider = this.querySelector('#radio-volume');
    const seekBar = this.querySelector('#radio-seek-bar');
    const prevBtn = this.querySelector('#btn-radio-prev');
    const nextBtn = this.querySelector('#btn-radio-next');
    const playlistSelector = this.querySelector('#radio-playlist-selector');
    const upgradeBtn = this.querySelector('#btn-radio-upgrade');

    if (upgradeBtn) {
      upgradeBtn.onclick = (e) => {
        e.stopPropagation();
        window.router?.navigateTo('/account');
      };
    }

    if (playPauseBtn) {
      playPauseBtn.onclick = async () => {
        const ok = await radioCoordinator.togglePlay(this.getLiveStreamTrack());
        if (!ok && radioCoordinator.getState().error) {
          const { toast } = await import('../../utils/toast.js');
          toast.warning('Selected audio stream is currently offline or unreachable. Try another channel!');
        }
      };
    }

    if (seekBar) {
      seekBar.addEventListener('pointerdown', () => { this._isSeeking = true; });
      seekBar.addEventListener('pointerup', () => { this._isSeeking = false; });
      seekBar.addEventListener('input', (e) => {
        const ratio = Number(e.target.value) / 1000;
        const st = radioCoordinator.getState();
        const curEl = this.querySelector('#radio-current-time');
        if (curEl && st.duration > 0) {
          curEl.textContent = formatMediaTime(ratio * st.duration);
        }
      });
      seekBar.addEventListener('change', (e) => {
        this._isSeeking = false;
        radioCoordinator.seekPercent(Number(e.target.value) / 1000);
      });
    }

    if (muteBtn) {
      muteBtn.onclick = () => radioCoordinator.toggleMute();
    }

    if (volumeSlider) {
      volumeSlider.oninput = (e) => {
        radioCoordinator.setVolume(Number(e.target.value) / 100);
      };
    }

    if (playlistSelector) {
      playlistSelector.onchange = async (e) => {
        const val = parseInt(e.target.value, 10);
        if (val >= -1) {
          await this.playStickyIndex(val);
        }
      };
    }

    const selectNext = async () => {
      if (this.playlist.length === 0) {
        await this.playStickyIndex(-1);
        return;
      }
      const base = this.activeTrackIndex < -1 ? -1 : this.activeTrackIndex;
      const nextIdx = ((base + 2) % (this.playlist.length + 1)) - 1;
      await this.playStickyIndex(nextIdx);
    };

    const selectPrev = async () => {
      if (this.playlist.length === 0) {
        await this.playStickyIndex(-1);
        return;
      }
      const base = this.activeTrackIndex < -1 ? -1 : this.activeTrackIndex;
      const prevIdx = ((base + this.playlist.length + 1) % (this.playlist.length + 1)) - 1;
      await this.playStickyIndex(prevIdx);
    };

    if (nextBtn) nextBtn.onclick = selectNext;
    if (prevBtn) prevBtn.onclick = selectPrev;
  }

  syncFromCoordinator(state) {
    const titleEl = this.querySelector('#radio-track-title');
    const artistEl = this.querySelector('#radio-track-artist');
    const coverEl = this.querySelector('#radio-cover-img');
    const badge = this.querySelector('#live-badge');
    const playPauseBtn = this.querySelector('#btn-radio-play-pause');
    const muteBtn = this.querySelector('#btn-radio-mute');
    const volumeSlider = this.querySelector('#radio-volume');
    const curTimeEl = this.querySelector('#radio-current-time');
    const totTimeEl = this.querySelector('#radio-total-time');
    const seekBar = this.querySelector('#radio-seek-bar');
    const selector = this.querySelector('#radio-playlist-selector');

    if (titleEl) titleEl.textContent = state.title || 'Foundation Live Broadcaster';
    if (artistEl) artistEl.textContent = state.artist || 'Sovereign Radio Network';
    if (coverEl && state.cover && coverEl.getAttribute('src') !== state.cover) {
      coverEl.src = state.cover;
    }

    if (playPauseBtn) {
      playPauseBtn.textContent = state.isPlaying ? '⏸' : '▶';
      playPauseBtn.setAttribute('aria-label', state.isPlaying ? 'Pause' : 'Play');
    }

    if (muteBtn) {
      muteBtn.textContent = state.muted || state.volume === 0 ? '🔇' : '🔊';
    }
    if (volumeSlider) {
      volumeSlider.value = String(Math.round((state.volume ?? 0.8) * 100));
    }

    const hasFiniteDuration = Number.isFinite(state.duration) && state.duration > 0;
    if (curTimeEl) {
      curTimeEl.textContent = formatMediaTime(state.currentTime || 0);
    }
    if (totTimeEl) {
      totTimeEl.textContent = hasFiniteDuration
        ? formatMediaTime(state.duration)
        : (state.isLive ? 'LIVE' : '--:--');
    }
    if (seekBar && !this._isSeeking) {
      if (hasFiniteDuration) {
        seekBar.disabled = false;
        seekBar.value = String(Math.min(1000, Math.round((state.currentTime / state.duration) * 1000)));
      } else {
        seekBar.disabled = state.isLive;
        seekBar.value = '0';
      }
    }

    if (badge) {
      badge.classList.remove('page-sync', 'vod');
      if (state.source === 'page') {
        badge.textContent = 'On Page';
        badge.classList.add('page-sync');
      } else if (state.isLive && !hasFiniteDuration) {
        badge.textContent = 'Live Stream';
      } else if (state.isLive) {
        badge.textContent = 'Radio';
      } else {
        badge.textContent = 'Audio';
        badge.classList.add('vod');
      }
    }

    // Keep dropdown aligned with active track (add/update an ephemeral "Now Playing" option when playing from a page)
    if (selector) {
      const matchedIdx = this.playlist.findIndex((t) => radioCoordinator.isSameTrack(t));
      const existingPageOpt = selector.querySelector('option[value="-2"]');
      if (state.id === 'live-stream') {
        this.activeTrackIndex = -1;
        if (existingPageOpt) existingPageOpt.remove();
        selector.value = '-1';
      } else if (matchedIdx !== -1 && state.source !== 'page') {
        this.activeTrackIndex = matchedIdx;
        if (existingPageOpt) existingPageOpt.remove();
        selector.value = String(matchedIdx);
      } else if (state.source === 'page') {
        this.activeTrackIndex = -2;
        if (existingPageOpt) {
          existingPageOpt.textContent = `🎧 Page: ${state.title}`;
        } else {
          const opt = document.createElement('option');
          opt.value = '-2';
          opt.textContent = `🎧 Page: ${state.title}`;
          selector.prepend(opt);
        }
        selector.value = '-2';
      }
    }
  }
}

if (!customElements.get('radio-stream-player')) {
  customElements.define('radio-stream-player', RadioStreamPlayer);
}
