// ============================================================
// PayRakshak frontend — vanilla JS, fetch + DOM manipulation
// ============================================================

const API_BASE = "/api";

const state = {
  reports: [],
  meta: { incidentTypes: [], statusValues: [] },
  filters: { search: "", status: "", incidentType: "" },
  activeReportId: null,
};

// ---------- small helpers ----------
const $ = (sel, scope = document) => scope.querySelector(sel);
const $$ = (sel, scope = document) => Array.from(scope.querySelectorAll(sel));

function slug(str) {
  return String(str).toLowerCase().replace(/\s+/g, "-");
}

function formatCurrency(amount) {
  return "₹" + Number(amount).toLocaleString("en-IN");
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateTime(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function caseId(id) {
  return "CASE-" + String(id).padStart(4, "0");
}

function debounce(fn, delay) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
}

// ---------- toasts ----------
function showToast(message, type = "info") {
  const stack = $("#toast-stack");
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  stack.appendChild(toast);
  setTimeout(() => toast.remove(), 3800);
}

// ---------- navigation between views ----------
function switchView(viewName) {
  $$(".view").forEach((v) => v.setAttribute("hidden", ""));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.removeAttribute("hidden");

  $$(".topnav__link").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.view === viewName);
  });

  if (viewName === "browse") loadReports();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.addEventListener("click", (e) => {
  const navBtn = e.target.closest("[data-view]");
  if (navBtn) switchView(navBtn.dataset.view);
});

// ============================================================
// META (incident types / status values) — populates dropdowns
// ============================================================
async function loadMeta() {
  try {
    const res = await fetch(`${API_BASE}/meta`);
    const json = await res.json();
    state.meta = json.data;

    const typeSelect = $("#incidentType");
    const filterType = $("#filter-type");
    const filterStatus = $("#filter-status");

    state.meta.incidentTypes.forEach((type) => {
      typeSelect.insertAdjacentHTML("beforeend", `<option value="${type}">${type}</option>`);
      filterType.insertAdjacentHTML("beforeend", `<option value="${type}">${type}</option>`);
    });

    state.meta.statusValues.forEach((status) => {
      filterStatus.insertAdjacentHTML("beforeend", `<option value="${status}">${status}</option>`);
    });
  } catch (err) {
    console.error("Failed to load meta", err);
  }
}

// ============================================================
// LOAD + RENDER REPORTS
// ============================================================
async function loadReports() {
  const grid = $("#case-grid");
  grid.setAttribute("aria-busy", "true");

  const params = new URLSearchParams();
  if (state.filters.search) params.set("search", state.filters.search);
  if (state.filters.status) params.set("status", state.filters.status);
  if (state.filters.incidentType) params.set("incidentType", state.filters.incidentType);

  try {
    const res = await fetch(`${API_BASE}/reports?${params.toString()}`);
    const json = await res.json();
    state.reports = json.data || [];
    renderCards(state.reports);
    updateHeroStats();
  } catch (err) {
    console.error(err);
    showToast("Could not load reports. Is the server running?", "error");
  } finally {
    grid.removeAttribute("aria-busy");
  }
}

function renderCards(reports) {
  const grid = $("#case-grid");
  const emptyState = $("#empty-state");
  const resultCount = $("#result-count");

  resultCount.textContent = `${reports.length} case${reports.length === 1 ? "" : "s"} found`;

  if (reports.length === 0) {
    grid.innerHTML = "";
    emptyState.removeAttribute("hidden");
    return;
  }
  emptyState.setAttribute("hidden", "");

  grid.innerHTML = reports
    .map(
      (r) => `
    <article class="case-card case-card--${slug(r.status)}" data-id="${r.id}" tabindex="0" role="button" aria-label="View details for ${caseId(r.id)}">
      <div class="case-card__top">
        <span class="case-card__id">${caseId(r.id)}</span>
        <span class="status-pill status-pill--${slug(r.status)}">${r.status}</span>
      </div>
      <div>
        <div class="case-card__name">${escapeHtml(r.reporterName)}</div>
        <div class="case-card__type">${escapeHtml(r.incidentType)}</div>
      </div>
      <p class="case-card__desc">${escapeHtml(r.description)}</p>
      <div class="case-card__meta">
        <span>${formatDate(r.incidentDate)}</span>
        <span class="case-card__amount">${formatCurrency(r.amount)}</span>
      </div>
    </article>
  `
    )
    .join("");

  $$(".case-card", grid).forEach((card) => {
    card.addEventListener("click", () => openDetails(Number(card.dataset.id)));
    card.addEventListener("keypress", (e) => {
      if (e.key === "Enter") openDetails(Number(card.dataset.id));
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}

async function updateHeroStats() {
  try {
    const res = await fetch(`${API_BASE}/reports`);
    const json = await res.json();
    const all = json.data || [];
    $("#stat-total").textContent = all.length;
    $("#stat-pending").textContent = all.filter((r) => r.status === "Pending").length;
    $("#stat-review").textContent = all.filter((r) => r.status === "Under Review").length;
    $("#stat-resolved").textContent = all.filter((r) => r.status === "Resolved").length;
  } catch (err) {
    // Non-critical — leave placeholders
  }
}

// ---------- search & filters ----------
$("#search-input").addEventListener(
  "input",
  debounce((e) => {
    state.filters.search = e.target.value.trim();
    loadReports();
  }, 300)
);
$("#filter-status").addEventListener("change", (e) => {
  state.filters.status = e.target.value;
  loadReports();
});
$("#filter-type").addEventListener("change", (e) => {
  state.filters.incidentType = e.target.value;
  loadReports();
});
$("#refresh-btn").addEventListener("click", loadReports);

// ============================================================
// FORM VALIDATION + SUBMIT
// ============================================================
const MOBILE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validators = {
  reporterName: (v) => (v.trim().length >= 2 ? "" : "Enter your full name (at least 2 characters)."),
  contactNumber: (v) => (MOBILE_REGEX.test(v.trim()) ? "" : "Enter a valid 10-digit mobile number."),
  email: (v) => (!v || EMAIL_REGEX.test(v.trim()) ? "" : "Enter a valid email address."),
  incidentDate: (v) => {
    if (!v) return "Select the date of the incident.";
    if (new Date(v) > new Date()) return "Date can't be in the future.";
    return "";
  },
  incidentType: (v) => (v ? "" : "Select an incident category."),
  amount: (v) => (v && Number(v) > 0 ? "" : "Enter an amount greater than 0."),
  description: (v) => (v.trim().length >= 10 ? "" : "Add a few more details (at least 10 characters)."),
};

function setFieldError(name, message) {
  const field = document.getElementById(name)?.closest(".field");
  const errorEl = $(`[data-error-for="${name}"]`);
  if (!field || !errorEl) return;
  field.classList.toggle("has-error", Boolean(message));
  errorEl.textContent = message;
}

function validateForm(form) {
  let isValid = true;
  const data = Object.fromEntries(new FormData(form).entries());

  Object.entries(validators).forEach(([name, fn]) => {
    const message = fn(data[name] || "");
    setFieldError(name, message);
    if (message) isValid = false;
  });

  return { isValid, data };
}

const reportForm = $("#report-form");

// live-validate on blur for a smoother experience
Object.keys(validators).forEach((name) => {
  const el = document.getElementById(name);
  if (!el) return;
  el.addEventListener("blur", () => {
    const message = validators[name](el.value || "");
    setFieldError(name, message);
  });
});

reportForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const { isValid, data } = validateForm(reportForm);
  if (!isValid) {
    showToast("Please fix the highlighted fields.", "error");
    return;
  }

  const submitBtn = reportForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = "Submitting…";

  try {
    const res = await fetch(`${API_BASE}/reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();

    if (!res.ok) {
      showToast(json.message || "Could not submit report.", "error");
      (json.errors || []).forEach((msg) => console.warn(msg));
      return;
    }

    showToast(`Report filed as ${caseId(json.data.id)}.`, "success");
    reportForm.reset();
    Object.keys(validators).forEach((name) => setFieldError(name, ""));
    switchView("browse");
  } catch (err) {
    console.error(err);
    showToast("Network error — is the backend running on port 3001?", "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit report";
  }
});

$("#reset-form-btn").addEventListener("click", () => {
  Object.keys(validators).forEach((name) => setFieldError(name, ""));
});

// ============================================================
// DETAILS / EDIT / STATUS / DELETE MODAL
// ============================================================
const modalBackdrop = $("#modal-backdrop");
const modalBody = $("#modal-body");

function closeModal() {
  modalBackdrop.setAttribute("hidden", "");
  modalBody.innerHTML = "";
  state.activeReportId = null;
}
$("#modal-close").addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", (e) => {
  if (e.target === modalBackdrop) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modalBackdrop.hasAttribute("hidden")) closeModal();
});

async function openDetails(id) {
  state.activeReportId = id;
  try {
    const res = await fetch(`${API_BASE}/reports/${id}`);
    const json = await res.json();
    if (!res.ok) {
      showToast(json.message || "Report not found.", "error");
      return;
    }
    renderDetailView(json.data);
    modalBackdrop.removeAttribute("hidden");
  } catch (err) {
    showToast("Could not load report details.", "error");
  }
}

function renderDetailView(r) {
  modalBody.innerHTML = `
    <p class="eyebrow">${caseId(r.id)}</p>
    <h2 id="modal-title">${escapeHtml(r.reporterName)}</h2>
    <span class="status-pill status-pill--${slug(r.status)}">${r.status}</span>

    <dl style="margin-top:18px;">
      <div class="detail-row"><dt>Incident type</dt><dd>${escapeHtml(r.incidentType)}</dd></div>
      <div class="detail-row"><dt>Amount involved</dt><dd>${formatCurrency(r.amount)}</dd></div>
      <div class="detail-row"><dt>Incident date</dt><dd>${formatDate(r.incidentDate)}</dd></div>
      <div class="detail-row"><dt>Mobile number</dt><dd>${escapeHtml(r.contactNumber)}</dd></div>
      <div class="detail-row"><dt>Email</dt><dd>${escapeHtml(r.email) || "—"}</dd></div>
      <div class="detail-row"><dt>Transaction ref.</dt><dd>${escapeHtml(r.transactionRef) || "—"}</dd></div>
      <div class="detail-row"><dt>Suspicious UPI ID</dt><dd>${escapeHtml(r.scammerUpiId) || "—"}</dd></div>
      <div class="detail-row"><dt>Filed on</dt><dd>${formatDateTime(r.createdAt)}</dd></div>
      <div class="detail-row"><dt>Last updated</dt><dd>${formatDateTime(r.updatedAt)}</dd></div>
    </dl>

    <p class="detail-desc">${escapeHtml(r.description)}</p>

    <div class="status-select-inline">
      <label for="status-select"><strong>Update status:</strong></label>
      <select id="status-select">
        ${state.meta.statusValues.map((s) => `<option value="${s}" ${s === r.status ? "selected" : ""}>${s}</option>`).join("")}
      </select>
    </div>

    <div class="modal-actions">
      <button class="btn btn--primary btn--small" id="edit-btn" type="button">Edit details</button>
      <button class="btn btn--danger btn--small" id="delete-btn" type="button">Delete report</button>
    </div>
  `;

  $("#status-select").addEventListener("change", async (e) => {
    await updateStatus(r.id, e.target.value);
  });
  $("#edit-btn").addEventListener("click", () => renderEditView(r));
  $("#delete-btn").addEventListener("click", () => confirmDelete(r));
}

async function updateStatus(id, status) {
  try {
    const res = await fetch(`${API_BASE}/reports/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.message || "Could not update status.", "error");
      return;
    }
    showToast(`${caseId(id)} marked ${status}.`, "success");
    loadReports();
  } catch (err) {
    showToast("Network error while updating status.", "error");
  }
}

function renderEditView(r) {
  modalBody.innerHTML = `
    <p class="eyebrow">Editing ${caseId(r.id)}</p>
    <h2 id="modal-title">Edit report</h2>
    <form id="edit-form" class="report-form" style="border:none;padding:0;margin-top:16px;" novalidate>
      <div class="field-grid">
        <div class="field">
          <label for="edit-reporterName">Full name</label>
          <input type="text" id="edit-reporterName" name="reporterName" value="${escapeHtml(r.reporterName)}">
        </div>
        <div class="field">
          <label for="edit-contactNumber">Mobile number</label>
          <input type="tel" id="edit-contactNumber" name="contactNumber" value="${escapeHtml(r.contactNumber)}" maxlength="10">
        </div>
        <div class="field">
          <label for="edit-email">Email</label>
          <input type="email" id="edit-email" name="email" value="${escapeHtml(r.email)}">
        </div>
        <div class="field">
          <label for="edit-incidentDate">Incident date</label>
          <input type="date" id="edit-incidentDate" name="incidentDate" value="${r.incidentDate}">
        </div>
        <div class="field">
          <label for="edit-incidentType">Incident type</label>
          <select id="edit-incidentType" name="incidentType">
            ${state.meta.incidentTypes.map((t) => `<option value="${t}" ${t === r.incidentType ? "selected" : ""}>${t}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label for="edit-amount">Amount (₹)</label>
          <input type="number" id="edit-amount" name="amount" value="${r.amount}" min="1">
        </div>
        <div class="field">
          <label for="edit-transactionRef">Transaction reference</label>
          <input type="text" id="edit-transactionRef" name="transactionRef" value="${escapeHtml(r.transactionRef)}">
        </div>
        <div class="field">
          <label for="edit-scammerUpiId">Suspicious UPI ID</label>
          <input type="text" id="edit-scammerUpiId" name="scammerUpiId" value="${escapeHtml(r.scammerUpiId)}">
        </div>
        <div class="field field--full">
          <label for="edit-description">Description</label>
          <textarea id="edit-description" name="description" rows="4">${escapeHtml(r.description)}</textarea>
        </div>
      </div>
      <div class="modal-actions">
        <button type="submit" class="btn btn--primary btn--small">Save changes</button>
        <button type="button" class="btn btn--ghost btn--small" id="cancel-edit-btn">Cancel</button>
      </div>
    </form>
  `;

  $("#cancel-edit-btn").addEventListener("click", () => renderDetailView(r));

  $("#edit-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());

    if (!MOBILE_REGEX.test(data.contactNumber.trim())) {
      showToast("Enter a valid 10-digit mobile number.", "error");
      return;
    }
    if (data.email && !EMAIL_REGEX.test(data.email.trim())) {
      showToast("Enter a valid email address.", "error");
      return;
    }
    if (!data.amount || Number(data.amount) <= 0) {
      showToast("Amount must be greater than 0.", "error");
      return;
    }
    if (data.description.trim().length < 10) {
      showToast("Description must be at least 10 characters.", "error");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/reports/${r.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.message || "Could not update report.", "error");
        return;
      }
      showToast(`${caseId(r.id)} updated.`, "success");
      renderDetailView(json.data);
      loadReports();
    } catch (err) {
      showToast("Network error while saving changes.", "error");
    }
  });
}

function confirmDelete(r) {
  modalBody.innerHTML = `
    <p class="eyebrow">${caseId(r.id)}</p>
    <h2 id="modal-title">Delete this report?</h2>
    <p style="margin-top:12px;color:var(--ink-soft);">This removes ${escapeHtml(r.reporterName)}'s report permanently. This can't be undone.</p>
    <div class="modal-actions">
      <button class="btn btn--danger btn--small" id="confirm-delete-btn" type="button">Yes, delete it</button>
      <button class="btn btn--ghost btn--small" id="cancel-delete-btn" type="button">Cancel</button>
    </div>
  `;
  $("#cancel-delete-btn").addEventListener("click", () => renderDetailView(r));
  $("#confirm-delete-btn").addEventListener("click", async () => {
    try {
      const res = await fetch(`${API_BASE}/reports/${r.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.message || "Could not delete report.", "error");
        return;
      }
      showToast(`${caseId(r.id)} deleted.`, "success");
      closeModal();
      loadReports();
    } catch (err) {
      showToast("Network error while deleting report.", "error");
    }
  });
}

// ============================================================
// INIT
// ============================================================
(async function init() {
  await loadMeta();
  await loadReports();
})();
