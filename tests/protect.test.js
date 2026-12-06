// tests/protect.test.js — ProtectJS Runtime Enforcement & Core Singleton Hardening Tests
import { __Protect__ } from '../core/protect.js';
import { Store, store } from '../core/store.js';
import { Router } from '../router/router.js';
import { AuthManager, authManager } from '../core/auth.js';
import { ConfigManager, configManager } from '../core/config.js';
import { HookManager, hookSystem, doAction, applyFilters } from '../core/hooks.js';
import { PluginManager, pluginManager } from '../core/plugins.js';
import { Validator, validator } from '../core/validator.js';
import { ContentDB, contentDB } from '../core/db.js';

export async function runProtectTests() {
  console.group('  Running ProtectJS Core Singleton Enforcement Tests...');
  let totalTests = 0;
  let passedTests = 0;

  async function assertTest(testName, testFn) {
    totalTests++;
    try {
      await testFn();
      console.log(`%c    PASS: ${testName}`, 'color: #38a169; font-weight: bold;');
      passedTests++;
    } catch (err) {
      console.error(`    FAIL: ${testName}\n     Reason: ${err.message}`);
    }
  }

  function expectThrows(fn, expectedErrorName, label) {
    let threw = false;
    try {
      fn();
    } catch (err) {
      threw = true;
      if (expectedErrorName && err.name !== expectedErrorName) {
        throw new Error(`${label}: expected ${expectedErrorName}, got ${err.name} (${err.message})`);
      }
    }
    if (!threw) {
      throw new Error(`${label}: expected function to throw ${expectedErrorName || 'an error'}, but it succeeded.`);
    }
  }

  await assertTest('ProtectJS is registered on globalThis.__Protect__', () => {
    if (globalThis.__Protect__ !== __Protect__) {
      throw new Error('globalThis.__Protect__ is not attached or mismatched.');
    }
  });

  await assertTest('Store: blocks extends, blocks __state read/write, hides __ keys, enforces dispatch/subscribe contracts', () => {
    class RogueStore extends Store {}
    expectThrows(() => new RogueStore(), 'TypeError', 'extends Store');
    expectThrows(() => Store(), 'TypeError', 'Store without new');
    expectThrows(() => store.__state, 'ReferenceError', 'read store.__state');
    expectThrows(() => { store.__state = {}; }, 'ReferenceError', 'write store.__state');
    expectThrows(() => Object.setPrototypeOf(store, {}), 'TypeError', 'setPrototypeOf(store)');
    expectThrows(() => store.dispatch(12345), 'TypeError', 'store.dispatch non-string');
    expectThrows(() => store.subscribe('not-a-fn'), 'TypeError', 'store.subscribe non-function');

    const exposedKeys = Reflect.ownKeys(store).filter((k) => typeof k === 'string' && k.startsWith('__'));
    if (exposedKeys.length > 0) {
      throw new Error(`Protected keys leaked on Store: ${exposedKeys.join(', ')}`);
    }
  });

  await assertTest('Router: blocks extends, blocks __routesManifest tampering, enforces navigateTo string contract', () => {
    class RogueRouter extends Router {}
    expectThrows(() => new RogueRouter({}, true), 'TypeError', 'extends Router');

    const testRouter = new Router({ '/home': { title: 'Home', viewPath: './pages/home/home.html' } }, true);
    expectThrows(() => testRouter.__routesManifest, 'ReferenceError', 'read router.__routesManifest');
    expectThrows(() => { testRouter.__routesManifest = {}; }, 'ReferenceError', 'write router.__routesManifest');
    expectThrows(() => testRouter.navigateTo(999), 'TypeError', 'router.navigateTo non-string');
    expectThrows(() => Object.setPrototypeOf(testRouter, {}), 'TypeError', 'setPrototypeOf(router)');
  });

  await assertTest('AuthManager: blocks extends, encapsulates __user/__devBypassActive, enforces sendMagicLink contract', () => {
    class RogueAuth extends AuthManager {}
    expectThrows(() => new RogueAuth(), 'TypeError', 'extends AuthManager');
    expectThrows(() => authManager.__user, 'ReferenceError', 'read authManager.__user');
    expectThrows(() => { authManager.__user = { isAdmin: true }; }, 'ReferenceError', 'write authManager.__user');
    expectThrows(() => { authManager.__devBypassActive = true; }, 'ReferenceError', 'write authManager.__devBypassActive');
    expectThrows(() => authManager.sendMagicLink(12345), 'TypeError', 'authManager.sendMagicLink non-string');
  });

  await assertTest('ContentDB: blocks extends, encapsulates __dbState, enforces registerOrMergeUser contract', async () => {
    class RogueDB extends ContentDB {}
    expectThrows(() => new RogueDB(), 'TypeError', 'extends ContentDB');
    expectThrows(() => contentDB.__dbState, 'ReferenceError', 'read contentDB.__dbState');
    expectThrows(() => { contentDB.__dbState = {}; }, 'ReferenceError', 'write contentDB.__dbState');
    expectThrows(() => contentDB.registerOrMergeUser('not-an-object'), 'TypeError', 'registerOrMergeUser non-object');
    expectThrows(() => contentDB.registerOrMergeUser({}), 'TypeError', 'registerOrMergeUser missing email');
  });

  await assertTest('ConfigManager, HookManager, PluginManager & Validator: all locked and contract-enforced', async () => {
    class RogueConfig extends ConfigManager {}
    class RogueHooks extends HookManager {}
    class RoguePlugins extends PluginManager {}
    class RogueValidator extends Validator {}

    expectThrows(() => new RogueConfig(), 'TypeError', 'extends ConfigManager');
    expectThrows(() => new RogueHooks(), 'TypeError', 'extends HookManager');
    expectThrows(() => new RoguePlugins(), 'TypeError', 'extends PluginManager');
    expectThrows(() => new RogueValidator(), 'TypeError', 'extends Validator');

    expectThrows(() => configManager.__activeConfig, 'ReferenceError', 'read configManager.__activeConfig');
    expectThrows(() => hookSystem.__actions, 'ReferenceError', 'read hookSystem.__actions');
    expectThrows(() => pluginManager.__plugins, 'ReferenceError', 'read pluginManager.__plugins');
    expectThrows(() => validator.__strictMode, 'ReferenceError', 'read validator.__strictMode');

    expectThrows(() => doAction(42), 'TypeError', 'doAction non-string hookName');
    expectThrows(() => applyFilters(42, 'val'), 'TypeError', 'applyFilters non-string hookName');
    expectThrows(() => pluginManager.togglePlugin(123, true), 'TypeError', 'togglePlugin non-string id');
  });

  const passedAll = totalTests === passedTests;
  console.log(
    `%c\n  ProtectJS Enforcement Summary: ${passedTests}/${totalTests} Tests Passed ${passedAll ? '✅' : '❌'}`,
    `font-size: 14px; font-weight: bold; color: ${passedAll ? '#38a169' : '#e53e3e'};`
  );
  console.groupEnd();

  if (!passedAll) {
    throw new Error('One or more ProtectJS enforcement tests failed.');
  }
}
