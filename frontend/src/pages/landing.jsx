import React, { useContext, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';

export default function LandingPage() {
    const router = useNavigate();
    const { userData, handleLogout } = useContext(AuthContext);

    const [open, setOpen] = useState(false);
    const [message, setMessage] = useState("");
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [imgFallback1, setImgFallback1] = useState(false);
    const [imgFallback2, setImgFallback2] = useState(false);

    // Auto-redirect authenticated users to conference hub
    useEffect(() => {
        const token = localStorage.getItem("token");
        if (userData || token) {
            router('/home', { replace: true });
        }
    }, [userData, router]);

    const generateRoomCode = () => {
        const chars = "abcdefghijklmnopqrstuvwxyz";
        const segment = (len) => Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
        return `${segment(3)}-${segment(4)}-${segment(3)}`;
    };

    const handleJoinGuest = () => {
        const roomId = generateRoomCode();
        router(`/${roomId}`);
    };

    const logoutUser = () => {
        handleLogout();
        setMessage("Signed out safely.");
        setOpen(true);
    };

    return (
        <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body antialiased selection:bg-primary-container selection:text-on-primary-container">
            {/* Top Navigation Bar */}
            <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-outline-variant">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                    <button
                        type="button"
                        onClick={() => router('/')}
                        className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                    >
                        <span className="w-8 h-8 rounded bg-primary-container text-on-primary-container flex items-center justify-center">
                            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">videocam</span>
                        </span>
                        <span className="font-headline text-headline-sm text-on-surface">OmniMeet</span>
                    </button>

                    {/* Desktop Navigation Actions */}
                    <nav className="hidden md:flex items-center gap-3" aria-label="Primary">
                        {!userData ? (
                            <>
                                <button
                                    type="button"
                                    onClick={handleJoinGuest}
                                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-bright focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
                                >
                                    <span className="font-label text-label-lg">Join as Guest</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => router("/auth", { state: { formState: 1 } })}
                                    className="inline-flex items-center justify-center px-4 py-2 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
                                >
                                    <span className="font-label text-label-lg">Register</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => router("/auth", { state: { formState: 0 } })}
                                    className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded bg-primary-container text-on-primary-container hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
                                >
                                    <span className="font-label text-label-lg">Sign In</span>
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={() => router('/home')}
                                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-bright focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
                                >
                                    <span className="font-label text-label-lg">Dashboard</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={logoutUser}
                                    className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded bg-primary-container text-on-primary-container hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
                                >
                                    <span className="font-label text-label-lg">Logout</span>
                                </button>
                            </>
                        )}
                    </nav>

                    {/* Mobile Menu Toggle */}
                    <button
                        type="button"
                        onClick={() => setIsMobileMenuOpen(true)}
                        aria-label="Open navigation menu"
                        className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-bright"
                    >
                        <span className="material-symbols-outlined text-[22px]">menu</span>
                    </button>
                </div>
            </header>

            {/* Main Hero & Product Showcase */}
            <main className="flex-1 flex items-center">
                <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                        {/* Left Column: Value Proposition & CTAs */}
                        <div className="lg:col-span-6 flex flex-col gap-6">
                            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant">
                                <span className="w-2 h-2 rounded-full bg-secondary"></span>
                                <span className="font-mono text-mono-sm text-secondary">WEBRTC MESH v2.4 • LIVE</span>
                            </div>

                            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
                                Instant, crystal-clear WebRTC meetings with AI intelligence.
                            </h1>

                            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                                Launch peer-to-peer HD video rooms in one click—no downloads required for guests. Capture live speech-to-text transcripts, collaborate on synchronized vector whiteboards, and turn every call into structured decisions.
                            </p>

                            {/* Primary & Secondary CTAs */}
                            <div className="flex flex-wrap items-center gap-3 pt-2">
                                <Link
                                    to={userData ? "/home" : "/auth"}
                                    state={!userData ? { formState: 1 } : undefined}
                                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-primary-container text-on-primary-container hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
                                >
                                    <span className="font-label text-label-lg">Get Started Free</span>
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
                                </Link>

                                <button
                                    type="button"
                                    onClick={handleJoinGuest}
                                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-bright focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
                                >
                                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">bolt</span>
                                    <span className="font-label text-label-lg">Try Instant Call</span>
                                </button>
                            </div>

                            {/* Technical Trust Indicators */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-outline-variant">
                                <div className="flex items-center gap-2.5 py-2">
                                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">speed</span>
                                    <span className="font-mono text-mono-md text-on-surface tabular-nums">&lt;15ms Latency</span>
                                </div>
                                <div className="flex items-center gap-2.5 py-2">
                                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">verified_user</span>
                                    <span className="font-mono text-mono-md text-on-surface">End-to-End Encrypted</span>
                                </div>
                                <div className="flex items-center gap-2.5 py-2">
                                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">graphic_eq</span>
                                    <span className="font-mono text-mono-md text-on-surface tabular-nums">48kHz HD Audio</span>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Interactive Product Preview Showcase */}
                        <div className="lg:col-span-6">
                            <div className="rounded-lg bg-surface-container-low border border-outline-variant overflow-hidden shadow-2xl">
                                {/* Showcase Top Telemetry Bar */}
                                <div className="px-4 py-3 bg-surface-container border-b border-outline-variant flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                        <span className="w-2.5 h-2.5 rounded-full bg-secondary"></span>
                                        <span className="font-mono text-mono-sm text-on-surface tabular-nums">eng-arch-402</span>
                                        <span className="font-label text-label-sm text-secondary bg-secondary-container/30 px-2 py-0.5 rounded-full">DTLS-SRTP</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">11ms RTT</span>
                                        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">00:24:18</span>
                                    </div>
                                </div>

                                {/* Showcase Video Grid */}
                                <div className="p-4 bg-surface-container-lowest grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="relative rounded-md overflow-hidden border border-outline-variant bg-surface-container aspect-video flex items-center justify-center">
                                        {!imgFallback1 ? (
                                            <img
                                                src="https://lh3.googleusercontent.com/aida/ALJJyrAlf_uGk9egwK2dRllug8XYWW-3EkoPHMOHgiq2Z1CSHSxQEuFdFYffafc079tkcJ4vinh-fOEtMYZWdX26cX2DupRrbMkVxUoCTWjMpUnGoDo8DsO6O8xTIukZytE877xPSOcgZys7XiUUwf1AV9L_LYjcUKtD66ZacHx3SKxjwX8EeanuT7rX-pxBjSWkbzbJWKqSPj9VnySx0H3Wy3mUBImE0z54AwE7ravsB4Y_FMFd"
                                                alt="Elena Vance speaking on HD video"
                                                className="w-full h-full object-cover"
                                                onError={() => setImgFallback1(true)}
                                            />
                                        ) : (
                                            <div className="w-16 h-16 rounded-full bg-primary-container/25 border border-primary/40 flex items-center justify-center font-headline text-headline-md text-primary">
                                                E
                                            </div>
                                        )}
                                        <div className="absolute inset-x-0 bottom-0 p-2.5 bg-surface-dim/85 flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="w-2 h-2 rounded-full bg-secondary"></span>
                                                <span className="font-label text-label-md text-on-surface">Elena Vance (Host)</span>
                                            </div>
                                            <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">mic</span>
                                        </div>
                                    </div>

                                    <div className="relative rounded-md overflow-hidden border border-outline-variant bg-surface-container aspect-video flex items-center justify-center">
                                        {!imgFallback2 ? (
                                            <img
                                                src="https://lh3.googleusercontent.com/aida/ALJJyrDUfohUhqI7wJWoo_HTFHErxpDz3oF-1DApOsujlz3ONQfpXSgXFo6-1xgu4R5wwS6p9HETqKFyhGWpfJmxqq9DD3T-vd1Kb3aMIgl32kWIyIRNKel4Gl9-Uw3SvZwntx1iJPIKj7DHNOasu0YJ7G1goLc5zBAZixksCxojK8gMFbx0pk8-fxbS1Apwr6qdrbLVygWt-h-OtLsbaLYyG51U2v2uXuAGh0JfPDz-ShFDsjh3S7Q"
                                                alt="Marcus Chen on HD video"
                                                className="w-full h-full object-cover"
                                                onError={() => setImgFallback2(true)}
                                            />
                                        ) : (
                                            <div className="w-16 h-16 rounded-full bg-secondary-container/30 border border-secondary/40 flex items-center justify-center font-headline text-headline-md text-secondary">
                                                M
                                            </div>
                                        )}
                                        <div className="absolute inset-x-0 bottom-0 p-2.5 bg-surface-dim/85 flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="w-2 h-2 rounded-full bg-secondary"></span>
                                                <span className="font-label text-label-md text-on-surface">Marcus Chen</span>
                                            </div>
                                            <span className="material-symbols-outlined text-[16px] text-on-surface-variant" aria-hidden="true">spatial_audio_off</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Showcase Spatial Audio & Live Caption Strip */}
                                <div className="px-4 py-3 bg-surface-container border-t border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="flex items-center gap-2.5">
                                        <span className="px-2 py-0.5 rounded bg-primary-container/25 text-primary font-label text-label-sm">CC LIVE</span>
                                        <p className="font-body text-body-sm text-on-surface">
                                            <span className="font-medium text-primary">Elena:</span> Peer mesh latency dropped to 11ms across EU-West.
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-1.5 self-end sm:self-center">
                                        <span className="font-mono text-mono-sm text-secondary tabular-nums">48kHz Spatial</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            {/* Mobile Navigation Slide-Over Drawer */}
            {isMobileMenuOpen && (
                <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
                    <div className="fixed inset-0 bg-surface-dim/80" onClick={() => setIsMobileMenuOpen(false)}></div>
                    <div className="fixed inset-y-0 right-0 w-72 bg-surface-container-high border-l border-outline-variant p-6 flex flex-col justify-between">
                        <div className="flex flex-col gap-6">
                            <div className="flex items-center justify-between">
                                <span className="font-headline text-headline-sm text-on-surface">OmniMeet</span>
                                <button
                                    type="button"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    aria-label="Close navigation menu"
                                    className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-bright"
                                >
                                    <span className="material-symbols-outlined text-[20px]">close</span>
                                </button>
                            </div>
                            <div className="flex flex-col gap-3">
                                {!userData ? (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsMobileMenuOpen(false);
                                                handleJoinGuest();
                                            }}
                                            className="w-full py-2.5 px-4 rounded bg-surface-container text-on-surface border border-outline-variant font-label text-label-lg text-left hover:bg-surface-bright transition-colors duration-state-change"
                                        >
                                            Join as Guest
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsMobileMenuOpen(false);
                                                router("/auth", { state: { formState: 0 } });
                                            }}
                                            className="w-full py-2.5 px-4 rounded bg-surface-container text-on-surface border border-outline-variant font-label text-label-lg text-left hover:bg-surface-bright transition-colors duration-state-change"
                                        >
                                            Sign In
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsMobileMenuOpen(false);
                                                router("/auth", { state: { formState: 1 } });
                                            }}
                                            className="w-full py-2.5 px-4 rounded bg-primary-container text-on-primary-container font-label text-label-lg text-center hover:brightness-110 transition-colors duration-state-change"
                                        >
                                            Create Free Account
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsMobileMenuOpen(false);
                                                router('/home');
                                            }}
                                            className="w-full py-2.5 px-4 rounded bg-primary-container text-on-primary-container font-label text-label-lg text-center"
                                        >
                                            Go to Dashboard
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsMobileMenuOpen(false);
                                                logoutUser();
                                            }}
                                            className="w-full py-2.5 px-4 rounded bg-surface-container text-on-surface border border-outline-variant font-label text-label-lg text-left"
                                        >
                                            Log Out
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                        <p className="font-body text-body-sm text-outline">End-to-End Encrypted WebRTC</p>
                    </div>
                </div>
            )}

            {/* Snackbar / Toast Notification */}
            {open && (
                <div
                    className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-md bg-surface-container-high border border-outline-variant shadow-2xl"
                    role="status"
                    aria-live="polite"
                >
                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">check_circle</span>
                    <span className="font-body text-body-md text-on-surface">{message}</span>
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        aria-label="Dismiss notification"
                        className="text-outline hover:text-on-surface"
                    >
                        <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                </div>
            )}
        </div>
    );
}
