import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function PostCallComponent() {
    const location = useLocation();
    const navigate = useNavigate();

    const meetingCode = location.state?.meetingCode || "";
    const rawToken = localStorage.getItem("token");
    const isGuest = location.state?.isGuest || !rawToken || rawToken === "null" || rawToken === "undefined";

    const [copied, setCopied] = useState(false);

    const handleCopyCode = () => {
        if (meetingCode) {
            navigator.clipboard.writeText(meetingCode);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleRejoin = () => {
        if (meetingCode) {
            navigate(`/${meetingCode}`);
        }
    };

    const handleGoHome = () => {
        if (isGuest) {
            navigate('/');
        } else {
            navigate('/home');
        }
    };

    const handleSignUp = () => {
        navigate('/auth', { state: { formState: 1 } });
    };

    return (
        <div className="min-h-screen flex flex-col justify-between bg-surface text-on-surface font-body antialiased px-4 py-4 sm:px-6 lg:px-8">
            {/* Top Header */}
            <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
                <button
                    type="button"
                    onClick={handleGoHome}
                    className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                >
                    <span className="w-8 h-8 rounded bg-primary-container text-on-primary-container flex items-center justify-center">
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">videocam</span>
                    </span>
                    <span className="font-headline text-headline-sm text-on-surface">OmniMeet</span>
                </button>

                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant">
                    <span className="w-2 h-2 rounded-full bg-outline"></span>
                    <span className="font-mono text-mono-sm text-on-surface-variant">Call Ended</span>
                </div>
            </header>

            {/* Main Confirmation Card */}
            <main className="w-full max-w-lg mx-auto my-6">
                <section className="rounded-lg bg-surface-container border border-outline-variant p-6 sm:p-8 flex flex-col items-center text-center gap-6 shadow-2xl">
                    <div className="w-14 h-14 rounded-full bg-secondary-container/30 border border-secondary/40 flex items-center justify-center text-secondary">
                        <span className="material-symbols-outlined text-[28px]" aria-hidden="true">verified_user</span>
                    </div>

                    <div className="flex flex-col gap-2">
                        <h1 className="font-headline text-headline-md text-on-surface">You left the meeting</h1>
                        <p className="font-body text-body-md text-on-surface-variant max-w-prose">
                            Your camera and microphone feeds have been cleanly disconnected and encrypted peer streams closed.
                        </p>
                    </div>

                    {/* Meeting Code Pill with Copy */}
                    {meetingCode && (
                        <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant max-w-full">
                            <span className="font-mono text-mono-md text-primary truncate">{meetingCode}</span>
                            <button
                                type="button"
                                onClick={handleCopyCode}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface hover:bg-surface-bright font-label text-label-sm transition-colors duration-state-change shrink-0"
                            >
                                <span className={`material-symbols-outlined text-[14px] ${copied ? 'text-secondary' : ''}`} aria-hidden="true">
                                    {copied ? 'check' : 'content_copy'}
                                </span>
                                <span>{copied ? 'Copied' : 'Copy'}</span>
                            </button>
                        </div>
                    )}

                    {/* Action Stack */}
                    <div className="w-full flex flex-col gap-3 pt-2">
                        {meetingCode && (
                            <button
                                type="button"
                                onClick={handleRejoin}
                                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary-container text-on-primary-container hover:brightness-110 font-label text-label-lg transition-colors duration-state-change"
                            >
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">refresh</span>
                                <span>Rejoin Call</span>
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={handleGoHome}
                            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-bright font-label text-label-lg transition-colors duration-state-change"
                        >
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">home</span>
                            <span>Return to Home Screen</span>
                        </button>

                        {/* Role-Based Third Action */}
                        <div className="pt-3 border-t border-outline-variant flex flex-col gap-2">
                            {!isGuest ? (
                                <button
                                    type="button"
                                    onClick={() => navigate('/history')}
                                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-surface-container-low text-primary border border-primary/30 hover:bg-surface-container-high font-label text-label-lg transition-colors duration-state-change"
                                >
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">auto_awesome</span>
                                    <span>View Meeting History &amp; Transcripts</span>
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleSignUp}
                                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-surface-container-low text-primary border border-primary/30 hover:bg-surface-container-high font-label text-label-lg transition-colors duration-state-change"
                                >
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">person_add</span>
                                    <span>Create Free Account to Host Meetings</span>
                                </button>
                            )}
                        </div>
                    </div>
                </section>
            </main>

            <footer className="max-w-5xl w-full mx-auto text-center">
                <p className="font-mono text-mono-sm text-outline">HARDWARE FEEDS DISCONNECTED • ZERO TELEMETRY LEAK</p>
            </footer>
        </div>
    );
}
