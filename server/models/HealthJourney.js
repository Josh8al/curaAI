const mongoose = require("mongoose");

const healthJourneySchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: true,
		},
		title: { type: String, required: true },
		category: {
			type: String,
			enum: ["illness", "injury", "surgery", "chronic_condition", "other"],
			default: "other",
		},
		status: { type: String, enum: ["ongoing", "resolved"], default: "ongoing" },
		startDate: { type: Date, required: true },
		endDate: { type: Date },
		description: { type: String, default: "" },
	},
	{ timestamps: true },
);

module.exports = mongoose.model("HealthJourney", healthJourneySchema);
