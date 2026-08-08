import { api } from './api.js';
import { auth } from './auth.js';

/**
 * Global UI Helper & Application Manager
 */
class AppUI {
  constructor() {
    this.initToastContainer();
    this.initConnectionBanner();
    this.initApiConfigModal();
  }

  initToastContainer() {
    if (!document.getElementById('toast-container')) {
      const container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }
  }

  showToast(message, type = 'info', duration = 4000) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconSvg = '';
    if (type === 'success') iconSvg = '✓';
    else if (type === 'error') iconSvg = '✕';
    else if (type === 'warning') iconSvg = '⚠';
    else iconSvg = 'ℹ';

    toast.innerHTML = `
      <div style="font-weight:bold; font-size:1rem; line-height:1;">${iconSvg}</div>
      <div style="flex:1;">${message}</div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  initConnectionBanner() {
    let banner = document.getElementById('connection-status-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'connection-status-banner';
      document.body.insertBefore(banner, document.body.firstChild);
    }
  }

  setConnectionStatus(isConnected, baseUrl = '') {
    const banner = document.getElementById('connection-status-banner');
    if (!banner) return;

    if (isConnected) {
      banner.classList.remove('visible');
    } else {
      banner.classList.add('visible');
      banner.innerHTML = `
        <div style="max-width:1280px; margin:0 auto; display:flex; align-items:center; justify-content:center; gap:0.5rem; flex-wrap:wrap;">
          <span>⚠️ <strong>Backend Unreachable:</strong> Cannot connect to API server at <code style="background:rgba(0,0,0,0.06); padding:2px 6px; border-radius:4px;">${baseUrl || api.getBaseUrl()}</code></span>
          <button id="change-api-url-btn" style="background:#991b1b; color:#fff; border:none; padding:0.25rem 0.625rem; border-radius:4px; cursor:pointer; font-size:0.75rem; font-weight:600;">Configure API URL</button>
        </div>
      `;

      const btn = document.getElementById('change-api-url-btn');
      if (btn) {
        btn.addEventListener('click', () => this.openApiConfigModal());
      }
    }
  }

  initApiConfigModal() {
    let modal = document.getElementById('api-config-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'api-config-modal';
      modal.className = 'modal-overlay';
      modal.innerHTML = `
        <div class="modal-card">
          <div class="modal-header">
            <h3 class="modal-title">Backend API Server Configuration</h3>
            <button class="modal-close-btn" id="close-api-modal-btn">&times;</button>
          </div>
          <div class="modal-body">
            <p style="font-size:0.875rem; color:var(--color-gray-600); margin-bottom:1rem;">
              Specify the backend REST API base URL. Default value is <code style="background:#f1f5f9; padding:2px 4px; border-radius:4px;">http://localhost:5000/api</code>.
            </p>
            <div class="form-group">
              <label class="form-label" for="api-url-input">API Base URL</label>
              <input type="url" id="api-url-input" class="form-control" value="${api.getBaseUrl()}" placeholder="http://localhost:5000/api">
            </div>
            <div style="font-size:0.75rem; color:var(--color-gray-600); background:#f8fafc; padding:0.75rem; border-radius:6px; border:1px solid #e2e8f0;">
              <strong>Note:</strong> All API requests (Authentication, Complaints, Officers, Departments) will be directed to this endpoint.
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-action" id="reset-api-url-btn">Reset to Default</button>
            <button class="btn-action btn-action-primary" id="save-api-url-btn">Save Endpoint</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      document.getElementById('close-api-modal-btn')?.addEventListener('click', () => {
        modal.classList.remove('active');
      });

      document.getElementById('reset-api-url-btn')?.addEventListener('click', () => {
        document.getElementById('api-url-input').value = 'http://localhost:5000/api';
      });

      document.getElementById('save-api-url-btn')?.addEventListener('click', () => {
        const newUrl = document.getElementById('api-url-input').value;
        if (newUrl) {
          api.setBaseUrl(newUrl);
          this.showToast(`API Base URL updated to ${api.getBaseUrl()}`, 'success');
          modal.classList.remove('active');
          window.location.reload();
        }
      });
    }
  }

  openApiConfigModal() {
    const modal = document.getElementById('api-config-modal');
    if (modal) {
      const input = document.getElementById('api-url-input');
      if (input) input.value = api.getBaseUrl();
      modal.classList.add('active');
    }
  }

  showConfirmModal({ title, body, confirmText = 'Confirm', onConfirm }) {
    let modal = document.getElementById('confirm-action-modal');
    if (modal) modal.remove();

    modal = document.createElement('div');
    modal.id = 'confirm-action-modal';
    modal.className = 'modal-overlay active';
    modal.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${title}</h3>
          <button class="modal-close-btn" id="close-confirm-modal">&times;</button>
        </div>
        <div class="modal-body">
          <p style="font-size:0.9375rem; color:var(--color-navy-800); margin:0;">${body}</p>
        </div>
        <div class="modal-footer">
          <button class="btn-action" id="cancel-confirm-btn">Cancel</button>
          <button class="btn-action btn-action-primary" id="proceed-confirm-btn">${confirmText}</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const close = () => modal.remove();
    document.getElementById('close-confirm-modal')?.addEventListener('click', close);
    document.getElementById('cancel-confirm-btn')?.addEventListener('click', close);
    document.getElementById('proceed-confirm-btn')?.addEventListener('click', () => {
      close();
      if (onConfirm) onConfirm();
    });
  }
}

export const appUI = new AppUI();
window.appUI = appUI;

// Auto-run header initialization on page load
document.addEventListener('DOMContentLoaded', () => {
  auth.updateHeaderUI();

  // Attach footer API configuration click handlers
  const footerApiBtns = document.querySelectorAll('.trigger-api-config');
  footerApiBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      appUI.openApiConfigModal();
    });
  });
});
