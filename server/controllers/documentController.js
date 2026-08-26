const path = require("path");
const Document = require("../models/Document");
const { extractText } = require("../services/ocrService");
const { parseLabValues } = require("../utils/labValueParser");
const { generateSummary } = require("../services/llmService");
const {
	embedText,
	buildEmbeddingSourceText,
} = require("../services/embeddingService");
const storageService = require("../services/storageService");

const VALID_TYPES = ["lab_report", "prescription", "doctor_note", "other"];

async function runOcrInBackground(documentId, buffer, extension) {
	try {
		await Document.findByIdAndUpdate(documentId, { ocrStatus: "processing" });

		const rawText = await extractText(buffer, extension);
		const extractedValues = parseLabValues(rawText);

		let summary = "";
		try {
			summary = await generateSummary(rawText, extractedValues);
		} catch (summaryErr) {
			console.error(
				`Summary generation failed for document ${documentId}:`,
				summaryErr.message,
			);
		}

		let embedding = [];
		try {
			const doc = await Document.findById(documentId);
			const sourceText = buildEmbeddingSourceText({
				documentType: doc.documentType,
				title: doc.title,
				summary,
				extractedValues,
			});
			embedding = await embedText(sourceText, "RETRIEVAL_DOCUMENT");
		} catch (embedErr) {
			console.error(
				`Embedding generation failed for document ${documentId}:`,
				embedErr.message,
			);
		}

		await Document.findByIdAndUpdate(documentId, {
			ocrStatus: "completed",
			ocrText: rawText,
			extractedValues,
			summary,
			embedding,
		});
	} catch (err) {
		console.error(`OCR failed for document ${documentId}:`, err.message);
		await Document.findByIdAndUpdate(documentId, { ocrStatus: "failed" });
	}
}

async function withFileUrl(doc) {
	const obj = doc.toObject ? doc.toObject() : doc;
	obj.fileUrl = await storageService.getServingUrl(obj.filePath);
	return obj;
}

async function withFileUrls(docs) {
	return Promise.all(docs.map(withFileUrl));
}

exports.uploadDocuments = async (req, res) => {
	try {
		if (!req.files || req.files.length === 0) {
			return res.status(400).json({ message: "No files uploaded" });
		}

		const { documentDate, notes } = req.body;

		if (!documentDate) {
			return res.status(400).json({ message: "documentDate is required" });
		}

		let titles = [];
		let documentTypes = [];
		try {
			titles = JSON.parse(req.body.titles || "[]");
		} catch {
			titles = [];
		}
		try {
			documentTypes = JSON.parse(req.body.documentTypes || "[]");
		} catch {
			documentTypes = [];
		}

		const createdDocs = [];
		for (let i = 0; i < req.files.length; i++) {
			const file = req.files[i];
			const title = (titles[i] || "").trim() || file.originalname;
			const documentType = VALID_TYPES.includes(documentTypes[i])
				? documentTypes[i]
				: "other";

			const { storageKey } = await storageService.saveFile(
				file.buffer,
				file.originalname,
				file.mimetype,
			);

			const doc = await Document.create({
				userId: req.userId,
				title,
				documentType,
				documentDate,
				notes: notes || "",
				fileName: file.originalname,
				filePath: storageKey,
				ocrStatus: "pending",
			});
			createdDocs.push({
				doc,
				buffer: file.buffer,
				ext: path.extname(file.originalname),
			});
		}

		res.status(201).json(await withFileUrls(createdDocs.map((c) => c.doc)));

		createdDocs.forEach(({ doc, buffer, ext }) => {
			runOcrInBackground(doc._id, buffer, ext);
		});
	} catch (err) {
		res.status(500).json({ message: "Upload failed", error: err.message });
	}
};

exports.getDocumentById = async (req, res) => {
	try {
		const doc = await Document.findOne({
			_id: req.params.id,
			userId: req.userId,
		});
		if (!doc) {
			return res.status(404).json({ message: "Document not found" });
		}
		res.json(await withFileUrl(doc));
	} catch (err) {
		res
			.status(500)
			.json({ message: "Failed to fetch document", error: err.message });
	}
};

exports.reprocessOcr = async (req, res) => {
	try {
		const doc = await Document.findOne({
			_id: req.params.id,
			userId: req.userId,
		});
		if (!doc) {
			return res.status(404).json({ message: "Document not found" });
		}

		res.json({ message: "OCR reprocessing started" });

		const buffer = await storageService.readFileBuffer(doc.filePath);
		const ext = path.extname(doc.fileName);
		runOcrInBackground(doc._id, buffer, ext);
	} catch (err) {
		res
			.status(500)
			.json({ message: "Failed to reprocess OCR", error: err.message });
	}
};

exports.getDocuments = async (req, res) => {
	try {
		const { type } = req.query;
		const filter = { userId: req.userId };
		if (type) filter.documentType = type;

		const docs = await Document.find(filter).sort({ documentDate: -1 });
		res.json(await withFileUrls(docs));
	} catch (err) {
		res
			.status(500)
			.json({ message: "Failed to fetch documents", error: err.message });
	}
};

exports.getSummary = async (req, res) => {
	try {
		const total = await Document.countDocuments({ userId: req.userId });
		const recent = await Document.find({ userId: req.userId })
			.sort({ createdAt: -1 })
			.limit(5);

		const byType = await Document.aggregate([
			{ $match: { userId: req.userId } },
			{ $group: { _id: "$documentType", count: { $sum: 1 } } },
		]);

		res.json({ total, recent: await withFileUrls(recent), byType });
	} catch (err) {
		res
			.status(500)
			.json({ message: "Failed to fetch summary", error: err.message });
	}
};

exports.deleteDocument = async (req, res) => {
	try {
		const doc = await Document.findOne({
			_id: req.params.id,
			userId: req.userId,
		});
		if (!doc) {
			return res.status(404).json({ message: "Document not found" });
		}

		await storageService.deleteFile(doc.filePath);

		await doc.deleteOne();
		res.json({ message: "Document deleted" });
	} catch (err) {
		res.status(500).json({ message: "Delete failed", error: err.message });
	}
};
