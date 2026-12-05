import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import server from '../environment';

export default function History() {
    const { getMeetingSessions } = useContext(AuthContext);
    const [meetings, setMeetings] = useState([]);
    const [error, setError] = useState("");
    const [open, setOpen] = useState(false);
    const [successOpen, setSuccessOpen] = useState(false);
    const [successMsg, setSuccessMsg] = useState("");

    const [activeMeeting, setActiveMeeting] = useState(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [generatingId, setGeneratingId] = useState(null);

    const routeTo = useNavigate();

    const fetchHistory = async () => {
        const token = localStorage.getItem("token");
        if (!token) {
            setMeetings([]);
            return;
        }
        try {
            const data = await getMeetingSessions();
            if (Array.isArray(data)) {
                setMeetings(data);
            } else {
                console.warn("Invalid history response format:", data);
                setMeetings([]);
            }
        } catch (err) {
            console.error("Error fetching history:", err?.message || err);
            setMeetings([]);
            if (err?.response?.status === 401) {
                setError("Session expired or invalid token. Please log in again.");
                setOpen(true);
                setTimeout(() => {
                    routeTo("/auth");
                }, 1500);
            }
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    // Close modal on Escape key
    useEffect(() => {
        if (!dialogOpen) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setDialogOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [dialogOpen]);

    const showSuccessToast = (msg) => {
        setSuccessMsg(msg);
        setSuccessOpen(true);
        setTimeout(() => setSuccessOpen(false), 3000);
    };

    const showErrorToast = (msg) => {
        setError(msg);
        setOpen(true);
        setTimeout(() => setOpen(false), 4000);
    };

    const handleGenerateSummary = async (meetingId) => {
        setGeneratingId(meetingId);
        try {
            const response = await axios.post(`${server}/api/meeting/${meetingId}/generate-summary`, {}, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`
                }
            });
            const updatedMeeting = response.data.meeting;
            setMeetings(prev => prev.map(m => m._id === meetingId ? updatedMeeting : m));
            showSuccessToast("AI Summary generated successfully!");

            setActiveMeeting(updatedMeeting);
            setDialogOpen(true);
        } catch (err) {
            console.error("Error generating summary:", err);
            const serverMsg = err.response?.data?.message;
            showErrorToast(serverMsg || "Failed to generate AI summary. Please check your network or try again.");
        } finally {
            setGeneratingId(null);
        }
    };

    const handleDeleteMeeting = async (meetingId) => {
        try {
            await axios.delete(`${server}/api/meeting/${meetingId}`, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`
                }
            });
            setMeetings(prev => prev.filter(m => m._id !== meetingId));
            if (activeMeeting?._id === meetingId) {
                setDialogOpen(false);
                setActiveMeeting(null);
            }
            showSuccessToast("Meeting record deleted successfully!");
        } catch (err) {
            console.error("Error deleting meeting:", err);
            showErrorToast("Failed to delete the meeting history.");
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const day = date.getDate().toString().padStart(2, "0");
        const month = (date.getMonth() + 1).toString().padStart(2, "0");
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    const handleCopyToClipboard = (meeting) => {
        const hasSummary = meeting.aiSummary && meeting.aiSummary.length > 0;
        const hasActionItems = meeting.actionItems && meeting.actionItems.length > 0;
        const hasDecisions = meeting.decisions && meeting.decisions.length > 0;

        if (!hasSummary && !hasActionItems && !hasDecisions) {
            navigator.clipboard.writeText(
                `Meeting Code: ${meeting.meetingCode}\nDate: ${formatDate(meeting.date)}\nTime: ${meeting.startTime || 'N/A'} - ${meeting.endTime || 'N/A'}\nNo AI Insights generated yet.`
            );
            showSuccessToast("Copied meeting info to clipboard!");
            return;
        }

        const text = `
Meeting Code: ${meeting.meetingCode}
Date: ${formatDate(meeting.date)}
Time: ${meeting.startTime || 'N/A'} - ${meeting.endTime || 'N/A'}

=== Executive Summary ===
${hasSummary ? meeting.aiSummary.map(s => `• ${s}`).join('\n') : 'No summary points.'}

=== Action Items ===
${hasActionItems ? meeting.actionItems.map(a => `• ${a}`).join('\n') : 'No action items.'}

=== Key Decisions ===
${hasDecisions ? meeting.decisions.map(d => `• ${d}`).join('\n') : 'No decisions recorded.'}
        `.trim();

        navigator.clipboard.writeText(text);
        showSuccessToast("Copied AI insights to clipboard!");
    };

    const getCardPreviewText = (meeting) => {
        if (meeting.aiSummary && meeting.aiSummary.length > 0) {
            return meeting.aiSummary[0];
        }
        if (meeting.transcript && meeting.transcript.length > 0) {
            return `Transcript captured (${meeting.transcript.length} segments). Ready to extract executive summary, action items, and decisions.`;
        }
        return "No speech-to-text transcript was recorded for this session.";
    };

    return (
        <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body antialiased">
            {/* Top Header */}
            <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-outline-variant">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <button
                            type="button"
                            onClick={() => routeTo("/home")}
                            aria-label="Back to Dashboard"
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container-high transition-colors duration-state-change shrink-0"
                        >
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
                            <span className="font-label text-label-lg">Home</span>
                        </button>
                        <div>
                            <h1 className="font-headline text-headline-md text-on-surface">Conference Archives</h1>
                            <p className="font-body text-body-sm text-on-surface-variant">
                                Past video meetings, transcripts, and AI-synthesized insights.
                            </p>
                        </div>
                    </div>

                    <div className="inline-flex items-center gap-2 self-start sm:self-center px-3.5 py-1.5 rounded-full bg-surface-container-high border border-outline-variant">
                        <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">folder_managed</span>
                        <span className="font-mono text-mono-md text-on-surface tabular-nums">
                            {meetings.length} Total {meetings.length === 1 ? 'Meeting' : 'Meetings'}
                        </span>
                    </div>
                </div>
            </header>

            {/* Archives Grid or Empty State */}
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {meetings.length !== 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                        {meetings.map((e, i) => {
                            const hasSummary = e.aiSummary && e.aiSummary.length > 0;
                            const hasTranscript = e.transcript && e.transcript.length > 0;
                            const isGenerating = generatingId === e._id;

                            return (
                                <article
                                    key={e._id || i}
                                    className="rounded-md bg-surface-container border border-outline-variant p-6 flex flex-col justify-between gap-5"
                                >
                                    <header className="flex items-start justify-between gap-3">
                                        <div className="flex flex-col gap-1.5 min-w-0">
                                            <span className="font-mono text-mono-md text-primary bg-primary-container/20 px-2.5 py-1 rounded self-start truncate max-w-full">
                                                {e.meetingCode}
                                            </span>
                                            <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                                                {formatDate(e.date)} • {e.startTime && e.endTime ? `${e.startTime} - ${e.endTime}` : "Call Recorded"}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteMeeting(e._id)}
                                            title="Delete Record"
                                            aria-label="Delete meeting record"
                                            className="p-2 rounded text-outline hover:text-error hover:bg-surface-container-high transition-colors duration-state-change shrink-0"
                                        >
                                            <span className="material-symbols-outlined text-[18px]">delete</span>
                                        </button>
                                    </header>

                                    <p className="font-body text-body-md text-on-surface-variant line-clamp-3">
                                        {getCardPreviewText(e)}
                                    </p>

                                    <footer className="flex items-center gap-3 pt-4 border-t border-outline-variant">
                                        {hasSummary ? (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setActiveMeeting(e);
                                                    setDialogOpen(true);
                                                }}
                                                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary-container text-on-primary-container hover:brightness-110 font-label text-label-lg transition-colors duration-state-change"
                                            >
                                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">auto_awesome</span>
                                                <span>View AI Summary</span>
                                            </button>
                                        ) : hasTranscript ? (
                                            <button
                                                type="button"
                                                disabled={isGenerating}
                                                onClick={() => handleGenerateSummary(e._id)}
                                                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-secondary-container text-on-secondary-container hover:brightness-110 disabled:opacity-70 font-label text-label-lg transition-colors duration-state-change"
                                            >
                                                {isGenerating ? (
                                                    <>
                                                        <span className="w-4 h-4 border-2 border-on-secondary-container/30 border-t-on-secondary-container rounded-full animate-spin"></span>
                                                        <span>Analyzing...</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">psychology</span>
                                                        <span>Generate Summary</span>
                                                    </>
                                                )}
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled
                                                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-surface-container-low text-on-surface-variant border border-outline-variant cursor-not-allowed font-label text-label-lg opacity-70"
                                            >
                                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">subtitles_off</span>
                                                <span>No Transcript</span>
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => handleCopyToClipboard(e)}
                                            title="Copy Info"
                                            aria-label="Copy meeting info"
                                            className="p-2.5 rounded bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-bright transition-colors duration-state-change"
                                        >
                                            <span className="material-symbols-outlined text-[18px]">content_copy</span>
                                        </button>
                                    </footer>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <div className="max-w-md mx-auto my-12 rounded-lg bg-surface-container border border-outline-variant p-8 text-center flex flex-col items-center gap-4">
                        <div className="w-14 h-14 rounded-full bg-surface-container-high border border-outline-variant flex items-center justify-center text-primary">
                            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">history</span>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <h2 className="font-headline text-headline-sm text-on-surface">No Meeting Archives Found</h2>
                            <p className="font-body text-body-md text-on-surface-variant">
                                When you complete video calls, your transcripts and AI summaries will be cataloged here.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => routeTo("/home")}
                            className="mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary-container text-on-primary-container hover:brightness-110 font-label text-label-lg transition-colors duration-state-change"
                        >
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">video_call</span>
                            <span>Start a Meeting</span>
                        </button>
                    </div>
                )}
            </main>

            {/* AI Meeting Insights Modal */}
            {dialogOpen && activeMeeting && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="ai-modal-title"
                >
                    <div className="fixed inset-0 bg-surface-dim/80 backdrop-blur-sm" onClick={() => setDialogOpen(false)}></div>
                    <div className="relative z-10 rounded-lg bg-surface-container-high text-on-surface border border-outline-variant max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col">
                        <header className="flex items-start justify-between gap-4 p-6 border-b border-outline-variant">
                            <div className="flex items-center gap-3">
                                <span className="w-9 h-9 rounded bg-primary-container/25 text-primary flex items-center justify-center shrink-0">
                                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">auto_awesome</span>
                                </span>
                                <div>
                                    <h2 id="ai-modal-title" className="font-headline text-headline-sm text-on-surface">AI Meeting Insights</h2>
                                    <p className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                                        {activeMeeting.meetingCode} • {formatDate(activeMeeting.date)}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDialogOpen(false)}
                                aria-label="Close modal"
                                className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-bright transition-colors duration-state-change"
                            >
                                <span className="material-symbols-outlined text-[20px]">close</span>
                            </button>
                        </header>

                        <div className="p-6 max-h-[60vh] overflow-y-auto flex flex-col gap-6">
                            {/* Executive Summary */}
                            <section className="flex flex-col gap-2">
                                <h3 className="font-title text-title-md text-primary flex items-center gap-2">
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">description</span>
                                    <span>Executive Summary</span>
                                </h3>
                                {activeMeeting.aiSummary && activeMeeting.aiSummary.length > 0 ? (
                                    <ul className="list-disc pl-5 flex flex-col gap-1.5 font-body text-body-md text-on-surface">
                                        {activeMeeting.aiSummary.map((s, idx) => (
                                            <li key={idx}>{s}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="font-body text-body-sm text-on-surface-variant italic">No executive summary generated.</p>
                                )}
                            </section>

                            {/* Action Items */}
                            <section className="flex flex-col gap-2">
                                <h3 className="font-title text-title-md text-secondary flex items-center gap-2">
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">check_circle</span>
                                    <span>Action Items</span>
                                </h3>
                                {activeMeeting.actionItems && activeMeeting.actionItems.length > 0 ? (
                                    <ul className="list-disc pl-5 flex flex-col gap-1.5 font-body text-body-md text-on-surface">
                                        {activeMeeting.actionItems.map((a, idx) => (
                                            <li key={idx}>{a}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="font-body text-body-sm text-on-surface-variant italic">No action items listed.</p>
                                )}
                            </section>

                            {/* Key Decisions */}
                            <section className="flex flex-col gap-2">
                                <h3 className="font-title text-title-md text-tertiary flex items-center gap-2">
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">gavel</span>
                                    <span>Key Decisions</span>
                                </h3>
                                {activeMeeting.decisions && activeMeeting.decisions.length > 0 ? (
                                    <ul className="list-disc pl-5 flex flex-col gap-1.5 font-body text-body-md text-on-surface">
                                        {activeMeeting.decisions.map((d, idx) => (
                                            <li key={idx}>{d}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="font-body text-body-sm text-on-surface-variant italic">No key decisions recorded.</p>
                                )}
                            </section>
                        </div>

                        <footer className="flex items-center justify-end gap-3 p-6 border-t border-outline-variant bg-surface-container">
                            <button
                                type="button"
                                onClick={() => setDialogOpen(false)}
                                className="px-4 py-2 rounded bg-surface-container-high text-on-surface border border-outline-variant font-label text-label-lg hover:bg-surface-bright transition-colors duration-state-change"
                            >
                                Close
                            </button>
                            <button
                                type="button"
                                onClick={() => handleCopyToClipboard(activeMeeting)}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary-container text-on-primary-container font-label text-label-lg hover:brightness-110 transition-colors duration-state-change"
                            >
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">content_copy</span>
                                <span>Copy Insights</span>
                            </button>
                        </footer>
                    </div>
                </div>
            )}

            {/* Error Toast */}
            {open && (
                <div
                    className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-md bg-error-container border border-error/50 shadow-2xl"
                    role="alert"
                >
                    <span className="material-symbols-outlined text-[18px] text-error" aria-hidden="true">error</span>
                    <span className="font-body text-body-md text-on-error-container">{error}</span>
                    <button type="button" onClick={() => setOpen(false)} aria-label="Dismiss error" className="text-on-error-container/80 hover:text-on-error-container ml-1">
                        <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                </div>
            )}

            {/* Success Toast */}
            {successOpen && (
                <div
                    className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-md bg-surface-container-high border border-secondary/50 shadow-2xl"
                    role="status"
                >
                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">check_circle</span>
                    <span className="font-body text-body-md text-on-surface">{successMsg}</span>
                    <button type="button" onClick={() => setSuccessOpen(false)} aria-label="Dismiss notification" className="text-outline hover:text-on-surface ml-1">
                        <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                </div>
            )}
        </div>
    );
}
