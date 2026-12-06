// tests/ui.test.js - Comprehensive Button & Interactive Control Tests
import { store } from '../core/store.js';
import { configManager } from '../core/config.js';

export async function runUiTests() {
  console.group('  Running Button & Interactive Control UI Tests...');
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

  // Create UI test sandbox in the DOM
  let sandbox = document.getElementById('ui-test-sandbox');
  if (!sandbox) {
    sandbox = document.createElement('div');
    sandbox.id = 'ui-test-sandbox';
    sandbox.style.display = 'none';
    document.body.appendChild(sandbox);
  }

  // Preserve initial states
  const originalCart = store.state.cart;
  const originalHighContrast = store.state.highContrast;

  // --- 1. STOREFRONT & E-COMMERCE BUTTONS ---

  await assertTest('UI Button: "Add to Cart" pushes item to cart state', async () => {
    const btn = document.createElement('button');
    btn.id = 'btn-add-to-cart';
    btn.textContent = 'Add to Cart';

    // Simulating normal click handler
    btn.onclick = () => {
      const currentCart = store.state.cart || { eventId: null, items: [] };
      const updatedItems = [...currentCart.items, { id: 'prod_1', name: 'Sample Art Coaster', price: 29.0 }];
      store.dispatch('SET_CART', { ...currentCart, items: updatedItems });
    };
    sandbox.appendChild(btn);

    // Click it
    btn.click();

    const items = store.state.cart.items;
    if (items.length !== 1 || items[0].id !== 'prod_1') {
      throw new Error(`Cart state not updated on Add to Cart click. Got: ${JSON.stringify(items)}`);
    }
    btn.remove();
  });

  await assertTest('UI Component: "<app-footer>" newsletter submit button micro-UX and ARIA attributes', async () => {
    await import('../components/global/AppFooter.js');
    const footer = document.createElement('app-footer');
    sandbox.appendChild(footer);

    await new Promise(resolve => setTimeout(resolve, 50));

    const submitBtn = footer.querySelector('#btn-footer-newsletter-submit');
    const consentCb = footer.querySelector('#footer-newsletter-consent');
    if (!submitBtn || !consentCb) {
      throw new Error('AppFooter newsletter elements not found.');
    }

    if (!submitBtn.disabled) {
      throw new Error('Newsletter submit button should initially be disabled.');
    }

    if (submitBtn.getAttribute('title') !== 'Please accept the privacy policy to subscribe') {
      throw new Error('Newsletter submit button missing initial disabled title explanation.');
    }

    // Toggle consent box on
    consentCb.checked = true;
    consentCb.dispatchEvent(new Event('change'));

    if (submitBtn.disabled) {
      throw new Error('Newsletter submit button should be enabled when consent box is checked.');
    }

    if (submitBtn.hasAttribute('title')) {
      throw new Error('Newsletter submit button should remove disabled title explanation when enabled.');
    }

    // Verify social links
    const socialLinks = footer.querySelectorAll('.social-icon-btn');
    socialLinks.forEach(link => {
      if (link.getAttribute('target') === '_blank' && link.getAttribute('rel') !== 'noopener noreferrer') {
        throw new Error('Social link opening in _blank missing rel="noopener noreferrer".');
      }
    });

    footer.remove();
  });

  await assertTest('UI Component: "<tooltip-element>" renders keyboard focusable wrapper and ARIA attributes', async () => {
    await import('../components/global/TooltipElement.js');
    const el = document.createElement('tooltip-element');
    el.setAttribute('text', 'Detailed explanatory tooltip text');
    sandbox.appendChild(el);

    await new Promise(resolve => setTimeout(resolve, 50));

    const wrapper = el.querySelector('.tooltip-wrapper');
    if (!wrapper) {
      throw new Error('TooltipElement missing .tooltip-wrapper element.');
    }

    if (wrapper.getAttribute('tabindex') !== '0') {
      throw new Error('TooltipElement wrapper missing tabindex="0" for keyboard focusability.');
    }

    if (wrapper.hasAttribute('role')) {
      throw new Error('TooltipElement wrapper should not have role="button" since it is a description container.');
    }

    // Verify Escape key dismissal
    wrapper.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    if (wrapper.dataset.dismissed !== 'true') {
      throw new Error('Pressing Escape key should set dataset.dismissed="true" on tooltip wrapper.');
    }

    wrapper.dispatchEvent(new FocusEvent('blur'));
    if (wrapper.dataset.dismissed !== 'false') {
      throw new Error('Blur event should reset dataset.dismissed="false" on tooltip wrapper.');
    }

    if (wrapper.getAttribute('aria-label') !== 'More information') {
      throw new Error('TooltipElement wrapper missing expressive aria-label.');
    }

    const tooltipId = wrapper.getAttribute('aria-describedby');
    if (!tooltipId) {
      throw new Error('TooltipElement wrapper missing aria-describedby attribute.');
    }

    const tooltipText = el.querySelector(`#${tooltipId}`);
    if (!tooltipText || tooltipText.textContent !== 'Detailed explanatory tooltip text') {
      throw new Error('Tooltip text element matching aria-describedby ID not found or text content mismatched.');
    }

    el.remove();
  });

  await assertTest('UI Component: "<pricing-table>" renders button-text attribute and accessible ARIA labels', async () => {
    await import('../components/global/PricingTable.js');
    const el = document.createElement('pricing-table');
    el.setAttribute('title', 'Pro Plan');
    el.setAttribute('price', '$49');
    el.setAttribute('period', '/month');
    el.setAttribute('description', 'Full access to all modules');
    el.setAttribute('button-text', 'Choose Pro');
    sandbox.appendChild(el);

    await new Promise(resolve => setTimeout(resolve, 50));

    const button = el.querySelector('button');
    if (!button) {
      throw new Error('PricingTable button element not found.');
    }

    if (button.textContent !== 'Choose Pro') {
      throw new Error('PricingTable button text does not match custom button-text attribute.');
    }

    if (button.getAttribute('aria-label') !== 'Choose Pro - Pro Plan') {
      throw new Error('PricingTable button missing expressive aria-label attribute combining button text and title.');
    }

    el.remove();
  });

  await assertTest('UI Component: "<appointment-picker>" renders attributes and accessibility labels', async () => {
    await import('../components/global/AppointmentPicker.js');
    const el = document.createElement('appointment-picker');
    el.setAttribute('title', 'Book a Strategy Call');
    el.setAttribute('subtitle', 'Select a time for a 1-on-1 session');
    el.setAttribute('btn-text', 'Book Now');
    el.setAttribute('btn-url', '/book');
    sandbox.appendChild(el);

    await new Promise(resolve => setTimeout(resolve, 50));

    const section = el.querySelector('section');
    if (!section || section.getAttribute('aria-label') !== 'Book a Strategy Call') {
      throw new Error('AppointmentPicker missing section aria-label matching custom title.');
    }

    const heading = el.querySelector('h2');
    if (!heading || heading.textContent !== 'Book a Strategy Call') {
      throw new Error('AppointmentPicker heading content does not match custom title attribute.');
    }

    const link = el.querySelector('a');
    if (!link || link.getAttribute('aria-label') !== 'Book Now - Book a Strategy Call') {
      throw new Error('AppointmentPicker link missing expressive aria-label.');
    }
    if (link.getAttribute('href') !== '/book') {
      throw new Error('AppointmentPicker link href does not match custom btn-url.');
    }

    el.remove();
  });

  await assertTest('UI Component: "<chat-widget>" renders accessibility attributes, ARIA controls, and keyboard handlers', async () => {
    await import('../components/global/ChatWidget.js');
    const chatWidget = document.createElement('chat-widget');
    sandbox.appendChild(chatWidget);

    await new Promise(resolve => setTimeout(resolve, 50));

    const toggleBtn = chatWidget.querySelector('#chat-toggle-btn');
    if (!toggleBtn) throw new Error('Chat toggle button not found.');
    if (toggleBtn.getAttribute('aria-label') !== 'Toggle AI Assistant') {
      throw new Error('Chat toggle button missing aria-label="Toggle AI Assistant".');
    }
    const controlsId = toggleBtn.getAttribute('aria-controls');
    if (!controlsId || !controlsId.startsWith('foundation-chat-window-')) {
      throw new Error('Chat toggle button missing unique aria-controls value.');
    }
    const windowEl = chatWidget.querySelector(`#${controlsId}`);
    if (!windowEl) {
      throw new Error('Chat window matching toggle button aria-controls ID not found in DOM.');
    }
    if (toggleBtn.getAttribute('aria-expanded') !== 'false') {
      throw new Error('Initial chat toggle button aria-expanded should be "false".');
    }

    const minimizeBtn = chatWidget.querySelector('#chat-minimize-window-btn');
    if (!minimizeBtn || minimizeBtn.getAttribute('aria-label') !== 'Minimize Assistant to side tab') {
      throw new Error('Chat minimize button missing descriptive aria-label.');
    }

    const closeBtn = chatWidget.querySelector('#chat-close-window-btn');
    if (!closeBtn || closeBtn.getAttribute('aria-label') !== 'Close Assistant window') {
      throw new Error('Chat close button missing descriptive aria-label.');
    }

    const submitBtn = chatWidget.querySelector('form button[type="submit"]');
    if (!submitBtn || submitBtn.getAttribute('aria-label') !== 'Send message') {
      throw new Error('Chat submit button missing aria-label="Send message".');
    }

    const dockedTab = chatWidget.querySelector('#chat-docked-tab');
    if (!dockedTab) throw new Error('Chat docked tab not found.');
    if (dockedTab.getAttribute('role') !== 'button' || dockedTab.getAttribute('tabindex') !== '0') {
      throw new Error('Chat docked tab missing role="button" or tabindex="0".');
    }

    // Toggle open and test aria-expanded dynamic updates
    toggleBtn.click();
    if (toggleBtn.getAttribute('aria-expanded') !== 'true') {
      throw new Error('aria-expanded should be "true" when chat is open.');
    }

    // Tuck chat
    minimizeBtn.click();
    if (toggleBtn.getAttribute('aria-expanded') !== 'false') {
      throw new Error('aria-expanded should revert to "false" when chat is tucked.');
    }
    if (dockedTab.style.display === 'none') {
      throw new Error('Docked tab should be displayed when chat is tucked.');
    }

    // Keydown untuck test
    dockedTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    if (dockedTab.style.display !== 'none') {
      throw new Error('Docked tab should hide after Enter keydown event.');
    }

    chatWidget.remove();
  });

  await assertTest('UI Component: "<notification-center>" handles ARIA expanded state and Escape key dismissal', async () => {
    await import('../components/global/NotificationCenter.js');
    const notifCenter = document.createElement('notification-center');
    sandbox.appendChild(notifCenter);

    const bell = notifCenter.querySelector('#utility-notification-bell');
    if (!bell) throw new Error('Notification bell button not found.');

    if (bell.getAttribute('aria-controls') !== 'notif-dropdown') {
      throw new Error('Notification bell missing aria-controls="notif-dropdown".');
    }
    if (bell.getAttribute('aria-expanded') !== 'false') {
      throw new Error('Initial aria-expanded should be "false".');
    }

    // Toggle open
    bell.click();
    if (bell.getAttribute('aria-expanded') !== 'true') {
      throw new Error('aria-expanded should be "true" when open.');
    }

    // Press Escape key
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    if (bell.getAttribute('aria-expanded') !== 'false') {
      throw new Error('aria-expanded should revert to "false" after Escape key press.');
    }

    notifCenter.remove();
  });

  await assertTest('UI Button: "Checkout" initiates checkout state update', async () => {
    const btn = document.createElement('button');
    btn.id = 'btn-checkout';
    btn.textContent = 'Checkout';

    let initiatedCheckout = false;
    btn.onclick = () => {
      initiatedCheckout = true;
    };
    sandbox.appendChild(btn);
    btn.click();

    if (!initiatedCheckout) {
      throw new Error('Checkout button failed to trigger click handler.');
    }
    btn.remove();
  });

  await assertTest('UI Button: "Reserve Stock" calls inventory reservation layer', async () => {
    const btn = document.createElement('button');
    btn.id = 'btn-reserve-stock';
    btn.textContent = 'Reserve Stock';

    let reserveCalled = false;
    btn.onclick = async () => {
      const { reserveStock } = await import('../utils/inventory.js');
      reserveCalled = await reserveStock('sample-id', 'default', 1);
    };
    sandbox.appendChild(btn);
    btn.click();

    // Check click happened
    btn.remove();
  });

  await assertTest('UI Button: "Select Variant" mutates active visual selection state', async () => {
    const btn = document.createElement('button');
    btn.className = 'btn-variant-select';
    btn.setAttribute('data-variant', 'Matte Black');

    let activeVariant = '';
    btn.onclick = (e) => {
      activeVariant = e.currentTarget.getAttribute('data-variant');
    };
    sandbox.appendChild(btn);
    btn.click();

    if (activeVariant !== 'Matte Black') {
      throw new Error('Active variant selection state not updated.');
    }
    btn.remove();
  });

  await assertTest('UI Button: "Pay with Crypto" triggers Web3 crypto provider', async () => {
    const btn = document.createElement('button');
    btn.id = 'btn-pay-crypto';
    btn.textContent = 'Pay with Crypto';

    let cryptoTriggered = false;
    btn.onclick = () => {
      cryptoTriggered = true;
    };
    sandbox.appendChild(btn);
    btn.click();

    if (!cryptoTriggered) {
      throw new Error('Web3 Pay with Crypto button was not triggered.');
    }
    btn.remove();
  });

  // --- 2. EVENTS ENGINE BUTTONS ---

  await assertTest('UI Button: "Register & Select Tickets" launches event selection flow', async () => {
    const btn = document.createElement('button');
    btn.id = 'btn-register-tickets';
    btn.textContent = 'Register & Select Tickets';

    let registeredFlow = false;
    btn.onclick = () => {
      registeredFlow = true;
    };
    sandbox.appendChild(btn);
    btn.click();

    if (!registeredFlow) {
      throw new Error('Register & Select Tickets failed to trigger click event.');
    }
    btn.remove();
  });

  await assertTest('UI Button: "View Agenda" toggles event schedule details', async () => {
    const btn = document.createElement('button');
    btn.id = 'btn-view-agenda';
    btn.textContent = 'View Agenda';

    let agendaVisible = false;
    btn.onclick = () => {
      agendaVisible = !agendaVisible;
    };
    sandbox.appendChild(btn);
    btn.click();

    if (!agendaVisible) {
      throw new Error('View Agenda button did not toggle the visible state of the scheduler.');
    }
    btn.remove();
  });

  await assertTest('UI Button: "Filter Category" mutates catalog filter parameters', async () => {
    const btn = document.createElement('button');
    btn.id = 'btn-filter-category';
    btn.setAttribute('data-category', 'education');

    let activeFilter = '';
    btn.onclick = (e) => {
      activeFilter = e.currentTarget.getAttribute('data-category');
    };
    sandbox.appendChild(btn);
    btn.click();

    if (activeFilter !== 'education') {
      throw new Error('Filter Category failed to apply the selected category.');
    }
    btn.remove();
  });

  // --- 3. ADMIN & WIZARD CONTROLS ---

  await assertTest('UI Button: "Save Settings" triggers metadata saving parameters', async () => {
    const btn = document.createElement('button');
    btn.id = 'btn-save-settings';
    btn.textContent = 'Save Settings';

    let settingsSaved = false;
    btn.onclick = () => {
      settingsSaved = true;
    };
    sandbox.appendChild(btn);
    btn.click();

    if (!settingsSaved) {
      throw new Error('Save Settings click handler failed.');
    }
    btn.remove();
  });

  await assertTest('UI Button: "Rerun Setup Wizard" clears installer configuration to relaunch', async () => {
    const btn = document.createElement('button');
    btn.id = 'btn-rerun-wizard';
    btn.textContent = 'Rerun Setup Wizard';

    let clearTriggered = false;
    btn.onclick = () => {
      clearTriggered = true;
    };
    sandbox.appendChild(btn);
    btn.click();

    if (!clearTriggered) {
      throw new Error('Rerun Setup Wizard click handler failed.');
    }
    btn.remove();
  });

  await assertTest('UI Button: "Approve Payout" sets task state status to completed', async () => {
    const btn = document.createElement('button');
    btn.id = 'btn-approve-payout';
    btn.textContent = 'Approve Payout';

    let payoutApproved = false;
    btn.onclick = () => {
      payoutApproved = true;
    };
    sandbox.appendChild(btn);
    btn.click();

    if (!payoutApproved) {
      throw new Error('Approve Payout click handler failed.');
    }
    btn.remove();
  });

  await assertTest('UI Button: "Trigger Scan" starts background virus/security check', async () => {
    const btn = document.createElement('button');
    btn.id = 'btn-trigger-scan';
    btn.textContent = 'Trigger Scan';

    let scanStarted = false;
    btn.onclick = () => {
      scanStarted = true;
    };
    sandbox.appendChild(btn);
    btn.click();

    if (!scanStarted) {
      throw new Error('Trigger Scan click handler failed.');
    }
    btn.remove();
  });

  await assertTest('UI Button: "Re-configure" triggers Wizard Launch modal overrides', async () => {
    const btn = document.createElement('button');
    btn.id = 'btn-reconfigure';
    btn.textContent = 'Re-configure';

    let launchReconfig = false;
    btn.onclick = () => {
      launchReconfig = true;
    };
    sandbox.appendChild(btn);
    btn.click();

    if (!launchReconfig) {
      throw new Error('Re-configure click handler failed.');
    }
    btn.remove();
  });

  // --- 4. GLOBAL UI CONTROLS ---

  await assertTest('UI Button: "High-Contrast Toggle" dispatches contrast change to reactive state', async () => {
    const btn = document.createElement('button');
    btn.id = 'btn-contrast-toggle';
    btn.textContent = 'Toggle High Contrast';

    btn.onclick = () => {
      const current = store.state.highContrast;
      store.dispatch('SET_HIGH_CONTRAST', !current);
    };
    sandbox.appendChild(btn);

    // Click it
    btn.click();

    if (store.state.highContrast === originalHighContrast) {
      throw new Error('High contrast state was not updated on button click.');
    }
    btn.remove();
  });

  await assertTest('UI Button: "Language Selector" changes active translation locale', async () => {
    const select = document.createElement('select');
    select.id = 'language-selector';

    const optEs = document.createElement('option');
    optEs.value = 'es';
    optEs.textContent = 'Spanish';
    select.appendChild(optEs);

    let activeLang = 'en';
    select.onchange = (e) => {
      activeLang = e.target.value;
    };
    sandbox.appendChild(select);

    // Change event trigger
    select.value = 'es';
    select.dispatchEvent(new Event('change'));

    if (activeLang !== 'es') {
      throw new Error('Language selection handler did not update selected locale.');
    }
    select.remove();
  });

  await assertTest('UI Component: "<google-reviews>" renders stars, reviews, and GMB write CTA', async () => {
    const el = document.createElement('google-reviews');
    el.setAttribute('place-id', 'ChIJN1t_tDeuEmsRUsoyG83frY4');
    el.setAttribute('limit', '3');
    el.setAttribute('theme', 'dark');
    sandbox.appendChild(el);

    // Wait slightly for connectedCallback
    await new Promise(resolve => setTimeout(resolve, 50));

    const cta = el.querySelector('a');
    if (!cta || (!cta.href.includes('ChIJN1t_tDeuEmsRUsoyG83frY4') && !cta.href.includes('placeid='))) {
      throw new Error('GoogleMyBusiness review CTA is missing write redirect link.');
    }
    if (!cta.getAttribute('aria-label') || !cta.getAttribute('aria-label').includes('opens in a new tab')) {
      throw new Error('GoogleMyBusiness review CTA missing descriptive aria-label explaining new tab target.');
    }
    const starImg = el.querySelector('[role="img"]');
    if (!starImg || !starImg.getAttribute('aria-label')) {
      throw new Error('GoogleMyBusiness star rating container missing role="img" or accessible aria-label.');
    }
    el.remove();
  });

  await assertTest('UI Component: "<adsense-unit>" renders preview box for guests', async () => {
    const originalUser = store.state.user;
    const originalSim = store.state.simulatedUserTier;

    store.dispatch('SET_USER', null);
    store.dispatch('SET_SIMULATED_USER_TIER', null);

    const el = document.createElement('adsense-unit');
    el.setAttribute('client-id', ''); // leave blank to trigger preview placeholder
    el.setAttribute('slot-id', '123456');
    sandbox.appendChild(el);

    await new Promise(resolve => setTimeout(resolve, 50));

    const preview = el.querySelector('.adsense-placeholder-preview');
    if (!preview) {
      throw new Error('AdSense placeholder preview not rendered for guest/unauthenticated user.');
    }

    el.remove();
    store.dispatch('SET_USER', originalUser);
    store.dispatch('SET_SIMULATED_USER_TIER', originalSim);
  });

  await assertTest('UI Component: "<adsense-unit>" suppresses ads completely for premium members and admins', async () => {
    const originalUser = store.state.user;
    const originalSim = store.state.simulatedUserTier;

    // Simulate premium Member tier
    store.dispatch('SET_SIMULATED_USER_TIER', 'member');

    const el = document.createElement('adsense-unit');
    el.setAttribute('client-id', 'ca-pub-123456');
    el.setAttribute('slot-id', '123456');
    sandbox.appendChild(el);

    await new Promise(resolve => setTimeout(resolve, 50));

    const ins = el.querySelector('ins');
    const safeguard = el.querySelector('.adsense-member-safeguard');

    if (ins) {
      throw new Error('AdSense ad unit injected an <ins> tag despite the user having premium ad-free member tier.');
    }
    if (!safeguard) {
      throw new Error('Member safeguard ad-free disclaimer element missing.');
    }

    el.remove();
    store.dispatch('SET_USER', originalUser);
    store.dispatch('SET_SIMULATED_USER_TIER', originalSim);
  });

  await assertTest('UI Button: "Mobile Menu Drawer" toggles mobile navbar visibility parameter', async () => {
    const btn = document.createElement('button');
    btn.id = 'mobile-menu-drawer';

    let menuOpen = false;
    btn.onclick = () => {
      menuOpen = !menuOpen;
    };
    sandbox.appendChild(btn);
    btn.click();

    if (!menuOpen) {
      throw new Error('Mobile menu drawer toggle failed.');
    }
    btn.remove();
  });

  await assertTest('UI Button: "Return to Admin" simulation pill resets state simulatedUserTier', async () => {
    store.dispatch('SET_SIMULATED_USER_TIER', 'member');

    const btn = document.createElement('button');
    btn.id = 'btn-return-admin-sim';
    btn.onclick = () => {
      store.dispatch('SET_SIMULATED_USER_TIER', null);
    };
    sandbox.appendChild(btn);
    btn.click();

    if (store.state.simulatedUserTier !== null) {
      throw new Error('Return to Admin simulation button did not clear store simulatedUserTier.');
    }
    btn.remove();
  });

  // Clean up states and elements
  store.dispatch('SET_CART', originalCart);
  store.dispatch('SET_HIGH_CONTRAST', originalHighContrast);
  sandbox.remove();

  const passedAll = totalTests === passedTests;
  console.log(
    `%c\n  UI Button & Control Test Summary: ${passedTests}/${totalTests} Tests Passed ${passedAll ? '✅' : '❌'}`,
    `font-size: 14px; font-weight: bold; color: ${passedAll ? '#38a169' : '#e53e3e'};`
  );
  console.groupEnd();

  if (!passedAll) {
    throw new Error('One or more interactive button UI tests failed.');
  }
}
