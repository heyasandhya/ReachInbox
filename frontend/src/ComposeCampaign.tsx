
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Upload, Users, Send } from "lucide-react";
import type { Sender } from "./types";

type Props = {
	onBack: () => void;
	onCreated: () => void;
};

export default function ComposeCampaign({ onBack, onCreated }: Props) {
	const [name, setName] = useState("");
	const [subject, setSubject] = useState("");
	const [body, setBody] = useState("");
	const [recipientText, setRecipientText] = useState("");
	const [senderId, setSenderId] = useState("");
	const [startTime, setStartTime] = useState("");
	const [delaySeconds, setDelaySeconds] = useState(5);
	const [hourlyLimit, setHourlyLimit] = useState(10);
	const [senders, setSenders] = useState<Sender[]>([]);
	const [loading, setLoading] = useState(false);
	const [fetchingSenders, setFetchingSenders] = useState(true);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");
	const [showAddSender, setShowAddSender] = useState(false);
	const [newSenderEmail, setNewSenderEmail] = useState("");
	const [newSenderName, setNewSenderName] = useState("");
	const [newSenderLimit, setNewSenderLimit] = useState(10);

	useEffect(() => {
		fetch("/api/senders", { credentials: "include" })
			.then((res) => res.json())
			.then((data) => {
				if (data.success) {
					setSenders(data.senders || []);
					if (data.senders?.length) setSenderId(data.senders[0].id);
				} else {
					setError(data.message || "Could not load senders");
				}
			})
			.catch(() => setError("Could not connect to server"))
			.finally(() => setFetchingSenders(false));
	}, []);

	const recipients = useMemo(() => {
		const values = recipientText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
		return [...new Set(values.map((email) => email.toLowerCase()))];
	}, [recipientText]);

	const handleFile = async (file?: File) => {
		if (!file) return;
		const extension = file.name.split(".").pop()?.toLowerCase();
		if (!["csv", "txt"].includes(extension || "")) {
			setError("Please upload a CSV or TXT file");
			return;
		}
		setRecipientText(await file.text());
		setError("");
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError("");
		setSuccess("");

		if (!recipients.length) {
			setError("Add at least one valid recipient email");
			return;
		}

		if (!senderId) {
			setError("Please select a sender");
			return;
		}

		setLoading(true);

		try {
			const response = await fetch("/api/campaigns", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({
					name,
					subject,
					body,
					recipients,
					senderId,
					startTime: startTime ? new Date(startTime).toISOString() : new Date().toISOString(),
					delaySeconds,
					hourlyLimit,
				}),
			});

			const data = await response.json();

			if (!response.ok || !data.success) {
				throw new Error(data.message || "Campaign creation failed");
			}

			setSuccess("Campaign created successfully!");
			setTimeout(onCreated, 900);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Something went wrong");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="min-h-screen bg-slate-50 p-5 md:p-8">
			<div className="max-w-4xl mx-auto">
				<button onClick={onBack} className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 mb-6">
					<ArrowLeft size={18} /> Back to dashboard
				</button>

				<div className="mb-7">
					<h1 className="text-2xl font-bold text-slate-900">Create Campaign</h1>
					<p className="text-slate-500 mt-1">Configure your email campaign and schedule delivery.</p>
				</div>

				<form onSubmit={handleSubmit} className="space-y-6">
					<section className="bg-white border rounded-2xl p-6 space-y-4">
						<h2 className="font-semibold text-lg">Campaign Details</h2>

						<label className="block text-sm font-medium">
							Campaign Name
							<input required value={name} onChange={(e) => setName(e.target.value)}
								className="mt-2 w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
								placeholder="e.g. November Outreach" />
						</label>

						<label className="block text-sm font-medium">
							Email Subject
							<input required value={subject} onChange={(e) => setSubject(e.target.value)}
								className="mt-2 w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
								placeholder="Enter email subject" />
						</label>

						<label className="block text-sm font-medium">
							Email Body
							<textarea required rows={6} value={body} onChange={(e) => setBody(e.target.value)}
								className="mt-2 w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
								placeholder="Write your email content..." />
						</label>
					</section>

					<section className="bg-white border rounded-2xl p-6 space-y-4">
						<div className="flex items-center gap-2">
							<Users className="text-indigo-600" />
							<h2 className="font-semibold text-lg">Recipients</h2>
						</div>

						<label className="block text-sm font-medium">
							Paste recipient emails
							<textarea rows={5} value={recipientText}
								onChange={(e) => setRecipientText(e.target.value)}
								className="mt-2 w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
								placeholder={"alex@example.com\nsam@example.com"} />
						</label>

						<label className="flex items-center gap-2 w-fit cursor-pointer border rounded-lg px-4 py-2 text-sm hover:bg-slate-50">
							<Upload size={17} /> Upload CSV / TXT
							<input type="file" accept=".csv,.txt" className="hidden"
								onChange={(e) => handleFile(e.target.files?.[0])} />
						</label>

						<p className="text-sm text-slate-500">
							{recipients.length} unique valid email(s) detected
						</p>
					</section>

					<section className="bg-white border rounded-2xl p-6 space-y-4">
						<h2 className="font-semibold text-lg">Schedule & Limits</h2>

						<label className="block text-sm font-medium">
							Sender Account
							<select required value={senderId} disabled={fetchingSenders}
								onChange={(e) => setSenderId(e.target.value)}
								className="mt-2 w-full border rounded-lg px-4 py-3 bg-white">
								<option value="">{fetchingSenders ? "Loading senders..." : "Select sender"}</option>
								{senders.map((sender) => (
									<option key={sender.id} value={sender.id}>
										{sender.name || sender.email} ({sender.email})
									</option>
								))}
							</select>
						</label>

						<button
							type="button"
							onClick={() => setShowAddSender(!showAddSender)}
							className="text-sm text-indigo-600 font-medium hover:text-indigo-700"
						>
							+ Add another sender
						</button>

						{showAddSender && (
							<div className="border rounded-xl p-4 mt-3 space-y-3">
								<input
									type="email"
									placeholder="Sender email"
									value={newSenderEmail}
									onChange={(e) => setNewSenderEmail(e.target.value)}
									className="w-full border rounded-lg p-2"
								/>

								<input
									type="text"
									placeholder="Sender name"
									value={newSenderName}
									onChange={(e) => setNewSenderName(e.target.value)}
									className="w-full border rounded-lg p-2"
								/>

								<input
									type="number"
									min="1"
									value={newSenderLimit}
									onChange={(e) => setNewSenderLimit(Number(e.target.value))}
									className="w-full border rounded-lg p-2"
								/>

								<button
									type="button"
									onClick={async () => {
										try {
											const res = await fetch("/api/senders", {
												method: "POST",
												headers: { "Content-Type": "application/json" },
												credentials: "include",
												body: JSON.stringify({
													email: newSenderEmail,
													name: newSenderName,
													hourlyLimit: newSenderLimit,
												}),
											});

											const data = await res.json();

											if (!res.ok || !data.success) {
												throw new Error(data.message || "Failed to add sender");
											}

											setSenders((prev) => [data.sender, ...prev]);
											setSenderId(data.sender.id);
											setNewSenderEmail("");
											setNewSenderName("");
											setShowAddSender(false);
											setError("");
										} catch (err) {
											setError(
												err instanceof Error ? err.message : "Failed to add sender"
											);
										}
									}}
									className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
								>
									Save Sender
								</button>
							</div>
						)}

						<label className="block text-sm font-medium">
							Start Date & Time
							<input type="datetime-local" value={startTime}
								onChange={(e) => setStartTime(e.target.value)}
								className="mt-2 w-full border rounded-lg px-4 py-3" />
						</label>

						<div className="grid sm:grid-cols-2 gap-4">
							<label className="block text-sm font-medium">
								Delay between emails (seconds)
								<input type="number" min={0} max={3600} value={delaySeconds}
									onChange={(e) => setDelaySeconds(Number(e.target.value))}
									className="mt-2 w-full border rounded-lg px-4 py-3" />
							</label>

							<label className="block text-sm font-medium">
								Hourly email limit
								<input type="number" min={1} value={hourlyLimit}
									onChange={(e) => setHourlyLimit(Number(e.target.value))}
									className="mt-2 w-full border rounded-lg px-4 py-3" />
							</label>
						</div>
					</section>

					{error && <p className="bg-red-50 text-red-700 p-3 rounded-lg text-sm">{error}</p>}
					{success && <p className="bg-emerald-50 text-emerald-700 p-3 rounded-lg text-sm">{success}</p>}

					<div className="flex justify-end">
						<button disabled={loading || fetchingSenders}
							className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-6 py-3 rounded-xl font-medium">
							<Send size={18} />
							{loading ? "Creating..." : "Create Campaign"}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}
