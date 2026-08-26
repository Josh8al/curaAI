import React, { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import api from "../api/api";

const SEVERITY_OPTIONS = ["mild", "moderate", "severe"];

function toDateInputValue(dateStr) {
	if (!dateStr) return "";
	return new Date(dateStr).toISOString().slice(0, 10);
}

export default function Profile() {
	const [profile, setProfile] = useState(null);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");
	const [saving, setSaving] = useState(false);

	const [newAllergy, setNewAllergy] = useState({
		allergen: "",
		reaction: "",
		severity: "mild",
	});

	const fetchProfile = () => {
		api
			.get("/profile")
			.then((res) => setProfile(res.data))
			.catch(() => setError("Could not load profile"));
	};

	useEffect(() => {
		fetchProfile();
	}, []);

	const handleField = (field, value) =>
		setProfile((prev) => ({ ...prev, [field]: value }));
	const handleNestedField = (group, field, value) =>
		setProfile((prev) => ({
			...prev,
			[group]: { ...prev[group], [field]: value },
		}));

	const handleSave = async (e) => {
		e.preventDefault();
		setError("");
		setSuccess("");
		setSaving(true);
		try {
			const { data } = await api.put("/profile", {
				name: profile.name,
				diabetesType: profile.diabetesType,
				dateOfBirth: profile.dateOfBirth || null,
				gender: profile.gender,
				bloodGroup: profile.bloodGroup,
				heightCm: profile.heightCm || null,
				weightKg: profile.weightKg || null,
				phone: profile.phone,
				address: profile.address,
				emergencyContact: profile.emergencyContact,
				familyDoctor: profile.familyDoctor,
			});
			setProfile(data);
			setSuccess("Profile saved");
			setTimeout(() => setSuccess(""), 2000);
		} catch {
			setError("Could not save profile");
		} finally {
			setSaving(false);
		}
	};

	const handleAddAllergy = async () => {
		if (!newAllergy.allergen.trim()) return;
		try {
			const { data } = await api.post("/profile/allergies", newAllergy);
			setProfile(data);
			setNewAllergy({ allergen: "", reaction: "", severity: "mild" });
		} catch {
			setError("Could not add allergy");
		}
	};

	const handleAllergyKeyDown = (e) => {
		if (e.key === "Enter") {
			e.preventDefault();
			handleAddAllergy();
		}
	};

	const handleRemoveAllergy = async (allergyId) => {
		try {
			const { data } = await api.delete(`/profile/allergies/${allergyId}`);
			setProfile(data);
		} catch {
			setError("Could not remove allergy");
		}
	};

	if (!profile && !error) return <p>Loading...</p>;
	if (error && !profile) return <p className="error-text">{error}</p>;

	return (
		<div className="profile-page">
			<h1>Patient Profile</h1>

			<form onSubmit={handleSave} className="profile-form">
				<div className="profile-section">
					<h2>Personal Details</h2>
					<div className="profile-grid">
						<label>
							Full name
							<input
								type="text"
								value={profile.name || ""}
								onChange={(e) => handleField("name", e.target.value)}
								required
							/>
						</label>
						<label>
							Date of birth
							<input
								type="date"
								value={toDateInputValue(profile.dateOfBirth)}
								onChange={(e) => handleField("dateOfBirth", e.target.value)}
							/>
						</label>
						<label>
							Gender
							<select
								value={profile.gender || ""}
								onChange={(e) => handleField("gender", e.target.value)}
							>
								<option value="">Select...</option>
								<option value="Male">Male</option>
								<option value="Female">Female</option>
								<option value="Other">Other</option>
							</select>
						</label>
						<label>
							Blood group
							<select
								value={profile.bloodGroup || ""}
								onChange={(e) => handleField("bloodGroup", e.target.value)}
							>
								<option value="">Select...</option>
								{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(
									(bg) => (
										<option key={bg} value={bg}>
											{bg}
										</option>
									),
								)}
							</select>
						</label>
						<label>
							Height (cm)
							<input
								type="number"
								value={profile.heightCm || ""}
								onChange={(e) => handleField("heightCm", e.target.value)}
							/>
						</label>
						<label>
							Weight (kg)
							<input
								type="number"
								value={profile.weightKg || ""}
								onChange={(e) => handleField("weightKg", e.target.value)}
							/>
						</label>
						<label>
							Diabetes type
							<select
								value={profile.diabetesType || ""}
								onChange={(e) => handleField("diabetesType", e.target.value)}
							>
								<option value="">Select...</option>
								<option value="Type 1">Type 1</option>
								<option value="Type 2">Type 2</option>
								<option value="Gestational">Gestational</option>
								<option value="Prediabetes">Prediabetes</option>
								<option value="Other">Other</option>
							</select>
						</label>
						<label>
							Phone
							<input
								type="tel"
								value={profile.phone || ""}
								onChange={(e) => handleField("phone", e.target.value)}
							/>
						</label>
					</div>
					<label>
						Address
						<textarea
							rows={2}
							value={profile.address || ""}
							onChange={(e) => handleField("address", e.target.value)}
						/>
					</label>
				</div>

				<div className="profile-section">
					<h2>Emergency Contact</h2>
					<div className="profile-grid">
						<label>
							Name
							<input
								type="text"
								value={profile.emergencyContact?.name || ""}
								onChange={(e) =>
									handleNestedField("emergencyContact", "name", e.target.value)
								}
							/>
						</label>
						<label>
							Relationship
							<input
								type="text"
								placeholder="e.g. Spouse, Sibling"
								value={profile.emergencyContact?.relationship || ""}
								onChange={(e) =>
									handleNestedField(
										"emergencyContact",
										"relationship",
										e.target.value,
									)
								}
							/>
						</label>
						<label>
							Phone
							<input
								type="tel"
								value={profile.emergencyContact?.phone || ""}
								onChange={(e) =>
									handleNestedField("emergencyContact", "phone", e.target.value)
								}
							/>
						</label>
					</div>
				</div>

				<div className="profile-section">
					<h2>Family Doctor</h2>
					<div className="profile-grid">
						<label>
							Name
							<input
								type="text"
								value={profile.familyDoctor?.name || ""}
								onChange={(e) =>
									handleNestedField("familyDoctor", "name", e.target.value)
								}
							/>
						</label>
						<label>
							Clinic / Hospital
							<input
								type="text"
								value={profile.familyDoctor?.clinicName || ""}
								onChange={(e) =>
									handleNestedField(
										"familyDoctor",
										"clinicName",
										e.target.value,
									)
								}
							/>
						</label>
						<label>
							Phone
							<input
								type="tel"
								value={profile.familyDoctor?.phone || ""}
								onChange={(e) =>
									handleNestedField("familyDoctor", "phone", e.target.value)
								}
							/>
						</label>
					</div>
				</div>

				<div className="profile-section">
					<h2>Allergies</h2>

					{profile.allergies.length === 0 ? (
						<p className="modal-empty-text">No allergies recorded.</p>
					) : (
						<div className="allergy-list">
							{profile.allergies.map((a) => (
								<div
									className={`allergy-chip allergy-${a.severity}`}
									key={a._id}
								>
									<div>
										<strong>{a.allergen}</strong>
										{a.reaction && <span> — {a.reaction}</span>}
										<span className="allergy-severity"> ({a.severity})</span>
									</div>
									<button
										type="button"
										className="file-entry-remove"
										onClick={() => handleRemoveAllergy(a._id)}
										aria-label={`Remove ${a.allergen}`}
									>
										<X size={14} />
									</button>
								</div>
							))}
						</div>
					)}

					<div className="allergy-add-form">
						<input
							type="text"
							placeholder="Allergen (e.g. Penicillin)"
							value={newAllergy.allergen}
							onChange={(e) =>
								setNewAllergy({ ...newAllergy, allergen: e.target.value })
							}
							onKeyDown={handleAllergyKeyDown}
						/>
						<input
							type="text"
							placeholder="Reaction (optional)"
							value={newAllergy.reaction}
							onChange={(e) =>
								setNewAllergy({ ...newAllergy, reaction: e.target.value })
							}
							onKeyDown={handleAllergyKeyDown}
						/>
						<select
							value={newAllergy.severity}
							onChange={(e) =>
								setNewAllergy({ ...newAllergy, severity: e.target.value })
							}
						>
							{SEVERITY_OPTIONS.map((s) => (
								<option key={s} value={s}>
									{s}
								</option>
							))}
						</select>
						<button
							type="button"
							className="button-link secondary"
							onClick={handleAddAllergy}
						>
							<Plus size={15} style={{ verticalAlign: "text-bottom" }} /> Add
						</button>
					</div>
					<p className="upload-subtitle">
						Allergies are saved immediately when added - no need to click Save
						Profile for these.
					</p>
				</div>

				{error && <p className="error-text">{error}</p>}
				{success && <p className="success-text">{success}</p>}

				<button type="submit" disabled={saving}>
					{saving ? "Saving..." : "Save Profile"}
				</button>
			</form>
		</div>
	);
}
