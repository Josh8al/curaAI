import React, { useEffect, useState } from "react";
import api from "../api/api";
import DocumentCard from "../components/DocumentCard";
import DocumentDetailModal from "../components/DocumentDetailModal";

const TYPE_OPTIONS = [
	{ value: "", label: "All types" },
	{ value: "lab_report", label: "Lab Reports" },
	{ value: "prescription", label: "Prescriptions" },
	{ value: "doctor_note", label: "Doctor's Notes" },
	{ value: "other", label: "Other" },
];

function groupByMonth(docs) {
	const groups = {};
	docs.forEach((doc) => {
		const date = new Date(doc.documentDate);
		const key = date.toLocaleDateString("en-US", {
			month: "long",
			year: "numeric",
		});
		if (!groups[key]) groups[key] = [];
		groups[key].push(doc);
	});
	return groups;
}

export default function Timeline() {
	const [docs, setDocs] = useState([]);
	const [filterType, setFilterType] = useState("");
	const [error, setError] = useState("");
	const [selectedDoc, setSelectedDoc] = useState(null);

	const fetchDocs = (type) => {
		const params = type ? { type } : {};
		api
			.get("/documents", { params })
			.then((res) => setDocs(res.data))
			.catch(() => setError("Could not load documents"));
	};

	useEffect(() => {
		fetchDocs(filterType);
	}, [filterType]);

	useEffect(() => {
		const stillProcessing = docs.some(
			(d) => d.ocrStatus === "pending" || d.ocrStatus === "processing",
		);
		if (!stillProcessing) return;

		const interval = setInterval(() => fetchDocs(filterType), 3000);
		return () => clearInterval(interval);
	}, [docs, filterType]);

	useEffect(() => {
		if (!selectedDoc) return;
		const updated = docs.find((d) => d._id === selectedDoc._id);
		if (updated && updated !== selectedDoc) setSelectedDoc(updated);
	}, [docs]);

	const handleDelete = async (id) => {
		if (!window.confirm("Delete this document?")) return;
		try {
			await api.delete(`/documents/${id}`);
			setDocs((prev) => prev.filter((d) => d._id !== id));
		} catch {
			setError("Could not delete document");
		}
	};

	const handleReprocessOcr = async (id) => {
		try {
			await api.post(`/documents/${id}/reprocess-ocr`);
			setDocs((prev) =>
				prev.map((d) => (d._id === id ? { ...d, ocrStatus: "processing" } : d)),
			);
		} catch {
			setError("Could not restart OCR");
		}
	};

	const grouped = groupByMonth(docs);

	return (
		<div className="timeline-page">
			<h1>Timeline</h1>

			<div className="filter-row">
				<label>
					Filter by type:
					<select
						value={filterType}
						onChange={(e) => setFilterType(e.target.value)}
					>
						{TYPE_OPTIONS.map((opt) => (
							<option key={opt.value} value={opt.value}>
								{opt.label}
							</option>
						))}
					</select>
				</label>
			</div>

			{error && <p className="error-text">{error}</p>}

			{docs.length === 0 && !error && <p>No documents found.</p>}

			{Object.entries(grouped).map(([month, monthDocs]) => (
				<div key={month} className="timeline-group">
					<h2 className="timeline-month">{month}</h2>
					<div className="doc-grid">
						{monthDocs.map((doc) => (
							<DocumentCard
								key={doc._id}
								doc={doc}
								onClick={setSelectedDoc}
								onDelete={handleDelete}
							/>
						))}
					</div>
				</div>
			))}

			<DocumentDetailModal
				doc={selectedDoc}
				onClose={() => setSelectedDoc(null)}
				onDelete={handleDelete}
				onReprocessOcr={handleReprocessOcr}
			/>
		</div>
	);
}
