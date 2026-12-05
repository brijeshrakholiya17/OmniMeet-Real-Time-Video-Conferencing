import React, { useContext, useState, useEffect, useRef } from 'react';
import withAuth from '../utils/withAuth';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';

function HomeComponent() {
    const navigate = useNavigate();
    const [meetingCode, setMeetingCode] = useState("");
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const profileMenuRef = useRef(null);

    // Interactive Preview Equipment States
    const [isMicOn, setIsMicOn] = useState(true);
    const [isCamOn, setIsCamOn] = useState(true);
    const [copySuccess, setCopySuccess] = useState(false);
    const [currentTime, setCurrentTime] = useState("");
    const [greeting, setGreeting] = useState("Welcome back");
    const [previewImgError, setPreviewImgError] = useState(false);

    const { handleLogout, userData } = useContext(AuthContext);

    // Real-time Clock & Dynamic Greeting
    useEffect(() => {
        const updateTimeAndGreeting = () => {
            const now = new Date();
            const hours = now.getHours();

            if (hours < 12) setGreeting("Good morning");
            else if (hours < 18) setGreeting("Good afternoon");
            else setGreeting("Good evening");

            const pad = (n) => String(n).padStart(2, '0');
            setCurrentTime(`${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`);
        };

        updateTimeAndGreeting();
        const interval = setInterval(updateTimeAndGreeting, 1000);
        return () => clearInterval(interval);
    }, []);

    // Close profile dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
                setIsProfileMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleJoinVideoCall = (codeToJoin) => {
        const targetCode = typeof codeToJoin === 'string' ? codeToJoin : meetingCode;
        if (!targetCode || targetCode.trim() === "") return;

        // Clean room code from full URLs if pasted directly
        const cleanCode = targetCode.trim().replace(/^https?:\/\/[^/]+\//, '').replace(/\s+/g, '-');
        navigate(`/${cleanCode}`);
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            handleJoinVideoCall();
        }
    };

    // Instant Room Generation
    const generateRandomCode = () => {
        const adjectives = ['swift', 'hyper', 'quantum', 'prime', 'nexus', 'sonic', 'stellar', 'vivid', 'crystal', 'aero'];
        const nouns = ['pulse', 'matrix', 'space', 'node', 'stream', 'flow', 'orbit', 'core', 'lounge', 'hub'];
        const randomAdj = adjectives[Math.floor(Math.random() * adjectives.length)];
        const randomNoun = nouns[Math.floor(Math.random() * nouns.length)];
        const randomNum = Math.floor(100 + Math.random() * 900);
        return `${randomAdj}-${randomNoun}-${randomNum}`;
    };

    const handleStartInstantMeeting = () => {
        const newCode = generateRandomCode();
        navigate(`/${newCode}`);
    };

    const handleGenerateToInput = () => {
        const newCode = generateRandomCode();
        setMeetingCode(newCode);
    };

    const handlePasteClipboard = async () => {
        try {
            if (navigator.clipboard) {
                const text = await navigator.clipboard.readText();
                if (text) {
                    const cleanCode = text.trim().replace(/^https?:\/\/[^/]+\//, '');
                    setMeetingCode(cleanCode);
                }
            }
        } catch (err) {
            console.warn("Clipboard access denied or not supported", err);
        }
    };

    const handleCopyCode = () => {
        if (!meetingCode) return;
        navigator.clipboard.writeText(meetingCode);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
    };

    const username = userData?.username || "Host";
    const firstLetter = username.charAt(0).toUpperCase();

    return (
        <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body antialiased">
            {/* Top Workspace Header */}
            <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-outline-variant">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                    {/* Brand + Edition */}
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => navigate('/home')}
                            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                        >
                            <span className="w-8 h-8 rounded bg-primary-container text-on-primary-container flex items-center justify-center">
                                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">videocam</span>
                            </span>
                            <span className="font-headline text-headline-sm text-on-surface">OmniMeet</span>
                        </button>
                        <span className="hidden sm:inline-flex font-mono text-mono-sm text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded border border-outline-variant">
                            Studio v2.4
                        </span>
                    </div>

                    {/* Live System Telemetry + Clock */}
                    <div className="hidden lg:flex items-center gap-4 px-3.5 py-1.5 rounded-full bg-surface-container-low border border-outline-variant">
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-secondary"></span>
                            <span className="font-mono text-mono-sm text-secondary">MESH READY • &lt;15ms</span>
                        </div>
                        <span className="text-outline-variant">|</span>
                        <span className="font-mono text-mono-md text-on-surface tabular-nums">{currentTime || '00:00:00'}</span>
                    </div>

                    {/* Desktop Actions & Profile Dropdown */}
                    <div className="hidden md:flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => navigate("/history")}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container-high transition-colors duration-state-change"
                        >
                            <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">history</span>
                            <span className="font-label text-label-lg">History &amp; Logs</span>
                        </button>

                        {userData && (
                            <div className="relative" ref={profileMenuRef}>
                                <button
                                    type="button"
                                    onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                                    aria-expanded={isProfileMenuOpen}
                                    aria-haspopup="true"
                                    className="inline-flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-full bg-surface-container-high border border-outline-variant hover:bg-surface-bright transition-colors duration-state-change"
                                >
                                    <span className="relative w-7 h-7 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label text-label-md">
                                        {firstLetter}
                                        <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-secondary border-2 border-surface-container-high"></span>
                                    </span>
                                    <span className="font-label text-label-md text-on-surface">{username}</span>
                                    <span className="material-symbols-outlined text-[16px] text-on-surface-variant" aria-hidden="true">expand_more</span>
                                </button>

                                {isProfileMenuOpen && (
                                    <div className="absolute right-0 mt-2 w-60 rounded-md bg-surface-container-high border border-outline-variant shadow-2xl p-2 z-40">
                                        <div className="px-3 py-2 border-b border-outline-variant mb-1">
                                            <p className="font-label text-label-lg text-on-surface truncate">{username}</p>
                                            <p className="font-mono text-mono-sm text-secondary">Active Host Session</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => { setIsProfileMenuOpen(false); navigate("/history"); }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded text-on-surface hover:bg-surface-bright font-body text-body-md text-left transition-colors duration-state-change"
                                        >
                                            <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">auto_awesome</span>
                                            <span>Conference History</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => { setIsProfileMenuOpen(false); handleLogout(); }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded text-error hover:bg-error-container/30 font-body text-body-md text-left transition-colors duration-state-change"
                                        >
                                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>
                                            <span>Sign Out &amp; Disconnect</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Mobile Drawer Toggle */}
                    <button
                        type="button"
                        onClick={() => setIsMenuOpen(true)}
                        aria-label="Open workspace menu"
                        className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-bright"
                    >
                        <span className="material-symbols-outlined text-[22px]">menu</span>
                    </button>
                </div>
            </header>

            {/* Main Workspace */}
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col justify-center gap-6">
                {/* Personalized Greeting */}
                <section className="flex flex-col gap-1">
                    <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                        {greeting}, {username}
                    </h1>
                    <p className="font-body text-body-lg text-on-surface-variant">
                        Start an instant WebRTC room or join an existing session by code.
                    </p>
                </section>

                {/* Main Split Grid: Launch Hub + Pre-Flight Studio Preview */}
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    {/* Left: Meeting Launch & Join Hub (7 cols) */}
                    <div className="lg:col-span-7 rounded-md bg-surface-container-low border border-outline-variant p-6 sm:p-8 flex flex-col justify-between gap-6">
                        <div className="flex flex-col gap-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-outline-variant">
                                <div className="flex flex-col gap-1">
                                    <h2 className="font-headline text-headline-sm text-on-surface">Instant Conference</h2>
                                    <p className="font-body text-body-md text-on-surface-variant">
                                        Generate a secure HD room and enter the pre-call lobby.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleStartInstantMeeting}
                                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-primary-container text-on-primary-container hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change shrink-0"
                                >
                                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">video_call</span>
                                    <span className="font-label text-label-lg">New Meeting</span>
                                </button>
                            </div>

                            {/* Join with Meeting Code / URL */}
                            <div className="flex flex-col gap-3">
                                <label htmlFor="room-code-input" className="font-label text-label-md text-on-surface">
                                    Join with Meeting Code or URL
                                </label>
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <div className="relative flex-1 flex items-center">
                                        <input
                                            id="room-code-input"
                                            type="text"
                                            value={meetingCode}
                                            onChange={(e) => setMeetingCode(e.target.value)}
                                            onKeyDown={handleKeyPress}
                                            placeholder="e.g. quantum-pulse-402 or paste URL"
                                            autoComplete="off"
                                            className="w-full pl-3.5 pr-28 py-2.5 rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-mono text-mono-md"
                                        />
                                        <div className="absolute right-2 flex items-center gap-1">
                                            {meetingCode && (
                                                <button
                                                    type="button"
                                                    onClick={handleCopyCode}
                                                    title={copySuccess ? "Copied!" : "Copy code"}
                                                    aria-label="Copy room code"
                                                    className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-state-change"
                                                >
                                                    <span className={`material-symbols-outlined text-[18px] ${copySuccess ? 'text-secondary' : ''}`}>
                                                        {copySuccess ? 'check' : 'content_copy'}
                                                    </span>
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={handlePasteClipboard}
                                                title="Paste from clipboard"
                                                aria-label="Paste from clipboard"
                                                className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-state-change"
                                            >
                                                <span className="material-symbols-outlined text-[18px]">content_paste</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleGenerateToInput}
                                                title="Generate random room ID"
                                                aria-label="Generate random room ID"
                                                className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-state-change"
                                            >
                                                <span className="material-symbols-outlined text-[18px]">shuffle</span>
                                            </button>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleJoinVideoCall()}
                                        disabled={!meetingCode.trim()}
                                        className="px-6 py-2.5 rounded bg-primary-container text-on-primary-container hover:brightness-110 disabled:bg-surface-container-high disabled:text-on-surface-variant disabled:border disabled:border-outline-variant disabled:opacity-50 disabled:cursor-not-allowed font-label text-label-lg transition-colors duration-state-change inline-flex items-center justify-center gap-2"
                                    >
                                        <span>Join</span>
                                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Capability Highlights Strip */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 border-t border-outline-variant">
                            <div className="rounded bg-surface-container p-3 border border-outline-variant flex items-center gap-2.5">
                                <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">speed</span>
                                <span className="font-body text-body-sm text-on-surface">&lt;15ms Ultra-Low Latency</span>
                            </div>
                            <div className="rounded bg-surface-container p-3 border border-outline-variant flex items-center gap-2.5">
                                <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">shield_lock</span>
                                <span className="font-body text-body-sm text-on-surface">P2P Mesh E2E Encrypted</span>
                            </div>
                            <div className="rounded bg-surface-container p-3 border border-outline-variant flex items-center gap-2.5">
                                <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">graphic_eq</span>
                                <span className="font-body text-body-sm text-on-surface">48kHz AI Spatial Clarity</span>
                            </div>
                        </div>
                    </div>

                    {/* Right: Pre-Flight Studio Preview Widget (5 cols) */}
                    <div className="lg:col-span-5 rounded-md bg-surface-container-low border border-outline-variant p-6 flex flex-col gap-4">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="font-title text-title-md text-on-surface">Pre-Flight Studio Preview</h2>
                            <span className="font-mono text-mono-sm text-secondary bg-secondary-container/30 px-2.5 py-0.5 rounded-full">
                                99.8% UPLINK
                            </span>
                        </div>

                        {/* Video Preview Stage */}
                        <div className="relative rounded-md overflow-hidden bg-surface-container-lowest border border-outline-variant aspect-video flex items-center justify-center">
                            {isCamOn ? (
                                !previewImgError ? (
                                    <img
                                        src="https://lh3.googleusercontent.com/aida/ALJJyrAlf_uGk9egwK2dRllug8XYWW-3EkoPHMOHgiq2Z1CSHSxQEuFdFYffafc079tkcJ4vinh-fOEtMYZWdX26cX2DupRrbMkVxUoCTWjMpUnGoDo8DsO6O8xTIukZytE877xPSOcgZys7XiUUwf1AV9L_LYjcUKtD66ZacHx3SKxjwX8EeanuT7rX-pxBjSWkbzbJWKqSPj9VnySx0H3Wy3mUBImE0z54AwE7ravsB4Y_FMFd"
                                        alt="Local studio camera preview"
                                        className="w-full h-full object-cover"
                                        onError={() => setPreviewImgError(true)}
                                    />
                                ) : (
                                    <div className="flex flex-col items-center justify-center gap-2 p-6 text-center">
                                        <div className="w-16 h-16 rounded-full bg-primary-container/25 border border-primary/40 flex items-center justify-center font-headline text-headline-md text-primary">
                                            {firstLetter}
                                        </div>
                                        <span className="font-mono text-mono-sm text-secondary">Camera Ready • 4K 60FPS</span>
                                    </div>
                                )
                            ) : (
                                <div className="flex flex-col items-center justify-center gap-2 p-6 text-center">
                                    <div className="w-16 h-16 rounded-full bg-surface-container-high border border-outline-variant flex items-center justify-center font-headline text-headline-md text-on-surface">
                                        {firstLetter}
                                    </div>
                                    <span className="font-body text-body-sm text-on-surface-variant">Camera Off</span>
                                </div>
                            )}

                            {/* Local Identity Tag */}
                            <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-surface-dim/85 border border-outline-variant flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${isCamOn || isMicOn ? 'bg-secondary' : 'bg-outline'}`}></span>
                                <span className="font-label text-label-sm text-on-surface">{username}</span>
                            </div>

                            {/* Live Audio Spectrum Indicator */}
                            <div
                                className="absolute bottom-3 right-3 px-2.5 py-1.5 rounded bg-surface-dim/85 border border-outline-variant flex items-end gap-1 h-7"
                                aria-label={isMicOn ? "Audio signal active" : "Audio signal muted"}
                            >
                                {isMicOn ? (
                                    <>
                                        <span className="w-1 h-2 bg-secondary rounded-sm animate-pulse"></span>
                                        <span className="w-1 h-4 bg-secondary rounded-sm animate-pulse"></span>
                                        <span className="w-1 h-3 bg-secondary rounded-sm animate-pulse"></span>
                                        <span className="w-1 h-2 bg-secondary/70 rounded-sm animate-pulse"></span>
                                    </>
                                ) : (
                                    <>
                                        <span className="w-1 h-1 bg-outline rounded-sm"></span>
                                        <span className="w-1 h-1 bg-outline rounded-sm"></span>
                                        <span className="w-1 h-1 bg-outline rounded-sm"></span>
                                        <span className="w-1 h-1 bg-outline rounded-sm"></span>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Hardware Toggles */}
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => setIsMicOn(!isMicOn)}
                                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded border transition-colors duration-state-change ${
                                    isMicOn
                                        ? "bg-surface-container-high text-on-surface border-outline-variant hover:bg-surface-bright"
                                        : "bg-error-container text-on-error-container border-error/40 hover:brightness-110"
                                }`}
                            >
                                <span className={`material-symbols-outlined text-[18px] ${isMicOn ? 'text-secondary' : 'text-on-error-container'}`} aria-hidden="true">
                                    {isMicOn ? 'mic' : 'mic_off'}
                                </span>
                                <span className="font-label text-label-md">{isMicOn ? 'Mic Live' : 'Mic Muted'}</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setIsCamOn(!isCamOn)}
                                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded border transition-colors duration-state-change ${
                                    isCamOn
                                        ? "bg-surface-container-high text-on-surface border-outline-variant hover:bg-surface-bright"
                                        : "bg-error-container text-on-error-container border-error/40 hover:brightness-110"
                                }`}
                            >
                                <span className={`material-symbols-outlined text-[18px] ${isCamOn ? 'text-secondary' : 'text-on-error-container'}`} aria-hidden="true">
                                    {isCamOn ? 'videocam' : 'videocam_off'}
                                </span>
                                <span className="font-label text-label-md">{isCamOn ? 'Camera Live' : 'Camera Off'}</span>
                            </button>
                        </div>
                    </div>
                </section>
            </main>

            {/* Mobile Navigation Drawer */}
            {isMenuOpen && (
                <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Workspace navigation">
                    <div className="fixed inset-0 bg-surface-dim/80" onClick={() => setIsMenuOpen(false)}></div>
                    <div className="fixed inset-y-0 right-0 w-72 bg-surface-container-high border-l border-outline-variant p-6 flex flex-col justify-between">
                        <div className="flex flex-col gap-6">
                            <div className="flex items-center justify-between">
                                <span className="font-headline text-headline-sm text-on-surface">OmniMeet</span>
                                <button
                                    type="button"
                                    onClick={() => setIsMenuOpen(false)}
                                    aria-label="Close menu"
                                    className="p-1.5 rounded text-on-surface-variant hover:text-on-surface"
                                >
                                    <span className="material-symbols-outlined text-[20px]">close</span>
                                </button>
                            </div>

                            {userData && (
                                <div className="rounded-md bg-surface-container p-4 border border-outline-variant flex items-center gap-3">
                                    <span className="relative w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label text-label-lg shrink-0">
                                        {firstLetter}
                                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-secondary border-2 border-surface-container"></span>
                                    </span>
                                    <div className="min-w-0">
                                        <p className="font-label text-label-lg text-on-surface truncate">{username}</p>
                                        <p className="font-mono text-mono-sm text-secondary tabular-nums">Online • {currentTime || '00:00:00'}</p>
                                    </div>
                                </div>
                            )}

                            <nav className="flex flex-col gap-2">
                                <button
                                    type="button"
                                    onClick={() => { setIsMenuOpen(false); handleStartInstantMeeting(); }}
                                    className="w-full py-2.5 px-4 rounded bg-primary-container text-on-primary-container font-label text-label-lg text-left flex items-center gap-2.5"
                                >
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">video_call</span>
                                    <span>Start Instant Meeting</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setIsMenuOpen(false); navigate("/history"); }}
                                    className="w-full py-2.5 px-4 rounded bg-surface-container text-on-surface border border-outline-variant font-label text-label-lg text-left flex items-center gap-2.5"
                                >
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">history</span>
                                    <span>Meeting History</span>
                                </button>
                            </nav>
                        </div>

                        <button
                            type="button"
                            onClick={() => { setIsMenuOpen(false); handleLogout(); }}
                            className="w-full py-2.5 px-4 rounded bg-error-container/30 text-error font-label text-label-lg text-left flex items-center gap-2.5"
                        >
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>
                            <span>Logout</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default withAuth(HomeComponent);
