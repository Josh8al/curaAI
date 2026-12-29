require("dotenv").config();
const { GoogleGenAI } = require("@google/genai");

const MODEL = process.env.GCP_GEMINI_MODEL || "gemini-2.5-flash";

let _ai = null;
function getClient() {
	if (_ai) return _ai;

	const project = process.env.GCP_PROJECT_ID;
	const location = process.env.GCP_LOCATION || "us-central1";

	if (!project) {
		throw new Error(
			"GCP_PROJECT_ID is not set - Gemini features are unavailable until it's configured. Check your Cloud Run env vars.",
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

function fileToGenerativePart(base64Data, mimeType = "image/jpeg") {
	return {
		inlineData: {
			data: base64Data,
			mimeType: mimeType,
		},
	};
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

async function analyzeDocument(buffer, mimeType) {
	const prompt = `You are a medical-document assistant inside a health app for
diabetic patients. You are shown an image or PDF of a single medical
document - a lab report, doctor's note, or prescription. It may include
handwriting.
 
Read the document carefully and respond with ONLY a JSON object (no
markdown code fences, no preamble, no trailing commentary) with exactly
these three keys:
 
{
  "extractedText": "a plain-text transcription of everything readable in the document",
  "extractedValues": { "<value name>": "<value>", ... },
  "summary": "2-4 sentences in plain, simple language"
}
 
Rules for each field:
- extractedText: transcribe what you can read, in reading order. If parts
  are illegible, note that inline (e.g. "[illegible]") rather than guessing.
- extractedValues: structured values you can read with confidence - lab
  results (e.g. "Fasting Blood Sugar": "164 mg/dL"), or medication entries
  (e.g. "Medication 1": "Tab. HCQs 200mg once daily at night"). Use short,
  consistent key names. Use {} if there's nothing structured to extract -
  do not omit the key.
- summary: mention what was tested or prescribed, whether results look
  normal or flagged, and one practical next step. Do NOT diagnose. Do NOT
  invent numbers, medications, or values that aren't actually visible in
  the document. If the handwriting or print is too unclear to read
  confidently, say so plainly in the summary rather than guessing.
 
Respond with raw JSON only - your entire response will be parsed
programmatically as JSON.`;

	const response = await getClient().models.generateContent({
		model: MODEL,
		contents: [
			{
				role: "user",
				parts: [
					{ inlineData: { mimeType, data: buffer.toString("base64") } },
					{ text: prompt },
				],
			},
		],
	});

	const raw = (response.text || "").trim();
	const cleaned = raw.replace(/^```json\s*|\s*```$/g, "").trim();

	try {
		const parsed = JSON.parse(cleaned);
		return {
			ocrText: parsed.extractedText || "",
			extractedValues: parsed.extractedValues || {},
			summary: parsed.summary || "Summary unavailable.",
		};
	} catch (parseErr) {
		console.error(
			"analyzeDocument: failed to parse JSON response:",
			parseErr.message,
		);
		return {
			ocrText: "",
			extractedValues: {},
			summary: raw || "Summary unavailable.",
		};
	}
}

async function answerQuery(
	question,
	profileContext,
	documentsContext,
	history = [],
) {
	const systemContext = `You are the care-navigator chat assistant inside CuraAI, a health-document
tracker for diabetic patients. Answer the user's question using ONLY the
patient profile and document data provided below. 
If the answer isn't in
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

module.exports = {
	generateSummary,
	answerQuery,
	analyzeDocument,
	fileToGenerativePart,
};
