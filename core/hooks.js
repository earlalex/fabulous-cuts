/**
 * core/hooks.js - ProtectJS-Hardened System-Wide Event, Hook & Queue Execution Pipeline
 * Standardized action and filter queue system operating in zero-build ES Modules.
 */
import { __Protect__ } from './protect.js';

export const HookManager = __Protect__(false, class HookManager {
  constructor() {
    this.__actions = new Map();
    this.__filters = new Map();

    this.__Interface__ = {
      addAction: {
        __boundary: true,
        __params: ['string', 'function', 'number?'],
        __return: 'undefined',
      },
      doAction: {
        __boundary: true,
        __params: ['string'],
        __allowExtraArgs: true,
        __return: 'Promise',
      },
      addFilter: {
        __boundary: true,
        __params: ['string', 'function', 'number?'],
        __return: 'undefined',
      },
      applyFilters: {
        __boundary: true,
        __params: ['string', 'any?'],
        __allowExtraArgs: true,
        __return: 'any',
      },
    };
  }

  get actions() {
    return this.__actions;
  }

  get filters() {
    return this.__filters;
  }

  addAction(hookName, callback, priority = 10) {
    if (!this.__actions.has(hookName)) {
      this.__actions.set(hookName, []);
    }
    const list = this.__actions.get(hookName);
    list.push({ callback, priority });
    list.sort((a, b) => a.priority - b.priority);
  }

  async doAction(hookName, ...args) {
    const callbacks = this.__actions.get(hookName) || [];
    const len = callbacks.length;
    for (let i = 0; i < len; i++) {
      const item = callbacks[i];
      try {
        const result = item.callback(...args);
        if (result instanceof Promise) {
          await result;
        }
      } catch (err) {
        console.error(`[HookManager Error]: Action callback failed on hook "${hookName}".`, err);
      }
    }
  }

  addFilter(hookName, callback, priority = 10) {
    if (!this.__filters.has(hookName)) {
      this.__filters.set(hookName, []);
    }
    const list = this.__filters.get(hookName);
    list.push({ callback, priority });
    list.sort((a, b) => a.priority - b.priority);
  }

  applyFilters(hookName, value, ...args) {
    const callbacks = this.__filters.get(hookName) || [];
    let currentValue = value;
    const len = callbacks.length;
    for (let i = 0; i < len; i++) {
      const item = callbacks[i];
      try {
        currentValue = item.callback(currentValue, ...args);
      } catch (err) {
        console.error(`[HookManager Error]: Filter callback failed on hook "${hookName}".`, err);
      }
    }
    return currentValue;
  }
});

export const hookSystem = new HookManager();
export const addAction = (...args) => hookSystem.addAction(...args);
export const doAction = (...args) => hookSystem.doAction(...args);
export const addFilter = (...args) => hookSystem.addFilter(...args);
export const applyFilters = (...args) => hookSystem.applyFilters(...args);
