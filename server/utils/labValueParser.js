const FIELD_PATTERNS = {
	hba1c: [/hba1c[^0-9]{0,15}(\d{1,2}\.?\d?)/i],
	fbs: [
		/fasting\s*blood\s*(?:glucose|sugar)[^0-9]{0,15}(\d{2,3})/i,
		/\bfbs\b[^0-9]{0,10}(\d{2,3})/i,
	],
	ppbs: [
		/postprandial\s*blood\s*(?:glucose|sugar)[^0-9]{0,15}(\d{2,3})/i,
		/\bppbs\b[^0-9]{0,10}(\d{2,3})/i,
	],
	rbs: [
		/random\s*blood\s*(?:glucose|sugar)[^0-9]{0,15}(\d{2,3})/i,
		/\brbs\b[^0-9]{0,10}(\d{2,3})/i,
	],
	creatinine: [/(?:serum\s*)?creatinine[^0-9]{0,15}(\d{1}\.\d{1,2})/i],
	egfr: [/egfr[^0-9]{0,15}(\d{2,3})/i],
	microalbumin: [/microalbumin[^0-9]{0,15}(\d{1,3}\.?\d?)/i],
	cholesterol: [/total\s*cholesterol[^0-9]{0,15}(\d{2,3})/i],
	ldl: [/ldl[^0-9]{0,15}(\d{2,3})/i],
	hdl: [/hdl[^0-9]{0,15}(\d{2,3})/i],
	triglycerides: [/triglycerides?[^0-9]{0,15}(\d{2,3})/i],
};

function parseLabValues(rawText) {
	const text = rawText.replace(/\s+/g, " ");
	const extracted = {};

	for (const [field, patterns] of Object.entries(FIELD_PATTERNS)) {
		for (const pattern of patterns) {
			const match = text.match(pattern);
			if (match) {
				extracted[field] = parseFloat(match[1]);
				break;
			}
		}
	}

	return extracted;
}

module.exports = { parseLabValues };
