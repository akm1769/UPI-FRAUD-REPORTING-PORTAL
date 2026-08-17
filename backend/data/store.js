// In-memory data store (no database required for this assessment)
// Data resets whenever the server restarts.

let reports = [
  {
    id: 1,
    reporterName: "Ananya Sharma",
    contactNumber: "9876543210",
    email: "ananya.sharma@example.com",
    incidentDate: "2026-08-10",
    transactionRef: "UPI2026081012345",
    scammerUpiId: "fakestore@okaxis",
    amount: 4999,
    incidentType: "Fake Payment Request",
    description:
      "Received a payment request claiming to be a refund from an online store. Approved it without checking and money was debited instead of credited.",
    status: "Pending",
    createdAt: "2026-08-10T09:15:00.000Z",
    updatedAt: "2026-08-10T09:15:00.000Z",
  },
  {
    id: 2,
    reporterName: "Rohit Verma",
    contactNumber: "9123456780",
    email: "rohit.verma@example.com",
    incidentDate: "2026-08-05",
    transactionRef: "UPI2026080599881",
    scammerUpiId: "9988776655@ybl",
    amount: 15000,
    incidentType: "Fake Customer Care Call",
    description:
      "Got a call from someone claiming to be from bank customer care asking to share OTP to 'verify KYC'. Money was debited immediately after sharing OTP.",
    status: "Under Review",
    createdAt: "2026-08-05T14:30:00.000Z",
    updatedAt: "2026-08-11T10:00:00.000Z",
  },
  {
    id: 3,
    reporterName: "Priya Nair",
    contactNumber: "9012345678",
    email: "",
    incidentDate: "2026-07-28",
    transactionRef: "",
    scammerUpiId: "quickcash@ibl",
    amount: 2500,
    incidentType: "QR Code Scam",
    description:
      "Scanned a QR code shown by a person claiming to sell a second-hand phone on a classifieds app. Money got deducted instead of received.",
    status: "Resolved",
    createdAt: "2026-07-28T18:45:00.000Z",
    updatedAt: "2026-08-02T11:20:00.000Z",
  },
];

let nextId = 4;

function getAll() {
  return reports;
}

function getById(id) {
  return reports.find((r) => r.id === id);
}

function create(reportData) {
  const now = new Date().toISOString();
  const newReport = {
    id: nextId++,
    ...reportData,
    status: "Pending",
    createdAt: now,
    updatedAt: now,
  };
  reports.push(newReport);
  return newReport;
}

function update(id, updates) {
  const report = getById(id);
  if (!report) return null;
  Object.assign(report, updates, { updatedAt: new Date().toISOString() });
  return report;
}

function updateStatus(id, status) {
  const report = getById(id);
  if (!report) return null;
  report.status = status;
  report.updatedAt = new Date().toISOString();
  return report;
}

function remove(id) {
  const index = reports.findIndex((r) => r.id === id);
  if (index === -1) return false;
  reports.splice(index, 1);
  return true;
}

export default {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  remove,
};
