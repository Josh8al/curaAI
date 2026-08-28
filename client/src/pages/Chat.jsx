import React, { useState, useRef, useEffect } from "react";
import {
	Send,
	Sparkles,
	User as UserIcon,
	Paperclip,
	X,
	FileText,
} from "lucide-react";
import api from "../api/api";

const ACCEPTED_TYPES = ".pdf,.png,.jpg,.jpeg";
const MAX_FILE_BYTES = 10 * 1024 * 1024;

const SUGGESTIONS = [
	"What foods should I eat today?",
	"Any foods I should avoid?",
	"Suggest a diabetic-friendly meal plan",
	"What was my last HbA1c?",
];

function formatTime(date) {
	return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function Chat() {
	const [messages, setMessages] = useState([
		{
			role: "assistant",
			content:
				'Hi! I\'m your care navigator. Ask me anything about your uploaded reports, or for food suggestions that fit your condition and allergies - for example, "What was my last HbA1c?" or "What foods should I eat today?"',
			time: new Date(),
		},
	]);
	const [input, setInput] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [selectedFile, setSelectedFile] = useState(null);
	const [scanning, setScanning] = useState(false);
	const bottomRef = useRef(null);
	const inputRef = useRef(null);
	const fileInputRef = useRef(null);

	useEffect(() => {
		bottomRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages, loading]);

	useEffect(() => {
		inputRef.current?.focus();
	}, []);

	const clearSelectedFile = () => {
		setSelectedFile((prev) => {
			if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
			return null;
		});
		if (fileInputRef.current) fileInputRef.current.value = "";
	};

	const handleFileChange = (e) => {
		const file = e.target.files?.[0];
		if (!file) return;

		const ext = `.${file.name.split(".").pop()?.toLowerCase()}`;
		if (!ACCEPTED_TYPES.split(",").includes(ext)) {
			setError("Only PDF, PNG and JPG files are allowed");
			e.target.value = "";
			return;
		}
		if (file.size > MAX_FILE_BYTES) {
			setError("File is too large - max 10MB");
			e.target.value = "";
			return;
		}

		setError("");
		const previewUrl = file.type.startsWith("image/")
			? URL.createObjectURL(file)
			: null;
		setSelectedFile((prev) => {
			if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
			return { file, previewUrl };
		});
	};

	const sendMessage = async (question) => {
		const trimmedQuestion = (question || "").trim();
		if (loading || (!trimmedQuestion && !selectedFile)) return;

		const attachedFile = selectedFile;

		setSelectedFile(null);
		if (fileInputRef.current) fileInputRef.current.value = "";

		const nextMessages = [
			...messages,
			{
				role: "user",
				content: trimmedQuestion || `Scanned: ${attachedFile.file.name}`,
				time: new Date(),
				attachment: attachedFile
					? {
							name: attachedFile.file.name,
							previewUrl: attachedFile.previewUrl,
						}
					: null,
			},
		];
		setMessages(nextMessages);
		setInput("");
		setError("");
		setLoading(true);
		setScanning(!!attachedFile);

		try {
			const history = nextMessages
				.slice(0, -1)
				.filter((m) => m.role === "user" || m.role === "assistant")
				.map(({ role, content }) => ({ role, content }));

			let data;
			if (attachedFile) {
				const formData = new FormData();
				formData.append("file", attachedFile.file);
				formData.append(
					"question",
					trimmedQuestion ||
						"Please look at this document and tell me what it means for me.",
				);
				formData.append("history", JSON.stringify(history));

				const res = await api.post("/chat/scan", formData, {
					headers: { "Content-Type": "multipart/form-data" },
				});
				data = res.data;
			} else {
				const res = await api.post("/chat", {
					question: trimmedQuestion,
					history,
				});
				data = res.data;
			}

			setMessages((prev) => [
				...prev,
				{ role: "assistant", content: data.answer, time: new Date() },
			]);
		} catch (err) {
			setError(err.response?.data?.message || "Something went wrong");
		} finally {
			setLoading(false);
			setScanning(false);
		}
	};

	const handleSend = (e) => {
		e.preventDefault();
		sendMessage(input.trim());
	};

	return (
		<div className="chat-page">
			<div className="chat-header">
				<div className="chat-header-avatar">
					<Sparkles size={18} />
				</div>
				<div>
					<h1>Care Navigator</h1>
					<p className="chat-header-subtitle">
						<span className="chat-online-dot" /> Online - grounded in your
						health records
					</p>
				</div>
			</div>

			<div className="chat-window">
				{messages.map((m, i) => (
					<div key={i} className={`chat-row chat-row-${m.role}`}>
						{m.role === "assistant" && (
							<div className="chat-avatar chat-avatar-assistant">
								<Sparkles size={14} />
							</div>
						)}
						<div className="chat-bubble-group">
							<div className={`chat-bubble chat-bubble-${m.role}`}>
								{m.attachment && (
									<div className="chat-attachment-preview">
										{m.attachment.previewUrl ? (
											<img
												src={m.attachment.previewUrl}
												alt={m.attachment.name}
											/>
										) : (
											<div className="chat-attachment-file">
												<FileText size={16} />
											</div>
										)}
										<span className="chat-attachment-name">
											{m.attachment.name}
										</span>
									</div>
								)}
								{m.content}
							</div>
							<span className={`chat-timestamp chat-timestamp-${m.role}`}>
								{formatTime(m.time)}
							</span>
						</div>
						{m.role === "user" && (
							<div className="chat-avatar chat-avatar-user">
								<UserIcon size={14} />
							</div>
						)}
					</div>
				))}

				{loading && (
					<div className="chat-row">
						<div className="chat-avatar chat-avatar-assistant">
							<Sparkles size={14} />
						</div>
						<div className="chat-bubble chat-bubble-assistant chat-typing">
							{scanning ? (
								<span className="chat-scanning-text">
									Reading your document...
								</span>
							) : (
								<>
									<span className="chat-typing-dot" />
									<span className="chat-typing-dot" />
									<span className="chat-typing-dot" />
								</>
							)}
						</div>
					</div>
				)}
				<div ref={bottomRef} />
			</div>

			{messages.length <= 1 && (
				<div className="chat-suggestions">
					{SUGGESTIONS.map((s) => (
						<button
							key={s}
							type="button"
							className="chat-suggestion-chip"
							onClick={() => sendMessage(s)}
						>
							{s}
						</button>
					))}
				</div>
			)}

			{error && <p className="error-text">{error}</p>}

			{selectedFile && (
				<div className="chat-staged-file">
					{selectedFile.previewUrl ? (
						<img src={selectedFile.previewUrl} alt={selectedFile.file.name} />
					) : (
						<div className="chat-attachment-file">
							<FileText size={16} />
						</div>
					)}
					<span className="chat-staged-file-name">
						{selectedFile.file.name}
					</span>
					<button
						type="button"
						className="chat-staged-file-remove"
						onClick={clearSelectedFile}
						aria-label="Remove attachment"
					>
						<X size={14} />
					</button>
				</div>
			)}

			<form onSubmit={handleSend} className="chat-input-row">
				<input
					ref={fileInputRef}
					type="file"
					accept={ACCEPTED_TYPES}
					onChange={handleFileChange}
					disabled={loading}
					style={{ display: "none" }}
				/>
				<button
					type="button"
					className="chat-attach-button"
					onClick={() => fileInputRef.current?.click()}
					disabled={loading}
					aria-label="Attach a document to scan"
				>
					<Paperclip size={17} />
				</button>
				<input
					ref={inputRef}
					type="text"
					placeholder={
						selectedFile
							? "Add a question about this scan (optional)..."
							: "Ask about your reports, or what to eat..."
					}
					value={input}
					onChange={(e) => setInput(e.target.value)}
					disabled={loading}
				/>
				<button
					type="submit"
					disabled={loading || (!input.trim() && !selectedFile)}
					aria-label="Send message"
				>
					<Send size={17} />
				</button>
			</form>
		</div>
	);
}
