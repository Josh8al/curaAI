import React from "react";
import { Trash2 } from "lucide-react";

const TYPE_LABELS = {
	lab_report: "Lab Report",
	prescription: "Prescription",
	doctor_note: "Doctor's Note",
	other: "Other",
};

const OCR_STATUS_LABELS = {
	pending: "OCR queued...",
	processing: "Reading document...",
	completed: null,
	failed: "OCR failed",
	skipped: null,
};

export default function DocumentCard({ doc, onClick, onDelete }) {
	const statusLabel = OCR_STATUS_LABELS[doc.ocrStatus];

	const handleDeleteClick = (e) => {
		e.stopPropagation();
		onDelete(doc._id);
	};

	return (
		<div
			className="doc-card doc-card-clickable"
			onClick={() => onClick && onClick(doc)}
		>
			<div className="doc-card-header">
				<span className={`doc-badge doc-badge-${doc.documentType}`}>
					{TYPE_LABELS[doc.documentType] || "Other"}
				</span>
				<span className="doc-date">
					{new Date(doc.documentDate).toLocaleDateString()}
				</span>
			</div>
			<h3>{doc.title}</h3>
			{doc.notes && <p className="doc-notes">{doc.notes}</p>}

			{statusLabel && (
				<p className={`ocr-status ocr-status-${doc.ocrStatus}`}>
					{statusLabel}
				</p>
			)}

			{onDelete && (
				<div className="doc-card-actions">
					<button className="link-button danger" onClick={handleDeleteClick}>
						<Trash2
							size={13}
							style={{ verticalAlign: "text-bottom", marginRight: 3 }}
						/>
						Delete
					</button>
				</div>
			)}
		</div>
	);
}
