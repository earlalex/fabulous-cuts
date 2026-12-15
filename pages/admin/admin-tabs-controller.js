// pages/admin/admin-tabs-controller.js - Tab navigation and routing logic
import { store } from '../../core/store.js';
import { configManager } from '../../core/config.js';
import { toast } from '../../utils/toast.js';

const EDITOR_FORBIDDEN_TABS = new Set([
  'site', 'business', 'config', 'products', 'finances',
  'plugins', 'spark', 'vas', 'users', 'security', 'seo'
]);

const OPTIONAL_TAB_FEATURE_MAP = {
  products: 'shop',
  events: 'events',
  spark: 'aiSparkAgent',
  vas: 'vaHub',
  marketing: 'marketingWorkflows',
  security: 'securityScanners',
  chatbot: 'chatWidget'
};

export function canAccessAdminTab(tabName, role, features = {}) {
  if (role === 'editor' && EDITOR_FORBIDDEN_TABS.has(tabName)) {
    return { allowed: false, reason: 'Access Denied: Editors cannot access restricted Admin configuration tabs.' };
  }
  const featKey = OPTIONAL_TAB_FEATURE_MAP[tabName];
  if (featKey && features[featKey] === false) {
    return { allowed: false, reason: 'This optional module is currently disabled in Site Settings.' };
  }
  return { allowed: true };
}

export function initTabController() {
  const tabButtons = document.querySelectorAll('.admin-tab');
  const panels = document.querySelectorAll('.admin-panel');

  // Load and display the current logged in email and notification count in top header
  const headerEmailEl = document.getElementById('admin-header-email');
  const headerNotifsEl = document.getElementById('admin-header-notifs');
  const activeAdminEmail = store.state.user?.email || configManager.current.adminEmails?.[0] || 'admin@example.com';
  
  if (headerEmailEl) {
    headerEmailEl.textContent = activeAdminEmail;
  }

  // Dynamically estimate notification alert count
  if (headerNotifsEl) {
    let alertCount = 0;
    if (!configManager.current.thirdParty?.ga4PropertyId && !configManager.current.analytics?.googleAnalyticsId) {
      alertCount++;
    }
    if (!configManager.current.serverHealth?.security && !configManager.current.virustotal?.apiKey) {
      alertCount++;
    }
    headerNotifsEl.textContent = `${alertCount} Alert${alertCount !== 1 ? 's' : ''}`;
    headerNotifsEl.style.background = alertCount > 0 ? 'var(--theme-color-danger, #e53e3e)' : 'var(--theme-color-success, #38a169)';
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');
      const activeRole = store.state.simulatedUserTier || store.state.user?.role || 'prospect';
      const check = canAccessAdminTab(targetTab, activeRole, configManager.current.features || {});
      if (!check.allowed) {
        toast.error(check.reason);
        return;
      }

      tabButtons.forEach((b) => {
        b.classList.remove('active');
        // Preserve display:none if hidden by RBAC or feature toggle
        if (b.style.display !== 'none') {
          b.removeAttribute('style');
        }
      });
      btn.classList.add('active');

      panels.forEach((p) => {
        p.style.display = p.id === `tab-${targetTab}` ? 'block' : 'none';
      });

      // Dispatch custom event for tab-specific initialization
      window.dispatchEvent(new CustomEvent('adminTabChanged', { detail: { tab: targetTab } }));
    });
  });
}
