import { api } from './api.js';
import { auth } from './auth.js';
import { appUI } from './app.js';

/**
 * Citizen Dashboard & Portal Features
 */

export function initCitizenDashboard() {
  if (!auth.requireAuth(['citizen'])) return;

  const user = auth.getUser();
  const welcomeName = document.getElementById('citizen-user-name');
  if (welcomeName && user) {
    welcomeName.textContent = user.name || user.email;
  }

  loadCitizenStatsAndRecent();
}

async function loadCitizenStatsAndRecent() {
  const totalEl = document.getElementById('stat-total');
  const pendingEl = document.getElementById('stat-pending');
  const inProgressEl = document.getElementById('stat-in-progress');
  const resolvedEl = document.getElementById('stat-resolved');
  const closedEl = document.getElementById('stat-closed');
  const tableBody = document.getElementById('citizen-recent-tbody');

  try {
    // Attempt citizen stats endpoint or calculate from citizen complaints API
    let statsData = { total: 0, pending: 0, assigned: 0, inProgress: 0, resolved: 0, closed: 0 };
    let complaintsList = [];

    try {
      const statsRes = await api.get('/citizen/dashboard');
      if (statsRes && statsRes.stats) statsData = statsRes.stats;
      if (statsRes && statsRes.recentComplaints) complaintsList = statsRes.recentComplaints;
    } catch (e1) {
      // Fallback to GET /citizen/complaints or GET /complaints
      const res = await api.get('/citizen/complaints');
      complaintsList = res.complaints || res.data || (Array.isArray(res) ? res : []);

      // Calculate stats directly from real API list
      statsData.total = complaintsList.length;
      complaintsList.forEach(c => {
        const s = (c.status || 'pending').toLowerCase();
        if (s === 'pending') statsData.pending++;
        else if (s === 'assigned') statsData.assigned++;
        else if (s.includes('progress')) statsData.inProgress++;
        else if (s === 'resolved') statsData.resolved++;
        else if (s === 'closed') statsData.closed++;
      });
    }

    // Update Stat Cards (Defaults to 0 if database is empty!)
    if (totalEl) totalEl.textContent = statsData.total || 0;
    if (pendingEl) pendingEl.textContent = statsData.pending || 0;
    if (inProgressEl) inProgressEl.textContent = (statsData.inProgress || 0) + (statsData.assigned || 0);
    if (resolvedEl) resolvedEl.textContent = statsData.resolved || 0;
    if (closedEl) closedEl.textContent = statsData.closed || 0;

    // Render Recent Complaints Table
    if (tableBody) {
      if (!complaintsList || complaintsList.length === 0) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="6">
              <div class="empty-state" style="border:none; padding:2.5rem 0;">
                <div class="empty-state-icon">📝</div>
                <h4 class="empty-state-title">You have not submitted any complaints yet.</h4>
                <p class="empty-state-desc">Use the "File New Complaint" button to report municipal issues in your area.</p>
                <div style="margin-top:1.25rem;">
                  <a href="/complaint.html" class="nav-btn-primary" style="font-size:0.875rem;">File a Complaint</a>
                </div>
              </div>
            </td>
          </tr>
        `;
        return;
      }

      tableBody.innerHTML = complaintsList.slice(0, 5).map(c => {
        const id = c._id || c.id;
        const status = c.status || 'Pending';
        let badgeClass = 'badge-pending';
        if (status.toLowerCase() === 'assigned') badgeClass = 'badge-assigned';
        if (status.toLowerCase().includes('progress')) badgeClass = 'badge-in-progress';
        if (status.toLowerCase() === 'resolved') badgeClass = 'badge-resolved';

        return `
          <tr>
            <td style="font-weight:600; font-family:monospace;">${id.substring(0, 8)}...</td>
            <td style="font-weight:600;">${c.title}</td>
            <td>${c.category || 'General'}</td>
            <td>${c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A'}</td>
            <td><span class="badge ${badgeClass}">${status}</span></td>
            <td>
              <a href="/citizen/complaint-details.html?id=${id}" class="btn-action">View Status</a>
            </td>
          </tr>
        `;
      }).join('');
    }

  } catch (err) {
    if (tableBody) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6">
            <div class="empty-state" style="border:none; color:#dc2626;">
              <h4 class="empty-state-title">Unable to fetch dashboard data</h4>
              <p class="empty-state-desc">${err.message}</p>
            </div>
          </td>
        </tr>
      `;
    }
  }
}

export function initCitizenComplaintsList() {
  if (!auth.requireAuth(['citizen'])) return;
  
  const tableBody = document.getElementById('citizen-all-tbody');
  if (!tableBody) return;

  loadCitizenComplaintsList();

  async function loadCitizenComplaintsList() {
    tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:2rem;"><div class="spinner"></div><br/>Loading your complaints...</td></tr>`;

    try {
      const res = await api.get('/citizen/complaints');
      const complaints = res.complaints || res.data || (Array.isArray(res) ? res : []);

      if (!complaints.length) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="6">
              <div class="empty-state" style="border:none; padding:2.5rem 0;">
                <div class="empty-state-icon">📋</div>
                <h4 class="empty-state-title">No complaints found.</h4>
                <p class="empty-state-desc">You have not submitted any complaints yet.</p>
              </div>
            </td>
          </tr>
        `;
        return;
      }

      tableBody.innerHTML = complaints.map(c => {
        const id = c._id || c.id;
        const status = c.status || 'Pending';
        let badgeClass = 'badge-pending';
        if (status.toLowerCase() === 'assigned') badgeClass = 'badge-assigned';
        if (status.toLowerCase().includes('progress')) badgeClass = 'badge-in-progress';
        if (status.toLowerCase() === 'resolved') badgeClass = 'badge-resolved';

        return `
          <tr>
            <td style="font-weight:600; font-family:monospace;">${id}</td>
            <td style="font-weight:600;">${c.title}</td>
            <td>${c.category || 'General'}</td>
            <td>${c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A'}</td>
            <td><span class="badge ${badgeClass}">${status}</span></td>
            <td>
              <a href="/citizen/complaint-details.html?id=${id}" class="btn-action btn-action-primary">View Details</a>
            </td>
          </tr>
        `;
      }).join('');

    } catch (err) {
      tableBody.innerHTML = `<tr><td colspan="6" style="color:#dc2626; text-align:center; padding:2rem;">Failed to load complaints: ${err.message}</td></tr>`;
    }
  }
}

export function initCitizenProfile() {
  if (!auth.requireAuth(['citizen', 'officer', 'admin'])) return;

  const user = auth.getUser();
  if (!user) return;

  const nameInput = document.getElementById('profile-name');
  const emailInput = document.getElementById('profile-email');
  const phoneInput = document.getElementById('profile-phone');
  const roleBadge = document.getElementById('profile-role-badge');

  if (nameInput) nameInput.value = user.name || '';
  if (emailInput) emailInput.value = user.email || '';
  if (phoneInput) phoneInput.value = user.phone || '';
  if (roleBadge) roleBadge.textContent = user.role || 'Citizen';

  const form = document.getElementById('profile-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const updated = {
          name: nameInput.value.trim(),
          phone: phoneInput ? phoneInput.value.trim() : undefined
        };

        const res = await api.put('/users/profile', updated);
        const newUser = res.user || res.data || { ...user, ...updated };
        localStorage.setItem('user_info', JSON.stringify(newUser));
        
        appUI.showToast('Profile updated successfully!', 'success');
        auth.updateHeaderUI();
      } catch (err) {
        appUI.showToast(`Update failed: ${err.message}`, 'error');
      }
    });
  }
}
