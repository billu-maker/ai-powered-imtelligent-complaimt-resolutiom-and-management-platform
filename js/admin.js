import { api } from './api.js';
import { auth } from './auth.js';
import { appUI } from './app.js';

/**
 * Municipal Administration Dashboard, Officer & Department Management JS
 */

export function initAdminDashboard() {
  if (!auth.requireAuth(['admin'])) return;

  loadAdminStats();
}

async function loadAdminStats() {
  const totalEl = document.getElementById('admin-stat-total');
  const pendingEl = document.getElementById('admin-stat-pending');
  const inProgressEl = document.getElementById('admin-stat-in-progress');
  const resolvedEl = document.getElementById('admin-stat-resolved');
  const rateEl = document.getElementById('admin-stat-rate');
  const recentTable = document.getElementById('admin-recent-tbody');
  const deptListEl = document.getElementById('admin-dept-breakdown');

  try {
    let stats = { total: 0, pending: 0, assigned: 0, inProgress: 0, resolved: 0, closed: 0, resolutionRate: '0%' };
    let complaints = [];

    try {
      const res = await api.get('/admin/dashboard');
      if (res && res.stats) stats = res.stats;
      if (res && res.recentComplaints) complaints = res.recentComplaints;
    } catch (e1) {
      // Fallback: calculate directly from master complaints API
      const res = await api.get('/complaints');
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

      const totalResolved = stats.resolved + stats.closed;
      stats.resolutionRate = stats.total > 0 ? Math.round((totalResolved / stats.total) * 100) + '%' : '0%';
    }

    if (totalEl) totalEl.textContent = stats.total || 0;
    if (pendingEl) pendingEl.textContent = stats.pending || 0;
    if (inProgressEl) inProgressEl.textContent = (stats.inProgress || 0) + (stats.assigned || 0);
    if (resolvedEl) resolvedEl.textContent = stats.resolved || 0;
    if (rateEl) rateEl.textContent = stats.resolutionRate || '0%';

    // Render Recent Master Complaints Table
    if (recentTable) {
      if (!complaints.length) {
        recentTable.innerHTML = `
          <tr>
            <td colspan="7">
              <div class="empty-state" style="border:none; padding:2.5rem 0;">
                <div class="empty-state-icon">🏛️</div>
                <h4 class="empty-state-title">No complaints found.</h4>
                <p class="empty-state-desc">There are 0 complaint records in the database.</p>
              </div>
            </td>
          </tr>
        `;
      } else {
        recentTable.innerHTML = complaints.slice(0, 8).map(c => {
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
              <td>${c.department?.name || c.department || 'Unassigned'}</td>
              <td>${c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A'}</td>
              <td><span class="badge ${badgeClass}">${status}</span></td>
              <td>
                <a href="/admin/complaints.html?id=${id}" class="btn-action">Manage</a>
              </td>
            </tr>
          `;
        }).join('');
      }
    }

    // Load Department Breakdown
    if (deptListEl) {
      loadDepartmentBreakdownList(deptListEl, complaints);
    }

  } catch (err) {
    if (recentTable) {
      recentTable.innerHTML = `<tr><td colspan="7" style="color:#dc2626; text-align:center; padding:2rem;">Failed to fetch statistics: ${err.message}</td></tr>`;
    }
  }
}

function loadDepartmentBreakdownList(container, complaints) {
  if (!complaints || complaints.length === 0) {
    container.innerHTML = `<p style="font-size:0.875rem; color:var(--color-gray-600); text-align:center; padding:1.5rem 0;">No complaint data available for departments.</p>`;
    return;
  }

  const deptCounts = {};
  complaints.forEach(c => {
    const dName = c.department?.name || c.department || 'Unassigned';
    deptCounts[dName] = (deptCounts[dName] || 0) + 1;
  });

  container.innerHTML = Object.entries(deptCounts).map(([name, count]) => `
    <div style="display:flex; justify-content:space-between; align-items:center; padding:0.625rem 0; border-bottom:1px solid var(--color-gray-200); font-size:0.875rem;">
      <span style="font-weight:600; color:var(--color-navy-900);">${name}</span>
      <span class="badge badge-assigned">${count} complaints</span>
    </div>
  `).join('');
}

// Master Complaints Management View
export function initAdminComplaints() {
  if (!auth.requireAuth(['admin'])) return;

  const tableBody = document.getElementById('admin-complaints-tbody');
  if (!tableBody) return;

  loadAdminMasterComplaints();

  async function loadAdminMasterComplaints() {
    tableBody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:2rem;"><div class="spinner"></div><br/>Loading master complaint directory...</td></tr>`;

    try {
      let complaints = [];
      try {
        const res = await api.get('/admin/complaints');
        complaints = res.complaints || res.data || (Array.isArray(res) ? res : []);
      } catch (e1) {
        const res = await api.get('/complaints');
        complaints = res.complaints || res.data || (Array.isArray(res) ? res : []);
      }

      if (!complaints.length) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="8">
              <div class="empty-state" style="border:none; padding:3rem 0;">
                <div class="empty-state-icon">📁</div>
                <h4 class="empty-state-title">No complaints found.</h4>
                <p class="empty-state-desc">There are 0 complaints registered in the system database.</p>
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
            <td><span class="badge priority-${(c.priority || 'medium').toLowerCase()}">${c.priority || 'Medium'}</span></td>
            <td>${c.department?.name || c.department || 'Unassigned'}</td>
            <td>${c.assignedOfficer?.name || c.officerName || 'None'}</td>
            <td><span class="badge ${badgeClass}">${status}</span></td>
            <td>
              <button class="btn-action assign-modal-btn" data-id="${id}" data-dept="${c.department?._id || ''}">Assign / Action</button>
            </td>
          </tr>
        `;
      }).join('');

      // Attach assign button event listeners
      document.querySelectorAll('.assign-modal-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const complaintId = e.target.getAttribute('data-id');
          openAssignComplaintModal(complaintId);
        });
      });

    } catch (err) {
      tableBody.innerHTML = `<tr><td colspan="8" style="color:#dc2626; text-align:center; padding:2rem;">Failed to load complaints: ${err.message}</td></tr>`;
    }
  }
}

async function openAssignComplaintModal(complaintId) {
  try {
    let depts = [];
    let officers = [];

    try {
      const dRes = await api.get('/departments');
      depts = dRes.departments || dRes.data || (Array.isArray(dRes) ? dRes : []);
    } catch (e) {}

    try {
      const oRes = await api.get('/officers');
      officers = oRes.officers || oRes.data || (Array.isArray(oRes) ? oRes : []);
    } catch (e) {}

    appUI.showConfirmModal({
      title: 'Assign Department / Officer',
      body: `
        <div class="form-group">
          <label class="form-label" for="assign-dept-select">Assign Municipal Department</label>
          <select id="assign-dept-select" class="form-control">
            <option value="">-- Select Department --</option>
            ${depts.map(d => `<option value="${d._id || d.id || d.name}">${d.name || d.departmentName || d}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="assign-officer-select">Assign Officer</label>
          <select id="assign-officer-select" class="form-control">
            <option value="">-- Select Officer --</option>
            ${officers.map(o => `<option value="${o._id || o.id}">${o.name || o.email} (${o.department?.name || o.department || 'General'})</option>`).join('')}
          </select>
        </div>
      `,
      confirmText: 'Save Assignment',
      onConfirm: async () => {
        const deptVal = document.getElementById('assign-dept-select')?.value;
        const officerVal = document.getElementById('assign-officer-select')?.value;

        try {
          try {
            await api.put(`/admin/complaints/${complaintId}/assign`, {
              department: deptVal,
              assignedOfficer: officerVal,
              status: 'Assigned'
            });
          } catch (e1) {
            await api.put(`/complaints/${complaintId}`, {
              department: deptVal,
              assignedOfficer: officerVal,
              status: 'Assigned'
            });
          }
          appUI.showToast('Complaint assignment saved!', 'success');
          window.location.reload();
        } catch (err) {
          appUI.showToast(`Assignment failed: ${err.message}`, 'error');
        }
      }
    });
  } catch (err) {
    appUI.showToast(`Failed to open assignment window: ${err.message}`, 'error');
  }
}

// Officer Management Page
export function initAdminOfficers() {
  if (!auth.requireAuth(['admin'])) return;

  const tableBody = document.getElementById('admin-officers-tbody');
  const addOfficerBtn = document.getElementById('add-officer-btn');

  if (tableBody) loadOfficersList();

  if (addOfficerBtn) {
    addOfficerBtn.addEventListener('click', () => openAddOfficerModal());
  }

  async function loadOfficersList() {
    tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:2rem;"><div class="spinner"></div><br/>Loading municipal officers...</td></tr>`;

    try {
      let officers = [];
      try {
        const res = await api.get('/admin/officers');
        officers = res.officers || res.data || (Array.isArray(res) ? res : []);
      } catch (e) {
        const res = await api.get('/officers');
        officers = res.officers || res.data || (Array.isArray(res) ? res : []);
      }

      if (!officers.length) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="6">
              <div class="empty-state" style="border:none; padding:3rem 0;">
                <div class="empty-state-icon">👮</div>
                <h4 class="empty-state-title">No officers found.</h4>
                <p class="empty-state-desc">There are 0 registered municipal officers in the database.</p>
              </div>
            </td>
          </tr>
        `;
        return;
      }

      tableBody.innerHTML = officers.map(o => `
        <tr>
          <td style="font-weight:600; font-family:monospace;">${(o._id || o.id || 'N/A').substring(0, 8)}</td>
          <td style="font-weight:600;">${o.name || 'N/A'}</td>
          <td>${o.email || 'N/A'}</td>
          <td>${o.department?.name || o.departmentName || o.department || 'General'}</td>
          <td><span class="badge badge-resolved">Active</span></td>
          <td>
            <button class="btn-action delete-officer-btn" data-id="${o._id || o.id}" style="color:#dc2626;">Remove</button>
          </td>
        </tr>
      `).join('');

      document.querySelectorAll('.delete-officer-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const id = e.target.getAttribute('data-id');
          if (confirm('Are you sure you want to remove this officer?')) {
            try {
              await api.delete(`/admin/officers/${id}`);
              appUI.showToast('Officer removed.', 'success');
              loadOfficersList();
            } catch (err) {
              appUI.showToast(`Removal failed: ${err.message}`, 'error');
            }
          }
        });
      });

    } catch (err) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6">
            <div class="empty-state" style="border:none; padding:2rem 0; color:#dc2626;">
              <h4 class="empty-state-title">No officers found</h4>
              <p class="empty-state-desc">${err.message}</p>
            </div>
          </td>
        </tr>
      `;
    }
  }
}

function openAddOfficerModal() {
  appUI.showConfirmModal({
    title: 'Register New Municipal Officer',
    body: `
      <div class="form-group">
        <label class="form-label" for="new-officer-name">Officer Full Name</label>
        <input type="text" id="new-officer-name" class="form-control" placeholder="e.g. Inspector Sarah Jenkins">
      </div>
      <div class="form-group">
        <label class="form-label" for="new-officer-email">Email Address</label>
        <input type="email" id="new-officer-email" class="form-control" placeholder="officer@municipality.gov">
      </div>
      <div class="form-group">
        <label class="form-label" for="new-officer-password">Password</label>
        <input type="password" id="new-officer-password" class="form-control" placeholder="••••••••">
      </div>
      <div class="form-group">
        <label class="form-label" for="new-officer-dept">Assigned Department</label>
        <input type="text" id="new-officer-dept" class="form-control" placeholder="e.g. Sanitation & Waste Management">
      </div>
    `,
    confirmText: 'Register Officer',
    onConfirm: async () => {
      const name = document.getElementById('new-officer-name').value.trim();
      const email = document.getElementById('new-officer-email').value.trim();
      const password = document.getElementById('new-officer-password').value;
      const department = document.getElementById('new-officer-dept').value.trim();

      if (!name || !email || !password) {
        appUI.showToast('Name, Email, and Password are required.', 'error');
        return;
      }

      try {
        try {
          await api.post('/admin/officers', { name, email, password, department, role: 'Officer' });
        } catch (e1) {
          await api.post('/auth/register', { name, email, password, department, role: 'Officer' });
        }
        appUI.showToast('New officer registered successfully!', 'success');
        window.location.reload();
      } catch (err) {
        appUI.showToast(`Registration failed: ${err.message}`, 'error');
      }
    }
  });
}

// Department Management Page
export function initAdminDepartments() {
  if (!auth.requireAuth(['admin'])) return;

  const tableBody = document.getElementById('admin-depts-tbody');
  const addDeptBtn = document.getElementById('add-dept-btn');

  if (tableBody) loadDepartmentsList();

  if (addDeptBtn) {
    addDeptBtn.addEventListener('click', () => openAddDepartmentModal());
  }

  async function loadDepartmentsList() {
    tableBody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:2rem;"><div class="spinner"></div><br/>Loading departments...</td></tr>`;

    try {
      let depts = [];
      try {
        const res = await api.get('/admin/departments');
        depts = res.departments || res.data || (Array.isArray(res) ? res : []);
      } catch (e) {
        const res = await api.get('/departments');
        depts = res.departments || res.data || (Array.isArray(res) ? res : []);
      }

      if (!depts.length) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="4">
              <div class="empty-state" style="border:none; padding:3rem 0;">
                <div class="empty-state-icon">🏢</div>
                <h4 class="empty-state-title">No departments found.</h4>
                <p class="empty-state-desc">There are 0 municipal departments registered in the database.</p>
              </div>
            </td>
          </tr>
        `;
        return;
      }

      tableBody.innerHTML = depts.map(d => `
        <tr>
          <td style="font-weight:600; font-family:monospace;">${(d._id || d.id || 'N/A').substring(0, 8)}</td>
          <td style="font-weight:600;">${d.name || d.departmentName || d}</td>
          <td>${d.description || 'Municipal Service Department'}</td>
          <td>
            <button class="btn-action delete-dept-btn" data-id="${d._id || d.id}" style="color:#dc2626;">Delete</button>
          </td>
        </tr>
      `).join('');

      document.querySelectorAll('.delete-dept-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const id = e.target.getAttribute('data-id');
          if (confirm('Delete department?')) {
            try {
              await api.delete(`/admin/departments/${id}`);
              appUI.showToast('Department deleted.', 'success');
              loadDepartmentsList();
            } catch (err) {
              appUI.showToast(`Delete failed: ${err.message}`, 'error');
            }
          }
        });
      });

    } catch (err) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="4">
            <div class="empty-state" style="border:none; padding:2rem 0; color:#dc2626;">
              <h4 class="empty-state-title">No departments found</h4>
              <p class="empty-state-desc">${err.message}</p>
            </div>
          </td>
        </tr>
      `;
    }
  }
}

function openAddDepartmentModal() {
  appUI.showConfirmModal({
    title: 'Create Municipal Department',
    body: `
      <div class="form-group">
        <label class="form-label" for="new-dept-name">Department Name</label>
        <input type="text" id="new-dept-name" class="form-control" placeholder="e.g. Roads & Transport Infrastructure">
      </div>
      <div class="form-group">
        <label class="form-label" for="new-dept-desc">Department Description</label>
        <textarea id="new-dept-desc" class="form-control" placeholder="Brief responsibility scope..."></textarea>
      </div>
    `,
    confirmText: 'Create Department',
    onConfirm: async () => {
      const name = document.getElementById('new-dept-name').value.trim();
      const description = document.getElementById('new-dept-desc').value.trim();

      if (!name) {
        appUI.showToast('Department name is required.', 'error');
        return;
      }

      try {
        try {
          await api.post('/admin/departments', { name, description });
        } catch (e1) {
          await api.post('/departments', { name, description });
        }
        appUI.showToast('Department created successfully!', 'success');
        window.location.reload();
      } catch (err) {
        appUI.showToast(`Creation failed: ${err.message}`, 'error');
      }
    }
  });
}
