// tests/protect.test.js — ProtectJS v3 Runtime Enforcement & Core Singleton Hardening Tests
import {
  __Protect__,
  VERSION,
  configureProtect,
  getProtectConfig,
  toPlain,
} from '../core/protect.js';
import { Store, store, createSignal, createComputed, createReactiveStore } from '../core/store.js';
import { Router } from '../router/router.js';
import { AuthManager, authManager } from '../core/auth.js';
import { ConfigManager, configManager } from '../core/config.js';
import { HookManager, hookSystem, doAction, applyFilters } from '../core/hooks.js';
import { PluginManager, pluginManager } from '../core/plugins.js';
import {
  Validator,
  validator,
  compileSchema,
  validateBoundary,
  createBoundary,
  literal,
  oneOf,
  arrayOf,
  discriminatedUnion,
  email,
  range,
} from '../core/validator.js';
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

  await assertTest('ProtectJS v3.1.0 is registered on globalThis.__Protect__', () => {
    if (VERSION !== '3.1.0') {
      throw new Error(`Expected ProtectJS VERSION "3.1.0", got "${VERSION}".`);
    }
    if (globalThis.__Protect__ !== __Protect__) {
      throw new Error('globalThis.__Protect__ is not attached or mismatched.');
    }
    const cfg = getProtectConfig();
    if (cfg.mode !== 'strict' || cfg.onViolation !== 'throw') {
      throw new Error(`Unexpected default ProtectJS config: ${JSON.stringify(cfg)}`);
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

  await assertTest('ProtectJS v3: Store.select(), createSignal & createReactiveStore zero-proxy reactivity', () => {
    const themeSignal = store.select('theme');
    const seen = [];
    themeSignal.subscribe((val) => seen.push(val));

    const prevTheme = store.state.theme;
    store.dispatch('SET_HIGH_CONTRAST', !store.state.highContrast);
    if (seen.length !== 0) {
      throw new Error('store.select("theme") fired on unrelated state change.');
    }
    store.dispatch('TOGGLE_THEME');
    if (seen.length !== 1 || themeSignal.value === prevTheme) {
      throw new Error('store.select("theme") did not react to theme change.');
    }
    themeSignal.dispose();
    store.dispatch('TOGGLE_THEME'); // restore
    if (seen.length !== 1) {
      throw new Error('Disposed store.select() signal still fired.');
    }

    const count = createSignal(0, 'number');
    const doubled = createComputed([count], () => count.get() * 2, 'number');
    let updates = 0;
    const unsub = count.subscribe(() => updates++);
    count.set(1);
    count.set(1); // Object.is no-op
    if (count.get() !== 1 || doubled.get() !== 2 || updates !== 1) {
      throw new Error('createSignal / createComputed failed typed update or deduplication.');
    }
    unsub();
    doubled.dispose();

    const rStore = createReactiveStore({ count: 0, __secret: 'hidden' }, { count: 'number' });
    let batchedCalls = 0;
    rStore.subscribe('count', () => batchedCalls++);
    rStore.batch(() => {
      rStore.set('count', 1);
      rStore.set('count', 2);
    });
    if (batchedCalls !== 1 || rStore.get('count') !== 2) {
      throw new Error('createReactiveStore batching failed.');
    }
    const snap = structuredClone(rStore.snapshot());
    if ('__secret' in snap || snap.count !== 2) {
      throw new Error('createReactiveStore snapshot leaked protected key or failed structuredClone.');
    }
  });

  await assertTest('ProtectJS v3.1: Compiled boundary validation, combinators & non-throwing edge contracts', () => {
    const schemaDef = {
      email: email(),
      role: oneOf(['admin', 'member']),
      age: range(18, 120),
      items: arrayOf({ sku: 'string', qty: 'number' }),
      event: discriminatedUnion('kind', {
        click: { kind: literal('click'), x: 'number' },
        key: { kind: literal('key'), code: 'string' },
      }),
    };
    const checkUser = compileSchema(schemaDef, 'UserBoundary');
    const ok = checkUser({
      email: 'dev@foundation.local',
      role: 'admin',
      age: 30,
      items: [{ sku: 'A1', qty: 2 }],
      event: { kind: 'click', x: 10 },
    });
    if (!ok.ok || ok.data.email !== 'dev@foundation.local') {
      throw new Error('compileSchema rejected valid combinator payload.');
    }
    const bad = validateBoundary(schemaDef, {
      email: 'not-email',
      role: 'guest',
      age: 10,
      items: [{ sku: 123, qty: 2 }],
      event: { kind: 'hover' },
    }, 'UserBoundary');
    if (bad.ok || !bad.error || !Array.isArray(bad.issues) || bad.issues.length < 4) {
      throw new Error('validateBoundary did not return structured failures for invalid combinator payload.');
    }

    const safeHandler = createBoundary(
      { email: 'string' },
      (input) => `ok:${input.email}`,
      { onViolation: 'silent', fallback: 'invalid' }
    );
    const res = safeHandler({ email: 'a@b.co' });
    if (res !== 'ok:a@b.co') {
      throw new Error('createBoundary failed on valid payload.');
    }
    const fail = safeHandler({ email: null });
    if (fail !== 'invalid') {
      throw new Error('createBoundary did not return fail-safe fallback on invalid payload.');
    }
  });

  await assertTest('ProtectJS v3: fast Zero-Proxy mode, boundary mode, fail-safe onViolation & toPlain()', () => {
    const FastModel = __Protect__(false, class FastModel {
      constructor(name) {
        this.name = name;
        this.__token = 'secret-xyz';
        this.__Interface__ = {
          rename: { __boundary: true, __params: ['string'], __return: 'string', __fallback: () => 'fallback' },
          internalCalc: { __params: ['number'], __return: 'number' },
        };
      }
      rename(next) { this.name = next; return next; }
      internalCalc(n) { return n * 2; }
    }, { mode: 'fast' });

    const fm = new FastModel('alpha');
    expectThrows(() => fm.__token, 'ReferenceError', 'fast mode real __token guard');
    expectThrows(() => { fm.__token = 'hacked'; }, 'ReferenceError', 'fast mode real __token overwrite guard');
    if (Object.keys(fm).includes('__token')) {
      throw new Error('fast mode leaked __token into enumerable keys.');
    }
    if (!Object.isSealed(fm)) {
      throw new Error('fast mode locked instance should be Object.sealed.');
    }
    expectThrows(() => fm.rename(123), 'TypeError', 'fast mode contract enforcement');
    const plain = structuredClone(toPlain(fm));
    if (plain.name !== 'alpha' || '__token' in plain) {
      throw new Error('toPlain() leaked __token or failed structuredClone.');
    }
    const serialized = JSON.parse(JSON.stringify(fm));
    if (serialized.name !== 'alpha' || '__token' in serialized) {
      throw new Error('toJSON() leaked __token.');
    }

    // Boundary mode + fail-safe onViolation
    const violations = [];
    const BoundaryModel = __Protect__(false, class BoundaryModel {
      constructor() {
        this.__Interface__ = {
          edge: { __boundary: true, __params: ['string'], __return: 'string', __fallback: () => 'safe' },
          internal: { __params: ['number'], __return: 'number' },
        };
      }
      edge(v) { return v; }
      internal(v) { return v; }
    }, {
      mode: 'boundary',
      onViolation: (err, ctx) => {
        violations.push(ctx);
        return 'safe';
      },
    });

    const bm = new BoundaryModel();
    if (bm.internal('unchecked-in-boundary-mode') !== 'unchecked-in-boundary-mode') {
      throw new Error('boundary mode unexpectedly checked non-boundary internal method.');
    }
    const safeOut = bm.edge(999);
    if (safeOut !== 'safe' || violations.length !== 1) {
      throw new Error('boundary mode fail-safe onViolation fallback failed.');
    }

    // Verify configureProtect restores cleanly
    configureProtect({ mode: 'strict', onViolation: 'throw' });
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
