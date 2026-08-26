import React from "react";
import { X, FileText, Trash2, RotateCcw } from "lucide-react";

const TYPE_LABELS = {
	lab_report: "Lab Report",
	prescription: "Prescription",
	doctor_note: "Doctor's Note",
	other: "Other",
};

const FIELD_LABELS = {
	hba1c: "HbA1c",
	fbs: "FBS",
	ppbs: "PPBS",
	rbs: "RBS",
	creatinine: "Creatinine",
	egfr: "eGFR",
	microalbumin: "Microalbumin",
	cholesterol: "Cholesterol",
	ldl: "LDL",
	hdl: "HDL",
	triglycerides: "Triglycerides",
};

const OCR_STATUS_LABELS = {
	pending: "OCR queued...",
	processing: "Reading document...",
	completed: null,
	failed: "OCR failed",
	skipped: null,
};

const API_ORIGIN = (
	process.env.REACT_APP_API_URL || "http://localhost:5000/api"
).replace("/api", "");

function resolveFileUrl(fileUrl) {
	if (!fileUrl) return "";
	return fileUrl.startsWith("http") ? fileUrl : `${API_ORIGIN}${fileUrl}`;
}

export default function DocumentDetailModal({
	doc,
	onClose,
	onDelete,
	onReprocessOcr,
}) {
	if (!doc) return null;

	const fileUrl = resolveFileUrl(doc.fileUrl);
	const hasExtractedValues =
		doc.extractedValues && Object.keys(doc.extractedValues).length > 0;
	const statusLabel = OCR_STATUS_LABELS[doc.ocrStatus];

	const handleBackdropClick = (e) => {
		if (e.target === e.currentTarget) onClose();
	};

	return (
		<div className="modal-backdrop" onClick={handleBackdropClick}>
			<div className="modal-panel">
				<button className="modal-close" onClick={onClose} aria-label="Close">
					<X size={20} />
				</button>

				<div className="modal-header">
					<span className={`doc-badge doc-badge-${doc.documentType}`}>
						{TYPE_LABELS[doc.documentType] || "Other"}
					</span>
					<span className="doc-date">
						{new Date(doc.documentDate).toLocaleDateString()}
					</span>
				</div>

				<h2 className="modal-title">{doc.title}</h2>
				{doc.notes && <p className="doc-notes">{doc.notes}</p>}

				{statusLabel && (
					<p className={`ocr-status ocr-status-${doc.ocrStatus}`}>
						{statusLabel}
						{doc.ocrStatus === "failed" && onReprocessOcr && (
							<button
								className="link-button"
								onClick={() => onReprocessOcr(doc._id)}
							>
								<RotateCcw
									size={13}
									style={{ verticalAlign: "text-bottom", marginRight: 3 }}
								/>
								Retry
							</button>
						)}
					</p>
				)}

				{doc.summary && (
					<div className="modal-section">
						<h3 className="modal-section-title">Summary</h3>
						<p className="doc-summary modal-summary">{doc.summary}</p>
					</div>
				)}

				<div className="modal-section">
					<h3 className="modal-section-title">Medical Details</h3>
					{hasExtractedValues ? (
						<div className="extracted-values">
							{Object.entries(doc.extractedValues).map(([key, value]) => (
								<span key={key} className="extracted-chip">
									{FIELD_LABELS[key] || key}: <strong>{value}</strong>
								</span>
							))}
						</div>
					) : (
						<p className="modal-empty-text">
							{doc.ocrStatus === "completed"
								? "No structured values were detected in this document."
								: "Medical details will appear here once processing finishes."}
						</p>
					)}
				</div>

				<div className="modal-actions">
					<a
						href={fileUrl}
						target="_blank"
						rel="noopener noreferrer"
						className="button-link secondary"
					>
						<FileText
							size={15}
							style={{ verticalAlign: "text-bottom", marginRight: 5 }}
						/>
						View original file
					</a>
					{onDelete && (
						<button
							className="link-button danger"
							onClick={() => {
								onDelete(doc._id);
								onClose();
							}}
						>
							<Trash2
								size={14}
								style={{ verticalAlign: "text-bottom", marginRight: 3 }}
							/>
							Delete
						</button>
					)}
				</div>
			</div>
		</div>
	);
}
