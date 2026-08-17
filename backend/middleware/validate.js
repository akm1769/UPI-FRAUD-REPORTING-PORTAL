const INCIDENT_TYPES = [
  "Fake Payment Request",
  "Phishing Link",
  "Fake Customer Care Call",
  "QR Code Scam",
  "OTP Fraud",
  "Unauthorized Transaction",
  "Other",
];

const STATUS_VALUES = ["Pending", "Under Review", "Resolved", "Rejected"];

const MOBILE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

// Validates the body of a new report submission (POST /api/reports)
function validateReportCreate(req, res, next) {
  const errors = [];
  const {
    reporterName,
    contactNumber,
    email,
    incidentDate,
    amount,
    incidentType,
    description,
  } = req.body;

  if (!isNonEmptyString(reporterName) || reporterName.trim().length < 2) {
    errors.push("reporterName is required and must be at least 2 characters.");
  }

  if (!isNonEmptyString(contactNumber) || !MOBILE_REGEX.test(contactNumber.trim())) {
    errors.push("contactNumber is required and must be a valid 10-digit Indian mobile number.");
  }

  if (email && !EMAIL_REGEX.test(String(email).trim())) {
    errors.push("email must be a valid email address if provided.");
  }

  if (!isNonEmptyString(incidentDate) || isNaN(Date.parse(incidentDate))) {
    errors.push("incidentDate is required and must be a valid date.");
  } else if (new Date(incidentDate) > new Date()) {
    errors.push("incidentDate cannot be in the future.");
  }

  if (amount === undefined || amount === null || isNaN(Number(amount)) || Number(amount) <= 0) {
    errors.push("amount is required and must be a positive number.");
  }

  if (!isNonEmptyString(incidentType) || !INCIDENT_TYPES.includes(incidentType)) {
    errors.push(`incidentType is required and must be one of: ${INCIDENT_TYPES.join(", ")}.`);
  }

  if (!isNonEmptyString(description) || description.trim().length < 10) {
    errors.push("description is required and must be at least 10 characters.");
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: "Validation failed", errors });
  }

  next();
}

// Validates the body of a report update (PUT /api/reports/:id)
// Same rules as create, but fields are only checked if present (partial update allowed)
function validateReportUpdate(req, res, next) {
  const errors = [];
  const { reporterName, contactNumber, email, incidentDate, amount, incidentType, description } =
    req.body;

  if (reporterName !== undefined && (!isNonEmptyString(reporterName) || reporterName.trim().length < 2)) {
    errors.push("reporterName must be at least 2 characters.");
  }

  if (contactNumber !== undefined && !MOBILE_REGEX.test(String(contactNumber).trim())) {
    errors.push("contactNumber must be a valid 10-digit Indian mobile number.");
  }

  if (email && !EMAIL_REGEX.test(String(email).trim())) {
    errors.push("email must be a valid email address.");
  }

  if (incidentDate !== undefined) {
    if (isNaN(Date.parse(incidentDate))) {
      errors.push("incidentDate must be a valid date.");
    } else if (new Date(incidentDate) > new Date()) {
      errors.push("incidentDate cannot be in the future.");
    }
  }

  if (amount !== undefined && (isNaN(Number(amount)) || Number(amount) <= 0)) {
    errors.push("amount must be a positive number.");
  }

  if (incidentType !== undefined && !INCIDENT_TYPES.includes(incidentType)) {
    errors.push(`incidentType must be one of: ${INCIDENT_TYPES.join(", ")}.`);
  }

  if (description !== undefined && (!isNonEmptyString(description) || description.trim().length < 10)) {
    errors.push("description must be at least 10 characters.");
  }

  if (Object.keys(req.body).length === 0) {
    errors.push("Request body cannot be empty.");
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: "Validation failed", errors });
  }

  next();
}

// Validates PATCH /api/reports/:id/status
function validateStatusUpdate(req, res, next) {
  const { status } = req.body;
  if (!isNonEmptyString(status) || !STATUS_VALUES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: [`status is required and must be one of: ${STATUS_VALUES.join(", ")}.`],
    });
  }
  next();
}

// Validates that :id route param is a positive integer
function validateIdParam(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: "Invalid report id." });
  }
  req.reportId = id;
  next();
}

export { INCIDENT_TYPES, STATUS_VALUES, validateReportCreate, validateReportUpdate, validateStatusUpdate, validateIdParam };
