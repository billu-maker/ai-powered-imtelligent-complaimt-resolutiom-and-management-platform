import { api } from './api.js';

/**
 * Authentication Module
 * Manages JWT tokens, user profiles, login, registration, and role-based access guards.
 */

export class AuthService {
  getToken() {
    return localStorage.getItem('jwt_token') || localStorage.getItem('token');
  }

  getUser() {
    const data = localStorage.getItem('user_info');
    if (!data) return null;
    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  }

  getRole() {
    const user = this.getUser();
    if (!user || !user.role) return null;
    return user.role.toLowerCase();
  }

  isLoggedIn() {
    return !!this.getToken();
  }

  async login(email, password) {
    try {
      const res = await api.post('/auth/login', { email, password });
      
      const token = res.token || res.jwt || (res.data && res.data.token);
      const user = res.user || res.data?.user || res.userData;

      if (!token) {
        throw new Error('Authentication succeeded but no JWT token was provided by the backend.');
      }

      localStorage.setItem('jwt_token', token);
      if (user) {
        localStorage.setItem('user_info', JSON.stringify(user));
      } else {
        // Fallback user construct if backend only sends token with embedded claims
        localStorage.setItem('user_info', JSON.stringify({ email, role: 'Citizen' }));
      }

      return res;
    } catch (err) {
      throw err;
    }
  }

  async register(userData) {
    return await api.post('/auth/register', userData);
  }

  logout() {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('token');
    localStorage.removeItem('user_info');
    window.location.href = '/login.html?logout=1';
  }

  /**
   * Route Guard - Protects portal pages based on authenticated role
   * @param {Array<string>} allowedRoles e.g. ['citizen'], ['officer'], ['admin']
   */
  requireAuth(allowedRoles = []) {
    if (!this.isLoggedIn()) {
      const currentPath = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/login.html?redirect=${currentPath}&message=login_required`;
      return false;
    }

    if (allowedRoles.length > 0) {
      const userRole = this.getRole();
      const normalizedAllowed = allowedRoles.map(r => r.toLowerCase());
      
      if (!userRole || !normalizedAllowed.includes(userRole)) {
        console.warn(`[AuthGuard] Access denied for role: '${userRole}'. Required:`, allowedRoles);
        // Redirect to appropriate role dashboard
        if (userRole === 'admin') window.location.href = '/admin/dashboard.html';
        else if (userRole === 'officer') window.location.href = '/officer/dashboard.html';
        else window.location.href = '/citizen/dashboard.html';
        return false;
      }
    }

    return true;
  }

  // Update UI headers with current logged in user name & avatar
  updateHeaderUI() {
    const user = this.getUser();
    const navUserContainer = document.getElementById('nav-user-profile');
    if (!navUserContainer) return;

    if (user) {
      const role = this.getRole() || 'citizen';
      let dashboardUrl = '/citizen/dashboard.html';
      if (role === 'admin') dashboardUrl = '/admin/dashboard.html';
      if (role === 'officer') dashboardUrl = '/officer/dashboard.html';

      const initial = (user.name || user.email || 'U').charAt(0).toUpperCase();

      navUserContainer.innerHTML = `
        <div style="display:flex; align-items:center; gap:0.75rem;">
          <a href="${dashboardUrl}" style="display:flex; align-items:center; gap:0.5rem; text-decoration:none; color:var(--color-navy-900); font-weight:600; font-size:0.875rem;">
            <div style="width:32px; height:32px; border-radius:50%; background:var(--color-emerald-600); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:700;">${initial}</div>
            <span>${user.name || user.email}</span>
          </a>
          <button id="nav-logout-btn" class="btn-action" style="padding:0.25rem 0.625rem; font-size:0.75rem;">Logout</button>
        </div>
      `;

      const logoutBtn = document.getElementById('nav-logout-btn');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', () => this.logout());
      }
    } else {
      navUserContainer.innerHTML = `
        <a href="/login.html" class="nav-link">Login</a>
        <a href="/register.html" class="nav-btn-primary">Register</a>
      `;
    }
  }
}

export const auth = new AuthService();
window.authService = auth;
