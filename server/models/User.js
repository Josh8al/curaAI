const mongoose = require("mongoose");

const allergySchema = new mongoose.Schema(
	{
		allergen: { type: String, required: true },
		reaction: { type: String, default: "" },
		severity: {
			type: String,
			enum: ["mild", "moderate", "severe"],
			default: "mild",
		},
	},
	{ _id: true },
);

const userSchema = new mongoose.Schema(
	{
		name: { type: String, required: true },
		email: { type: String, required: true, unique: true, lowercase: true },
		password: { type: String, required: true },
		diabetesType: {
			type: String,
			enum: ["Type 1", "Type 2", "Gestational", "Prediabetes", "Other", ""],
			default: "",
		},

		dateOfBirth: { type: Date },
		gender: {
			type: String,
			enum: ["Male", "Female", "Other", ""],
			default: "",
		},
		bloodGroup: {
			type: String,
			enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", ""],
			default: "",
		},
		heightCm: { type: Number },
		weightKg: { type: Number },
		phone: { type: String, default: "" },
		address: { type: String, default: "" },

		emergencyContact: {
			name: { type: String, default: "" },
			relationship: { type: String, default: "" },
			phone: { type: String, default: "" },
		},

		familyDoctor: {
			name: { type: String, default: "" },
			phone: { type: String, default: "" },
			clinicName: { type: String, default: "" },
		},

		allergies: { type: [allergySchema], default: [] },
	},
	{ timestamps: true },
);

module.exports = mongoose.model("User", userSchema);
