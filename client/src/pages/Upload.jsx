import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, FlaskConical, Stethoscope, Pill } from "lucide-react";
import api from "../api/api";

function titleFromFilename(filename) {
	return filename
		.replace(/\.[^/.]+$/, "")
		.replace(/[_-]+/g, " ")
		.trim();
}

function todayLocal() {
	const d = new Date();
	const offset = d.getTimezoneOffset();
	return new Date(d.getTime() - offset * 60000).toISOString().split("T")[0];
}

const SECTIONS = [
	{ key: "lab_report", label: "Lab Reports", Icon: FlaskConical },
	{ key: "doctor_note", label: "Doctor's Notes", Icon: Stethoscope },
	{ key: "prescription", label: "Prescriptions", Icon: Pill },
];

export default function Upload() {
	const [documentDate, setDocumentDate] = useState("");
	const [notes, setNotes] = useState("");
	const [filesBySection, setFilesBySection] = useState({
		lab_report: [],
		doctor_note: [],
		prescription: [],
	});
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");
	const [loading, setLoading] = useState(false);
	const navigate = useNavigate();

	const totalFiles = Object.values(filesBySection).reduce(
		(sum, arr) => sum + arr.length,
		0,
	);

	const handleFilesSelected = (sectionKey, e) => {
		const newFiles = Array.from(e.target.files || []);
		const newEntries = newFiles.map((file) => ({
			file,
			title: titleFromFilename(file.name),
		}));
		setFilesBySection((prev) => ({
			...prev,
			[sectionKey]: [...prev[sectionKey], ...newEntries],
		}));
		e.target.value = "";
	};

	const handleTitleChange = (sectionKey, index, value) => {
		setFilesBySection((prev) => ({
			...prev,
			[sectionKey]: prev[sectionKey].map((entry, i) =>
				i === index ? { ...entry, title: value } : entry,
			),
		}));
	};

	const handleRemoveFile = (sectionKey, index) => {
		setFilesBySection((prev) => ({
			...prev,
			[sectionKey]: prev[sectionKey].filter((_, i) => i !== index),
		}));
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		setError("");
		setSuccess("");

		if (totalFiles === 0) {
			setError(
				"Please upload at least one document in one of the sections below",
			);
			return;
		}

		const allEntries = SECTIONS.flatMap(({ key }) =>
			filesBySection[key].map((entry) => ({ ...entry, documentType: key })),
		);

		const formData = new FormData();
		formData.append("documentDate", documentDate);
		formData.append("notes", notes);
		formData.append(
			"titles",
			JSON.stringify(allEntries.map((entry) => entry.title)),
		);
		formData.append(
			"documentTypes",
			JSON.stringify(allEntries.map((entry) => entry.documentType)),
		);
		allEntries.forEach((entry) => formData.append("files", entry.file));

		setLoading(true);
		try {
			await api.post("/documents", formData, {
				headers: { "Content-Type": "multipart/form-data" },
			});
			setSuccess(
				totalFiles === 1
					? "Document uploaded successfully"
					: `${totalFiles} documents uploaded successfully`,
			);
			setTimeout(() => navigate("/timeline"), 800);
		} catch (err) {
			setError(err.response?.data?.message || "Upload failed");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="form-page upload-page">
			<h1>Upload Documents</h1>
			<p className="upload-subtitle">
				Upload at least one document in any section below.
			</p>

			<form onSubmit={handleSubmit} className="upload-form">
				<label>
					Date on document(s)
					<input
						type="date"
						value={documentDate}
						max={todayLocal()}
						onChange={(e) => setDocumentDate(e.target.value)}
						required
					/>
				</label>

				<label>
					Notes (optional, applied to all files below)
					<textarea
						placeholder="Any extra context..."
						value={notes}
						onChange={(e) => setNotes(e.target.value)}
						rows={2}
					/>
				</label>

				{SECTIONS.map(({ key, label, Icon }) => (
					<div className="upload-section" key={key}>
						<div className="upload-section-header">
							<Icon size={18} />
							<h3>{label}</h3>
							{filesBySection[key].length > 0 && (
								<span className="upload-section-count">
									{filesBySection[key].length}
								</span>
							)}
						</div>

						<input
							type="file"
							accept=".pdf,.png,.jpg,.jpeg"
							multiple
							onChange={(e) => handleFilesSelected(key, e)}
						/>

						{filesBySection[key].length > 0 && (
							<div className="file-entry-list">
								{filesBySection[key].map((entry, i) => (
									<div className="file-entry" key={`${entry.file.name}-${i}`}>
										<input
											type="text"
											value={entry.title}
											onChange={(e) =>
												handleTitleChange(key, i, e.target.value)
											}
											placeholder="Title for this document"
										/>
										<span className="file-entry-name">{entry.file.name}</span>
										<button
											type="button"
											className="file-entry-remove"
											onClick={() => handleRemoveFile(key, i)}
											aria-label={`Remove ${entry.file.name}`}
										>
											<X size={15} />
										</button>
									</div>
								))}
							</div>
						)}
					</div>
				))}

				{error && <p className="error-text">{error}</p>}
				{success && <p className="success-text">{success}</p>}

				<button type="submit" disabled={loading || totalFiles === 0}>
					{loading
						? "Uploading..."
						: totalFiles > 1
							? `Upload ${totalFiles} documents`
							: "Upload"}
				</button>
			</form>
		</div>
	);
}
