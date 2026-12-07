// core/store.js
import { __Protect__, createSignal, createComputed, createReactiveStore, toPlain } from './protect.js';
import { Type, validateSchema } from './validator.js';
import { errorHandler } from './error-handler.js';

export { createSignal, createComputed, createReactiveStore, toPlain };

/**
 * Deep freeze an object to make it immutable.
 * Skips already-frozen subtrees and uses indexed loops to eliminate closure allocations.
 */
function DeepFreeze(obj) {
  if (obj === null || typeof obj !== 'object' || Object.isFrozen(obj)) return obj;
  Object.freeze(obj);
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    const prop = obj[keys[i]];
    if (prop !== null && (typeof prop === 'object' || typeof prop === 'function')) {
      DeepFreeze(prop);
    }
  }
  return obj;
}

/**
 * ProtectJS-hardened Store managing immutable reactive application state.
 * Internal state (`__state`), actions (`__actions`), listeners (`__listeners`),
 * and schemas (`__schemas`) are strictly encapsulated against external reads/writes.
 */
export const Store = __Protect__(false, class Store {
  constructor(initialState = {}, schemas = {}) {
    this.__schemas = schemas;
    this.__actions = new Map();
    this.__listeners = new Set();

    if (Object.keys(schemas).length > 0) {
      validateSchema(schemas, initialState, 'store.initialState');
    }
    this.__state = DeepFreeze(initialState);

    this.__Interface__ = {
      state: 'object',
      registerAction: {
        __boundary: true,
        __params: ['string', 'function'],
        __return: 'undefined',
      },
      dispatch: {
        __boundary: true,
        __params: ['string', 'any?'],
        __before: (actionName) => {
          if (!actionName.trim()) {
            throw new TypeError('[Store]: actionName must be a non-empty string.');
          }
        },
        __return: 'undefined',
        __after: (_result, actionName) => {
          if (this.__state?.devMode && typeof console !== 'undefined') {
            console.log(
              `%c[Store Dispatch]: %c${actionName}`,
              'color: #805ad5; font-weight: bold;',
              'color: #2b6cb0; font-weight: 600;'
            );
          }
        },
      },
      subscribe: {
        __boundary: true,
        __params: ['function'],
        __return: 'function',
      },
      select: {
        __boundary: true,
        __params: ['string|function'],
        __return: 'object',
      },
    };
  }

  get state() {
    return this.__state;
  }

  registerAction(actionName, actionFn) {
    if (this.__actions.has(actionName)) {
      console.warn(`[Store]: Overwriting action "${actionName}"`);
    }
    this.__actions.set(actionName, actionFn);
  }

  dispatch(actionName, payload) {
    const action = this.__actions.get(actionName);
    if (!action) {
      errorHandler.handleError(new Error(`[Store]: Unknown action "${actionName}"`));
      return;
    }
    try {
      const proposedState = action(this.__state, payload);
      if (Object.keys(this.__schemas).length > 0) {
        validateSchema(this.__schemas, proposedState, 'store.state');
      }
      this.__state = DeepFreeze(proposedState);
      this.__notify();
    } catch (err) {
      errorHandler.handleError(err);
    }
  }

  subscribe(listener) {
    this.__listeners.add(listener);
    return () => {
      this.__listeners.delete(listener);
    };
  }

  /**
   * Creates a ProtectJS v3 Zero-Proxy fine-grained signal synced to a state key or selector.
   * Only notifies signal subscribers when the selected slice actually changes (Object.is).
   * Call `sig.dispose()` to detach from the global Store.
   */
  select(keyOrSelector) {
    const pick = typeof keyOrSelector === 'function'
      ? keyOrSelector
      : (state) => state?.[keyOrSelector];
    const sig = createSignal(pick(this.__state));
    const unsubs = [];
    const listener = (nextState) => {
      sig.set(pick(nextState));
    };
    this.__listeners.add(listener);
    return {
      get value() { return sig.get(); },
      get: () => sig.get(),
      subscribe: (fn) => {
        const unsub = sig.subscribe(fn);
        unsubs.push(unsub);
        return unsub;
      },
      peek: () => sig.peek(),
      dispose: () => {
        this.__listeners.delete(listener);
        while (unsubs.length > 0) unsubs.pop()();
      },
    };
  }

  __notify() {
    this.__listeners.forEach((listener) => {
      try {
        listener(this.__state);
      } catch (err) {
        errorHandler.handleError(err);
      }
    });
  }
});

const UserSchema = {
  uid: Type.string,
  email: Type.string,
  displayName: Type.optional(Type.string),
  photoURL: Type.optional(Type.string),
  isAdmin: Type.boolean,
  role: Type.optional(Type.string),
  paymentStatus: Type.optional(Type.string),
  affiliateCode: Type.optional(Type.string),
  referredBy: Type.optional(Type.string)
};

const ChatLogSchema = {
  id: Type.string,
  timestamp: Type.string,
  sender: Type.string,
  message: Type.string,
  type: Type.string
};

const stateSchemas = {
  user: Type.optional((val) => {
    if (val === null || val === undefined) return true;
    validateSchema(UserSchema, val, 'store.state.user');
    return true;
  }),
  theme: Type.string,
  activeBrandGuide: Type.optional(Type.object),
  devMode: Type.boolean,
  highContrast: Type.optional(Type.boolean),
  contentFeed: Type.optional(Type.array()),
  history: Type.optional(Type.array()),
  chatLogs: Type.optional(Type.array((val) => {
    validateSchema(ChatLogSchema, val, 'store.state.chatLogs.item');
    return true;
  })),
  simulatedUserTier: Type.optional(Type.string),
  cart: Type.optional(Type.object)
};

const safeGetStorage = (key) => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
};

const initialDevMode = safeGetStorage('foundation_dev_mode') === 'true';
const initialHighContrast = safeGetStorage('foundation_high_contrast') === 'true';

export const store = new Store({
  user: null,
  theme: 'dark',
  activeBrandGuide: null,
  devMode: initialDevMode,
  highContrast: initialHighContrast,
  contentFeed: [],
  history: [],
  chatLogs: [],
  simulatedUserTier: null,
  cart: { eventId: null, items: [] }
}, stateSchemas);

// --- REGISTER STORE ACTIONS ---
store.registerAction('SET_HIGH_CONTRAST', (state, enabled) => ({ ...state, highContrast: !!enabled }));
store.registerAction('SET_USER', (state, userPayload) => ({ ...state, user: userPayload }));
store.registerAction('SET_CART', (state, cartPayload) => ({ ...state, cart: cartPayload || { eventId: null, items: [] } }));
store.registerAction('LOGOUT', (state) => ({ ...state, user: null, simulatedUserTier: null }));
store.registerAction('TOGGLE_THEME', (state) => ({
  ...state,
  theme: state.theme === 'dark' ? 'light' : 'dark'
}));
store.registerAction('APPLY_THEME_JSON', (state, brandGuide) => ({
  ...state,
  activeBrandGuide: brandGuide
}));
store.registerAction('SET_DEV_MODE', (state, enabled) => {
  const isEnabled = Boolean(enabled);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('foundation_dev_mode', isEnabled ? 'true' : 'false');
    }
  } catch { /* ignore */ }
  return { ...state, devMode: isEnabled };
});
store.registerAction('SET_CONTENT_FEED', (state, items) => ({
  ...state,
  contentFeed: Array.isArray(items) ? items : []
}));
store.registerAction('SET_CHAT_LOGS', (state, logs) => ({
  ...state,
  chatLogs: Array.isArray(logs) ? logs : []
}));
store.registerAction('PUSH_HISTORY', (state, path) => {
  if (!path) return state;
  const updatedHistory = [...(state.history || []), path].slice(-20);
  return { ...state, history: updatedHistory };
});
store.registerAction('SET_SIMULATED_USER_TIER', (state, tier) => ({
  ...state,
  simulatedUserTier: tier || null
}));
store.registerAction('FLUSH_LOCAL_SENSITIVE_DATA', (state) => {
  try {
    const keysToFlush = [
      'foundation_local_vault_credentials',
      'foundation_local_payroll',
      'foundation_local_expenses',
      'foundation_local_invoices',
      'foundation_local_budgets',
      'foundation_local_employees',
      'foundation_local_kanban_tasks',
      'foundation_local_chat_logs',
      'foundation_local_state_compliance',
      'foundation_local_security_scans',
      'foundation_local_registrations',
      'foundation_local_appointments',
      'foundation_local_marketing_workflows',
      'foundation_local_marketing_segments',
      'foundation_local_email_templates',
      'foundation_local_course_progress',
      'foundation_outbox'
    ];
    if (typeof localStorage !== 'undefined') {
      keysToFlush.forEach(key => localStorage.removeItem(key));
    }
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
    console.log('[Store]: Local sensitive data secure flushed.');
  } catch (e) {
    console.warn('[Store Flush]: localStorage cleanup deferred.', e);
  }
  return {
    ...state,
    cart: { eventId: null, items: [] }
  };
});
