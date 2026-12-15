// core/plugins.js
import { __Protect__ } from './protect.js';
import { hookSystem } from './hooks.js';

export const DefaultPluginsList = [
  {
    id: 'custom-analytics',
    name: 'Custom Analytics Plugin',
    version: '1.1.0',
    description: 'Tracks page route transitions and fires analytic events seamlessly.',
    enabled: true,
    builtIn: true,
    init(hs) {
      hs.addAction('router_after_route', (route) => {
        console.log(`[Plugin - Analytics]: Route transition recorded -> ${route}`);
      });
      hs.addFilter('plugin_diagnostics_ping', (list) => {
        return Array.isArray(list) ? [...list, 'custom-analytics'] : ['custom-analytics'];
      });
    }
  },
  {
    id: 'console-logger',
    name: 'Console Logger Hook',
    version: '1.1.0',
    description: 'Intercepts system events and outputs debugging metrics to developer console.',
    enabled: true,
    builtIn: true,
    init(hs) {
      hs.addAction('foundation_init', () => {
        console.log('[Plugin - Logger]: Foundation initial boot intercepted.');
      });
      hs.addAction('user_login', (user) => {
        console.log(`[Plugin - Logger]: Logged in user: ${user?.email}`);
      });
      hs.addFilter('plugin_diagnostics_ping', (list) => {
        return Array.isArray(list) ? [...list, 'console-logger'] : ['console-logger'];
      });
    }
  }
];

const CUSTOM_PLUGINS_STORAGE_KEY = 'foundation_custom_plugins';

export const PluginManager = __Protect__(false, class PluginManager {
  constructor() {
    this.__plugins = [];
    this.__initializedIds = new Set();

    this.__Interface__ = {
      getPlugins: {
        __return: 'Array',
      },
      isPluginEnabled: {
        __params: ['string'],
        __return: 'boolean',
      },
      togglePlugin: {
        __boundary: true,
        __params: ['string', 'boolean'],
        __return: 'boolean',
      },
      registerPlugin: {
        __boundary: true,
        __params: ['object'],
        __return: 'boolean',
      },
      unregisterPlugin: {
        __boundary: true,
        __params: ['string'],
        __return: 'boolean',
      },
      initializeActivePlugins: {
        __return: 'undefined',
      },
    };

    this.loadState();
  }

  get plugins() {
    return this.__plugins;
  }

  __createScopedHookSystem(pluginId) {
    const isEnabled = () => {
      const p = this.__plugins.find(item => item.id === pluginId);
      return Boolean(p && p.enabled);
    };
    return {
      addAction: (hookName, callback, priority = 10) => {
        return hookSystem.addAction(hookName, (...args) => {
          if (!isEnabled()) return;
          return callback(...args);
        }, priority);
      },
      addFilter: (hookName, callback, priority = 10) => {
        return hookSystem.addFilter(hookName, (value, ...args) => {
          if (!isEnabled()) return value;
          return callback(value, ...args);
        }, priority);
      },
      doAction: (...args) => hookSystem.doAction(...args),
      applyFilters: (...args) => hookSystem.applyFilters(...args)
    };
  }

  __buildDeclarativeInit(manifest) {
    return (hs) => {
      if (manifest.hookName) {
        hs.addAction(manifest.hookName, (...args) => {
          console.log(`[Custom Plugin - ${manifest.name}]: Triggered "${manifest.hookName}"`, ...args);
        });
      }
      hs.addFilter('plugin_diagnostics_ping', (list) => {
        return Array.isArray(list) ? [...list, manifest.id] : [manifest.id];
      });
    };
  }

  loadState() {
    let statuses = {};
    let customManifests = [];
    try {
      const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('foundation_active_plugins') : null;
      if (stored) statuses = JSON.parse(stored) || {};
    } catch { statuses = {}; }

    try {
      const storedCustom = typeof localStorage !== 'undefined' ? localStorage.getItem(CUSTOM_PLUGINS_STORAGE_KEY) : null;
      if (storedCustom) {
        const parsed = JSON.parse(storedCustom);
        if (Array.isArray(parsed)) customManifests = parsed;
      }
    } catch { customManifests = []; }

    const builtins = DefaultPluginsList.map(p => ({
      ...p,
      enabled: statuses[p.id] !== undefined ? Boolean(statuses[p.id]) : p.enabled
    }));

    const customs = customManifests
      .filter(m => m && m.id && !builtins.some(b => b.id === m.id))
      .map(m => ({
        id: String(m.id),
        name: String(m.name || m.id),
        version: String(m.version || '1.0.0'),
        description: String(m.description || 'Custom declarative hook plugin.'),
        hookName: String(m.hookName || 'router_after_route'),
        enabled: statuses[m.id] !== undefined ? Boolean(statuses[m.id]) : m.enabled !== false,
        builtIn: false,
        init: this.__buildDeclarativeInit(m)
      }));

    this.__plugins = [...builtins, ...customs];
    if (Object.keys(statuses).length === 0) {
      this.saveState();
    }
  }

  saveState() {
    try {
      const statuses = {};
      const customManifests = [];
      this.__plugins.forEach(p => {
        statuses[p.id] = p.enabled;
        if (!p.builtIn) {
          customManifests.push({
            id: p.id,
            name: p.name,
            version: p.version,
            description: p.description,
            hookName: p.hookName || 'router_after_route',
            enabled: p.enabled
          });
        }
      });
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('foundation_active_plugins', JSON.stringify(statuses));
        localStorage.setItem(CUSTOM_PLUGINS_STORAGE_KEY, JSON.stringify(customManifests));
      }
    } catch (e) {
      console.error('[PluginManager]: Failed to write plugin statuses to localStorage.', e);
    }
  }

  getPlugins() {
    return this.__plugins;
  }

  isPluginEnabled(pluginId) {
    const p = this.__plugins.find(item => item.id === pluginId);
    return Boolean(p && p.enabled);
  }

  registerPlugin(pluginDef) {
    if (!pluginDef || !pluginDef.id || !pluginDef.name) {
      throw new TypeError('[PluginManager]: Plugin requires valid "id" and "name".');
    }
    const cleanId = String(pluginDef.id).trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    if (!cleanId) throw new TypeError('[PluginManager]: Invalid plugin id.');

    const existingIdx = this.__plugins.findIndex(p => p.id === cleanId);
    const normalized = {
      id: cleanId,
      name: String(pluginDef.name).trim(),
      version: String(pluginDef.version || '1.0.0').trim(),
      description: String(pluginDef.description || 'Custom Foundation plugin').trim(),
      hookName: String(pluginDef.hookName || 'router_after_route').trim(),
      enabled: pluginDef.enabled !== false,
      builtIn: false,
      init: typeof pluginDef.init === 'function' ? pluginDef.init : this.__buildDeclarativeInit({ ...pluginDef, id: cleanId })
    };

    if (existingIdx >= 0) {
      this.__plugins[existingIdx] = normalized;
    } else {
      this.__plugins.push(normalized);
    }

    this.saveState();
    if (normalized.enabled) {
      this.__initSinglePlugin(normalized);
    }
    return true;
  }

  unregisterPlugin(pluginId) {
    const idx = this.__plugins.findIndex(p => p.id === pluginId && !p.builtIn);
    if (idx === -1) return false;
    // Mark disabled first so any bound scoped hooks become instant no-ops
    this.__plugins[idx].enabled = false;
    this.__plugins.splice(idx, 1);
    this.__initializedIds.delete(pluginId);
    this.saveState();
    return true;
  }

  togglePlugin(pluginId, isEnabled) {
    const plugin = this.__plugins.find(p => p.id === pluginId);
    if (plugin) {
      plugin.enabled = Boolean(isEnabled);
      this.saveState();
      if (plugin.enabled) {
        this.__initSinglePlugin(plugin);
      }
      console.log(`[PluginManager]: Plugin "${plugin.name}" is now LIVE ${plugin.enabled ? 'ENABLED' : 'PAUSED'} (no reload needed).`);
      return true;
    }
    return false;
  }

  __initSinglePlugin(p) {
    if (!p || !p.enabled || this.__initializedIds.has(p.id)) return;
    try {
      if (typeof p.init === 'function') {
        p.init(this.__createScopedHookSystem(p.id));
        this.__initializedIds.add(p.id);
        console.log(`[PluginManager]: Initialized plugin "${p.name}" successfully.`);
      }
    } catch (err) {
      console.error(`[PluginManager Error]: Failed to initialize plugin "${p.name}":`, err);
    }
  }

  initializeActivePlugins() {
    this.__plugins.forEach(p => {
      if (p.enabled) {
        this.__initSinglePlugin(p);
      }
    });
  }
});

export const pluginManager = new PluginManager();
