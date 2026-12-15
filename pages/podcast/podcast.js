// pages/podcast/podcast.js
// Synchronized Podcast Hero & Episode Carousel powered by radioCoordinator (in lockstep with bottom sticky bar)
import { contentDB } from '../../core/db.js';
import { toast } from '../../utils/toast.js';
import { escapeHtml, sanitizeUrl } from '../../utils/sanitize.js';
import { radioCoordinator, formatMediaTime } from '../../core/radio.js';

let activePodcastUnsubscribe = null;

const DEFAULT_FALLBACK_EPISODES = [
  {
    id: 'sample-podcast-ep01',
    title: 'Episode #1: The Zero-Build Architecture Philosophy',
    author: 'The Sovereign Architect Podcast',
    description: 'Strategic breakdown of zero-build ES modules, Cloudflare Edge streaming, and sovereign Workspace storage.',
    date: 'Featured Sample',
    audioUrl: './assets/sample-media/foundation-sample-podcast-ep01.mp3',
    cover: './assets/sample-media/foundation-sample-podcast-cover.jpg',
    tags: ['Zero-Build', 'Architecture']
  },
  {
    id: 'sample-podcast-music',
    title: 'Episode #2: Audio Pipeline & Edge Range Streaming',
    author: 'Foundation Audio Network',
    description: 'Testing real-time HTML5 range streaming and synchronized multi-player playback across the Foundation platform.',
    date: 'Featured Sample',
    audioUrl: './assets/sample-media/foundation-sample-audio-music.mp3',
    cover: './assets/sample-media/foundation-sample-podcast-cover.jpg',
    tags: ['Cloudflare R2', 'Audio']
  }
];

export async function initPodcastPage() {
  console.log('[Podcast Page]: Initializing...');

  // Clean up prior subscription if route is re-entered
  if (activePodcastUnsubscribe) {
    activePodcastUnsubscribe();
    activePodcastUnsubscribe = null;
  }

  // 1. Load Customizable Hero Override
  try {
    const pageData = await contentDB.getCustomPageBySlug('podcast');
    if (pageData && pageData.hero) {
      const hero = pageData.hero;
      const heroSection = document.getElementById('podcast-hero');
      const titleEl = document.getElementById('pod-hero-title');
      const subtitleEl = document.getElementById('pod-hero-subtitle');
      const primaryCta = document.getElementById('pod-hero-primary-cta');
      const secondaryCta = document.getElementById('pod-hero-secondary-cta');

      if (heroSection) {
        if (hero.enabled === false) {
          heroSection.style.display = 'none';
        } else {
          heroSection.style.display = 'block';
          if (hero.backgroundGradient) {
            heroSection.style.background = hero.backgroundGradient;
          }
          if (hero.heroImageUrl) {
            heroSection.style.backgroundImage = `linear-gradient(rgba(0,0,0,0.65), rgba(0,0,0,0.65)), url('${hero.heroImageUrl}')`;
            heroSection.style.backgroundSize = 'cover';
            heroSection.style.backgroundPosition = 'center';
          }
        }
      }

      if (titleEl && hero.title) titleEl.textContent = hero.title;
      if (subtitleEl && hero.subtitle) subtitleEl.textContent = hero.subtitle;

      if (primaryCta) {
        if (hero.primaryCtaText) primaryCta.textContent = hero.primaryCtaText;
        if (hero.primaryCtaUrl) primaryCta.setAttribute('href', hero.primaryCtaUrl);
      }
      if (secondaryCta) {
        if (hero.secondaryCtaText) secondaryCta.textContent = hero.secondaryCtaText;
        if (hero.secondaryCtaUrl) secondaryCta.setAttribute('href', hero.secondaryCtaUrl);
      }
    }
  } catch (err) {
    console.warn('[Podcast Page]: Hero loader failed.', err);
  }

  // 2. Hero Player DOM Handles
  const playBtn = document.getElementById('btn-podcast-play');
  const progressTrack = document.getElementById('podcast-progress-track');
  const progressBar = document.getElementById('podcast-progress-bar');
  const currentTimeLabel = document.getElementById('podcast-current-time');
  const totalTimeLabel = document.getElementById('podcast-total-time');
  const durationBadge = document.getElementById('current-podcast-duration');
  const currentTitleEl = document.getElementById('current-podcast-title');
  const statusBadgeEl = document.getElementById('current-podcast-status');
  const carousel = document.getElementById('podcast-episodes-carousel');

  let selectedEpisode = null;
  let knownDurationSeconds = 0;

  const probeDuration = (src) => {
    if (!src || typeof Audio === 'undefined') return;
    const probe = new Audio();
    probe.preload = 'metadata';
    probe.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        knownDurationSeconds = probe.duration;
        const coordState = radioCoordinator.getState();
        if (!selectedEpisode || !radioCoordinator.isSameTrack(selectedEpisode) || !coordState.duration) {
          const formatted = formatMediaTime(probe.duration);
          if (totalTimeLabel) totalTimeLabel.textContent = formatted;
          if (durationBadge) durationBadge.textContent = formatted;
        }
      }
    }, { once: true });
    probe.src = src;
  };

  const toTrackPayload = (ep) => ({
    id: ep.id || ep.audioUrl || ep.audio?.src || ep.src,
    src: sanitizeUrl(ep.audioUrl || ep.audio?.src || ep.src || '', ''),
    title: ep.title || 'Featured Episode',
    artist: ep.author || 'The Sovereign Architect Podcast',
    cover: ep.cover || ep.preview?.featuredImage?.src || './assets/sample-media/foundation-sample-podcast-cover.jpg',
    isLive: false,
    source: 'page'
  });

  const syncHeroUI = (coordState) => {
    // Auto-stop subscription if the user navigated away from /podcast
    if (!document.getElementById('btn-podcast-play')) {
      if (activePodcastUnsubscribe) {
        activePodcastUnsubscribe();
        activePodcastUnsubscribe = null;
      }
      return;
    }

    const activeMatchesHero = selectedEpisode && radioCoordinator.isSameTrack(selectedEpisode);

    if (activeMatchesHero) {
      const dur = Number.isFinite(coordState.duration) && coordState.duration > 0
        ? coordState.duration
        : knownDurationSeconds;
      const cur = coordState.currentTime || 0;
      const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;

      if (currentTitleEl) currentTitleEl.textContent = coordState.title || selectedEpisode.title;
      if (playBtn) {
        playBtn.textContent = coordState.isPlaying ? '⏸' : '▶';
        playBtn.setAttribute('aria-label', coordState.isPlaying ? 'Pause Episode' : 'Play Episode');
      }
      if (statusBadgeEl) {
        statusBadgeEl.textContent = coordState.isPlaying ? 'Now Playing · Synced' : 'Paused';
      }
      if (currentTimeLabel) currentTimeLabel.textContent = formatMediaTime(cur);
      const formattedDur = dur > 0 ? formatMediaTime(dur) : '--:--';
      if (totalTimeLabel) totalTimeLabel.textContent = formattedDur;
      if (durationBadge) durationBadge.textContent = formattedDur;
      if (progressBar) progressBar.style.width = `${pct}%`;
      if (progressTrack) progressTrack.setAttribute('aria-valuenow', String(Math.round(pct)));
    } else if (selectedEpisode) {
      // Sticky bar is playing a different track — reflect stopped/ready state on page player so there is zero ambiguity
      if (currentTitleEl) currentTitleEl.textContent = selectedEpisode.title;
      if (playBtn) {
        playBtn.textContent = '▶';
        playBtn.setAttribute('aria-label', 'Play Episode');
      }
      if (statusBadgeEl) {
        statusBadgeEl.textContent = coordState.isPlaying ? 'Ready (Sticky Bar Active)' : 'Featured Episode';
      }
      if (currentTimeLabel) currentTimeLabel.textContent = '00:00';
      const formattedDur = knownDurationSeconds > 0 ? formatMediaTime(knownDurationSeconds) : '--:--';
      if (totalTimeLabel) totalTimeLabel.textContent = formattedDur;
      if (durationBadge) durationBadge.textContent = formattedDur;
      if (progressBar) progressBar.style.width = '0%';
      if (progressTrack) progressTrack.setAttribute('aria-valuenow', '0');
    }

    // Update episode card buttons to show active playing/paused state
    if (carousel) {
      carousel.querySelectorAll('.btn-load-episode').forEach((btn) => {
        const btnSrc = btn.getAttribute('data-audio') || '';
        const btnId = btn.getAttribute('data-id') || '';
        const isCurrent = btnSrc && radioCoordinator.isSameTrack({ id: btnId, src: btnSrc });
        if (isCurrent && coordState.isPlaying) {
          btn.textContent = '⏸ Playing (Synced)';
        } else if (isCurrent) {
          btn.textContent = '▶ Resume Episode';
        } else {
          btn.textContent = '▶ Play Episode';
        }
      });
    }
  };

  if (playBtn) {
    playBtn.addEventListener('click', async () => {
      if (!selectedEpisode || !selectedEpisode.src) {
        toast.info('Select an episode below to load its audio stream.');
        return;
      }
      const isCurrent = radioCoordinator.isSameTrack(selectedEpisode);
      if (isCurrent && radioCoordinator.getState().isPlaying) {
        radioCoordinator.pause();
      } else if (isCurrent) {
        await radioCoordinator.togglePlay(selectedEpisode);
      } else {
        const ok = await radioCoordinator.playTrack(selectedEpisode);
        if (!ok) {
          toast.warning('Unable to stream this podcast audio source right now.');
        }
      }
    });
  }

  if (progressTrack) {
    progressTrack.addEventListener('click', async (e) => {
      if (!selectedEpisode || !selectedEpisode.src) return;
      const rect = progressTrack.getBoundingClientRect();
      const ratio = rect.width > 0 ? Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)) : 0;
      if (!radioCoordinator.isSameTrack(selectedEpisode)) {
        await radioCoordinator.playTrack(selectedEpisode);
      }
      radioCoordinator.seekPercent(ratio);
    });
  }

  // 3. Load Published Episodes in Carousel (strictly excludes unapproved pending_review / draft entries)
  if (!carousel) return;

  try {
    const rawEpisodes = await contentDB.getContentByType('podcast', 25);
    const dbEpisodes = (rawEpisodes || []).filter(
      (ep) => ep && ep.status !== 'pending_review' && ep.status !== 'rejected' && ep.access?.visibility !== 'draft'
    );

    const hasPlayableDbEpisode = dbEpisodes.some((ep) => ep.audioUrl || ep.audio?.src || ep.src);
    const episodes = dbEpisodes.length > 0 && hasPlayableDbEpisode
      ? dbEpisodes
      : [...dbEpisodes, ...DEFAULT_FALLBACK_EPISODES];

    const firstPlayable = episodes.find((ep) => ep.audioUrl || ep.audio?.src || ep.src) || episodes[0];
    if (firstPlayable) {
      selectedEpisode = toTrackPayload(firstPlayable);
      knownDurationSeconds = 0;
      if (selectedEpisode.src) {
        // Preload into coordinator ONLY if sticky bar isn't already playing something else
        if (!radioCoordinator.getState().isPlaying && !radioCoordinator.getState().src) {
          radioCoordinator.loadTrack(selectedEpisode, { preserveIfPlaying: true });
        }
        probeDuration(selectedEpisode.src);
      }
    }

    carousel.innerHTML = episodes.map((episode) => {
      const id = escapeHtml(episode.id || '');
      const title = escapeHtml(episode.title || 'Sovereign Podcast');
      const author = escapeHtml(episode.author || 'The Sovereign Architect Podcast');
      const description = escapeHtml(episode.description || '');
      const date = escapeHtml(episode.date || '');
      const audioSrc = escapeHtml(sanitizeUrl(episode.audioUrl || episode.audio?.src || episode.src || '', ''));
      const cover = escapeHtml(sanitizeUrl(episode.cover || episode.preview?.featuredImage?.src || './assets/sample-media/foundation-sample-podcast-cover.jpg', ''));
      const tags = Array.isArray(episode.tags) ? episode.tags : ['Sovereignty'];
      const tagsHtml = tags.map(t => `<span style="background:#f3e8ff;color:#7c3aed;font-size:0.7rem;font-weight:bold;padding:1px 6px;border-radius:4px;display:inline-block;margin-right:4px;">#${escapeHtml(t)}</span>`).join('');

      return `
        <div class="card" style="flex: 0 0 300px; scroll-snap-align: start; background: white; border: 1px solid var(--theme-color-border); border-radius: 8px; padding: 1.25rem; display: flex; flex-direction: column; justify-content: space-between; height: 100%;">
          <div>
            <div style="font-size: 0.75rem; color: #a0aec0; margin-bottom: 0.5rem; display: flex; justify-content: space-between; align-items: center;">
              <span>📅 ${date}</span>
              <div>${tagsHtml}</div>
            </div>
            <h4 style="margin: 0 0 0.5rem 0; font-size: 1.1rem; font-weight: 800; color: #1e1b4b; line-height: 1.4;">${title}</h4>
            <p style="margin: 0; font-size: 0.85rem; color: var(--theme-color-text-secondary); line-height: 1.5; min-height: 4.5rem; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;">${description}</p>
          </div>
          <button class="btn-primary btn-load-episode" data-id="${id}" data-title="${title}" data-author="${author}" data-audio="${audioSrc}" data-cover="${cover}" style="background: #7c3aed; color: white; padding: 8px 12px; font-size: 0.8rem; font-weight: bold; border-radius: 4px; border: none; cursor: pointer; margin-top: 1rem;">
            ▶ Play Episode
          </button>
        </div>
      `;
    }).join('');

    carousel.querySelectorAll('.btn-load-episode').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        const el = e.currentTarget;
        const track = {
          id: el.getAttribute('data-id') || el.getAttribute('data-audio'),
          title: el.getAttribute('data-title') || 'Featured Episode',
          artist: el.getAttribute('data-author') || 'The Sovereign Architect Podcast',
          src: el.getAttribute('data-audio') || '',
          cover: el.getAttribute('data-cover') || './assets/sample-media/foundation-sample-podcast-cover.jpg',
          isLive: false,
          source: 'page'
        };

        if (!track.src) {
          toast.warning(`Episode "${track.title}" has no audio file attached yet.`);
          return;
        }

        selectedEpisode = track;
        knownDurationSeconds = 0;

        if (radioCoordinator.isSameTrack(track) && radioCoordinator.getState().isPlaying) {
          radioCoordinator.pause();
          return;
        }

        const ok = await radioCoordinator.playTrack(track);
        if (ok) {
          toast.success(`Now playing "${track.title}" (synced with bottom player).`);
        } else {
          toast.warning(`Unable to stream "${track.title}" right now.`);
        }
      });
    });

    // Subscribe hero & episode cards to live coordinator state
    activePodcastUnsubscribe = radioCoordinator.subscribe(syncHeroUI);
  } catch (err) {
    console.error('[Podcast Episode Load Error]:', err);
    carousel.innerHTML = `<p style="text-align:center;color:#ef4444;width:100%;">Error loading episodes list.</p>`;
  }
}
