// core/plugins.js
import { __Protect__ } from './protect.js';
import { hookSystem } from './hooks.js';

export const DefaultPluginsList = [
  {
    id: 'custom-analytics',
    name: 'Custom Analytics Plugin',
    version: '1.0.0',
    description: 'Tracks page route transitions and fires analytic events seamlessly.',
    enabled: true,
    init(hs) {
      hs.addAction('router_after_route', (route) => {
        console.log(`[Plugin - Analytics]: Route transition recorded -> ${route}`);
      });
    }
  },
  {
    id: 'console-logger',
    name: 'Console Logger Hook',
    version: '1.0.1',
    description: 'Intercepts system events and outputs debugging metrics to developer console.',
    enabled: true,
    init(hs) {
      hs.addAction('foundation_init', () => {
        console.log('[Plugin - Logger]: Foundation initial boot intercepted.');
      });
      hs.addAction('user_login', (user) => {
        console.log(`[Plugin - Logger]: Logged in user: ${user?.email}`);
      });
    }
  }
];

export const PluginManager = __Protect__(false, class PluginManager {
  constructor() {
    this.__plugins = [];
    this.__initializedIds = new Set();

    this.__Interface__ = {
      getPlugins: {
        __return: 'Array',
      },
      togglePlugin: {
        __boundary: true,
        __params: ['string', 'boolean'],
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

  loadState() {
    try {
      const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('foundation_active_plugins') : null;
      if (stored) {
        const statuses = JSON.parse(stored);
        this.__plugins = DefaultPluginsList.map(p => ({
          ...p,
          enabled: statuses[p.id] !== undefined ? statuses[p.id] : p.enabled
        }));
      } else {
        this.__plugins = DefaultPluginsList.map(p => ({ ...p }));
        this.saveState();
      }
    } catch {
      this.__plugins = DefaultPluginsList.map(p => ({ ...p }));
    }
  }

  saveState() {
    try {
      const statuses = {};
      this.__plugins.forEach(p => {
        statuses[p.id] = p.enabled;
      });
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('foundation_active_plugins', JSON.stringify(statuses));
      }
    } catch (e) {
      console.error('[PluginManager]: Failed to write plugin statuses to localStorage.', e);
    }
  }

  getPlugins() {
    return this.__plugins;
  }

  togglePlugin(pluginId, isEnabled) {
    const plugin = this.__plugins.find(p => p.id === pluginId);
    if (plugin) {
      plugin.enabled = isEnabled;
      this.saveState();
      console.log(`[PluginManager]: Plugin "${plugin.name}" set to ${isEnabled ? 'ENABLED' : 'PAUSED'}. Reload required to reinitialize pipeline.`);
      return true;
    }
    return false;
  }

  initializeActivePlugins() {
    this.__plugins.forEach(p => {
      if (p.enabled && !this.__initializedIds.has(p.id)) {
        try {
          if (typeof p.init === 'function') {
            p.init(hookSystem);
            this.__initializedIds.add(p.id);
            console.log(`[PluginManager]: Initialized plugin "${p.name}" successfully.`);
          }
        } catch (err) {
          console.error(`[PluginManager Error]: Failed to initialize plugin "${p.name}":`, err);
        }
      }
    });
  }
});

export const pluginManager = new PluginManager();
