import { api } from './api.js';
import { auth } from './auth.js';
import { appUI } from './app.js';
import { validator } from './validation.js';

/**
 * Municipal Officer Dashboard & Complaint Resolution JS
 */

export function initOfficerDashboard() {
  if (!auth.requireAuth(['officer'])) return;

  const user = auth.getUser();
  if (user) {
    const nameEl = document.getElementById('officer-name-display');
    const deptEl = document.getElementById('officer-dept-display');
    const idEl = document.getElementById('officer-id-display');

    if (nameEl) nameEl.textContent = user.name || user.email || 'Officer';
    if (deptEl) deptEl.textContent = user.department?.name || user.departmentName || user.department || 'Municipal Operations';
    if (idEl) idEl.textContent = user._id || user.id || 'N/A';
  }

  loadOfficerStatsAndComplaints();
}

async function loadOfficerStatsAndComplaints() {
  const totalEl = document.getElementById('officer-stat-total');
  const pendingEl = document.getElementById('officer-stat-pending');
  const inProgressEl = document.getElementById('officer-stat-in-progress');
  const resolvedEl = document.getElementById('officer-stat-resolved');
  const closedEl = document.getElementById('officer-stat-closed');
  const tableBody = document.getElementById('officer-recent-tbody');

  try {
    let stats = { total: 0, pending: 0, assigned: 0, inProgress: 0, resolved: 0, closed: 0 };
    let complaints = [];

    try {
      const res = await api.get('/officer/dashboard');
      if (res && res.stats) stats = res.stats;
      if (res && res.complaints) complaints = res.complaints;
    } catch (e1) {
      // Fallback endpoint GET /officer/complaints
      const res = await api.get('/officer/complaints');
      complaints = res.complaints || res.data || (Array.isArray(res) ? res : []);

      stats.total = complaints.length;
      complaints.forEach(c => {
        const s = (c.status || 'pending').toLowerCase();
        if (s === 'pending') stats.pending++;
        else if (s === 'assigned') stats.assigned++;
        else if (s.includes('progress')) stats.inProgress++;
        else if (s === 'resolved') stats.resolved++;
        else if (s === 'closed') stats.closed++;
      });
    }

    if (totalEl) totalEl.textContent = stats.total || 0;
    if (pendingEl) pendingEl.textContent = (stats.pending || 0) + (stats.assigned || 0);
    if (inProgressEl) inProgressEl.textContent = stats.inProgress || 0;
    if (resolvedEl) resolvedEl.textContent = stats.resolved || 0;
    if (closedEl) closedEl.textContent = stats.closed || 0;

    if (tableBody) {
      if (!complaints.length) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="7">
              <div class="empty-state" style="border:none; padding:2.5rem 0;">
                <div class="empty-state-icon">👮</div>
                <h4 class="empty-state-title">No assigned complaints found.</h4>
                <p class="empty-state-desc">There are 0 complaints assigned to your officer queue at this time.</p>
              </div>
            </td>
          </tr>
        `;
        return;
      }

      tableBody.innerHTML = complaints.map(c => {
        const id = c._id || c.id;
        const status = c.status || 'Assigned';
        let badgeClass = 'badge-pending';
        if (status.toLowerCase() === 'assigned') badgeClass = 'badge-assigned';
        if (status.toLowerCase().includes('progress')) badgeClass = 'badge-in-progress';
        if (status.toLowerCase() === 'resolved') badgeClass = 'badge-resolved';

        return `
          <tr>
            <td style="font-weight:600; font-family:monospace;">${id.substring(0, 8)}...</td>
            <td style="font-weight:600;">${c.title}</td>
            <td>${c.category || 'General'}</td>
            <td><span class="badge priority-${(c.priority || 'medium').toLowerCase()}">${c.priority || 'Medium'}</span></td>
            <td>${c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A'}</td>
            <td><span class="badge ${badgeClass}">${status}</span></td>
            <td>
              <a href="/officer/complaint-details.html?id=${id}" class="btn-action btn-action-primary">Process Complaint</a>
            </td>
          </tr>
        `;
      }).join('');
    }

  } catch (err) {
    if (tableBody) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7">
            <div class="empty-state" style="border:none; color:#dc2626;">
              <h4 class="empty-state-title">Unable to fetch officer complaints</h4>
              <p class="empty-state-desc">${err.message}</p>
            </div>
          </td>
        </tr>
      `;
    }
  }
}

// Initialize Officer Complaint Resolution View & Actions
export function initOfficerComplaintDetails() {
  if (!auth.requireAuth(['officer'])) return;

  const urlParams = new URLSearchParams(window.location.search);
  const complaintId = urlParams.get('id');
  const detailsContainer = document.getElementById('officer-complaint-container');

  if (!complaintId || !detailsContainer) return;

  loadOfficerComplaintData(complaintId);

  async function loadOfficerComplaintData(id) {
    detailsContainer.innerHTML = `<div style="text-align:center; padding:3rem;"><div class="spinner"></div><br/>Loading complaint records...</div>`;

    try {
      let data;
      try {
        data = await api.get(`/officer/complaints/${id}`);
      } catch (e1) {
        data = await api.get(`/complaints/${id}`);
      }

      const c = data.complaint || data.data || data;
      if (!c || (!c._id && !c.id)) throw new Error('Complaint record not found.');

      renderOfficerResolutionView(c, detailsContainer);

    } catch (err) {
      detailsContainer.innerHTML = `
        <div class="empty-state">
          <h3 class="empty-state-title">Unable to view complaint</h3>
          <p class="empty-state-desc">${err.message}</p>
          <a href="/officer/dashboard.html" class="btn-action" style="margin-top:1rem;">Return to Dashboard</a>
        </div>
      `;
    }
  }
}

function renderOfficerResolutionView(c, container) {
  const id = c._id || c.id;
  const status = c.status || 'Pending';

  container.innerHTML = `
    <div class="card" style="margin-bottom:1.5rem;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:1px solid var(--color-gray-200); padding-bottom:1rem; margin-bottom:1rem; flex-wrap:wrap; gap:1rem;">
        <div>
          <span style="font-size:0.75rem; font-weight:700; color:var(--color-gray-600); text-transform:uppercase;">OFFICIAL COMPLAINT ID: ${id}</span>
          <h2 style="font-size:1.5rem; font-weight:700; color:var(--color-navy-900); margin:0.25rem 0;">${c.title}</h2>
          <div style="font-size:0.875rem; color:var(--color-gray-600);">Category: ${c.category || 'General'} | Submitted: ${c.createdAt ? new Date(c.createdAt).toLocaleString() : 'N/A'}</div>
        </div>
        <div>
          <span class="badge badge-${status.toLowerCase().replace(' ', '-')}" style="font-size:0.875rem; padding:0.375rem 0.875rem;">${status}</span>
        </div>
      </div>

      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:1.5rem;" class="responsive-grid">
        <div>
          <h4 style="font-size:0.875rem; font-weight:700; color:var(--color-navy-900); margin-bottom:0.5rem;">Citizen Report & Location</h4>
          <p style="font-size:0.875rem; background:var(--color-gray-50); padding:0.875rem; border-radius:6px; border:1px solid var(--color-gray-200); margin-bottom:0.75rem;">
            ${c.description || 'No description provided.'}
          </p>
          <p style="font-size:0.875rem; margin-bottom:0.5rem;"><strong>Location/Landmark:</strong> ${c.location || 'N/A'}</p>
          <p style="font-size:0.875rem; margin-bottom:0.5rem;"><strong>Priority:</strong> <span class="badge priority-${(c.priority || 'medium').toLowerCase()}">${c.priority || 'Medium'}</span></p>
          
          ${c.imageUrl || c.evidenceUrl ? `
            <div style="margin-top:0.75rem;">
              <strong style="font-size:0.8125rem;">Citizen Evidence Image:</strong>
              <div style="margin-top:0.375rem;"><a href="${c.imageUrl || c.evidenceUrl}" target="_blank"><img src="${c.imageUrl || c.evidenceUrl}" style="max-width:100%; max-height:200px; border-radius:6px; border:1px solid var(--color-gray-300);" /></a></div>
            </div>
          ` : ''}
        </div>

        <div>
          <h4 style="font-size:0.875rem; font-weight:700; color:var(--color-navy-900); margin-bottom:0.5rem;">Officer Action Panel</h4>
          
          <form id="officer-update-status-form" style="background:var(--color-gray-50); padding:1.25rem; border-radius:8px; border:1px solid var(--color-gray-200);">
            <div class="form-group">
              <label class="form-label" for="update-status-select">Update Resolution Status</label>
              <select id="update-status-select" class="form-control">
                <option value="In Progress" ${status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                <option value="Resolved" ${status === 'Resolved' ? 'selected' : ''}>Resolved (Complete)</option>
                <option value="Rejected" ${status === 'Rejected' ? 'selected' : ''}>Reject Complaint</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="resolution-remarks">Official Resolution Remarks</label>
              <textarea id="resolution-remarks" class="form-control" placeholder="Enter details of field inspection, work done, or reasons for status change...">${c.resolutionRemarks || c.remarks || ''}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label" for="resolution-evidence-file">Upload Work Completion Evidence Photo (Optional)</label>
              <input type="file" id="resolution-evidence-file" class="form-control" accept="image/jpeg,image/png,image/webp" />
            </div>

            <button type="submit" id="save-resolution-btn" class="nav-btn-primary" style="width:100%; justify-content:center; padding:0.75rem; font-size:0.9375rem;">
              Submit Officer Update
            </button>
          </form>
        </div>
      </div>
    </div>
  `;

  // Attach submit listener
  const form = document.getElementById('officer-update-status-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const statusSelect = document.getElementById('update-status-select');
      const remarksText = document.getElementById('resolution-remarks');
      const fileInput = document.getElementById('resolution-evidence-file');
      const btn = document.getElementById('save-resolution-btn');

      try {
        btn.disabled = true;
        btn.textContent = 'Updating...';

        const formData = new FormData();
        formData.append('status', statusSelect.value);
        formData.append('resolutionRemarks', remarksText.value.trim());
        formData.append('remarks', remarksText.value.trim());

        if (fileInput && fileInput.files.length) {
          const check = validator.validateImageFile(fileInput.files[0]);
          if (!check.valid) {
            appUI.showToast(check.message, 'error');
            btn.disabled = false;
            btn.textContent = 'Submit Officer Update';
            return;
          }
          formData.append('resolutionImage', fileInput.files[0]);
          formData.append('image', fileInput.files[0]);
        }

        // Try multipart endpoint or status endpoint
        try {
          await api.upload(`/officer/complaints/${id}/resolution`, formData);
        } catch (e1) {
          try {
            await api.put(`/officer/complaints/${id}/status`, {
              status: statusSelect.value,
              remarks: remarksText.value.trim(),
              resolutionRemarks: remarksText.value.trim()
            });
          } catch (e2) {
            await api.put(`/complaints/${id}`, {
              status: statusSelect.value,
              resolutionRemarks: remarksText.value.trim()
            });
          }
        }

        appUI.showToast('Officer status update recorded successfully!', 'success');
        window.location.reload();

      } catch (err) {
        appUI.showToast(`Failed to update complaint: ${err.message}`, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Submit Officer Update';
      }
    });
  }
}
