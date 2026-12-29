const express = require("express");
const multer = require("multer");
const path = require("path");
const router = express.Router();
const auth = require("../middleware/auth");
const {
	uploadDocuments,
	getDocuments,
	getSummary,
	getDocumentById,
	reprocessOcr,
	deleteDocument,
} = require("../controllers/documentController");

const storage = multer.memoryStorage();

const upload = multer({
	storage: multer.memoryStorage(),
	limits: { fileSize: 10 * 1024 * 1024, files: 10 },
	fileFilter: (req, file, cb) => {
		const allowed = [".pdf", ".png", ".jpg", ".jpeg"];
		const ext = path.extname(file.originalname).toLowerCase();
		if (allowed.includes(ext)) cb(null, true);
		else cb(new Error("Only PDF, PNG and JPG files are allowed"));
	},
});

router.use(auth);

router.post("/", upload.array("files", 12), uploadDocuments);
router.get("/", getDocuments);
router.get("/summary", getSummary);
router.get("/:id", getDocumentById);
router.post("/:id/reprocess-ocr", reprocessOcr);
router.delete("/:id", deleteDocument);

module.exports = router;
