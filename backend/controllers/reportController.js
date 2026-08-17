import store from "../data/store.js";

// GET /api/reports
// Supports optional query params: search, status, incidentType
function getAllReports(req, res) {
  let reports = store.getAll();
  const { search, status, incidentType } = req.query;

  if (status) {
    reports = reports.filter((r) => r.status.toLowerCase() === String(status).toLowerCase());
  }

  if (incidentType) {
    reports = reports.filter(
      (r) => r.incidentType.toLowerCase() === String(incidentType).toLowerCase()
    );
  }

  if (search) {
    const term = String(search).toLowerCase();
    reports = reports.filter(
      (r) =>
        r.reporterName.toLowerCase().includes(term) ||
        (r.transactionRef || "").toLowerCase().includes(term) ||
        (r.scammerUpiId || "").toLowerCase().includes(term) ||
        r.description.toLowerCase().includes(term)
    );
  }

  // newest first
  reports = [...reports].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.status(200).json({ success: true, count: reports.length, data: reports });
}

// GET /api/reports/:id
function getReportById(req, res) {
  const report = store.getById(req.reportId);
  if (!report) {
    return res.status(404).json({ success: false, message: `Report with id ${req.reportId} not found.` });
  }
  res.status(200).json({ success: true, data: report });
}

// POST /api/reports
function createReport(req, res) {
  const { reporterName, contactNumber, email, incidentDate, transactionRef, scammerUpiId, amount, incidentType, description } = req.body;

  const newReport = store.create({
    reporterName: reporterName.trim(),
    contactNumber: contactNumber.trim(),
    email: (email || "").trim(),
    incidentDate,
    transactionRef: (transactionRef || "").trim(),
    scammerUpiId: (scammerUpiId || "").trim(),
    amount: Number(amount),
    incidentType,
    description: description.trim(),
  });

  res.status(201).json({ success: true, message: "Report submitted successfully.", data: newReport });
}

// PUT /api/reports/:id
function updateReport(req, res) {
  const existing = store.getById(req.reportId);
  if (!existing) {
    return res.status(404).json({ success: false, message: `Report with id ${req.reportId} not found.` });
  }

  const updates = { ...req.body };
  if (updates.amount !== undefined) updates.amount = Number(updates.amount);

  const updated = store.update(req.reportId, updates);
  res.status(200).json({ success: true, message: "Report updated successfully.", data: updated });
}

// PATCH /api/reports/:id/status
function updateReportStatus(req, res) {
  const existing = store.getById(req.reportId);
  if (!existing) {
    return res.status(404).json({ success: false, message: `Report with id ${req.reportId} not found.` });
  }
  const updated = store.updateStatus(req.reportId, req.body.status);
  res.status(200).json({ success: true, message: "Report status updated.", data: updated });
}

// DELETE /api/reports/:id
function deleteReport(req, res) {
  const existing = store.getById(req.reportId);
  if (!existing) {
    return res.status(404).json({ success: false, message: `Report with id ${req.reportId} not found.` });
  }
  store.remove(req.reportId);
  res.status(200).json({ success: true, message: "Report deleted successfully." });
}

export default {
  getAllReports,
  getReportById,
  createReport,
  updateReport,
  updateReportStatus,
  deleteReport,
};
