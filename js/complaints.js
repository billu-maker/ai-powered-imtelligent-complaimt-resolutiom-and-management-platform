import { api } from './api.js';
import { validator } from './validation.js';
import { appUI } from './app.js';

/**
 * Complaint Submission, Tracking, and Directory JavaScript
 */

// Initialize Complaint Submission Form
export function initComplaintForm() {
  const form = document.getElementById('complaint-submit-form');
  if (!form) return;

  const dropzone = document.getElementById('image-dropzone');
  const fileInput = document.getElementById('evidence-file-input');
  const previewContainer = document.getElementById('file-preview-container');
  const previewImage = document.getElementById('file-preview-image');
  const previewName = document.getElementById('file-preview-name');
  const removeFileBtn = document.getElementById('remove-file-btn');

  // Drag and drop image upload handlers
  if (dropzone && fileInput) {
    dropzone.addEventListener('click', () => fileInput.click());

    ['dragenter', 'dragover'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
      });
    });

    ['dragleave', 'drop'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
      });
    });

    dropzone.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      const files = dt.files;
      if (files.length) {
        fileInput.files = files;
        handleFileSelection(files[0]);
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (e.target.files.length) {
        handleFileSelection(e.target.files[0]);
      }
    });
  }

  function handleFileSelection(file) {
    const check = validator.validateImageFile(file);
    if (!check.valid) {
      appUI.showToast(check.message, 'error');
      fileInput.value = '';
      if (previewContainer) previewContainer.classList.remove('active');
      return;
    }

    if (previewContainer && previewImage && previewName) {
      const reader = new FileReader();
      reader.onload = (e) => {
        previewImage.src = e.target.result;
        previewName.textContent = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
        previewContainer.classList.add('active');
      };
      reader.readAsDataURL(file);
    }
  }

  if (removeFileBtn) {
    removeFileBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (fileInput) fileInput.value = '';
      if (previewContainer) previewContainer.classList.remove('active');
    });
  }

  // Load Departments or Categories dynamically from backend if available
  loadFormDepartments();

  // Handle Form Submit
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const titleInput = document.getElementById('complaint-title');
    const categorySelect = document.getElementById('complaint-category');
    const locationInput = document.getElementById('complaint-location');
    const descriptionInput = document.getElementById('complaint-description');
    const submitBtn = document.getElementById('submit-complaint-btn');

    let isValid = true;

    if (!titleInput.value.trim()) {
      validator.markInvalid(titleInput, 'Complaint title is required');
      isValid = false;
    } else validator.clearInvalid(titleInput);

    if (!categorySelect.value) {
      validator.markInvalid(categorySelect, 'Please select a category');
      isValid = false;
    } else validator.clearInvalid(categorySelect);

    if (!descriptionInput.value.trim()) {
      validator.markInvalid(descriptionInput, 'Description is required');
      isValid = false;
    } else validator.clearInvalid(descriptionInput);

    if (!isValid) return;

    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner" style="width:16px; height:16px; margin-right:8px;"></span> Submitting Complaint...';

      const formData = new FormData();
      formData.append('title', titleInput.value.trim());
      formData.append('category', categorySelect.value);
      formData.append('location', locationInput.value.trim());
      formData.append('description', descriptionInput.value.trim());

      const departmentSelect = document.getElementById('complaint-department');
      if (departmentSelect && departmentSelect.value) {
        formData.append('department', departmentSelect.value);
      }

      const prioritySelect = document.getElementById('complaint-priority');
      if (prioritySelect && prioritySelect.value) {
        formData.append('priority', prioritySelect.value);
      }

      if (fileInput && fileInput.files.length) {
        formData.append('image', fileInput.files[0]);
        formData.append('evidence', fileInput.files[0]); // Both common field names
      }

      // Real API Submission
      const response = await api.upload('/complaints', formData);

      const createdComplaint = response.complaint || response.data || response;
      const complaintId = createdComplaint._id || createdComplaint.id || response.complaintId;

      appUI.showToast('Complaint submitted successfully!', 'success');

      // Show success modal with actual returned Complaint ID
      appUI.showConfirmModal({
        title: 'Complaint Registered Successfully',
        body: `
          <div style="text-align:center; padding:1rem 0;">
            <div style="font-size:3rem; color:var(--color-emerald-600); margin-bottom:0.5rem;">✓</div>
            <p style="margin-bottom:0.5rem;">Your complaint has been submitted to the municipal resolution workflow.</p>
            <div style="background:var(--color-gray-100); padding:0.75rem; border-radius:8px; font-family:monospace; font-weight:bold; font-size:1.125rem; color:var(--color-navy-900); border:1px solid var(--color-gray-300);">
              Complaint ID: ${complaintId}
            </div>
            <p style="font-size:0.8125rem; color:var(--color-gray-600); margin-top:0.75rem;">Save this Complaint ID to track real-time resolution status.</p>
          </div>
        `,
        confirmText: 'Track Complaint Now',
        onConfirm: () => {
          window.location.href = `/track-complaint.html?id=${complaintId}`;
        }
      });

      form.reset();
      if (previewContainer) previewContainer.classList.remove('active');

    } catch (err) {
      appUI.showToast(`Submission Failed: ${err.message}`, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Submit Official Complaint';
    }
  });
}

async function loadFormDepartments() {
  const deptSelect = document.getElementById('complaint-department');
  if (!deptSelect) return;

  try {
    const res = await api.get('/departments');
    const depts = res.departments || res.data || (Array.isArray(res) ? res : []);
    
    deptSelect.innerHTML = '<option value="">-- Select Department (Optional) --</option>';
    depts.forEach(d => {
      const name = d.name || d.departmentName || d;
      const id = d._id || d.id || name;
      deptSelect.innerHTML += `<option value="${id}">${name}</option>`;
    });
  } catch (err) {
    // If backend has no department API or returns error, keep default select options
  }
}

// Initialize Track Complaint Page
export function initTrackComplaint() {
  const searchForm = document.getElementById('track-search-form');
  const input = document.getElementById('track-id-input');
  const resultContainer = document.getElementById('track-result-container');

  if (!searchForm || !input || !resultContainer) return;

  // Check URL parameters e.g. ?id=64f81a...
  const urlParams = new URLSearchParams(window.location.search);
  const paramId = urlParams.get('id');
  if (paramId) {
    input.value = paramId;
    fetchAndRenderComplaintStatus(paramId);
  }

  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = input.value.trim();
    if (!id) {
      validator.markInvalid(input, 'Please enter a Complaint ID');
      return;
    }
    validator.clearInvalid(input);
    fetchAndRenderComplaintStatus(id);
  });

  async function fetchAndRenderComplaintStatus(complaintId) {
    resultContainer.innerHTML = `
      <div style="text-align:center; padding:3rem 0;">
        <div class="spinner"></div>
        <p style="margin-top:1rem; color:var(--color-gray-600);">Fetching status from municipal server for ID: <strong>${complaintId}</strong>...</p>
      </div>
    `;

    try {
      // Endpoint attempts: /complaints/track/:id or /complaints/:id
      let data;
      try {
        data = await api.get(`/complaints/track/${complaintId}`);
      } catch (e1) {
        data = await api.get(`/complaints/${complaintId}`);
      }

      const c = data.complaint || data.data || data;

      if (!c || (!c._id && !c.id && !c.title)) {
        throw new Error(`No complaint found with ID '${complaintId}'`);
      }

      renderComplaintDetailsAndTimeline(c, resultContainer);

    } catch (err) {
      resultContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon" style="background:#fee2e2; color:#991b1b;">✕</div>
          <h3 class="empty-state-title">Complaint Not Found</h3>
          <p class="empty-state-desc">${err.message}</p>
          <p style="font-size:0.8125rem; color:var(--color-gray-600); margin-top:1rem;">
            Please verify the Complaint ID and try again, or check your connected backend database.
          </p>
        </div>
      `;
    }
  }
}

// Render Status Timeline & Complaint Details
function renderComplaintDetailsAndTimeline(c, container) {
  const status = (c.status || 'Pending').trim();
  
  // Stages: Pending -> Assigned -> In Progress -> Resolved -> Closed
  const stages = [
    { key: 'Pending', label: 'Submitted' },
    { key: 'Assigned', label: 'Assigned' },
    { key: 'In Progress', label: 'In Progress' },
    { key: 'Resolved', label: 'Resolved' },
    { key: 'Closed', label: 'Closed' }
  ];

  let currentStageIndex = 0;
  if (status.toLowerCase() === 'assigned') currentStageIndex = 1;
  else if (status.toLowerCase() === 'in progress' || status.toLowerCase() === 'in-progress') currentStageIndex = 2;
  else if (status.toLowerCase() === 'resolved') currentStageIndex = 3;
  else if (status.toLowerCase() === 'closed') currentStageIndex = 4;
  else if (status.toLowerCase() === 'rejected') currentStageIndex = -1;

  const dateStr = c.createdAt ? new Date(c.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A';
  const updatedDateStr = c.updatedAt ? new Date(c.updatedAt).toLocaleDateString() : dateStr;

  let badgeClass = 'badge-pending';
  if (status.toLowerCase() === 'assigned') badgeClass = 'badge-assigned';
  if (status.toLowerCase().includes('progress')) badgeClass = 'badge-in-progress';
  if (status.toLowerCase() === 'resolved') badgeClass = 'badge-resolved';
  if (status.toLowerCase() === 'closed') badgeClass = 'badge-closed';
  if (status.toLowerCase() === 'rejected') badgeClass = 'badge-rejected';

  // Build Timeline Nodes HTML
  let timelineNodesHtml = '';
  stages.forEach((stg, idx) => {
    let stateClass = '';
    if (currentStageIndex >= 0) {
      if (idx < currentStageIndex) stateClass = 'completed';
      else if (idx === currentStageIndex) stateClass = 'current';
    }

    timelineNodesHtml += `
      <div class="timeline-step ${stateClass}">
        <div class="timeline-node">${idx < currentStageIndex ? '✓' : idx + 1}</div>
        <div class="timeline-label">${stg.label}</div>
        <div class="timeline-date">${idx === currentStageIndex ? 'Current' : (idx < currentStageIndex ? 'Completed' : 'Pending')}</div>
      </div>
    `;
  });

  const progressPercent = currentStageIndex >= 0 ? (currentStageIndex / (stages.length - 1)) * 100 : 0;

  container.innerHTML = `
    <div class="card" style="margin-top:1.5rem;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:1px solid var(--color-gray-200); padding-bottom:1rem; margin-bottom:1.5rem; flex-wrap:wrap; gap:1rem;">
        <div>
          <div style="font-size:0.8125rem; color:var(--color-gray-600); font-weight:600;">COMPLAINT ID: ${c._id || c.id}</div>
          <h2 style="font-size:1.375rem; font-weight:700; color:var(--color-navy-900); margin:0.25rem 0;">${c.title}</h2>
          <div style="font-size:0.875rem; color:var(--color-gray-600);">Category: <strong>${c.category || 'General'}</strong> | Submitted: ${dateStr}</div>
        </div>
        <div>
          <span class="badge ${badgeClass}" style="font-size:0.875rem; padding:0.375rem 0.875rem;">${status}</span>
        </div>
      </div>

      <!-- Timeline Progress -->
      <h3 style="font-size:1rem; font-weight:700; color:var(--color-navy-900); margin-bottom:1rem;">Resolution Progress Timeline</h3>
      
      <div class="timeline">
        <div class="timeline-steps">
          <div class="timeline-progress-bar" style="width: ${progressPercent}%;"></div>
          ${timelineNodesHtml}
        </div>
      </div>

      <!-- Details Grid -->
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:1.5rem; margin-top:2rem;">
        <div style="background:var(--color-gray-50); padding:1.25rem; border-radius:8px; border:1px solid var(--color-gray-200);">
          <h4 style="font-size:0.875rem; font-weight:700; color:var(--color-navy-900); margin-bottom:0.75rem; text-transform:uppercase;">Complaint Information</h4>
          <p style="font-size:0.875rem; color:var(--color-navy-800); margin-bottom:0.5rem;"><strong>Description:</strong> ${c.description || 'N/A'}</p>
          <p style="font-size:0.875rem; color:var(--color-navy-800); margin-bottom:0.5rem;"><strong>Location:</strong> ${c.location || 'N/A'}</p>
          <p style="font-size:0.875rem; color:var(--color-navy-800); margin-bottom:0.5rem;"><strong>Priority:</strong> <span class="badge priority-${(c.priority || 'medium').toLowerCase()}">${c.priority || 'Medium'}</span></p>
          ${c.imageUrl || c.evidenceUrl ? `
            <div style="margin-top:0.75rem;">
              <strong style="font-size:0.8125rem;">Attached Evidence Photo:</strong>
              <div style="margin-top:0.375rem;"><a href="${c.imageUrl || c.evidenceUrl}" target="_blank"><img src="${c.imageUrl || c.evidenceUrl}" style="max-width:100%; max-height:180px; border-radius:6px; border:1px solid var(--color-gray-300);" /></a></div>
            </div>
          ` : ''}
        </div>

        <div style="background:var(--color-gray-50); padding:1.25rem; border-radius:8px; border:1px solid var(--color-gray-200);">
          <h4 style="font-size:0.875rem; font-weight:700; color:var(--color-navy-900); margin-bottom:0.75rem; text-transform:uppercase;">Assignment & Official Remarks</h4>
          <p style="font-size:0.875rem; color:var(--color-navy-800); margin-bottom:0.5rem;"><strong>Department:</strong> ${c.department?.name || c.department || 'Awaiting Assignment'}</p>
          <p style="font-size:0.875rem; color:var(--color-navy-800); margin-bottom:0.5rem;"><strong>Assigned Officer:</strong> ${c.assignedOfficer?.name || c.officerName || 'Unassigned'}</p>
          <p style="font-size:0.875rem; color:var(--color-navy-800); margin-bottom:0.5rem;"><strong>Last Updated:</strong> ${updatedDateStr}</p>

          <div style="margin-top:1rem; padding-top:0.75rem; border-top:1px solid var(--color-gray-300);">
            <strong style="font-size:0.8125rem;">Resolution Remarks:</strong>
            <p style="font-size:0.875rem; color:var(--color-navy-800); margin-top:0.25rem; font-style:${c.resolutionRemarks ? 'normal' : 'italic'};">
              ${c.resolutionRemarks || c.remarks || 'No official remarks added yet.'}
            </p>
            ${c.resolutionImage ? `
              <div style="margin-top:0.75rem;">
                <strong style="font-size:0.8125rem;">Officer Resolution Evidence:</strong>
                <div style="margin-top:0.375rem;"><img src="${c.resolutionImage}" style="max-width:100%; max-height:180px; border-radius:6px; border:1px solid var(--color-emerald-600);" /></div>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    </div>
  `;
}

// Initialize Public Directory Table
export function initPublicComplaints() {
  const tableBody = document.getElementById('public-complaints-tbody');
  if (!tableBody) return;

  loadPublicComplaints();

  const searchInput = document.getElementById('search-complaints-input');
  const categoryFilter = document.getElementById('filter-category-select');
  const statusFilter = document.getElementById('filter-status-select');

  [searchInput, categoryFilter, statusFilter].forEach(el => {
    if (el) el.addEventListener('input', () => loadPublicComplaints());
  });

  async function loadPublicComplaints() {
    tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:2rem;"><div class="spinner"></div><br/>Loading complaints from server...</td></tr>`;

    try {
      const params = {};
      if (searchInput && searchInput.value) params.search = searchInput.value.trim();
      if (categoryFilter && categoryFilter.value) params.category = categoryFilter.value;
      if (statusFilter && statusFilter.value) params.status = statusFilter.value;

      const res = await api.get('/complaints', params);
      const complaints = res.complaints || res.data || (Array.isArray(res) ? res : []);

      if (!complaints.length) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="7">
              <div class="empty-state" style="border:none; padding:2rem 0;">
                <div class="empty-state-icon">📂</div>
                <h4 class="empty-state-title">No complaints found.</h4>
                <p class="empty-state-desc">There are currently 0 complaints matching your criteria in the database.</p>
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
            <td style="font-weight:600; font-family:monospace;">${id.substring(0, 8)}...</td>
            <td style="font-weight:600;">${c.title}</td>
            <td>${c.category || 'General'}</td>
            <td>${c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A'}</td>
            <td><span class="badge ${badgeClass}">${status}</span></td>
            <td>${c.department?.name || c.department || 'Unassigned'}</td>
            <td>
              <a href="/track-complaint.html?id=${id}" class="btn-action">Track Details</a>
            </td>
          </tr>
        `;
      }).join('');

    } catch (err) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7">
            <div class="empty-state" style="border:none; padding:2rem 0; color:#dc2626;">
              <h4 class="empty-state-title">Unable to load complaints</h4>
              <p class="empty-state-desc">${err.message}</p>
            </div>
          </td>
        </tr>
      `;
    }
  }
}
