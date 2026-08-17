import express from "express";
import reportController from "../controllers/reportController.js";
import {
  validateReportCreate,
  validateReportUpdate,
  validateStatusUpdate,
  validateIdParam,
} from "../middleware/validate.js";

const router = express.Router();

router.get("/", reportController.getAllReports);
router.post("/", validateReportCreate, reportController.createReport);

router.get("/:id", validateIdParam, reportController.getReportById);
router.put("/:id", validateIdParam, validateReportUpdate, reportController.updateReport);
router.patch("/:id/status", validateIdParam, validateStatusUpdate, reportController.updateReportStatus);
router.delete("/:id", validateIdParam, reportController.deleteReport);

export default router;
