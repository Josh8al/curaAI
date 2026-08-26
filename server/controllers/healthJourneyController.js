const HealthJourney = require("../models/HealthJourney");

exports.createJourney = async (req, res) => {
	try {
		const { title, category, status, startDate, endDate, description } =
			req.body;

		if (!title || !startDate) {
			return res
				.status(400)
				.json({ message: "title and startDate are required" });
		}

		const journey = await HealthJourney.create({
			userId: req.userId,
			title,
			category: category || "other",
			status: status || "ongoing",
			startDate,
			endDate: endDate || undefined,
			description: description || "",
		});

		res.status(201).json(journey);
	} catch (err) {
		res
			.status(500)
			.json({
				message: "Failed to create health journey entry",
				error: err.message,
			});
	}
};

exports.getJourneys = async (req, res) => {
	try {
		const journeys = await HealthJourney.find({ userId: req.userId }).sort({
			startDate: -1,
		});
		res.json(journeys);
	} catch (err) {
		res
			.status(500)
			.json({ message: "Failed to fetch health journeys", error: err.message });
	}
};

exports.updateJourney = async (req, res) => {
	try {
		const allowedFields = [
			"title",
			"category",
			"status",
			"startDate",
			"endDate",
			"description",
		];
		const updates = {};
		allowedFields.forEach((field) => {
			if (req.body[field] !== undefined) updates[field] = req.body[field];
		});

		const journey = await HealthJourney.findOneAndUpdate(
			{ _id: req.params.id, userId: req.userId },
			updates,
			{ new: true, runValidators: true },
		);

		if (!journey) {
			return res
				.status(404)
				.json({ message: "Health journey entry not found" });
		}
		res.json(journey);
	} catch (err) {
		res
			.status(500)
			.json({
				message: "Failed to update health journey entry",
				error: err.message,
			});
	}
};

exports.deleteJourney = async (req, res) => {
	try {
		const journey = await HealthJourney.findOneAndDelete({
			_id: req.params.id,
			userId: req.userId,
		});
		if (!journey) {
			return res
				.status(404)
				.json({ message: "Health journey entry not found" });
		}
		res.json({ message: "Health journey entry deleted" });
	} catch (err) {
		res
			.status(500)
			.json({
				message: "Failed to delete health journey entry",
				error: err.message,
			});
	}
};
