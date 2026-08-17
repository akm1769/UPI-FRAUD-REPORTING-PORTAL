import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import reportRoutes from "./routes/reportRoutes.js";
import { INCIDENT_TYPES, STATUS_VALUES } from "./middleware/validate.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve the frontend (static files) so the whole app can run from one server
app.use(express.static(path.join(__dirname, "..", "frontend")));

// API routes
app.use("/api/reports", reportRoutes);

// Small helper endpoint so the frontend can populate dropdowns from one source of truth
app.get("/api/meta", (req, res) => {
  res.status(200).json({ success: true, data: { incidentTypes: INCIDENT_TYPES, statusValues: STATUS_VALUES } });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({ success: true, message: "UPI Fraud Reporting API is running." });
});

// 404 handler for unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found.` });
});

// Centralized error handler (e.g. malformed JSON bodies)
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Invalid JSON in request body." });
  }
  console.error(err.stack);
  res.status(500).json({ success: false, message: "Something went wrong on the server." });
});

app.listen(PORT, () => {
  console.log(`UPI Fraud Reporting server running on http://localhost:${PORT}`);
});
