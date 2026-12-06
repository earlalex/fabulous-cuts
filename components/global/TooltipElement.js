// components/global/TooltipElement.js
export class TooltipElement extends HTMLElement {
  connectedCallback() {
    const text = this.getAttribute('text') || '';
    const uniqueId = `tooltip-${Math.random().toString(36).substring(2, 9)}`;

    const escapeHTML = (str) => {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    };

    const sanitizedText = escapeHTML(text);

    this.innerHTML = `
      <span class="tooltip-wrapper" tabindex="0" aria-label="More information" aria-describedby="${uniqueId}">
        <span class="tooltip-icon" aria-hidden="true">?</span>
        <span id="${uniqueId}" role="tooltip" class="tooltip-text">${sanitizedText}</span>
      </span>
    `;

    const wrapper = this.querySelector('.tooltip-wrapper');
    if (wrapper) {
      wrapper.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          wrapper.dataset.dismissed = 'true';
        }
      });
      wrapper.addEventListener('blur', () => {
        wrapper.dataset.dismissed = 'false';
      });
    }
  }
}

if (!customElements.get('tooltip-element')) {
  customElements.define('tooltip-element', TooltipElement);
}
