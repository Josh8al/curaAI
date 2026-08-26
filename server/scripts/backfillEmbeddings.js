require("dotenv").config();
const mongoose = require("mongoose");
const Document = require("../models/Document");
const {
	embedText,
	buildEmbeddingSourceText,
} = require("../services/embeddingService");

async function main() {
	await mongoose.connect(process.env.MONGO_URI);

	const docs = await Document.find({
		ocrStatus: "completed",
		$or: [{ embedding: { $exists: false } }, { embedding: { $size: 0 } }],
	});

	console.log(`Found ${docs.length} document(s) needing embeddings.`);

	let done = 0;
	for (const doc of docs) {
		try {
			const sourceText = buildEmbeddingSourceText(doc);
			doc.embedding = await embedText(sourceText, "RETRIEVAL_DOCUMENT");
			await doc.save();
			done++;
			console.log(`[${done}/${docs.length}] Embedded "${doc.title}"`);
		} catch (err) {
			console.error(`Failed to embed document ${doc._id}:`, err.message);
		}
	}

	console.log(`Done. ${done}/${docs.length} embedded.`);
	await mongoose.disconnect();
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
