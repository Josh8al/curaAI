require("dotenv").config();
const { GoogleGenAI } = require("@google/genai");

let _ai = null;
function getClient() {
	if (_ai) return _ai;

	const project = process.env.GCP_PROJECT_ID;
	if (!project) {
		throw new Error(
			"GCP_PROJECT_ID is not set - embeddings are unavailable until it's configured. Check your Cloud Run env vars.",
		);
	}

	_ai = new GoogleGenAI({
		apiKey: process.env.GEMINI_API_KEY,
		vertexai: true,
		project,
		location: process.env.GCP_LOCATION || "global",
		httpOptions: { apiVersion: "v1" },
	});

	return _ai;
}

const EMBEDDING_MODEL =
	process.env.GCP_EMBEDDING_MODEL || "gemini-embedding-001";
const EMBEDDING_DIMENSIONS = 768;

async function embedText(text, taskType = "RETRIEVAL_DOCUMENT") {
	const response = await getClient().models.embedContent({
		model: EMBEDDING_MODEL,
		contents: text,
		config: {
			taskType,
			outputDimensionality: EMBEDDING_DIMENSIONS,
		},
	});
	return response.embeddings[0].values;
}

function cosineSimilarity(a, b) {
	if (!a || !b || a.length !== b.length) return -1;
	let dot = 0,
		normA = 0,
		normB = 0;
	for (let i = 0; i < a.length; i++) {
		dot += a[i] * b[i];
		normA += a[i] * a[i];
		normB += b[i] * b[i];
	}
	if (normA === 0 || normB === 0) return -1;
	return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function buildEmbeddingSourceText(doc) {
	const values = Object.entries(doc.extractedValues || {})
		.map(([k, v]) => `${k}: ${v}`)
		.join(", ");
	return [
		`Document type: ${doc.documentType}`,
		`Title: ${doc.title}`,
		doc.summary ? `Summary: ${doc.summary}` : "",
		values ? `Values: ${values}` : "",
	]
		.filter(Boolean)
		.join(". ");
}

module.exports = {
	embedText,
	cosineSimilarity,
	buildEmbeddingSourceText,
	EMBEDDING_DIMENSIONS,
};
