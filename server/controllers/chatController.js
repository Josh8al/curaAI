const path = require("path");
const Document = require("../models/Document");
const User = require("../models/User");
const { answerQuery, generateSummary } = require("../services/llmService");
const { extractText } = require("../services/ocrService");
const { parseLabValues } = require("../utils/labValueParser");
const storageService = require("../services/storageService");
const {
	embedText,
	cosineSimilarity,
	buildEmbeddingSourceText,
} = require("../services/embeddingService");

const TOP_K = 8;
const RECENCY_FALLBACK_LIMIT = 15;
const UNEMBEDDED_FALLBACK_LIMIT = 5;

function formatDocForContext(d) {
	const values = Object.entries(d.extractedValues || {})
		.map(([k, v]) => `${k}: ${v}`)
		.join(", ");
	const dateStr = new Date(d.documentDate).toISOString().slice(0, 10);
	return `- [${d.documentType}] "${d.title}" dated ${dateStr}\n  Values: ${
		values || "none extracted"
	}\n  Summary: ${d.summary || "n/a"}`;
}

async function retrieveRelevantDocs(userId, question) {
	const allDocs = await Document.find({
		userId,
		ocrStatus: "completed",
	}).select(
		"documentType title documentDate extractedValues summary embedding",
	);

	const withEmbeddings = allDocs.filter(
		(d) => d.embedding && d.embedding.length > 0,
	);
	const withoutEmbeddings = allDocs.filter(
		(d) => !d.embedding || d.embedding.length === 0,
	);

	if (withEmbeddings.length === 0) {
		return Document.find({ userId, ocrStatus: "completed" })
			.sort({ documentDate: -1 })
			.limit(RECENCY_FALLBACK_LIMIT);
	}

	const questionEmbedding = await embedText(question, "RETRIEVAL_QUERY");

	const semanticTop = withEmbeddings
		.map((d) => ({
			doc: d,
			score: cosineSimilarity(questionEmbedding, d.embedding),
		}))
		.sort((a, b) => b.score - a.score)
		.slice(0, TOP_K)
		.map((entry) => entry.doc);

	if (withoutEmbeddings.length === 0) {
		return semanticTop;
	}
	const recentUnembedded = withoutEmbeddings
		.sort((a, b) => new Date(b.documentDate) - new Date(a.documentDate))
		.slice(0, UNEMBEDDED_FALLBACK_LIMIT);

	return [...semanticTop, ...recentUnembedded];
}

exports.askQuestion = async (req, res) => {
	try {
		const { question, history } = req.body;

		if (!question || !question.trim()) {
			return res.status(400).json({ message: "question is required" });
		}

		const [user, relevantDocs] = await Promise.all([
			User.findById(req.userId).select("diabetesType allergies"),
			retrieveRelevantDocs(req.userId, question).catch((err) => {
				console.error(
					"Semantic retrieval failed, falling back to recency:",
					err.message,
				);
				return Document.find({ userId: req.userId, ocrStatus: "completed" })
					.sort({ documentDate: -1 })
					.limit(RECENCY_FALLBACK_LIMIT);
			}),
		]);

		const allergyLines = (user?.allergies || [])
			.map(
				(a) =>
					`${a.allergen} (${a.severity}${a.reaction ? `, reaction: ${a.reaction}` : ""})`,
			)
			.join("; ");
		const profileContext =
			`Diabetes type: ${user?.diabetesType || "not specified"}\n` +
			`Known allergies: ${allergyLines || "none recorded"}`;

		const documentsContext = relevantDocs.length
			? relevantDocs.map(formatDocForContext).join("\n")
			: "No processed documents yet.";

		const answer = await answerQuery(
			question,
			profileContext,
			documentsContext,
			history || [],
		);
		res.json({ answer });
	} catch (err) {
		console.error("Chat request failed:", err.message);
		res.status(500).json({ message: "Chat failed", error: err.message });
	}
};

exports.scanAndAsk = async (req, res) => {
	try {
		if (!req.file) {
			return res.status(400).json({ message: "No file uploaded" });
		}

		const question =
			(req.body.question || "").trim() ||
			"Please look at this document and tell me what it means for me.";

		let history = [];
		try {
			history = JSON.parse(req.body.history || "[]");
		} catch {
			history = [];
		}

		const ext = path.extname(req.file.originalname);

		const rawText = await extractText(req.file.buffer, ext);
		const extractedValues = parseLabValues(rawText);

		let summary = "";
		try {
			summary = await generateSummary(rawText, extractedValues);
		} catch (summaryErr) {
			console.error("Chat scan summary generation failed:", summaryErr.message);
		}

		const { storageKey } = await storageService.saveFile(
			req.file.buffer,
			req.file.originalname,
			req.file.mimetype,
		);

		const savedDoc = await Document.create({
			userId: req.userId,
			title: req.file.originalname,
			documentType: "other",
			documentDate: new Date(),
			notes: "Uploaded via chat",
			fileName: req.file.originalname,
			filePath: storageKey,
			ocrStatus: "completed",
			ocrText: rawText,
			extractedValues,
			summary,
		});

		(async () => {
			try {
				const sourceText = buildEmbeddingSourceText({
					documentType: savedDoc.documentType,
					title: savedDoc.title,
					summary,
					extractedValues,
				});
				const embedding = await embedText(sourceText, "RETRIEVAL_DOCUMENT");
				await Document.findByIdAndUpdate(savedDoc._id, { embedding });
			} catch (embedErr) {
				console.error(
					`Embedding generation failed for scanned document ${savedDoc._id}:`,
					embedErr.message,
				);
			}
		})();

		const [user, relevantDocs] = await Promise.all([
			User.findById(req.userId).select("diabetesType allergies"),
			retrieveRelevantDocs(req.userId, question).catch(() => []),
		]);

		const allergyLines = (user?.allergies || [])
			.map(
				(a) =>
					`${a.allergen} (${a.severity}${a.reaction ? `, reaction: ${a.reaction}` : ""})`,
			)
			.join("; ");
		const profileContext =
			`Diabetes type: ${user?.diabetesType || "not specified"}\n` +
			`Known allergies: ${allergyLines || "none recorded"}`;

		const otherDocsContext = relevantDocs
			.filter((d) => String(d._id) !== String(savedDoc._id))
			.map(formatDocForContext)
			.join("\n");

		const documentsContext =
			`Just scanned by the user (this is what they're asking about):\n${formatDocForContext(savedDoc)}` +
			(otherDocsContext
				? `\n\nOther relevant records:\n${otherDocsContext}`
				: "");

		const answer = await answerQuery(
			question,
			profileContext,
			documentsContext,
			history,
		);

		const docResponse = savedDoc.toObject();
		docResponse.fileUrl = await storageService.getServingUrl(
			docResponse.filePath,
		);

		res.json({ answer, document: docResponse });
	} catch (err) {
		console.error("Chat scan request failed:", err.message);
		res.status(500).json({ message: "Scan failed", error: err.message });
	}
};
