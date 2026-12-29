import React, { useEffect, useState } from "react";
import { Plus, X, CheckCircle2 } from "lucide-react";
import api from "../api/api";

function todayLocal() {
	const d = new Date();
	const offset = d.getTimezoneOffset();
	return new Date(d.getTime() - offset * 60000).toISOString().split("T")[0];
}

const CATEGORY_LABELS = {
	illness: "Illness",
	injury: "Injury",
	surgery: "Surgery",
	chronic_condition: "Chronic Condition",
	other: "Other",
};

const emptyForm = {
	title: "",
	category: "other",
	status: "ongoing",
	startDate: "",
	endDate: "",
	description: "",
};

export default function HealthJourney() {
	const [journeys, setJourneys] = useState([]);
	const [form, setForm] = useState(emptyForm);
	const [showForm, setShowForm] = useState(false);
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	const fetchJourneys = () => {
		api
			.get("/health-journeys")
			.then((res) => setJourneys(res.data))
			.catch(() => setError("Could not load health journey"));
	};

	useEffect(() => {
		fetchJourneys();
	}, []);

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!form.title || !form.startDate) {
			setError("Title and start date are required");
			return;
		}
		setLoading(true);
		setError("");
		try {
			await api.post("/health-journeys", form);
			setForm(emptyForm);
			setShowForm(false);
			fetchJourneys();
		} catch {
			setError("Could not save entry");
		} finally {
			setLoading(false);
		}
	};

	const handleMarkResolved = async (id) => {
		try {
			await api.put(`/health-journeys/${id}`, {
				status: "resolved",
				endDate: new Date().toISOString(),
			});
			fetchJourneys();
		} catch {
			setError("Could not update entry");
		}
	};

	const handleDelete = async (id) => {
		if (!window.confirm("Delete this entry?")) return;
		try {
			await api.delete(`/health-journeys/${id}`);
			fetchJourneys();
		} catch {
			setError("Could not delete entry");
		}
	};

	const ongoing = journeys.filter((j) => j.status === "ongoing");
	const resolved = journeys.filter((j) => j.status === "resolved");

	return (
		<div className="journey-page">
			<div className="journey-header">
				<h1>Health Journey</h1>
				<button className="button-link" onClick={() => setShowForm((s) => !s)}>
					<Plus size={15} style={{ verticalAlign: "text-bottom" }} /> Add Entry
				</button>
			</div>

			{showForm && (
				<form onSubmit={handleSubmit} className="journey-form">
					<label>
						Title
						<input
							type="text"
							placeholder="e.g. Type 2 Diabetes diagnosis"
							value={form.title}
							onChange={(e) => setForm({ ...form, title: e.target.value })}
							required
						/>
					</label>
					<div className="profile-grid">
						<label>
							Category
							<select
								value={form.category}
								onChange={(e) => setForm({ ...form, category: e.target.value })}
							>
								{Object.entries(CATEGORY_LABELS).map(([value, label]) => (
									<option key={value} value={value}>
										{label}
									</option>
								))}
							</select>
						</label>
						<label>
							Status
							<select
								value={form.status}
								onChange={(e) => setForm({ ...form, status: e.target.value })}
							>
								<option value="ongoing">Ongoing</option>
								<option value="resolved">Resolved</option>
							</select>
						</label>
						<label>
							Start date
							<input
								type="date"
								value={form.startDate}
								max={todayLocal()}
								onChange={(e) =>
									setForm({ ...form, startDate: e.target.value })
								}
								required
							/>
						</label>
						<label>
							End date (if resolved)
							<input
								type="date"
								value={form.endDate}
								max={todayLocal()}
								onChange={(e) => setForm({ ...form, endDate: e.target.value })}
							/>
						</label>
					</div>
					<label>
						Description (optional)
						<textarea
							rows={2}
							value={form.description}
							onChange={(e) =>
								setForm({ ...form, description: e.target.value })
							}
						/>
					</label>

					{error && <p className="error-text">{error}</p>}

					<button type="submit" disabled={loading}>
						{loading ? "Saving..." : "Save Entry"}
					</button>
				</form>
			)}

			{!showForm && error && <p className="error-text">{error}</p>}

			<h2>Ongoing</h2>
			{ongoing.length === 0 ? (
				<p className="modal-empty-text">No ongoing entries.</p>
			) : (
				<div className="journey-list">
					{ongoing.map((j) => (
						<JourneyCard
							key={j._id}
							journey={j}
							onResolve={handleMarkResolved}
							onDelete={handleDelete}
						/>
					))}
				</div>
			)}

			<h2>Resolved</h2>
			{resolved.length === 0 ? (
				<p className="modal-empty-text">No resolved entries yet.</p>
			) : (
				<div className="journey-list">
					{resolved.map((j) => (
						<JourneyCard key={j._id} journey={j} onDelete={handleDelete} />
					))}
				</div>
			)}
		</div>
	);
}

function JourneyCard({ journey, onResolve, onDelete }) {
	const start = new Date(journey.startDate).toLocaleDateString();
	const end = journey.endDate
		? new Date(journey.endDate).toLocaleDateString()
		: null;

	return (
		<div className="journey-card">
			<div className="journey-card-header">
				<span className="doc-badge">{CATEGORY_LABELS[journey.category]}</span>
				<span className="doc-date">
					{start}
					{end ? ` \u2013 ${end}` : " \u2013 present"}
				</span>
			</div>
			<h3>{journey.title}</h3>
			{journey.description && (
				<p className="doc-notes">{journey.description}</p>
			)}
			<div className="doc-card-actions">
				{journey.status === "ongoing" && onResolve && (
					<button
						className="link-button"
						onClick={() => onResolve(journey._id)}
					>
						<CheckCircle2
							size={13}
							style={{ verticalAlign: "text-bottom", marginRight: 3 }}
						/>
						Mark resolved
					</button>
				)}
				<button
					className="link-button danger"
					onClick={() => onDelete(journey._id)}
				>
					<X
						size={13}
						style={{ verticalAlign: "text-bottom", marginRight: 3 }}
					/>
					Delete
				</button>
			</div>
		</div>
	);
}
