const express = require("express");
const multer = require("multer");
const path = require("path");
const router = express.Router();
const auth = require("../middleware/auth");
const { askQuestion, scanAndAsk } = require("../controllers/chatController");

const storage = multer.memoryStorage();
const upload = multer({
	storage,
	limits: { fileSize: 10 * 1024 * 1024 },
	fileFilter: (req, file, cb) => {
		const allowed = [".pdf", ".png", ".jpg", ".jpeg"];
		const ext = path.extname(file.originalname).toLowerCase();
		if (allowed.includes(ext)) cb(null, true);
		else cb(new Error("Only PDF, PNG and JPG files are allowed"));
	},
});

router.use(auth);
router.post("/", askQuestion);
router.post("/scan", upload.single("file"), scanAndAsk);

module.exports = router;
