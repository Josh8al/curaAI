require("dotenv").config({ override: true });
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

const authRoutes = require("./routes/auth");
const documentRoutes = require("./routes/documents");
const chatRoutes = require("./routes/chat");
const profileRoutes = require("./routes/profile");
const healthJourneyRoutes = require("./routes/healthJourneys");

const app = express();

const REQUIRED_ENV_VARS = [
	"MONGO_URI",
	"JWT_SECRET",
	"GCP_PROJECT_ID",
	"GCP_LOCATION",
	"GCS_BUCKET_NAME",
];
console.log("--- Env var check ---");
for (const key of REQUIRED_ENV_VARS) {
	console.log(`  ${key}: ${process.env[key] ? "present" : "MISSING"}`);
}
console.log("---------------------");

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api/auth", authRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/health-journeys", healthJourneyRoutes);

app.get("/health", (req, res) => {
	res.json({ status: "ok" });
});

const clientBuildPath = path.join(__dirname, "client-build");
app.use(express.static(clientBuildPath));

app.get(/^(?!\/api).*/, (req, res) => {
	res.sendFile(path.join(clientBuildPath, "index.html"));
});

const PORT = process.env.PORT || 8080;

app.listen(PORT, "0.0.0.0", () => {
	console.log(`Server listening on port ${PORT}`);
});

if (process.env.MONGO_URI) {
	mongoose
		.connect(process.env.MONGO_URI)
		.then(() => {
			console.log("MongoDB connected");
		})
		.catch((err) => {
			console.error("MongoDB connection error:", err.message);
		});
} else {
	console.error("MONGO_URI is missing from environment variables");
}
