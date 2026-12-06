import { describe, it, expect, beforeEach } from 'vitest';
import { runProtectTests } from '../protect.test.js';
import { runStoreTests } from '../store.test.js';
import { runRouterTests } from '../router.test.js';
import { runWizardsTests } from '../wizards.test.js';
import { runHooksPluginsTests } from '../hooks-plugins.test.js';
import { authManager } from '../../core/auth.js';
import { configManager } from '../../core/config.js';
import { MasterSetupWizard } from '../../pages/admin/components/AdminSetupWizards.js';

describe('Foundation Core — ProtectJS Hardening, Store, Router, Hooks & Setup Wizards', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="a11y-announcer"></div><main id="app" tabindex="-1"></main>';
  });

  it('passes ProtectJS enforcement suite across all core singletons', async () => {
    await expect(runProtectTests()).resolves.toBeUndefined();
  });

  it('passes Global Store immutable state & schema suite', () => {
    expect(() => runStoreTests()).not.toThrow();
  });

  it('passes SPA Router & RBAC matrix suite', async () => {
    await expect(runRouterTests()).resolves.toBeUndefined();
  });

  it('passes Setup Wizards, Sandbox Mode, & Clean-Slate Handoff suite', async () => {
    await expect(runWizardsTests()).resolves.toBeUndefined();
  });

  it('passes Hooks & Plugin Manager suite', async () => {
    await expect(runHooksPluginsTests()).resolves.toBeUndefined();
  });

  it('allows AuthManager.activateDevBypass() on localhost and populates protected session', () => {
    const user = authManager.activateDevBypass({ email: 'localdev@localhost.test' });
    expect(user.isAdmin).toBe(true);
    expect(user.role).toBe('admin');
    expect(authManager.isDevBypassActive()).toBe(true);
    expect(authManager.isAdminAuthenticated()).toBe(true);
    expect(() => authManager.__devBypassActive).toThrow(ReferenceError);
  });

  it('MasterSetupWizard tests live backend connection and renders diagnostic results', async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = async (url, opts) => {
      if (url === '/api/complete-setup') {
        const body = JSON.parse(opts.body);
        expect(body.action).toBe('test_connection');
        expect(body.provider).toBe('ai');
        return new Response(
          JSON.stringify({
            ok: true,
            provider: 'ai',
            source: 'input',
            message: 'Connection verified (validated input credentials).',
            checks: [{ label: 'Gemini API Key', pass: true }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('{}', { status: 200 });
    };

    try {
      const wizard = new MasterSetupWizard();
      document.body.appendChild(wizard);
      wizard.currentMode = 'B';
      wizard.traditionalStep = 3;
      wizard.config.geminiApiKey = 'AIzaSy_valid_test_key_99999';
      wizard.renderTraditionalStep();

      const res = await wizard.testStepConnection('ai');
      expect(res.ok).toBe(true);
      const statusBox = wizard.querySelector('#wizard-conn-status');
      expect(statusBox.textContent).toContain('Connected');
      wizard.remove();
    } finally {
      globalThis.fetch = origFetch;
      await configManager.prepareCleanHandoff();
    }
  });
});
