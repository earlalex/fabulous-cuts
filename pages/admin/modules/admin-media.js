// pages/admin/modules/admin-media.js
import { configManager } from '../../../core/config.js';
import { contentDB } from '../../../core/db.js';
import { store } from '../../../core/store.js';
import { radioCoordinator } from '../../../core/radio.js';
import {
  uploadFileToDrive,
  getDriveStorageStatus,
  bootstrapWorkspaceFolders,
  listPendingUploads,
  approvePendingUpload,
  rejectPendingUpload
} from '../../../core/drive-upload.js';
import { toast } from '../../../utils/toast.js';
import { escapeHtml, sanitizeUrl } from '../../../utils/sanitize.js';

export async function initAdminMedia() {
  console.log('[Media Module]: initAdminMedia triggered');
  const mediaTab = document.getElementById('tab-media');
  if (!mediaTab) {
    console.error('[Media Module]: Could not find #tab-media container!');
    return;
  }

  const activeRole = store.state.simulatedUserTier || store.state.user?.role || 'prospect';
  const isAdminUser = activeRole === 'admin';

  // Ensure initial structure
  mediaTab.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">

      <!-- Google Workspace Drive + Cloudflare R2 Hybrid Storage Panel -->
      <div style="background: var(--theme-color-surface, #ffffff); border: 1px solid var(--theme-color-border, #e2e8f0); padding: 1.5rem; border-radius: var(--theme-layout-border-radius, 8px);">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 0.75rem;">
          <div>
            <h3 style="margin: 0; font-size: 1.2rem; color: var(--theme-color-primary, #2b6cb0); display: flex; align-items: center; gap: 6px;">
              <span>☁️</span> Google Workspace Shared Drive &amp; R2 Media Pipeline
            </h3>
            <p style="margin: 0.25rem 0 0 0; color: var(--theme-color-text-secondary, #718096); font-size: 0.82rem;">
              Private Google Workspace master archive (<code>01_</code>–<code>07_</code>) + Cloudflare R2 public streaming CDN. ${isAdminUser ? 'Workspace Owner mode: Direct publish enabled.' : 'Editor mode: Content uploads route to Pending Review for Owner approval.'}
            </p>
          </div>
          <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
            <button type="button" id="btn-refresh-drive-status" style="padding: 7px 12px; font-size: 0.8rem; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px; background: transparent; cursor: pointer; font-weight: 600;">
              🔄 Check Connection
            </button>
            ${isAdminUser ? `
              <button type="button" id="btn-bootstrap-workspace-folders" class="btn-primary" style="padding: 7px 12px; font-size: 0.8rem; font-weight: bold;">
                📁 Initialize Workspace Folders (01–07)
              </button>
            ` : ''}
          </div>
        </div>
        <div id="workspace-drive-status-box" style="font-size: 0.82rem; padding: 0.75rem 1rem; background: var(--theme-color-background, #f7fafc); border: 1px solid var(--theme-color-border, #edf2f7); border-radius: 6px; color: var(--theme-color-text-secondary, #4a5568);">
          Checking Workspace Shared Drive &amp; R2 CDN status...
        </div>
      </div>

      <!-- Radio Show & Podcast Episode Direct Uploader -->
      <div style="background: var(--theme-color-surface, #ffffff); border: 1px solid var(--theme-color-border, #e2e8f0); padding: 1.5rem; border-radius: var(--theme-layout-border-radius, 8px);">
        <h3 style="margin-top: 0; font-size: 1.25rem; color: var(--theme-color-primary, #2b6cb0); margin-bottom: 0.35rem; display: flex; align-items: center; gap: 6px;">
          <span>🎙️</span> Upload Radio Show or Podcast Episode
        </h3>
        <p style="margin: 0 0 1.25rem 0; color: var(--theme-color-text-secondary, #718096); font-size: 0.85rem;">
          ${isAdminUser
            ? 'Files archive privately in <code>03_Podcasts/Episodes/</code> or <code>04_Radio_Shows/Shows/</code> and stream immediately via Cloudflare R2 / Edge Range proxy.'
            : 'Editor uploads are securely quarantined in <code>Pending_Review/</code> inside the Workspace Shared Drive until the Workspace Owner approves live publication.'}
        </p>

        <form id="admin-audio-upload-form" style="display: flex; flex-direction: column; gap: 1rem;">
          <div style="display: grid; grid-template-columns: 1fr 2fr 1fr; gap: 1rem;">
            <div>
              <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">Show Category:</label>
              <select id="audio-upload-type" style="width: 100%; padding: 8px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px;">
                <option value="radio_show">Radio Show (04_Radio_Shows/Shows/)</option>
                <option value="podcast">Podcast Episode (03_Podcasts/Episodes/)</option>
              </select>
            </div>
            <div>
              <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">Episode / Show Title:</label>
              <input type="text" id="audio-upload-title" required placeholder="Episode 12: Sovereign Architecture" style="width: 100%; padding: 8px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px; box-sizing: border-box;" />
            </div>
            <div>
              <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">Host / Artist:</label>
              <input type="text" id="audio-upload-author" placeholder="Foundation Host" style="width: 100%; padding: 8px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px; box-sizing: border-box;" />
            </div>
          </div>

          <div>
            <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">Show Notes / Description:</label>
            <textarea id="audio-upload-description" placeholder="Episode summary and key topics..." style="width: 100%; padding: 8px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px; min-height: 55px; box-sizing: border-box;"></textarea>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <div>
              <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">Audio File (MP3, M4A, WAV, OGG — supports Resumable Upload up to 1 GB):</label>
              <input type="file" id="audio-upload-file" accept="audio/*" required style="width: 100%; padding: 6px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px; box-sizing: border-box;" />
            </div>
            <div>
              <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">Cover Artwork (Optional JPG/PNG/WebP):</label>
              <input type="file" id="audio-upload-artwork" accept="image/*" style="width: 100%; padding: 6px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px; box-sizing: border-box;" />
            </div>
          </div>

          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem;">
            <label style="display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; cursor: pointer;">
              <input type="checkbox" id="audio-upload-queue-radio" checked />
              Queue in Live Web Radio Rotation once published
            </label>
            <button type="submit" id="btn-submit-audio-upload" class="btn-primary" style="padding: 9px 18px; font-weight: bold;">
              ${isAdminUser ? '☁️ Upload & Publish Audio' : '📤 Submit Audio for Owner Approval'}
            </button>
          </div>
          <div id="audio-upload-progress" style="display: none; font-size: 0.82rem; font-weight: 600; color: var(--theme-color-primary, #2b6cb0);"></div>
        </form>
      </div>

      ${isAdminUser ? `
      <!-- Workspace Owner Approval Queue for Editor Uploads -->
      <div style="background: var(--theme-color-surface, #ffffff); border: 1px solid var(--theme-color-border, #e2e8f0); padding: 1.5rem; border-radius: var(--theme-layout-border-radius, 8px);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
          <div>
            <h3 style="margin: 0; font-size: 1.2rem; color: var(--theme-color-primary, #2b6cb0); display: flex; align-items: center; gap: 6px;">
              <span>🛡️</span> Pending Editor Uploads (Owner Approval Queue)
            </h3>
            <p style="margin: 0.25rem 0 0 0; color: var(--theme-color-text-secondary, #718096); font-size: 0.82rem;">
              Files uploaded by Editors stay isolated in <code>Pending_Review/</code> and invisible to the public until you approve them.
            </p>
          </div>
          <button type="button" id="btn-refresh-pending-queue" style="padding: 6px 12px; font-size: 0.8rem; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px; background: transparent; cursor: pointer; font-weight: 600;">
            🔄 Refresh Queue
          </button>
        </div>
        <div style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.84rem;">
            <thead>
              <tr style="border-bottom: 2px solid var(--theme-color-border, #e2e8f0); color: var(--theme-color-text-secondary, #4a5568);">
                <th style="padding: 8px;">Title / File</th>
                <th style="padding: 8px;">Slot</th>
                <th style="padding: 8px;">Uploaded By</th>
                <th style="padding: 8px;">Quarantine Path</th>
                <th style="padding: 8px; text-align: right;">Owner Decision</th>
              </tr>
            </thead>
            <tbody id="pending-uploads-tbody">
              <tr><td colspan="5" style="padding: 1rem; text-align: center; color: #a0aec0;">Loading pending queue...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      ` : ''}

      <!-- Radio Programming Settings -->
      <div style="background: var(--theme-color-surface, #ffffff); border: 1px solid var(--theme-color-border, #e2e8f0); padding: 1.5rem; border-radius: var(--theme-layout-border-radius, 8px);">
        <h3 style="margin-top: 0; font-size: 1.25rem; color: var(--theme-color-primary, #2b6cb0); margin-bottom: 0.5rem; display: flex; align-items: center; gap: 6px;">
          <span>📻</span> Internet Radio Stream & Playlist Coordinator
        </h3>
        <p style="margin: 0 0 1.25rem 0; color: var(--theme-color-text-secondary, #718096); font-size: 0.85rem;">
          Program the global persistent web radio player. Configure Icecast/Shoutcast streams, queue audio products, and specify teaser time limit thresholds.
        </p>

        <form id="admin-radio-form" style="display: flex; flex-direction: column; gap: 1rem;">
          <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 1rem;">
            <div>
              <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">Live Stream Feed URL (Icecast/Shoutcast/HLS):</label>
              <input type="url" id="radio-stream-url" required style="width: 100%; padding: 8px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px;" />
            </div>
            <div>
              <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">Public Preview Settings (Teaser Duration):</label>
              <select id="radio-teaser-duration" style="width: 100%; padding: 8px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px;">
                <option value="30">30 seconds</option>
                <option value="45">45 seconds</option>
                <option value="60">60 seconds</option>
                <option value="120">2 minutes</option>
                <option value="999999">Unlimited (Ad-supported / Public)</option>
              </select>
            </div>
          </div>

          <button type="submit" class="btn-primary" style="align-self: flex-start; padding: 8px 16px;">
            Save Radio Configurations
          </button>
        </form>

        <hr style="border: none; border-top: 1px solid var(--theme-color-border, #edf2f7); margin: 1.5rem 0;" />

        <h4 style="margin: 0 0 0.5rem 0; font-size: 1rem; color: var(--theme-color-text-primary, #2d3748);">Audio Product Queueing Ledger</h4>
        <p style="margin: 0 0 1rem 0; color: var(--theme-color-text-secondary, #718096); font-size: 0.8rem;">
          One-click toggle to include any audio product or podcast track into the live web radio playlist rotation.
        </p>

        <div style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.85rem;">
            <thead>
              <tr style="border-bottom: 2px solid var(--theme-color-border, #e2e8f0); color: var(--theme-color-text-secondary, #4a5568); font-weight: bold;">
                <th style="padding: 10px;">ID</th>
                <th style="padding: 10px;">Track / Product Title</th>
                <th style="padding: 10px;">Type</th>
                <th style="padding: 10px;">Audio Link</th>
                <th style="padding: 10px; text-align: right;">Queue Status</th>
              </tr>
            </thead>
            <tbody id="audio-queue-tbody">
              <!-- Dynamically populated audio entries -->
            </tbody>
          </table>
        </div>
      </div>

      <!-- Video Stream / VOD Settings -->
      <div style="background: var(--theme-color-surface, #ffffff); border: 1px solid var(--theme-color-border, #e2e8f0); padding: 1.5rem; border-radius: var(--theme-layout-border-radius, 8px);">
        <h3 style="margin-top: 0; font-size: 1.25rem; color: var(--theme-color-primary, #2b6cb0); margin-bottom: 0.5rem; display: flex; align-items: center; gap: 6px;">
          <span>🎥</span> YouTube/Twitch Video Streaming Portal Manager
        </h3>
        <p style="margin: 0 0 1.25rem 0; color: var(--theme-color-text-secondary, #718096); font-size: 0.85rem;">
          Publish, edit, and categorize streams or video entries. Set exact paywall teaser limits and launch simulated cross-posting API pipelines.
        </p>

        <form id="admin-video-form" style="display: flex; flex-direction: column; gap: 1rem;">
          <input type="hidden" id="video-editing-id" />
          <div style="display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 1rem;">
            <div>
              <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">Video Title:</label>
              <input type="text" id="video-title" required style="width: 100%; padding: 8px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px;" />
            </div>
            <div>
              <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">Category Pill Tag:</label>
              <input type="text" id="video-category" placeholder="Keynote, Design" required style="width: 100%; padding: 8px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px;" />
            </div>
            <div>
              <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">Duration (MM:SS):</label>
              <input type="text" id="video-duration" placeholder="10:30" required style="width: 100%; padding: 8px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px;" />
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <div>
              <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">VOD Video Source URL (R2 /api/media, MP4, WebM, YouTube/Vimeo):</label>
              <input type="text" id="video-url" required placeholder="/api/media?r2=... or https://..." style="width: 100%; padding: 8px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px; box-sizing: border-box;" />
              <div style="display: flex; gap: 0.4rem; margin-top: 6px; align-items: center;">
                <input type="file" id="video-upload-file" accept="video/mp4,video/webm,video/*" style="flex: 1; font-size: 0.78rem;" />
                <button type="button" id="btn-upload-video-drive" style="padding: 5px 10px; font-size: 0.78rem; font-weight: bold; background: #2b6cb0; color: white; border: none; border-radius: 4px; cursor: pointer; white-space: nowrap;">
                  ☁️ Upload Video
                </button>
              </div>
              <div id="video-upload-status" style="font-size: 0.75rem; color: var(--theme-color-text-secondary, #718096); margin-top: 4px;"></div>
            </div>
            <div>
              <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">Poster Thumbnail Image URL:</label>
              <input type="text" id="video-thumbnail" required placeholder="/api/media?r2=... or https://..." style="width: 100%; padding: 8px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px; box-sizing: border-box;" />
              <div style="display: flex; gap: 0.4rem; margin-top: 6px; align-items: center;">
                <input type="file" id="video-thumb-file" accept="image/*" style="flex: 1; font-size: 0.78rem;" />
                <button type="button" id="btn-upload-video-thumb" style="padding: 5px 10px; font-size: 0.78rem; font-weight: bold; background: #4a5568; color: white; border: none; border-radius: 4px; cursor: pointer; white-space: nowrap;">
                  🖼️ Upload Poster
                </button>
              </div>
            </div>
          </div>

          <div>
            <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">Video Description Copy:</label>
            <textarea id="video-description" required style="width: 100%; padding: 8px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px; min-height: 60px;"></textarea>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: center;">
            <div>
              <label style="display: block; font-weight: bold; font-size: 0.85rem; margin-bottom: 0.25rem;">Paywall Teaser Limit Timer (Seconds):</label>
              <input type="number" id="video-teaser-timer" value="30" min="5" style="width: 100%; padding: 8px; border: 1px solid var(--theme-color-border, #cbd5e0); border-radius: 4px;" />
            </div>
            <div style="display: flex; align-items: center; gap: 8px; margin-top: 1.25rem;">
              <input type="checkbox" id="video-is-live" style="cursor: pointer;" />
              <span style="font-size: 0.85rem; font-weight: bold;">This entry is a live broadcast stream</span>
            </div>
          </div>

          <div style="display: flex; gap: 0.75rem;">
            <button type="submit" id="btn-save-video" class="btn-primary" style="padding: 10px 18px; font-weight: bold;">
              Publish Video Entry
            </button>
            <button type="button" id="btn-reset-video-form" style="padding: 10px 18px; border: 1px solid #cbd5e0; background: transparent; border-radius: 4px; cursor: pointer;">
              Reset Form
            </button>
          </div>
        </form>

        <hr style="border: none; border-top: 1px solid var(--theme-color-border, #edf2f7); margin: 1.5rem 0;" />

        <h4 style="margin: 0 0 0.75rem 0; font-size: 1rem; color: var(--theme-color-text-primary, #2d3748);">Published Streaming Catalog Ledger</h4>
        <div style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.85rem;">
            <thead>
              <tr style="border-bottom: 2px solid var(--theme-color-border, #e2e8f0); color: var(--theme-color-text-secondary, #4a5568); font-weight: bold;">
                <th style="padding: 10px;">ID</th>
                <th style="padding: 10px;">Thumbnail</th>
                <th style="padding: 10px;">Title</th>
                <th style="padding: 10px;">Category</th>
                <th style="padding: 10px;">Source URL</th>
                <th style="padding: 10px; text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody id="video-catalog-tbody">
              <!-- Dynamically populated video items -->
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  loadWorkspaceDriveStatus();
  if (isAdminUser) loadPendingApprovalQueue();
  loadRadioForm();
  loadAudioQueueLedger();
  loadVideoCatalogLedger();

  document.getElementById('btn-refresh-drive-status')?.addEventListener('click', () => loadWorkspaceDriveStatus());
  document.getElementById('btn-refresh-pending-queue')?.addEventListener('click', () => loadPendingApprovalQueue());

  document.getElementById('btn-bootstrap-workspace-folders')?.addEventListener('click', async () => {
    const btn = document.getElementById('btn-bootstrap-workspace-folders');
    const orig = btn?.textContent;
    if (btn) { btn.disabled = true; btn.textContent = 'Creating Folders...'; }
    try {
      const res = await bootstrapWorkspaceFolders();
      toast.success(`Workspace folder tree initialized (${res.folders?.length || 0} folders) inside "${res.rootName}"!`);
      loadWorkspaceDriveStatus(res.rootWebViewLink);
    } catch (err) {
      toast.error(`Folder bootstrap failed: ${err.message}`);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = orig; }
    }
  });

  // Bind Radio Show & Podcast Episode Drive Uploader
  const audioUploadForm = document.getElementById('admin-audio-upload-form');
  audioUploadForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const showType = document.getElementById('audio-upload-type').value;
    const title = document.getElementById('audio-upload-title').value.trim();
    const author = document.getElementById('audio-upload-author').value.trim() || store.state.user?.displayName || 'Foundation Host';
    const description = document.getElementById('audio-upload-description').value.trim();
    const audioFile = document.getElementById('audio-upload-file')?.files[0];
    const artFile = document.getElementById('audio-upload-artwork')?.files[0];
    const includeInRadio = document.getElementById('audio-upload-queue-radio')?.checked !== false;
    const progressEl = document.getElementById('audio-upload-progress');
    const submitBtn = document.getElementById('btn-submit-audio-upload');

    if (!audioFile) {
      toast.warning('Please select an audio file to upload.');
      return;
    }

    const contentId = `${showType === 'radio_show' ? 'radio' : 'podcast'}_${Date.now()}`;
    const audioSlot = showType === 'radio_show' ? 'radio_show' : 'podcast_episode';
    const artSlot = showType === 'radio_show' ? 'radio_artwork' : 'podcast_artwork';

    if (submitBtn) submitBtn.disabled = true;
    if (progressEl) {
      progressEl.style.display = 'block';
      progressEl.textContent = 'Uploading audio file to Google Workspace Drive...';
    }

    try {
      const audioRes = await uploadFileToDrive(audioFile, {
        slot: audioSlot,
        title,
        contentId,
        onProgress: (pct) => {
          if (progressEl) progressEl.textContent = `Uploading audio to Workspace Drive... ${pct}%`;
        }
      });
      if (!audioRes || !audioRes.id) {
        throw new Error('Audio upload did not complete.');
      }

      let coverUrl = '';
      if (artFile) {
        if (progressEl) progressEl.textContent = 'Uploading cover artwork...';
        const artRes = await uploadFileToDrive(artFile, {
          slot: artSlot,
          title: `${title} Artwork`,
          contentId
        });
        if (artRes?.src) coverUrl = artRes.src;
      }

      const isDraft = audioRes.requiresApproval === true;
      const record = {
        id: contentId,
        type: showType,
        title,
        author,
        description: description || `${showType === 'radio_show' ? 'Radio show' : 'Podcast episode'} uploaded via Foundation Media Pipeline.`,
        date: new Date().toISOString().split('T')[0],
        audioUrl: audioRes.src || '',
        cover: coverUrl || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=400&q=80',
        driveFileId: audioRes.id,
        driveFolderPath: audioRes.folderPath,
        r2Mirrored: !!audioRes.r2Mirrored,
        includeInRadioStream: includeInRadio,
        status: isDraft ? 'pending_review' : 'published',
        access: { visibility: isDraft ? 'draft' : 'public' }
      };

      await contentDB.saveContent(record);
      toast.success(
        isDraft
          ? `"${title}" uploaded to Pending_Review/ for Workspace Owner approval!`
          : `"${title}" published to Workspace Drive${audioRes.r2Mirrored ? ' + R2 CDN' : ''} & queued!`
      );
      audioUploadForm.reset();
      loadAudioQueueLedger();
      if (isAdminUser) loadPendingApprovalQueue();

      const player = document.querySelector('radio-stream-player');
      if (player && !isDraft) {
        player.playlist = await radioCoordinator.getRadioPlaylist();
        player.render();
      }
    } catch (err) {
      toast.error(`Audio upload failed: ${err.message}`);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (progressEl) progressEl.style.display = 'none';
    }
  });

  // Bind radio submit
  const radioForm = document.getElementById('admin-radio-form');
  radioForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const streamUrl = document.getElementById('radio-stream-url').value;
    const duration = parseInt(document.getElementById('radio-teaser-duration').value, 10);

    const mediaConfig = configManager.current.media || {};
    mediaConfig.radioStreamUrl = streamUrl;
    mediaConfig.radioTeaserDuration = duration;

    await configManager.saveToFirebase({
      ...configManager.current,
      media: mediaConfig
    });

    toast.success('Internet Radio configuration updated instantly!');

    // Refresh radio element if mounted
    const player = document.querySelector('radio-stream-player');
    if (player) {
      player.setupAudio();
    }
  });

  // Bind Video File & Poster Upload to Workspace Drive (05_Content_&_Media/Videos/) + R2 CDN
  document.getElementById('btn-upload-video-drive')?.addEventListener('click', async () => {
    const fileInput = document.getElementById('video-upload-file');
    const urlInput = document.getElementById('video-url');
    const statusEl = document.getElementById('video-upload-status');
    const file = fileInput?.files?.[0];
    if (!file) {
      toast.warning('Select a video file (MP4/WebM) first.');
      return;
    }
    if (statusEl) statusEl.textContent = 'Uploading video to 05_Content_&_Media/Videos/...';
    const res = await uploadFileToDrive(file, {
      slot: 'video_media',
      title: document.getElementById('video-title')?.value?.trim() || file.name,
      onProgress: (pct) => {
        if (statusEl) statusEl.textContent = `Uploading video... ${pct}%`;
      }
    });
    if (res && res.id) {
      if (res.requiresApproval) {
        if (statusEl) statusEl.textContent = `📤 Quarantined in ${res.folderPath} — awaiting Workspace Owner approval.`;
        toast.info('Video uploaded to Pending_Review/ for Owner approval!');
      } else {
        if (urlInput) urlInput.value = res.src;
        if (statusEl) statusEl.textContent = `✅ Ready: ${res.folderPath}${res.r2Mirrored ? ' (+ R2 CDN)' : ''}`;
        toast.success('Video uploaded to Workspace Drive + R2 CDN!');
      }
    } else if (statusEl) {
      statusEl.textContent = 'Video upload failed. Check Workspace Drive connection.';
    }
  });

  document.getElementById('btn-upload-video-thumb')?.addEventListener('click', async () => {
    const fileInput = document.getElementById('video-thumb-file');
    const thumbInput = document.getElementById('video-thumbnail');
    const file = fileInput?.files?.[0];
    if (!file) {
      toast.warning('Select a poster thumbnail image first.');
      return;
    }
    const res = await uploadFileToDrive(file, {
      slot: 'video_media',
      title: `${document.getElementById('video-title')?.value?.trim() || 'Video'} Poster`
    });
    if (res?.src && thumbInput) {
      thumbInput.value = res.src;
      toast.success('Poster thumbnail uploaded to Workspace Drive + R2 CDN!');
    } else if (res?.requiresApproval) {
      toast.info('Poster uploaded to Pending_Review/ for Owner approval.');
    }
  });

  // Bind video submit
  const videoForm = document.getElementById('admin-video-form');
  videoForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const editingId = document.getElementById('video-editing-id').value;
    const title = document.getElementById('video-title').value;
    const category = document.getElementById('video-category').value;
    const duration = document.getElementById('video-duration').value;
    const url = document.getElementById('video-url').value;
    const thumbnail = document.getElementById('video-thumbnail').value;
    const description = document.getElementById('video-description').value;
    const teaserTimer = parseInt(document.getElementById('video-teaser-timer').value, 10);
    const isLive = document.getElementById('video-is-live').checked;

    const mediaConfig = configManager.current.media || {};
    mediaConfig.videos = mediaConfig.videos || [];
    mediaConfig.videoTeaserTimer = teaserTimer;

    const id = editingId || `vid-${Date.now()}`;
    const payload = {
      id,
      title,
      category,
      duration,
      url,
      thumbnail,
      description,
      isLive,
      views: editingId ? (mediaConfig.videos.find(v => v.id === editingId)?.views || 0) : 0
    };

    if (editingId) {
      const idx = mediaConfig.videos.findIndex(v => v.id === editingId);
      if (idx !== -1) mediaConfig.videos[idx] = payload;
    } else {
      mediaConfig.videos.push(payload);
    }

    await configManager.saveToFirebase({
      ...configManager.current,
      media: mediaConfig
    });

    toast.success(editingId ? 'Video updated successfully!' : 'New video entry published successfully!');
    videoForm.reset();
    document.getElementById('video-editing-id').value = '';
    document.getElementById('btn-save-video').textContent = 'Publish Video Entry';

    loadVideoCatalogLedger();

    // Refresh video element if mounted
    const portal = document.querySelector('video-library');
    if (portal) {
      portal.loadVideos();
      portal.render();
    }
  });

  const btnResetVideo = document.getElementById('btn-reset-video-form');
  btnResetVideo?.addEventListener('click', () => {
    videoForm.reset();
    document.getElementById('video-editing-id').value = '';
    document.getElementById('btn-save-video').textContent = 'Publish Video Entry';
  });
}

function loadRadioForm() {
  const media = configManager.current.media || {};
  const urlInput = document.getElementById('radio-stream-url');
  const teaserSelect = document.getElementById('radio-teaser-duration');

  if (urlInput) {
    const saved = media.radioStreamUrl && !/ice6\.securenetsystems\.net\/DEMOSTN/i.test(media.radioStreamUrl)
      ? media.radioStreamUrl
      : './assets/sample-media/foundation-sample-radio-jingle.mp3';
    urlInput.value = saved;
  }
  if (teaserSelect) teaserSelect.value = (media.radioTeaserDuration || 45).toString();
}

async function loadAudioQueueLedger() {
  const tbody = document.getElementById('audio-queue-tbody');
  if (!tbody) return;

  // Retrieve all standard audio content + radio shows + course tracks
  const allContent = await contentDB.getAllContent();
  const audioItems = allContent.filter(item => item.type === 'podcast' || item.type === 'radio_show' || item.type === 'education' || item.type === 'book');

  if (audioItems.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; color: var(--theme-color-text-secondary, #cbd5e0); padding: 1.5rem;">
          No audio products, publications, or podcasts recorded in the system. Use the CMS Publisher to add some.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = audioItems.map(item => `
    <tr style="border-bottom: 1px solid var(--theme-color-border, #edf2f7);">
      <td style="padding: 10px; font-family: monospace; font-size: 0.8rem;">${item.id}</td>
      <td style="padding: 10px; font-weight: bold; color: var(--theme-color-text-primary);">${item.title}</td>
      <td style="padding: 10px;"><span style="text-transform: capitalize; background: #e2e8f0; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem;">${item.type}</span></td>
      <td style="padding: 10px; font-size: 0.8rem; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
        ${item.audioUrl ? `<a href="${item.audioUrl}" target="_blank" style="color: var(--theme-color-primary);">Link</a>` : '<span style="color: #a0aec0;">No Audio File</span>'}
      </td>
      <td style="padding: 10px; text-align: right;">
        <button class="btn-toggle-radio-queue" data-id="${item.id}" style="
          padding: 4px 10px;
          font-size: 0.75rem;
          font-weight: bold;
          border-radius: 4px;
          border: none;
          cursor: pointer;
          background: ${item.includeInRadioStream ? '#38a169' : '#e2e8f0'};
          color: ${item.includeInRadioStream ? 'white' : '#4a5568'};
        ">
          ${item.includeInRadioStream ? 'Queued' : 'Disabled'}
        </button>
      </td>
    </tr>
  `).join('');

  // Bind toggle clicks
  tbody.querySelectorAll('.btn-toggle-radio-queue').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = btn.getAttribute('data-id');
      const item = audioItems.find(x => x.id === id);
      if (item) {
        item.includeInRadioStream = !item.includeInRadioStream;
        await contentDB.saveContent(item);
        toast.success(`Playlist rotation updated for "${item.title}"!`);

        loadAudioQueueLedger();

        // Refresh radio element if mounted
        const player = document.querySelector('radio-stream-player');
        if (player) {
          player.playlist = await radioCoordinator.getRadioPlaylist();
          player.render();
        }
      }
    });
  });
}

function loadVideoCatalogLedger() {
  const tbody = document.getElementById('video-catalog-tbody');
  if (!tbody) return;

  const media = configManager.current.media || {};
  const videos = media.videos || [];

  if (videos.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; color: var(--theme-color-text-secondary, #cbd5e0); padding: 1.5rem;">
          No custom videos published yet.
        </td>
      </tr>
    `;
    return;
  }

  const teaserTimer = media.videoTeaserTimer || 30;
  const teaserInput = document.getElementById('video-teaser-timer');
  if (teaserInput) teaserInput.value = teaserTimer;

  tbody.innerHTML = videos.map(vid => `
    <tr style="border-bottom: 1px solid var(--theme-color-border, #edf2f7);">
      <td style="padding: 10px; font-family: monospace; font-size: 0.8rem;">${vid.id}</td>
      <td style="padding: 10px;"><img src="${vid.thumbnail}" alt="Thumb" style="width: 50px; aspect-ratio: 16/9; object-fit: cover; border-radius: 4px;" /></td>
      <td style="padding: 10px; font-weight: bold; color: var(--theme-color-text-primary);">${vid.title}</td>
      <td style="padding: 10px;"><span style="text-transform: capitalize; background: #e2e8f0; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem;">${vid.category}</span></td>
      <td style="padding: 10px; font-size: 0.8rem; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${vid.url}</td>
      <td style="padding: 10px; text-align: right;">
        <div style="display: flex; gap: 0.35rem; justify-content: flex-end;">
          <button class="btn-video-edit btn-primary" data-id="${vid.id}" style="padding: 4px 8px; font-size: 0.75rem;">Edit</button>
          <button class="btn-video-cross-post" data-id="${vid.id}" style="padding: 4px 8px; font-size: 0.75rem; background: #805ad5; color: white; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Cross-Post</button>
          <button class="btn-video-delete" data-id="${vid.id}" style="padding: 4px 8px; font-size: 0.75rem; background: #ef4444; color: white; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');

  // Bind actions
  tbody.querySelectorAll('.btn-video-edit').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = btn.getAttribute('data-id');
      const vid = videos.find(x => x.id === id);
      if (vid) {
        document.getElementById('video-editing-id').value = vid.id;
        document.getElementById('video-title').value = vid.title;
        document.getElementById('video-category').value = vid.category;
        document.getElementById('video-duration').value = vid.duration;
        document.getElementById('video-url').value = vid.url;
        document.getElementById('video-thumbnail').value = vid.thumbnail;
        document.getElementById('video-description').value = vid.description || '';
        document.getElementById('video-is-live').checked = vid.isLive === true;
        document.getElementById('btn-save-video').textContent = 'Update Video Entry';

        document.getElementById('admin-video-form').scrollIntoView({ behavior: 'smooth' });
        toast.info(`Loaded "${vid.title}" into the workspace.`);
      }
    });
  });

  tbody.querySelectorAll('.btn-video-delete').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = btn.getAttribute('data-id');
      const vid = videos.find(x => x.id === id);
      if (vid && confirm(`Are you sure you want to permanently delete the video entry "${vid.title}"?`)) {
        const idx = media.videos.findIndex(v => v.id === id);
        if (idx !== -1) media.videos.splice(idx, 1);

        await configManager.saveToFirebase({
          ...configManager.current,
          media
        });

        toast.success(`Deleted "${vid.title}" successfully.`);
        loadVideoCatalogLedger();

        // Refresh video element if mounted
        const portal = document.querySelector('video-library');
        if (portal) {
          portal.loadVideos();
          portal.render();
        }
      }
    });
  });

  tbody.querySelectorAll('.btn-video-cross-post').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = btn.getAttribute('data-id');
      const vid = videos.find(x => x.id === id);
      if (!vid) return;

      btn.textContent = 'Dispatching Webhook...';
      btn.disabled = true;

      try {
        const response = await fetch('/api/social-publish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            videoId: vid.id,
            title: vid.title,
            description: vid.description,
            thumbnail: vid.thumbnail,
            url: vid.url,
            platforms: ['youtube', 'facebook', 'instagram', 'tiktok', 'twitter']
          })
        });

        if (response.ok) {
          toast.success(`[Cross-Post Success]: Successfully dispatched metadata for "${vid.title}" to social media platforms!`);
        } else {
          const errData = await response.json().catch(() => ({}));
          const msg = errData.error || errData.message || `Server responded with status ${response.status}`;
          toast.error(`[Cross-Post Failed]: Could not publish "${vid.title}". ${msg}`);
        }
      } catch (err) {
        toast.error(`[Cross-Post Error]: Network or dispatch error while cross-posting "${vid.title}". ${err.message || err}`);
      } finally {
        btn.textContent = 'Cross-Post';
        btn.disabled = false;
      }
    });
  });
}

async function loadWorkspaceDriveStatus(rootLinkOverride = '') {
  const box = document.getElementById('workspace-drive-status-box');
  if (!box) return;
  try {
    const status = await getDriveStorageStatus();
    const driveBadge = status.driveTokenReady
      ? (status.sharedDriveReachable
          ? `<span style="color:#2f855a;font-weight:bold;">🟢 Connected (${status.sharedDriveName || status.sharedDriveId})</span>`
          : (status.sharedDriveId
              ? `<span style="color:#c53030;font-weight:bold;">🔴 Shared Drive Unreachable</span>`
              : `<span style="color:#b7791f;font-weight:bold;">🟡 Service Account Ready — Set GOOGLE_SHARED_DRIVE_ID</span>`))
      : `<span style="color:#c53030;font-weight:bold;">🔴 Service Account Not Bound</span>`;

    const r2Badge = status.r2Enabled
      ? `<span style="color:#2f855a;font-weight:bold;">⚡ Cloudflare R2 CDN Active</span>`
      : `<span style="color:#b7791f;font-weight:bold;">🟡 R2 Optional (Using Edge Range Proxy /api/media)</span>`;

    const saHint = status.serviceAccountEmail && !status.sharedDriveReachable
      ? `<div style="margin-top:6px;font-size:0.78rem;color:#4a5568;">Add <code>${status.serviceAccountEmail}</code> as <strong>Content Manager</strong> on your Google Workspace Shared Drive, then bind <code>GOOGLE_SHARED_DRIVE_ID</code> in Cloudflare Pages Secrets.</div>`
      : '';

    const rootLink = rootLinkOverride
      ? `<div style="margin-top:6px;"><a href="${rootLinkOverride}" target="_blank" rel="noopener noreferrer" style="color:var(--theme-color-primary,#2b6cb0);font-weight:bold;text-decoration:underline;">📂 Open Root Folder in Google Workspace Drive ↗</a></div>`
      : '';

    box.innerHTML = `
      <div style="display:flex;gap:1.25rem;flex-wrap:wrap;align-items:center;">
        <div><strong>Workspace Drive:</strong> ${driveBadge}</div>
        <div><strong>Public Streaming:</strong> ${r2Badge}</div>
        <div><strong>Active Role:</strong> <code style="text-transform:uppercase;">${status.role}</code> (${status.allowedSlots?.length || 0} slots permitted)</div>
      </div>
      ${status.driveError ? `<div style="margin-top:6px;color:#c53030;font-size:0.78rem;">${status.driveError}</div>` : ''}
      ${saHint}
      ${rootLink}
    `;
  } catch (err) {
    box.innerHTML = `<span style="color:#c53030;">Unable to query Workspace Drive status: ${err.message}</span>`;
  }
}

async function loadPendingApprovalQueue() {
  const tbody = document.getElementById('pending-uploads-tbody');
  if (!tbody) return;

  try {
    const res = await listPendingUploads();
    const items = res.items || [];
    if (items.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" style="padding: 1rem; text-align: center; color: var(--theme-color-text-secondary, #a0aec0);">
            ✅ No Editor uploads awaiting approval.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = items.map((item) => {
      const safeTitle = escapeHtml(item.title || item.fileName || 'Untitled');
      const safeFile = escapeHtml(item.fileName || '');
      const safeSlot = escapeHtml(item.slot || '');
      const safeEmail = escapeHtml(item.uploadedByEmail || 'Editor');
      const safePath = escapeHtml(item.folderPath || 'Pending_Review/');
      const safeId = escapeHtml(item.id || '');
      const safeContentId = escapeHtml(item.contentId || '');
      const safeDriveLink = sanitizeUrl(item.driveWebViewLink, '');
      return `
      <tr style="border-bottom: 1px solid var(--theme-color-border, #edf2f7);">
        <td style="padding: 8px;">
          <div style="font-weight: bold;">${safeTitle}</div>
          <div style="font-size: 0.75rem; color: #718096;">
            ${safeFile} ${safeDriveLink ? `• <a href="${escapeHtml(safeDriveLink)}" target="_blank" rel="noopener noreferrer" style="color:var(--theme-color-primary);">Inspect in Drive ↗</a>` : ''}
          </div>
        </td>
        <td style="padding: 8px;"><code>${safeSlot}</code></td>
        <td style="padding: 8px; font-size: 0.8rem;">${safeEmail}</td>
        <td style="padding: 8px; font-size: 0.78rem; font-family: monospace;">${safePath}</td>
        <td style="padding: 8px; text-align: right; white-space: nowrap;">
          <button class="btn-approve-upload" data-file-id="${safeId}" data-content-id="${safeContentId}" style="padding: 5px 10px; font-size: 0.78rem; font-weight: bold; background: #38a169; color: white; border: none; border-radius: 4px; cursor: pointer; margin-right: 4px;">
            ✅ Approve &amp; Publish
          </button>
          <button class="btn-reject-upload" data-file-id="${safeId}" style="padding: 5px 10px; font-size: 0.78rem; font-weight: bold; background: #e53e3e; color: white; border: none; border-radius: 4px; cursor: pointer;">
            ✖ Reject
          </button>
        </td>
      </tr>
    `;
    }).join('');

    tbody.querySelectorAll('.btn-approve-upload').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const fileId = btn.getAttribute('data-file-id');
        const contentId = btn.getAttribute('data-content-id') || '';
        btn.disabled = true;
        btn.textContent = 'Publishing...';
        try {
          const out = await approvePendingUpload(fileId, contentId);
          toast.success(`Approved & published to ${out.folderPath}${out.r2Mirrored ? ' + R2 CDN' : ''}!`);
          loadPendingApprovalQueue();
          loadAudioQueueLedger();
        } catch (err) {
          toast.error(`Approval failed: ${err.message}`);
          btn.disabled = false;
          btn.textContent = '✅ Approve & Publish';
        }
      });
    });

    tbody.querySelectorAll('.btn-reject-upload').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const fileId = btn.getAttribute('data-file-id');
        const reason = prompt('Optional reason for rejecting this upload:', 'Does not meet publishing standards') || '';
        btn.disabled = true;
        try {
          await rejectPendingUpload(fileId, reason);
          toast.info('Upload rejected and moved to Workspace Drive Trash.');
          loadPendingApprovalQueue();
        } catch (err) {
          toast.error(`Rejection failed: ${err.message}`);
          btn.disabled = false;
        }
      });
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" style="padding: 1rem; text-align: center; color: #e53e3e;">Error loading pending queue: ${err.message}</td></tr>`;
  }
}
