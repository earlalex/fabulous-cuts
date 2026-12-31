/**
 * shared/foundation-sync/blacksage-secure-email.mjs
 *
 * Black Sage LLC — Zero-Knowledge AES-256-GCM Encrypted Secure Email Dispatch Engine.
 *
 * PERMANENT POLICY:
 *   ALL emails sent as Black Sage LLC (`*@blacksage.one` / `Black Sage`) MUST be
 *   encrypted so zero sensitive content, activation codes, walkthroughs, or client
 *   credentials ever sit in plaintext inside Gmail, SMTP relays, or mail servers.
 *
 * Cryptography:
 *   - Key Derivation: PBKDF2-HMAC-SHA256 (600,000 iterations, random 16-byte salt)
 *   - Cipher:         AES-256-GCM (authenticated encryption, random 12-byte IV)
 *   - Verification:   SHA-256 integrity fingerprint of ciphertext payload
 *   - Decryption:     100% local in recipient's browser via WebCrypto (`crypto.subtle`) —
 *                     zero external network requests, zero third-party servers.
 */

import crypto from 'node:crypto';

export const BLACK_SAGE_ENCRYPTION_VERSION = '1.0.0';
export const PBKDF2_ITERATIONS = 600_000;

export function isBlackSageSender({ fromEmail = '', fromName = '', agencyName = '' } = {}) {
  const hay = `${fromEmail} ${fromName} ${agencyName}`.toLowerCase();
  return /@blacksage\.one\b|black\s*sage/i.test(hay);
}

export function generateSecurePassphrase() {
  const words = [
    'Obsidian', 'Sovereign', 'Summit', 'Atlas', 'Vanguard', 'Canyon',
    'Horizon', 'Quartz', 'Meridian', 'Cipher', 'Beacon', 'Apex',
    'Phoenix', 'Desert', 'Noble', 'Prism', 'Crown', 'Anchor',
    'Sterling', 'Vector', 'Forge', 'Kinetic', 'Zenith', 'Ember',
  ];
  const pick = () => words[crypto.randomInt(0, words.length)];
  const num = crypto.randomInt(1000, 9999);
  return `${pick()}-${pick()}-${pick()}-${num}`;
}

/**
 * Encrypts plaintext HTML (or text) using PBKDF2-SHA256 + AES-256-GCM.
 */
export function encryptPayloadAes256Gcm(plaintext, passphrase) {
  const pwd = String(passphrase || '');
  if (pwd.length < 8) {
    throw new Error('Passphrase must be at least 8 characters for Black Sage AES-256-GCM encryption.');
  }
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(pwd, salt, PBKDF2_ITERATIONS, 32, 'sha256');
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(String(plaintext || ''), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  // WebCrypto AES-GCM expects ciphertext || authTag (last 16 bytes)
  const combined = Buffer.concat([enc, tag]);
  const sha256 = crypto.createHash('sha256').update(combined).digest('hex');

  return {
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    saltB64: salt.toString('base64'),
    ivB64: iv.toString('base64'),
    ciphertextB64: combined.toString('base64'),
    fingerprint: sha256.slice(0, 16).toUpperCase(),
    sha256,
  };
}

/**
 * Node-side decryption helper (for unit tests & automated verification).
 */
export function decryptPayloadAes256Gcm(envelope, passphrase) {
  const salt = Buffer.from(envelope.saltB64, 'base64');
  const iv = Buffer.from(envelope.ivB64, 'base64');
  const combined = Buffer.from(envelope.ciphertextB64, 'base64');
  const iterations = Number(envelope.iterations || PBKDF2_ITERATIONS);
  const ciphertext = combined.subarray(0, combined.length - 16);
  const tag = combined.subarray(combined.length - 16);
  const key = crypto.pbkdf2Sync(String(passphrase || ''), salt, iterations, 32, 'sha256');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates a self-contained, zero-server AES-256-GCM encrypted HTML Secure Dispatch file
 * that decrypts 100% locally inside any modern browser (Chrome, Safari, Edge, Firefox).
 */
export function buildEncryptedSecureDispatchHtml({
  recipientName = 'Valued Client',
  recipientEmail = '',
  subject = 'Black Sage LLC Encrypted Secure Dispatch',
  senderEmail = 'contact@blacksage.one',
  innerHtml = '',
  passphrase = '',
  issuedAt = new Date().toISOString(),
  dispatchId = `BS-SEC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
} = {}) {
  const finalPassphrase = passphrase || generateSecurePassphrase();
  const envelope = encryptPayloadAes256Gcm(innerHtml, finalPassphrase);
  const safeEnvelopeJson = JSON.stringify({
    v: BLACK_SAGE_ENCRYPTION_VERSION,
    dispatchId,
    issuedAt,
    alg: envelope.alg,
    kdf: envelope.kdf,
    iterations: envelope.iterations,
    saltB64: envelope.saltB64,
    ivB64: envelope.ivB64,
    ciphertextB64: envelope.ciphertextB64,
    fingerprint: envelope.fingerprint,
  }).replace(/</g, '\\u003c');

  const viewerHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Black Sage LLC · Encrypted Secure Dispatch (${escapeHtml(dispatchId)})</title>
  <style>
    :root {
      --bg: #07090D;
      --panel: #0F131B;
      --panel-2: #151B26;
      --border: rgba(197, 164, 103, 0.32);
      --gold: #C5A467;
      --gold-hi: #E5CA90;
      --cyan: #2CE6E6;
      --text: #EEF2F7;
      --muted: #93A0B4;
      --ok: #34D399;
      --err: #F87171;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      background: radial-gradient(circle at top right, rgba(197, 164, 103, 0.12), transparent 42%), var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      line-height: 1.6;
      padding: 28px 16px;
    }
    .shell { max-width: 820px; margin: 0 auto; }
    .card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 14px;
      overflow: hidden;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
    }
    .banner {
      background: linear-gradient(120deg, #0B0D12, #18140C);
      border-bottom: 2px solid var(--gold);
      padding: 22px 26px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }
    .kicker { font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--gold); font-weight: 700; }
    .title { margin: 4px 0 0; font-size: 20px; font-weight: 800; color: #fff; }
    .badge {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 5px 11px; border-radius: 999px; font-size: 11px; font-weight: 700;
      background: rgba(197, 164, 103, 0.14); border: 1px solid var(--border); color: var(--gold-hi);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .body { padding: 26px; }
    .meta-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px;
      margin-bottom: 20px; padding: 14px; border-radius: 10px;
      background: var(--panel-2); border: 1px solid rgba(255,255,255,0.08);
      font-size: 12.5px;
    }
    .meta-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); font-family: ui-monospace, monospace; }
    .meta-val { color: #fff; font-weight: 600; margin-top: 2px; word-break: break-word; }
    .unlock-box {
      background: #0A0D13; border: 1px solid var(--border); border-radius: 12px; padding: 20px;
    }
    .unlock-row { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
    input[type="password"], input[type="text"] {
      flex: 1; min-width: 220px; padding: 11px 14px; border-radius: 8px;
      border: 1px solid rgba(197,164,103,0.42); background: #111621; color: #fff;
      font-size: 14px; outline: none;
    }
    input:focus { border-color: var(--gold-hi); box-shadow: 0 0 0 3px rgba(197,164,103,0.16); }
    button {
      padding: 11px 18px; border-radius: 8px; border: 1px solid var(--gold);
      background: linear-gradient(135deg, #D5B576, #A98644); color: #0B0D12;
      font-weight: 800; font-size: 13.5px; cursor: pointer;
    }
    button.secondary {
      background: transparent; color: var(--gold-hi); border-color: var(--border); font-weight: 600;
    }
    button:hover { filter: brightness(1.07); }
    .status { margin-top: 10px; font-size: 13px; min-height: 20px; }
    .status.err { color: var(--err); }
    .status.ok { color: var(--ok); }
    #decrypted-wrap { display: none; }
    .toolbar {
      display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;
      margin-bottom: 18px; padding-bottom: 12px; border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    .copy-btn {
      padding: 6px 12px; font-size: 12px; border-radius: 6px;
      background: rgba(44, 230, 230, 0.14); color: var(--cyan); border: 1px solid rgba(44, 230, 230, 0.4);
      font-weight: 700; cursor: pointer;
    }
    .copy-btn:hover { background: rgba(44, 230, 230, 0.24); }
    .code-box {
      background: #06090F; color: #E2E8F0; border: 1px solid rgba(148,163,184,0.22);
      border-radius: 8px; padding: 10px 12px; font-family: ui-monospace, monospace;
      font-size: 11px; word-break: break-all; margin-top: 6px;
    }
    .sec-h2 {
      font-size: 16px; color: var(--gold-hi); margin: 22px 0 10px;
      border-bottom: 1px solid rgba(197,164,103,0.3); padding-bottom: 6px;
    }
    table.bs-tbl { width: 100%; border-collapse: collapse; font-size: 13px; margin: 10px 0 18px; }
    table.bs-tbl th {
      text-align: left; padding: 9px 10px; background: #141923; color: var(--gold-hi);
      border-bottom: 1px solid var(--border);
    }
    table.bs-tbl td {
      padding: 9px 10px; border-bottom: 1px solid rgba(255,255,255,0.08); color: var(--text);
    }
    table.bs-tbl a { color: var(--cyan); text-decoration: none; }
    table.bs-tbl a:hover { text-decoration: underline; }
    .step-card {
      background: #111622; border: 1px solid rgba(255,255,255,0.08); border-radius: 10px;
      padding: 14px 16px; margin-bottom: 12px;
    }
    .step-card h3 { margin: 0 0 8px; font-size: 14.5px; color: #fff; }
    .chk-row { display: flex; align-items: flex-start; gap: 9px; margin: 6px 0; font-size: 13.5px; cursor: pointer; }
    .chk-row input { margin-top: 4px; accent-color: var(--gold); flex-shrink: 0; }
    .warn-box {
      background: rgba(248, 113, 113, 0.1); border-left: 3px solid #F87171;
      padding: 11px 14px; border-radius: 0 8px 8px 0; font-size: 13px; margin: 10px 0;
    }
    .foot {
      padding: 14px 26px; font-size: 11.5px; color: var(--muted);
      background: #080A0F; border-top: 1px solid rgba(255,255,255,0.06);
    }
  </style>
</head>
<body>
  <div class="shell">
    <div class="card">
      <div class="banner">
        <div>
          <div class="kicker">Black Sage LLC &middot; End-to-End Encrypted Dispatch</div>
          <h1 class="title">${escapeHtml(subject)}</h1>
        </div>
        <div class="badge">&#128274; AES-256-GCM &middot; ${escapeHtml(envelope.fingerprint)}</div>
      </div>

      <div class="body">
        <div class="meta-grid">
          <div><div class="meta-label">Dispatch ID</div><div class="meta-val">${escapeHtml(dispatchId)}</div></div>
          <div><div class="meta-label">From</div><div class="meta-val">Black Sage LLC (${escapeHtml(senderEmail)})</div></div>
          <div><div class="meta-label">Recipient</div><div class="meta-val">${escapeHtml(recipientName)}${recipientEmail ? ` (${escapeHtml(recipientEmail)})` : ''}</div></div>
          <div><div class="meta-label">Encryption</div><div class="meta-val">AES-256-GCM &middot; PBKDF2-SHA256 (600k)</div></div>
        </div>

        <div id="lock-screen" class="unlock-box">
          <div style="font-weight:700;font-size:15px;color:#fff;">&#128272; Enter Your Black Sage Passphrase to Decrypt Locally</div>
          <div style="font-size:13px;color:var(--muted);margin-top:4px;">
            This dispatch is zero-knowledge encrypted. Decryption happens 100% locally inside your browser using WebCrypto &mdash; no server ever sees the unlocked contents.
          </div>
          <form id="unlock-form" class="unlock-row">
            <input id="passphrase-input" type="password" placeholder="Enter passphrase provided by Earl / Black Sage..." autocomplete="off" required />
            <button type="button" id="toggle-vis" class="secondary">Show</button>
            <button type="submit" id="unlock-btn">&#128275; Decrypt Dispatch</button>
          </form>
          <div id="unlock-status" class="status"></div>
        </div>

        <div id="decrypted-wrap">
          <div class="toolbar">
            <span class="badge" style="color:var(--ok);border-color:rgba(52,211,153,0.4);">&#10003; Decrypted Locally &middot; Integrity Verified</span>
            <div style="display:flex;gap:8px;">
              <button type="button" class="secondary" onclick="window.print()">&#128424; Print / Save PDF</button>
              <button type="button" class="secondary" id="relock-btn">&#128274; Re-Lock</button>
            </div>
          </div>
          <div id="decrypted-content"></div>
        </div>
      </div>

      <div class="foot">
        &copy; 2026 Black Sage LLC &middot; Phoenix / Scottsdale, AZ &middot; <code>blacksage.one</code> &middot; Zero-Knowledge Client-Side Decryption (Offline-Ready).
      </div>
    </div>
  </div>

  <script id="bs-encrypted-envelope" type="application/json">${safeEnvelopeJson}</script>
  <script>
    (function () {
      const env = JSON.parse(document.getElementById('bs-encrypted-envelope').textContent);
      const form = document.getElementById('unlock-form');
      const input = document.getElementById('passphrase-input');
      const status = document.getElementById('unlock-status');
      const lockScreen = document.getElementById('lock-screen');
      const decryptedWrap = document.getElementById('decrypted-wrap');
      const decryptedContent = document.getElementById('decrypted-content');
      const toggleVis = document.getElementById('toggle-vis');
      const relockBtn = document.getElementById('relock-btn');

      function b64ToBytes(b64) {
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes;
      }

      toggleVis.addEventListener('click', () => {
        const isPw = input.type === 'password';
        input.type = isPw ? 'text' : 'password';
        toggleVis.textContent = isPw ? 'Hide' : 'Show';
      });

      relockBtn.addEventListener('click', () => {
        decryptedContent.innerHTML = '';
        decryptedWrap.style.display = 'none';
        lockScreen.style.display = 'block';
        input.value = '';
        status.textContent = 'Dispatch locked.';
        status.className = 'status';
      });

      function wireCopyButtons() {
        decryptedContent.querySelectorAll('[data-copy-target]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const target = document.getElementById(btn.getAttribute('data-copy-target'));
            const text = target ? target.textContent.trim() : '';
            if (!text) return;
            try {
              await navigator.clipboard.writeText(text);
              const prev = btn.textContent;
              btn.textContent = '✓ Copied!';
              setTimeout(() => { btn.textContent = prev; }, 1800);
            } catch {
              const ta = document.createElement('textarea');
              ta.value = text;
              document.body.appendChild(ta);
              ta.select();
              document.execCommand('copy');
              ta.remove();
              btn.textContent = '✓ Copied!';
            }
          });
        });
      }

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pwd = input.value.trim();
        if (!pwd) return;
        status.textContent = 'Deriving 256-bit key (600,000 PBKDF2-SHA256 rounds)...';
        status.className = 'status';
        try {
          const enc = new TextEncoder();
          const keyMat = await crypto.subtle.importKey('raw', enc.encode(pwd), 'PBKDF2', false, ['deriveKey']);
          const aesKey = await crypto.subtle.deriveKey(
            { name: 'PBKDF2', salt: b64ToBytes(env.saltB64), iterations: env.iterations, hash: 'SHA-256' },
            keyMat,
            { name: 'AES-GCM', length: 256 },
            false,
            ['decrypt']
          );
          const plainBuf = await crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: b64ToBytes(env.ivB64) },
            aesKey,
            b64ToBytes(env.ciphertextB64)
          );
          const html = new TextDecoder().decode(plainBuf);
          decryptedContent.innerHTML = html;
          wireCopyButtons();
          lockScreen.style.display = 'none';
          decryptedWrap.style.display = 'block';
        } catch {
          status.textContent = 'Incorrect passphrase or tampered payload. Please check the passphrase and try again.';
          status.className = 'status err';
        }
      });
    })();
  </script>
</body>
</html>`;

  return {
    dispatchId,
    passphrase: finalPassphrase,
    envelope,
    viewerHtml,
  };
}

/**
 * Generates the zero-plaintext Black Sage LLC cover email HTML (safe to transmit over SMTP/Gmail)
 * instructing the recipient to open the attached AES-256-GCM Encrypted Secure Dispatch.
 */
export function buildBlackSageEncryptedCoverEmailHtml({
  recipientName = 'Client',
  subject = 'Encrypted Secure Dispatch',
  dispatchId = 'BS-SEC',
  fingerprint = '',
  attachmentName = 'BlackSage_Secure_Dispatch.html',
  summaryNotice = 'Your confidential project update, next steps, and activation codes are protected inside the attached AES-256-GCM encrypted file.',
  passphraseDeliveryHint = 'Your decryption passphrase is provided separately via direct message, phone, or in person.',
} = {}) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:0;background:#080A0F;color:#E8E4DC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;line-height:1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#080A0F;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="640" cellspacing="0" cellpadding="0" border="0" style="max-width:640px;width:100%;background:#0F1219;border:1px solid #2A251B;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background:#0B0D12;padding:24px 28px;border-bottom:3px solid #C5A467;">
              <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#C5A467;font-weight:700;">Black Sage LLC &middot; Encrypted Secure Email</div>
              <h1 style="margin:6px 0 0;font-size:19px;color:#FFFFFF;font-weight:800;">&#128274; ${escapeHtml(subject)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px;font-size:14px;color:#DCD8CE;">
              <p style="margin-top:0;">Hi ${escapeHtml(recipientName)},</p>
              <p>${escapeHtml(summaryNotice)}</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#141821;border:1px solid #2F2A1E;border-left:3px solid #C5A467;border-radius:8px;margin:18px 0;">
                <tr>
                  <td style="padding:14px 18px;font-size:13px;color:#E5E1D8;">
                    <div style="color:#E5CA90;font-weight:700;margin-bottom:6px;">How to Open Your Encrypted Dispatch (Zero Plaintext in Email)</div>
                    <ol style="margin:0;padding-left:18px;line-height:1.7;">
                      <li>Download and double-click the attached file: <strong style="color:#FFFFFF;">${escapeHtml(attachmentName)}</strong> (opens locally in Chrome, Safari, or Edge).</li>
                      <li>Enter your one-time Black Sage passphrase. <em>${escapeHtml(passphraseDeliveryHint)}</em></li>
                      <li>Your browser decrypts the document locally using <strong>AES-256-GCM / PBKDF2-SHA256</strong> with 1-click copy buttons for all activation codes.</li>
                    </ol>
                    <div style="margin-top:10px;font-family:monospace;font-size:11px;color:#9A958B;">
                      Dispatch ID: ${escapeHtml(dispatchId)} &middot; SHA-256 Fingerprint: ${escapeHtml(fingerprint)}
                    </div>
                  </td>
                </tr>
              </table>

              <p style="margin:18px 0 12px;">Best regards,</p>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;max-width:520px;">
                <tr>
                  <td valign="middle" style="padding:0 16px 0 0;">
                    <a href="https://blacksage.one/" target="_blank" style="text-decoration:none;">
                      <img src="https://blacksage.one/assets/images/black-sage-sig-badge.png?v=2" alt="Black Sage LLC" width="76" height="76" style="display:block;width:76px;height:76px;border:0;border-radius:6px;" />
                    </a>
                  </td>
                  <td valign="middle" style="border-left:2px solid #C5A467;padding:2px 0 2px 16px;">
                    <div style="font-size:15px;font-weight:700;color:#FFFFFF;line-height:1.3;">Earl &ldquo;EarlAlex&rdquo; Alexander</div>
                    <div style="font-size:12.5px;font-weight:600;color:#C5A467;line-height:1.4;margin-top:2px;">Founder &amp; Principal &middot; Black Sage LLC</div>
                    <div style="font-size:11.5px;color:#9A958B;line-height:1.5;margin-top:4px;">Commercial &amp; Enterprise B2B Consulting &middot; 5-D Marketing &middot; Executive Concierge</div>
                    <div style="font-size:12px;color:#C5A467;line-height:1.6;margin-top:5px;">
                      <a href="https://blacksage.one/" target="_blank" style="color:#E5CA90;font-weight:600;text-decoration:none;">blacksage.one</a>
                      &nbsp;&middot;&nbsp;
                      <a href="mailto:contact@blacksage.one" style="color:#DCD8CE;text-decoration:none;">contact@blacksage.one</a>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:14px 28px;background:#07080B;border-top:1px solid #1E1C17;font-size:11px;color:#7B766C;">
              &copy; 2026 Black Sage LLC &middot; All Black Sage LLC outbound client communications are encrypted end-to-end by default. Zero passwords or private keys are ever sent in plaintext.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
