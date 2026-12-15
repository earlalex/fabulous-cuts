// pages/admin/admin-plugins.js
import { pluginManager } from '../../core/plugins.js';
import { applyFilters } from '../../core/hooks.js';
import { toast } from '../../utils/toast.js';

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

export function initPluginsTab() {
  const container = document.getElementById('plugins-list-tbody');
  if (!container) return;

  pluginManager.initializeActivePlugins();

  // Mount Plugin Diagnostics & Custom Plugin Registration panel once inside #tab-plugins
  const tabPlugins = document.getElementById('tab-plugins');
  if (tabPlugins && !document.getElementById('plugin-tools-card')) {
    const toolsCard = document.createElement('div');
    toolsCard.id = 'plugin-tools-card';
    toolsCard.style.cssText = 'margin-top: 1.5rem; padding: 1.25rem; background: var(--theme-color-surface, #ffffff); border: 1px solid var(--theme-color-border, #e2e8f0); border-radius: var(--theme-layout-border-radius, 8px);';
    toolsCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:1rem;">
        <div>
          <h3 style="margin:0; font-size:1.05rem; color:var(--theme-color-primary, #2b6cb0);">Plugin Pipeline Diagnostics &amp; Custom Registration</h3>
          <p style="margin:4px 0 0 0; font-size:0.82rem; color:var(--theme-color-text-secondary, #718096);">Test live hook execution or register a declarative custom hook plugin (zero reload required).</p>
        </div>
        <button type="button" id="btn-test-plugin-hooks" class="btn-primary" style="padding:8px 14px; font-size:0.82rem; font-weight:bold;">
          🧪 Test Active Plugin Hooks
        </button>
      </div>
      <div id="plugin-diagnostics-output" style="display:none; margin-bottom:1rem; padding:0.75rem; border-radius:6px; font-size:0.82rem; background:#f0fff4; border:1px solid #9ae6b4; color:#22543d;"></div>
      <form id="register-custom-plugin-form" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:0.75rem; align-items:end; border-top:1px solid var(--theme-color-border, #e2e8f0); padding-top:1rem;">
        <div>
          <label for="new-plugin-id" style="display:block; font-size:0.78rem; font-weight:bold; margin-bottom:4px;">Plugin ID</label>
          <input type="text" id="new-plugin-id" placeholder="my-hook-plugin" required style="width:100%; padding:7px; border:1px solid var(--theme-color-border,#cbd5e0); border-radius:4px; box-sizing:border-box;" />
        </div>
        <div>
          <label for="new-plugin-name" style="display:block; font-size:0.78rem; font-weight:bold; margin-bottom:4px;">Display Name</label>
          <input type="text" id="new-plugin-name" placeholder="Lead Audit Logger" required style="width:100%; padding:7px; border:1px solid var(--theme-color-border,#cbd5e0); border-radius:4px; box-sizing:border-box;" />
        </div>
        <div>
          <label for="new-plugin-hook" style="display:block; font-size:0.78rem; font-weight:bold; margin-bottom:4px;">Target Hook</label>
          <select id="new-plugin-hook" style="width:100%; padding:7px; border:1px solid var(--theme-color-border,#cbd5e0); border-radius:4px; box-sizing:border-box;">
            <option value="router_after_route">router_after_route</option>
            <option value="foundation_init">foundation_init</option>
            <option value="user_login">user_login</option>
          </select>
        </div>
        <div>
          <label for="new-plugin-desc" style="display:block; font-size:0.78rem; font-weight:bold; margin-bottom:4px;">Description</label>
          <input type="text" id="new-plugin-desc" placeholder="Logs route or login events" style="width:100%; padding:7px; border:1px solid var(--theme-color-border,#cbd5e0); border-radius:4px; box-sizing:border-box;" />
        </div>
        <div>
          <button type="submit" class="btn-primary" style="width:100%; padding:8px 14px; font-weight:bold;">+ Register Plugin</button>
        </div>
      </form>
    `;
    tabPlugins.appendChild(toolsCard);

    toolsCard.querySelector('#btn-test-plugin-hooks').addEventListener('click', () => {
      const responding = applyFilters('plugin_diagnostics_ping', []);
      const out = toolsCard.querySelector('#plugin-diagnostics-output');
      out.style.display = 'block';
      out.innerHTML = `<strong>✅ Live Hook Pipeline Verified:</strong> ${responding.length} active plugin(s) responded to <code>plugin_diagnostics_ping</code>: <code>${escapeHtml(responding.join(', ') || 'None active')}</code>`;
      toast.success(`Hook pipeline active: ${responding.length} plugin(s) responded.`);
    });

    toolsCard.querySelector('#register-custom-plugin-form').addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        pluginManager.registerPlugin({
          id: toolsCard.querySelector('#new-plugin-id').value.trim(),
          name: toolsCard.querySelector('#new-plugin-name').value.trim(),
          hookName: toolsCard.querySelector('#new-plugin-hook').value,
          description: toolsCard.querySelector('#new-plugin-desc').value.trim() || 'Custom Foundation hook plugin',
          version: '1.0.0',
          enabled: true
        });
        toast.success('Custom plugin registered and activated live!');
        e.target.reset();
        renderPlugins();
      } catch (err) {
        toast.error(err.message);
      }
    });
  }

  function renderPlugins() {
    const list = pluginManager.getPlugins();
    if (list.length === 0) {
      container.innerHTML = `
        <tr>
          <td colspan="4" style="text-align: center; color: var(--theme-color-text-secondary, #a0aec0); padding: 1rem;">No plugins registered.</td>
        </tr>
      `;
      return;
    }

    container.innerHTML = list.map(p => `
      <tr style="border-bottom: 1px solid var(--theme-color-border, #e2e8f0);">
        <td style="padding: 12px; font-weight: bold; color: var(--theme-color-text-primary, #2d3748);">
          ${escapeHtml(p.name)}
          <span style="margin-left:6px; font-size:0.68rem; padding:2px 6px; border-radius:10px; background:${p.enabled ? '#c6f6d5' : '#fed7d7'}; color:${p.enabled ? '#22543d' : '#9b2c2c'};">${p.enabled ? 'ACTIVE' : 'PAUSED'}</span>
        </td>
        <td style="padding: 12px; font-size: 0.85rem; color: var(--theme-color-text-secondary, #718096);">${escapeHtml(p.description)}</td>
        <td style="padding: 12px; font-size: 0.85rem; font-family: monospace;">v${escapeHtml(p.version)}</td>
        <td style="padding: 12px; text-align: right; white-space: nowrap;">
          <button class="btn-toggle-plugin" data-id="${escapeHtml(p.id)}" data-enabled="${p.enabled}" style="padding: 6px 12px; border: none; border-radius: 4px; font-size: 0.75rem; font-weight: bold; cursor: pointer; color: white; background-color: ${p.enabled ? '#e53e3e' : '#38a169'};">
            ${p.enabled ? 'Pause' : 'Activate'}
          </button>
          ${!p.builtIn ? `<button class="btn-remove-plugin" data-id="${escapeHtml(p.id)}" style="margin-left:6px; padding: 6px 10px; border: 1px solid #cbd5e0; border-radius: 4px; font-size: 0.75rem; font-weight: bold; cursor: pointer; background: transparent; color: #e53e3e;">Remove</button>` : ''}
        </td>
      </tr>
    `).join('');

    container.querySelectorAll('.btn-toggle-plugin').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const currentEnabled = btn.dataset.enabled === 'true';
        const nextEnabled = !currentEnabled;

        pluginManager.togglePlugin(id, nextEnabled);
        toast.success(`Plugin "${id}" ${nextEnabled ? 'activated' : 'paused'} live!`);
        renderPlugins();
      });
    });

    container.querySelectorAll('.btn-remove-plugin').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        pluginManager.unregisterPlugin(id);
        toast.info(`Custom plugin "${id}" removed.`);
        renderPlugins();
      });
    });
  }

  renderPlugins();
}
