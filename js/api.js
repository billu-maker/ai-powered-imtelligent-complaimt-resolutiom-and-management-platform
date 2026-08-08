/**
 * Centralized API Service for Government Complaint Resolution Platform
 * Standard Base URL: http://localhost:5000/api
 * Communicates strictly with real REST API endpoints using JSON and Multipart FormData.
 */

const DEFAULT_API_BASE = "http://localhost:5000/api";

class ApiService {
  constructor() {
    this.baseUrl = localStorage.getItem('custom_api_url') || DEFAULT_API_BASE;
  }

  getBaseUrl() {
    return this.baseUrl;
  }

  setBaseUrl(url) {
    if (!url) return;
    let formatted = url.trim();
    if (formatted.endsWith('/')) {
      formatted = formatted.slice(0, -1);
    }
    this.baseUrl = formatted;
    localStorage.setItem('custom_api_url', formatted);
  }

  getHeaders(isFormData = false) {
    const headers = {};
    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }
    const token = localStorage.getItem('jwt_token') || localStorage.getItem('token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  async handleResponse(response) {
    if (response.status === 401) {
      // Clear token and auth info on 401 Unauthorized
      localStorage.removeItem('jwt_token');
      localStorage.removeItem('token');
      localStorage.removeItem('user_info');
      
      // Notify app or redirect to login if on protected route
      if (window.location.pathname.includes('/citizen/') || 
          window.location.pathname.includes('/officer/') || 
          window.location.pathname.includes('/admin/')) {
        window.location.href = '/login.html?expired=1';
      }
      throw new Error('Unauthorized session. Please log in again.');
    }

    const contentType = response.headers.get('content-type');
    let data;
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = { message: await response.text() };
    }

    if (!response.ok) {
      const errorMsg = data.message || data.error || `HTTP error ${response.status}`;
      throw new Error(errorMsg);
    }

    return data;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
    
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...this.getHeaders(options.isFormData),
          ...(options.headers || {})
        }
      });
      
      // Clear connection banner if request succeeds
      if (window.appUI) {
        window.appUI.setConnectionStatus(true);
      }

      return await this.handleResponse(response);
    } catch (error) {
      console.warn(`[API] Call to ${url} failed:`, error.message);
      
      // If network error (unreachable backend server)
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError') || error.name === 'TypeError') {
        if (window.appUI) {
          window.appUI.setConnectionStatus(false, this.baseUrl);
        }
        throw new Error(`Unable to connect to the backend server at ${this.baseUrl}. Please ensure the Node.js/Express server is running.`);
      }
      
      throw error;
    }
  }

  // HTTP GET
  async get(endpoint, params = null) {
    let url = endpoint;
    if (params) {
      const query = new URLSearchParams(params).toString();
      if (query) url += `?${query}`;
    }
    return this.request(url, { method: 'GET' });
  }

  // HTTP POST
  async post(endpoint, body) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body)
    });
  }

  // HTTP PUT
  async put(endpoint, body) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body)
    });
  }

  // HTTP PATCH
  async patch(endpoint, body) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body)
    });
  }

  // HTTP DELETE
  async delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }

  // Multipart Form Data Upload (e.g. Complaint evidence images via Multer)
  async upload(endpoint, formData) {
    return this.request(endpoint, {
      method: 'POST',
      body: formData,
      isFormData: true
    });
  }

  // Health check
  async checkHealth() {
    try {
      const data = await this.get('/health');
      return { connected: true, data };
    } catch (err) {
      return { connected: false, error: err.message };
    }
  }
}

export const api = new ApiService();
window.apiService = api; // Global fallback for script tag compatibility
