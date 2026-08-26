const vision = require("@google-cloud/vision");

const client = new vision.ImageAnnotatorClient();

const LANGUAGE_HINTS = (process.env.OCR_LANGUAGE_HINTS || "en")
	.split(",")
	.map((s) => s.trim())
	.filter(Boolean);

async function ocrImageBuffer(buffer) {
	const [result] = await client.documentTextDetection({
		image: { content: buffer },
		imageContext: { languageHints: LANGUAGE_HINTS },
	});
	return result.fullTextAnnotation ? result.fullTextAnnotation.text : "";
}

async function ocrPdfBuffer(buffer) {
	const [result] = await client.batchAnnotateFiles({
		requests: [
			{
				inputConfig: {
					content: buffer.toString("base64"),
					mimeType: "application/pdf",
				},
				features: [{ type: "DOCUMENT_TEXT_DETECTION" }],
				imageContext: { languageHints: LANGUAGE_HINTS },
				pages: [1, 2, 3, 4, 5],
			},
		],
	});

	const pageResponses = result.responses[0].responses || [];
	const fullText = pageResponses
		.map((r) => (r.fullTextAnnotation ? r.fullTextAnnotation.text : ""))
		.join("\n");

	return fullText.trim();
}

async function extractText(buffer, extension) {
	const ext = extension.toLowerCase();

	if (ext === ".pdf") {
		return ocrPdfBuffer(buffer);
	}

	if ([".png", ".jpg", ".jpeg"].includes(ext)) {
		return ocrImageBuffer(buffer);
	}

	throw new Error(`Unsupported file type for OCR: ${ext}`);
}

module.exports = { extractText };
