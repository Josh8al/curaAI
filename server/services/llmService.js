require("dotenv").config();
const { GoogleGenAI } = require("@google/genai");

const MODEL = process.env.GCP_GEMINI_MODEL || "gemini-2.5-flash";

let _ai = null;
function getClient() {
	if (_ai) return _ai;

	const project = process.env.GCP_PROJECT_ID;
	const location = process.env.GCP_LOCATION || "global";

	if (!project) {
		throw new Error(
			"GCP_PROJECT_ID is not set - Gemini features (summaries, chat) are unavailable until it's configured. Check your Cloud Run env vars.",
		);
	}

	_ai = new GoogleGenAI({
		vertexai: true,
		project,
		location,
		httpOptions: { apiVersion: "v1" },
	});

	return _ai;
}

async function generateSummary(ocrText, extractedValues) {
	const hasValues = extractedValues && Object.keys(extractedValues).length > 0;

	const prompt = `You are a medical-report assistant inside a health app for diabetic patients.
Summarize the lab report below in plain, simple language - 2 to 4 sentences.
Mention what was tested, whether the key results look normal or flagged, and one
practical next step. Do NOT diagnose. Do NOT invent numbers that aren't present.
If a result looks abnormal, say so plainly but calmly, and suggest discussing it
with their doctor.

Note: this text comes from OCR and may include handwriting, so some words or
numbers could be misread (odd spacing, a digit read as a letter, etc). Use
context to interpret likely intent, but if a specific value is too garbled or
ambiguous to trust, say the value is unclear rather than guessing a number.

${hasValues ? `Extracted values (already parsed): ${JSON.stringify(extractedValues)}` : ""}

Raw OCR text from the document:
"""
${(ocrText || "").slice(0, 6000)}
"""

Write only the summary, no preamble.`;

	const response = await getClient().models.generateContent({
		model: MODEL,
		contents: prompt,
	});

	return (response.text || "").trim() || "Summary unavailable.";
}

async function answerQuery(
	question,
	profileContext,
	documentsContext,
	history = [],
) {
	const systemContext = `You are the care-navigator chat assistant inside CuraAI, a health-document
tracker for diabetic patients. Answer the user's question using ONLY the
patient profile and document data provided below. If the answer isn't in
the data, say you don't have that information rather than guessing. Keep
answers short and clear. Never state a diagnosis - encourage the user to
confirm anything medically important with their doctor.

Dietary and food questions:
When the patient asks about food, meals, or diet, give practical,
diabetes-appropriate suggestions (e.g. considering glycemic impact,
portion guidance, and any relevant trends in their recent labs such as
HbA1c, lipids, or kidney function if available). You MUST cross-check every
suggestion against "Known allergies" below and NEVER recommend a food
containing or closely related to a listed allergen - if a food is
borderline or you're unsure whether it contains an allergen, say so
explicitly rather than recommending it. Always frame food suggestions as
general guidance, not a prescribed diet plan, and note that a dietitian or
their doctor should be consulted for a personalized plan.

Patient profile:
${profileContext}

Patient's documents:
${documentsContext}`;

	const contents = [
		{ role: "user", parts: [{ text: systemContext }] },
		{
			role: "model",
			parts: [
				{
					text: "Understood. I will answer using only the provided profile and document data, and will never suggest a food matching a listed allergy.",
				},
			],
		},
		...history.map((h) => ({
			role: h.role === "assistant" ? "model" : "user",
			parts: [{ text: h.content }],
		})),
		{ role: "user", parts: [{ text: question }] },
	];

	const response = await getClient().models.generateContent({
		model: MODEL,
		contents,
	});

	return (
		(response.text || "").trim() ||
		"I couldn't generate a response - please try again."
	);
}

module.exports = { generateSummary, answerQuery };
