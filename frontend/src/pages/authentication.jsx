import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';

export default function Authentication() {
    const { handleLogin, handleRegister } = useContext(AuthContext);
    const router = useNavigate();
    const location = useLocation();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");

    const [error, setError] = useState("");
    const [contextBanner, setContextBanner] = useState(location.state?.message || "");
    const [message, setMessage] = useState("");

    const [formState, setFormState] = useState(location.state?.formState || 0);

    const [open, setOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (location.state?.formState !== undefined) {
            setFormState(location.state.formState);
        }
        if (location.state?.message) {
            setContextBanner(location.state.message);
        }
    }, [location.state]);

    const handleAuth = async (e) => {
        if (e) e.preventDefault();
        setError("");

        if (formState === 1 && !name.trim()) {
            setError("Full name is required");
            return;
        }
        if (!username.trim()) {
            setError("Username is required");
            return;
        }
        if (username.length > 20) {
            setError("Username must be at most 20 characters");
            return;
        }
        if (!password) {
            setError("Password is required");
            return;
        }
        const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,}$/;
        if (!passwordRegex.test(password)) {
            setError("Password must contain at least one letter, one number, and one special character (minimum 8 characters)");
            return;
        }

        setIsLoading(true);
        try {
            if (formState === 0) {
                await handleLogin(username, password);
                setMessage("Login successful. Redirecting...");
                setOpen(true);
                setError("");
                setTimeout(() => {
                    router("/home");
                }, 800);
            } else if (formState === 1) {
                await handleRegister(name, username, password);
                setMessage("Account registered successfully! You can now log in.");
                setOpen(true);
                setError("");
                setFormState(0);
                setUsername("");
                setPassword("");
                setName("");
            }
        } catch (err) {
            console.error("Auth error:", err);
            let errMsg = err?.response?.data?.message || err?.response?.data || err?.message || "Something went wrong";
            if (typeof errMsg !== "string") {
                errMsg = "Authentication failed. Please check your credentials.";
            }
            setError(errMsg);
        } finally {
            setIsLoading(false);
        }
    };

    const isSignUp = formState === 1;

    return (
        <div className="min-h-screen flex flex-col justify-between bg-surface text-on-surface font-body antialiased px-4 py-4 sm:px-6 lg:px-8">
            {/* Top Back Navigation */}
            <header className="max-w-7xl w-full mx-auto flex items-center justify-between">
                <button
                    type="button"
                    onClick={() => router("/")}
                    aria-label="Back to Homepage"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
                >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
                    <span className="font-label text-label-lg">Back to Home</span>
                </button>

                <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded bg-primary-container text-on-primary-container flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">videocam</span>
                    </span>
                    <span className="font-headline text-headline-sm text-on-surface">OmniMeet</span>
                </div>
            </header>

            {/* Centered Auth Card */}
            <main className="w-full max-w-md mx-auto my-6 flex flex-col gap-4">
                {/* Dynamic Context Banner */}
                {contextBanner && (
                    <div className="rounded-md bg-primary-container/15 border border-primary/40 px-4 py-2.5 flex items-start gap-3" role="status">
                        <span className="material-symbols-outlined text-[18px] text-primary mt-0.5" aria-hidden="true">info</span>
                        <p className="font-body text-body-md text-on-surface flex-1">{contextBanner}</p>
                        <button
                            type="button"
                            onClick={() => setContextBanner("")}
                            aria-label="Dismiss notice"
                            className="text-on-surface-variant hover:text-on-surface"
                        >
                            <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                    </div>
                )}

                {/* Portal Card */}
                <section className="rounded-lg bg-surface-container border border-outline-variant p-6 flex flex-col gap-5 shadow-2xl">
                    <div className="flex flex-col gap-1.5">
                        <h1 className="font-headline text-headline-md text-on-surface">
                            {isSignUp ? "Create your OmniMeet account" : "Sign in to OmniMeet"}
                        </h1>
                        <p className="font-body text-body-md text-on-surface-variant">
                            {isSignUp
                                ? "Host encrypted rooms with AI summaries and transcripts."
                                : "Access your conference hub, transcripts, and AI insights."}
                        </p>
                    </div>

                    {/* Mode Switcher */}
                    <div className="grid grid-cols-2 p-1 rounded bg-surface-container-lowest border border-outline-variant" role="tablist" aria-label="Authentication mode">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={!isSignUp}
                            onClick={() => { setFormState(0); setError(""); }}
                            className={`py-2 rounded-sm font-label text-label-lg transition-colors duration-state-change ${
                                !isSignUp
                                    ? "bg-surface-container-high text-on-surface"
                                    : "text-on-surface-variant hover:text-on-surface"
                            }`}
                        >
                            Sign In
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={isSignUp}
                            onClick={() => { setFormState(1); setError(""); }}
                            className={`py-2 rounded-sm font-label text-label-lg transition-colors duration-state-change ${
                                isSignUp
                                    ? "bg-surface-container-high text-on-surface"
                                    : "text-on-surface-variant hover:text-on-surface"
                            }`}
                        >
                            Sign Up
                        </button>
                    </div>

                    {/* Inline Error Banner */}
                    {error && (
                        <div className="rounded bg-error-container/40 border border-error/50 px-3.5 py-2.5 flex items-start gap-2.5" role="alert">
                            <span className="material-symbols-outlined text-[18px] text-error mt-0.5 shrink-0" aria-hidden="true">error</span>
                            <p className="font-body text-body-sm text-error">{error}</p>
                        </div>
                    )}

                    {/* Auth Form */}
                    <form onSubmit={handleAuth} className="flex flex-col gap-4" noValidate>
                        {isSignUp && (
                            <label className="flex flex-col gap-1.5">
                                <span className="font-label text-label-md text-on-surface">Full Name</span>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="e.g. Elena Vance"
                                    autoFocus
                                    className="w-full px-3.5 py-2.5 rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-body text-body-md"
                                />
                            </label>
                        )}

                        <label className="flex flex-col gap-1.5">
                            <span className="font-label text-label-md text-on-surface">Username</span>
                            <input
                                type="text"
                                maxLength={20}
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Enter your username"
                                className="w-full px-3.5 py-2.5 rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-body text-body-md"
                            />
                            {isSignUp && (
                                <span className="font-body text-body-sm text-outline">Maximum 20 characters.</span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1.5">
                            <span className="font-label text-label-md text-on-surface">Password</span>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••••••"
                                className="w-full px-3.5 py-2.5 rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-body text-body-md"
                            />
                            {isSignUp && (
                                <span className="font-body text-body-sm text-outline">
                                    Min 8 characters with 1 letter, 1 number, and 1 special character (@$!%*#?&amp;).
                                </span>
                            )}
                        </label>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary-container text-on-primary-container hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
                        >
                            {isLoading && (
                                <span className="w-4 h-4 border-2 border-on-primary-container/30 border-t-on-primary-container rounded-full animate-spin"></span>
                            )}
                            <span className="font-label text-label-lg">
                                {isLoading
                                    ? (isSignUp ? "Creating Account..." : "Signing In...")
                                    : (isSignUp ? "Create Account" : "Sign In")}
                            </span>
                        </button>
                    </form>

                    {/* Footer Trust Note */}
                    <div className="pt-4 border-t border-outline-variant flex items-center justify-center gap-2 text-on-surface-variant">
                        <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">lock</span>
                        <span className="font-body text-body-sm">Protected by End-to-End WebRTC Encryption</span>
                    </div>
                </section>
            </main>

            {/* Bottom Footer */}
            <footer className="max-w-7xl w-full mx-auto text-center">
                <p className="font-mono text-mono-sm text-outline">OMNIMEET IDENTITY • ZERO-TRUST SESSION</p>
            </footer>

            {/* Success Toast */}
            {open && (
                <div
                    className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-md bg-surface-container-high border border-secondary/50 shadow-2xl"
                    role="status"
                >
                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">check_circle</span>
                    <span className="font-body text-body-md text-on-surface">{message}</span>
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        aria-label="Dismiss notification"
                        className="text-outline hover:text-on-surface ml-1"
                    >
                        <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                </div>
            )}
        </div>
    );
}
