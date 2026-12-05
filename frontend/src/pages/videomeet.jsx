import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import io from "socket.io-client";
import Whiteboard from '../components/Whiteboard';
import server from '../environment';

const server_url = server;

const peerConfigConnections = {
    "iceServers": [
        { "urls": "stun:stun.l.google.com:19302" }
    ]
};

export default function VideoMeetComponent() {
    const router = useNavigate();
    const { url } = useParams();

    const socketRef = useRef();
    const socketIdRef = useRef();
    const localVideoref = useRef();
    const usernameMapRef = useRef({});
    const connectionsRef = useRef({});
    const pendingICEQueue = useRef({});

    const [video, setVideo] = useState(false);
    const [audio, setAudio] = useState(false);
    const [screen, setScreen] = useState(false);

    const [showModal, setModal] = useState(false);
    const [showParticipants, setShowParticipants] = useState(false);
    const [showMeetingInfo, setShowMeetingInfo] = useState(false);

    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState("");
    const [newMessages, setNewMessages] = useState(0);
    const [askForUsername, setAskForUsername] = useState(true);
    const [username, setUsername] = useState("");

    const [currentTime, setCurrentTime] = useState(new Date());
    const [copySuccess, setCopySuccess] = useState(false);
    const [screenAvailable, setScreenAvailable] = useState(false);

    const [transcripts, setTranscripts] = useState([]);
    const [showTranscript, setShowTranscript] = useState(false);
    const transcriptEndRef = useRef(null);
    const [currentCaption, setCurrentCaption] = useState({ username: "", text: "" });
    const captionTimeoutRef = useRef(null);

    const [videos, setVideos] = useState([]);
    const [sidebarWidth, setSidebarWidth] = useState(384);
    const [isDragging, setIsDragging] = useState(false);

    const [showWhiteboard, setShowWhiteboard] = useState(false);
    const whiteboardHistoryRef = useRef([]);

    const [moreMenuOpen, setMoreMenuOpen] = useState(false);
    const [endCallMenuOpen, setEndCallMenuOpen] = useState(false);
    const moreMenuRef = useRef(null);
    const endCallMenuRef = useRef(null);
    const meetingInfoRef = useRef(null);

    const [isHost, setIsHost] = useState(false);
    const audioRecorderRef = useRef(null);
    const audioRef = useRef(audio);

    const [snackbarOpen, setSnackbarOpen] = useState(false);
    const [snackbarMsg, setSnackbarMsg] = useState("");
    const [snackbarSeverity, setSnackbarSeverity] = useState("info");
    const snackbarTimerRef = useRef(null);

    const roomCode = url || window.location.pathname.split('/').pop();

    useEffect(() => {
        audioRef.current = audio;
    }, [audio]);

    const triggerNotification = (msg, severity = "info") => {
        setSnackbarMsg(msg);
        setSnackbarSeverity(severity);
        setSnackbarOpen(true);
        if (snackbarTimerRef.current) clearTimeout(snackbarTimerRef.current);
        snackbarTimerRef.current = setTimeout(() => setSnackbarOpen(false), 4000);
    };

    // Close popovers on outside click
    useEffect(() => {
        const handleOutsideClick = (e) => {
            if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
                setMoreMenuOpen(false);
            }
            if (endCallMenuRef.current && !endCallMenuRef.current.contains(e.target)) {
                setEndCallMenuOpen(false);
            }
            if (meetingInfoRef.current && !meetingInfoRef.current.contains(e.target)) {
                setShowMeetingInfo(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, []);

    const handleEndCallClick = () => {
        if (!isHost) {
            handleEndCall();
        } else {
            setEndCallMenuOpen((prev) => !prev);
            setMoreMenuOpen(false);
        }
    };

    const handleLeaveMeeting = () => {
        setEndCallMenuOpen(false);
        handleEndCall();
    };

    const handleEndMeetingForAll = () => {
        setEndCallMenuOpen(false);
        if (socketRef.current) {
            socketRef.current.emit("end-meeting-for-all");
        }
        handleEndCall();
    };

    useEffect(() => {
        if (navigator.mediaDevices?.getDisplayMedia) {
            setScreenAvailable(true);
        }

        const timer = setInterval(() => setCurrentTime(new Date()), 1000);

        return () => {
            clearInterval(timer);

            if (socketRef.current) {
                socketRef.current.disconnect();
            }

            if (connectionsRef.current) {
                for (let id in connectionsRef.current) {
                    if (connectionsRef.current[id]) {
                        connectionsRef.current[id].close();
                    }
                }
                connectionsRef.current = {};
            }

            if (window.localStream) {
                window.localStream.getTracks().forEach(track => track.stop());
                window.localStream = null;
            }

            if (captionTimeoutRef.current) {
                clearTimeout(captionTimeoutRef.current);
            }
            if (snackbarTimerRef.current) {
                clearTimeout(snackbarTimerRef.current);
            }

            pendingICEQueue.current = {};
        };
    }, []);

    // Auto-scroll transcripts
    useEffect(() => {
        if (transcriptEndRef.current) {
            transcriptEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [transcripts]);

    // MediaRecorder ingestion for continuous backend-bound streaming transcription
    useEffect(() => {
        if (askForUsername) return;

        const isMicMuted = !audio;
        const socket = socketRef.current;
        const roomPath = window.location.href;

        if (!isMicMuted) {
            const localStream = window.localStream;
            if (localStream && localStream.getAudioTracks().length > 0) {
                const options = { mimeType: 'audio/webm;codecs=opus' };
                try {
                    const recordStream = new MediaStream([localStream.getAudioTracks()[0]]);
                    audioRecorderRef.current = new MediaRecorder(recordStream, options);

                    audioRecorderRef.current.ondataavailable = (event) => {
                        if (event.data && event.data.size > 0 && !isMicMuted && socket) {
                            socket.emit("stream-audio-chunk", {
                                roomId: roomPath,
                                chunk: event.data
                            });
                        }
                    };

                    audioRecorderRef.current.start(250);
                } catch (error) {
                    console.error("Failed to initialize MediaRecorder:", error);
                }
            }
        } else {
            if (audioRecorderRef.current && audioRecorderRef.current.state !== "inactive") {
                try {
                    audioRecorderRef.current.stop();
                } catch (error) {
                    console.error("Failed to stop MediaRecorder on mute:", error);
                }
            }
            audioRecorderRef.current = null;
        }

        return () => {
            if (audioRecorderRef.current && audioRecorderRef.current.state !== "inactive") {
                try {
                    audioRecorderRef.current.stop();
                } catch (error) {
                    console.error("Cleanup: Failed to stop MediaRecorder:", error);
                }
            }
            audioRecorderRef.current = null;
        };
    }, [askForUsername, audio, url]);

    useEffect(() => {
        if (!isDragging) return;

        const handleMouseMove = (e) => {
            const newWidth = window.innerWidth - e.clientX;
            const minWidth = 280;
            const maxWidth = window.innerWidth * 0.5;
            if (newWidth >= minWidth && newWidth <= maxWidth) {
                setSidebarWidth(newWidth);
            }
        };

        const handleMouseUp = () => {
            setIsDragging(false);
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging]);

    const handleMouseDown = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    // --- LOBBY MEDIA PREVIEW LOGIC ---
    useEffect(() => {
        if (askForUsername) {
            if (video || audio) {
                getPermissions();
            } else {
                if (window.localStream) {
                    window.localStream.getTracks().forEach(track => track.stop());
                    window.localStream = null;
                    if (localVideoref.current) localVideoref.current.srcObject = null;
                }
            }
        }
    }, [video, audio, askForUsername]);

    const getPermissions = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: video, audio: audio });
            window.localStream = stream;
            if (localVideoref.current) localVideoref.current.srcObject = stream;
        } catch (e) {
            console.warn("Media permissions denied or unavailable:", e);
            setVideo(false);
            setAudio(false);
            triggerNotification("Camera/Microphone access denied. Joined with audio/video placeholders.", "warning");
        }
    };

    // --- MEETING MEDIA ATTACH LOGIC ---
    useEffect(() => {
        if (!askForUsername && localVideoref.current && window.localStream) {
            localVideoref.current.srcObject = window.localStream;

            if (!screen) {
                window.localStream.getAudioTracks().forEach(track => {
                    if (!track.isDummy) track.enabled = audio;
                });
                window.localStream.getVideoTracks().forEach(track => {
                    if (!track.isDummy) track.enabled = video;
                });
            }
        }
    }, [video, audio, screen, askForUsername]);

    // --- DUMMY TRACKS ---
    const getSilentAudioTrack = () => {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = ctx.createOscillator();
            const dst = ctx.createMediaStreamDestination();
            oscillator.connect(dst);
            oscillator.start();
            const track = dst.stream.getAudioTracks()[0];
            track.enabled = false;
            track.isDummy = true;
            return track;
        } catch (e) {
            console.warn("Failed to create dummy audio track:", e);
            return null;
        }
    };

    const getBlackVideoTrack = () => {
        try {
            const canvas = document.createElement("canvas");
            canvas.width = 640;
            canvas.height = 480;
            canvas.getContext('2d').fillRect(0, 0, 640, 480);
            const stream = canvas.captureStream(30);
            const track = stream.getVideoTracks()[0];
            track.enabled = false;
            track.isDummy = true;
            return track;
        } catch (e) {
            console.warn("Failed to create dummy video track:", e);
            return null;
        }
    };

    // --- MEDIA TOGGLE ---
    const updateMediaTrack = async (type) => {
        const isVideo = type === 'video';

        if (askForUsername) {
            if (isVideo) setVideo(!video);
            else setAudio(!audio);
            return;
        }

        const constraints = isVideo ? { video: true } : { audio: true };
        const targetState = isVideo ? !video : !audio;

        try {
            if (targetState) {
                const newStream = await navigator.mediaDevices.getUserMedia(constraints);
                const newTrack = isVideo ? newStream.getVideoTracks()[0] : newStream.getAudioTracks()[0];

                const oldTrack = isVideo
                    ? window.localStream?.getVideoTracks()[0]
                    : window.localStream?.getAudioTracks()[0];

                if (oldTrack) {
                    if (window.localStream) window.localStream.removeTrack(oldTrack);
                    oldTrack.stop();
                }
                if (window.localStream) window.localStream.addTrack(newTrack);

                for (let id in connectionsRef.current) {
                    const pc = connectionsRef.current[id];
                    if (pc && pc.connectionState !== "closed" && pc.signalingState !== "closed") {
                        const sender = pc.getSenders().find(s => s.track && s.track.kind === type);
                        if (sender) {
                            await sender.replaceTrack(newTrack).catch(err => console.warn(err));
                        } else {
                            try { pc.addTrack(newTrack, window.localStream); } catch (err) { }
                        }
                    }
                }

                if (localVideoref.current) localVideoref.current.srcObject = window.localStream;
                if (isVideo) setVideo(true); else setAudio(true);

                if (socketRef.current) socketRef.current.emit(isVideo ? 'video-toggle' : 'audio-toggle', true);
            } else {
                const dummyTrack = isVideo ? getBlackVideoTrack() : getSilentAudioTrack();
                const oldTrack = isVideo
                    ? window.localStream?.getVideoTracks()[0]
                    : window.localStream?.getAudioTracks()[0];

                if (oldTrack) {
                    if (window.localStream) window.localStream.removeTrack(oldTrack);
                    oldTrack.stop();
                }
                if (dummyTrack && window.localStream) window.localStream.addTrack(dummyTrack);

                for (let id in connectionsRef.current) {
                    const pc = connectionsRef.current[id];
                    if (pc && pc.connectionState !== "closed" && pc.signalingState !== "closed" && dummyTrack) {
                        const sender = pc.getSenders().find(s => s.track && s.track.kind === type);
                        if (sender) {
                            await sender.replaceTrack(dummyTrack).catch(err => console.warn(err));
                        }
                    }
                }

                if (localVideoref.current) localVideoref.current.srcObject = window.localStream;
                if (isVideo) setVideo(false); else setAudio(false);

                if (socketRef.current) socketRef.current.emit(isVideo ? 'video-toggle' : 'audio-toggle', false);
            }
        } catch (e) {
            console.warn("Media device request denied or unavailable:", e);
            if (isVideo) setVideo(false); else setAudio(false);
            triggerNotification(`${isVideo ? "Camera" : "Microphone"} access denied. Switched to placeholder.`, "warning");
        }
    };

    // --- SCREEN SHARE LOGIC ---
    const getDislayMedia = () => {
        if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
            navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
                .then(getDislayMediaSuccess)
                .catch((e) => {
                    console.warn("Display media cancelled or failed:", e);
                    setScreen(false);
                    triggerNotification("Screen sharing cancelled.", "info");
                });
        }
    };

    const getDislayMediaSuccess = (stream) => {
        try {
            const screenTrack = stream.getVideoTracks()[0];
            if (!screenTrack) return;

            if (window.localStream) {
                window.localStream.getVideoTracks().forEach(track => {
                    track.stop();
                    window.localStream.removeTrack(track);
                });
                window.localStream.addTrack(screenTrack);
            }

            if (localVideoref.current) localVideoref.current.srcObject = window.localStream;

            for (let id in connectionsRef.current) {
                if (id === socketIdRef.current) continue;
                const pc = connectionsRef.current[id];
                if (pc && pc.connectionState !== "closed" && pc.signalingState !== "closed") {
                    const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
                    if (sender) {
                        sender.replaceTrack(screenTrack).catch(err => console.warn(err));
                    } else {
                        try { pc.addTrack(screenTrack, window.localStream); } catch (e) { }
                    }
                }
            }

            screenTrack.onended = async () => {
                setScreen(false);
                try {
                    const cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
                    const cameraTrack = cameraStream.getVideoTracks()[0];

                    if (window.localStream) {
                        window.localStream.removeTrack(screenTrack);
                        window.localStream.addTrack(cameraTrack);
                    }
                    if (localVideoref.current) localVideoref.current.srcObject = window.localStream;

                    for (let id in connectionsRef.current) {
                        if (id === socketIdRef.current) continue;
                        const pc = connectionsRef.current[id];
                        if (pc && pc.connectionState !== "closed" && pc.signalingState !== "closed") {
                            const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
                            if (sender) sender.replaceTrack(cameraTrack).catch(err => console.warn(err));
                        }
                    }

                    setVideo(true);
                    if (socketRef.current) socketRef.current.emit('video-toggle', true);
                } catch (err) {
                    console.warn("Reverting to camera failed after screen share:", err);
                    setVideo(false);
                    if (socketRef.current) socketRef.current.emit('video-toggle', false);
                }
            };
        } catch (e) {
            console.warn("Error processing screen share stream:", e);
        }
    };

    const handleScreen = () => {
        if (!screen) {
            setScreen(true);
            getDislayMedia();
        } else {
            setScreen(false);
            if (window.localStream) {
                const screenTrack = window.localStream.getVideoTracks()[0];
                if (screenTrack) screenTrack.stop();
            }
        }
    };

    const handleEndCall = () => {
        try {
            if (localVideoref.current && localVideoref.current.srcObject) {
                let tracks = localVideoref.current.srcObject.getTracks();
                tracks.forEach(track => track.stop());
            }
        } catch (e) { }

        const rawToken = localStorage.getItem("token");
        const isGuest = !rawToken || rawToken === "null" || rawToken === "undefined";
        router("/post-call", { state: { meetingCode: url, isGuest } });
    };

    const connect = async () => {
        if (!username.trim()) return;
        setAskForUsername(false);

        if (!window.localStream) {
            window.localStream = new MediaStream();
        }

        if (video === false) {
            const dummyVideo = getBlackVideoTrack();
            if (window.localStream.getVideoTracks().length > 0) {
                window.localStream.removeTrack(window.localStream.getVideoTracks()[0]);
            }
            if (dummyVideo) window.localStream.addTrack(dummyVideo);
        }

        if (audio === false) {
            const dummyAudio = getSilentAudioTrack();
            if (window.localStream.getAudioTracks().length > 0) {
                window.localStream.removeTrack(window.localStream.getAudioTracks()[0]);
            }
            if (dummyAudio) window.localStream.addTrack(dummyAudio);
        }

        setTimeout(() => {
            if (localVideoref.current) {
                localVideoref.current.srcObject = window.localStream;
            }
        }, 100);

        socketRef.current = io.connect(server_url, { secure: false });
        socketRef.current.on('connect', () => {
            socketIdRef.current = socketRef.current.id;
            const rawToken = localStorage.getItem("token");
            const token = (rawToken && rawToken !== "null" && rawToken !== "undefined") ? rawToken : null;
            const finalUsername = (username && username.trim() !== "") ? username : (token ? "User" : "Guest");
            socketRef.current.emit('join-call', window.location.href, token, finalUsername);
        });

        socketRef.current.on('signal', handleSignal);
        socketRef.current.on('video-toggle', (fromId, isEnabled) => setVideos(prev => prev.map(v => v.socketId === fromId ? { ...v, videoEnabled: isEnabled } : v)));
        socketRef.current.on('audio-toggle', (fromId, isEnabled) => setVideos(prev => prev.map(v => v.socketId === fromId ? { ...v, audioEnabled: isEnabled } : v)));
        socketRef.current.on('chat-message', addMessage);
        socketRef.current.on('new-live-caption', (data) => {
            if (captionTimeoutRef.current) {
                clearTimeout(captionTimeoutRef.current);
                captionTimeoutRef.current = null;
            }
            setCurrentCaption({ username: data.username, text: data.text });
            if (data.isFinal) {
                setTranscripts(prev => [...prev, {
                    speaker: data.username,
                    text: data.text,
                    timestamp: new Date()
                }]);
                captionTimeoutRef.current = setTimeout(() => {
                    setCurrentCaption({ username: "", text: "" });
                }, 3500);
            }
        });

        socketRef.current.on('whiteboard-state', (state) => {
            whiteboardHistoryRef.current = state;
        });
        socketRef.current.on('whiteboard-stroke', (stroke) => {
            whiteboardHistoryRef.current.push(stroke);
        });
        socketRef.current.on('whiteboard-clear', () => {
            whiteboardHistoryRef.current = [];
        });
        socketRef.current.on('you-are-host', (isHostFlag) => {
            setIsHost(isHostFlag);
        });
        socketRef.current.on('meeting-terminated', () => {
            handleEndCall();
        });
        socketRef.current.on('user-left', (id) => {
            setVideos(prev => prev.filter(v => v.socketId !== id));
            if (connectionsRef.current[id]) {
                connectionsRef.current[id].close();
                delete connectionsRef.current[id];
            }
            if (pendingICEQueue.current[id]) {
                delete pendingICEQueue.current[id];
            }
        });

        socketRef.current.on('user-joined', (id, clients) => {
            try {
                clients.forEach((socketListId) => {
                    if (socketListId === socketIdRef.current) return;
                    if (connectionsRef.current[socketListId]) return;

                    const pc = new RTCPeerConnection(peerConfigConnections);
                    connectionsRef.current[socketListId] = pc;

                    if (window.localStream) {
                        window.localStream.getTracks().forEach(track => {
                            try { pc.addTrack(track, window.localStream); } catch (err) { }
                        });
                    }

                    pc.onicecandidate = (event) => {
                        if (event.candidate != null && socketRef.current) {
                            if (pc.connectionState !== "closed" && pc.signalingState !== "closed") {
                                try {
                                    socketRef.current.emit('signal', socketListId, JSON.stringify({ 'ice': event.candidate }));
                                } catch (err) {
                                    console.warn("ICE candidate emit suppressed:", err);
                                }
                            }
                        }
                    };

                    pc.ontrack = (event) => {
                        if (pc.connectionState === "closed") return;
                        try {
                            const stream = event.streams[0];
                            setVideos(prev => {
                                const exists = prev.find(v => v.socketId === socketListId);
                                if (exists) return prev;
                                return [...prev, {
                                    socketId: socketListId,
                                    stream: stream,
                                    username: usernameMapRef.current[socketListId] || "Participant",
                                    videoEnabled: true,
                                    audioEnabled: true
                                }];
                            });
                        } catch (err) {
                            console.warn("Track addition suppressed:", err);
                        }
                    };

                    if (id === socketIdRef.current) {
                        pc.createOffer().then((description) => {
                            if (pc.connectionState !== "closed" && pc.signalingState !== "closed") {
                                pc.setLocalDescription(description).then(() => {
                                    if (socketRef.current) {
                                        socketRef.current.emit('signal', socketListId, JSON.stringify({
                                            'sdp': pc.localDescription,
                                            'username': username,
                                            'videoEnabled': video,
                                            'audioEnabled': audio
                                        }));
                                    }
                                }).catch(e => console.warn(e));
                            }
                        }).catch(e => console.warn(e));
                    }
                });
            } catch (err) {
                console.warn("Error handling user-joined event:", err);
            }
        });
    };

    const handleSignal = async (fromId, msg) => {
        try {
            if (fromId === socketIdRef.current) return;
            const pc = connectionsRef.current[fromId];
            if (!pc || pc.connectionState === "closed" || pc.signalingState === "closed") return;

            const signal = JSON.parse(msg);
            if (signal.sdp) {
                await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp)).catch(e => console.warn(e));

                if (pendingICEQueue.current[fromId]) {
                    while (pendingICEQueue.current[fromId].length > 0) {
                        const candidate = pendingICEQueue.current[fromId].shift();
                        if (pc.connectionState !== "closed" && pc.signalingState !== "closed") {
                            await pc.addIceCandidate(candidate).catch(e => console.warn(e));
                        }
                    }
                    delete pendingICEQueue.current[fromId];
                }

                if (signal.sdp.type === 'offer') {
                    const description = await pc.createAnswer();
                    if (pc.connectionState !== "closed" && pc.signalingState !== "closed") {
                        await pc.setLocalDescription(description);
                        if (socketRef.current) {
                            socketRef.current.emit('signal', fromId, JSON.stringify({
                                'sdp': pc.localDescription,
                                'username': username,
                                'videoEnabled': video,
                                'audioEnabled': audio
                            }));
                        }
                    }
                }
            }
            if (signal.ice) {
                const candidate = new RTCIceCandidate(signal.ice);
                if (pc.remoteDescription && pc.connectionState !== "closed" && pc.signalingState !== "closed") {
                    await pc.addIceCandidate(candidate).catch(e => console.warn(e));
                } else {
                    if (!pendingICEQueue.current[fromId]) {
                        pendingICEQueue.current[fromId] = [];
                    }
                    pendingICEQueue.current[fromId].push(candidate);
                }
            }
            if (signal.username) {
                usernameMapRef.current[fromId] = signal.username;
                setVideos(prev => prev.map(v => v.socketId === fromId ? {
                    ...v,
                    username: signal.username,
                    videoEnabled: signal.videoEnabled,
                    audioEnabled: signal.audioEnabled
                } : v));
            }
        } catch (err) {
            console.warn("Error in handleSignal:", err);
        }
    };

    const addMessage = (data, sender, socketIdSender) => {
        setMessages(prev => [...prev, { sender: sender, data: data, timestamp: new Date() }]);
        if (socketIdSender !== socketIdRef.current) {
            setNewMessages(prev => prev + 1);
        }
    };

    const sendMessage = (e) => {
        if (e) e.preventDefault();
        if (!message.trim() || !socketRef.current) return;
        socketRef.current.emit('chat-message', message, username);
        setMessage("");
    };

    const formatClock = (date) => {
        const pad = (n) => String(n).padStart(2, '0');
        return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    };

    const formatShortTime = (date) => {
        if (!date) return "";
        return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const toggleChat = () => {
        setModal(!showModal);
        setShowParticipants(false);
        setShowTranscript(false);
        setNewMessages(0);
    };

    const toggleParticipants = () => {
        setShowParticipants(!showParticipants);
        setModal(false);
        setShowTranscript(false);
    };

    const toggleTranscript = () => {
        setShowTranscript(!showTranscript);
        setModal(false);
        setShowParticipants(false);
    };

    const handleCopyLink = () => {
        navigator.clipboard.writeText(window.location.href);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
    };

    const handleLocalStroke = (stroke) => {
        whiteboardHistoryRef.current.push(stroke);
    };
    const handleLocalClear = () => {
        whiteboardHistoryRef.current = [];
    };
    const handleLocalUndo = (newHistory) => {
        whiteboardHistoryRef.current = newHistory;
    };

    const isSidePanelOpen = showParticipants || showModal || showTranscript;
    const initialLetter = username ? username.trim().charAt(0).toUpperCase() : "U";

    const getGridClass = () => {
        if (videos.length === 1) return "grid-cols-1";
        if (videos.length <= 4) return "grid-cols-1 sm:grid-cols-2";
        return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
    };

    return (
        <div className="min-h-screen bg-surface text-on-surface font-body antialiased">
            {askForUsername ? (
                /* =========================================================
                   STATE 4A: PRE-CALL GREEN ROOM (LOBBY)
                   ========================================================= */
                <div className="min-h-screen flex flex-col justify-between px-4 py-4 sm:px-6 lg:px-8">
                    {/* Top Room Context Header */}
                    <header className="max-w-6xl w-full mx-auto flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded bg-primary-container text-on-primary-container flex items-center justify-center">
                                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">videocam</span>
                            </span>
                            <span className="font-headline text-headline-sm text-on-surface">OmniMeet</span>
                        </div>

                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant max-w-[60vw]">
                            <span className="font-label text-label-sm text-on-surface-variant shrink-0">ROOM</span>
                            <span className="font-mono text-mono-md text-primary truncate">{roomCode}</span>
                        </div>
                    </header>

                    {/* Main Green Room Stage */}
                    <main className="max-w-6xl w-full mx-auto my-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                        {/* Left: Camera & Audio Preview Stage (7 cols) */}
                        <div className="lg:col-span-7 flex flex-col gap-4">
                            <div className="relative rounded-lg overflow-hidden bg-surface-container-lowest border border-outline-variant aspect-video flex items-center justify-center shadow-2xl">
                                <video
                                    ref={localVideoref}
                                    autoPlay
                                    muted
                                    className={`w-full h-full object-cover ${video ? 'block' : 'hidden'}`}
                                />

                                {!video && (
                                    <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
                                        <div className="w-20 h-20 rounded-full bg-surface-container-high border border-outline-variant flex items-center justify-center font-headline text-headline-lg text-on-surface">
                                            {username.trim() ? (
                                                initialLetter
                                            ) : (
                                                <span className="material-symbols-outlined text-[40px] text-on-surface-variant">person</span>
                                            )}
                                        </div>
                                        <p className="font-body text-body-md text-on-surface-variant">Camera is currently turned off</p>
                                    </div>
                                )}

                                {/* Top-Left Hardware Readiness Status */}
                                <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-surface-dim/85 border border-outline-variant flex items-center gap-2">
                                    <span className={`w-2 h-2 rounded-full ${video || audio ? 'bg-secondary' : 'bg-outline'}`}></span>
                                    <span className="font-mono text-mono-sm text-on-surface tabular-nums">1080p HD • Audio / Video Ready</span>
                                </div>

                                {/* Anchored Hardware Controls */}
                                <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => updateMediaTrack('audio')}
                                        aria-label={audio ? "Mute microphone" : "Unmute microphone"}
                                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full border transition-colors duration-state-change ${
                                            audio
                                                ? "bg-surface-container-high/95 text-on-surface border-outline-variant hover:bg-surface-bright"
                                                : "bg-error-container text-on-error-container border-error/40 hover:brightness-110"
                                        }`}
                                    >
                                        <span className={`material-symbols-outlined text-[20px] ${audio ? 'text-secondary' : 'text-on-error-container'}`} aria-hidden="true">
                                            {audio ? 'mic' : 'mic_off'}
                                        </span>
                                        <span className="font-label text-label-md">{audio ? 'Mic On' : 'Muted'}</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => updateMediaTrack('video')}
                                        aria-label={video ? "Disable camera" : "Enable camera"}
                                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full border transition-colors duration-state-change ${
                                            video
                                                ? "bg-surface-container-high/95 text-on-surface border-outline-variant hover:bg-surface-bright"
                                                : "bg-error-container text-on-error-container border-error/40 hover:brightness-110"
                                        }`}
                                    >
                                        <span className={`material-symbols-outlined text-[20px] ${video ? 'text-secondary' : 'text-on-error-container'}`} aria-hidden="true">
                                            {video ? 'videocam' : 'videocam_off'}
                                        </span>
                                        <span className="font-label text-label-md">{video ? 'Cam On' : 'Cam Off'}</span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Right: Join Form (5 cols) */}
                        <section className="lg:col-span-5 rounded-lg bg-surface-container border border-outline-variant p-6 sm:p-8 flex flex-col gap-6 shadow-2xl">
                            <div className="flex flex-col gap-1.5">
                                <h1 className="font-headline text-headline-md text-on-surface">Ready to Connect?</h1>
                                <p className="font-body text-body-md text-on-surface-variant">
                                    Verify your audio and video before entering{' '}
                                    <span className="font-mono text-mono-md text-primary">{roomCode}</span>.
                                </p>
                            </div>

                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    if (username.trim()) connect();
                                }}
                                className="flex flex-col gap-5"
                            >
                                <label className="flex flex-col gap-1.5">
                                    <span className="font-label text-label-md text-on-surface">Display Name</span>
                                    <input
                                        type="text"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        placeholder="Enter your full name"
                                        autoComplete="off"
                                        autoFocus
                                        required
                                        className="w-full px-3.5 py-2.5 rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-body text-body-md"
                                    />
                                    <span className="font-body text-body-sm text-outline">
                                        Required to join the room. Press Enter to connect.
                                    </span>
                                </label>

                                <button
                                    type="submit"
                                    disabled={!username.trim()}
                                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-primary-container text-on-primary-container hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
                                >
                                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">login</span>
                                    <span className="font-label text-label-lg">Join Meeting Now</span>
                                </button>
                            </form>

                            <div className="pt-4 border-t border-outline-variant flex items-center gap-2 text-on-surface-variant">
                                <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">verified_user</span>
                                <span className="font-body text-body-sm">End-to-End Encrypted WebRTC Session</span>
                            </div>
                        </section>
                    </main>

                    <footer className="max-w-6xl w-full mx-auto text-center">
                        <p className="font-mono text-mono-sm text-outline">WEBRTC PRE-CALL DIAGNOSTICS • 48KHZ OPUS</p>
                    </footer>
                </div>
            ) : (
                /* =========================================================
                   STATE 4B: ACTIVE LIVE CALL WORKSPACE
                   ========================================================= */
                <div className="h-screen h-[100dvh] flex flex-col bg-surface-container-lowest overflow-hidden">
                    {/* Top Studio Bar (Minimal & Non-Intrusive) */}
                    <header className="h-14 px-4 sm:px-6 bg-surface border-b border-outline-variant flex items-center justify-between gap-4 z-30 shrink-0">
                        <div className="flex items-center gap-3 min-w-0">
                            <span className="w-7 h-7 rounded bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">videocam</span>
                            </span>
                            <span className="hidden sm:inline font-headline text-headline-sm text-on-surface">OmniMeet</span>

                            {/* Clickable Room Code Chip -> Opens Meeting Info Popover */}
                            <div className="relative" ref={meetingInfoRef}>
                                <button
                                    type="button"
                                    onClick={() => setShowMeetingInfo(prev => !prev)}
                                    title="View Meeting Details"
                                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-high border border-outline-variant hover:bg-surface-bright transition-colors duration-state-change max-w-[45vw] sm:max-w-xs"
                                >
                                    <span className="font-mono text-mono-md text-primary truncate">{roomCode}</span>
                                    <span className="material-symbols-outlined text-[16px] text-on-surface-variant shrink-0" aria-hidden="true">info</span>
                                </button>

                                {showMeetingInfo && (
                                    <div className="absolute left-0 mt-2 w-80 max-w-[90vw] rounded-md bg-surface-container-high border border-outline-variant shadow-2xl p-4 z-50 flex flex-col gap-3">
                                        <div className="flex items-center justify-between">
                                            <h2 className="font-title text-title-md text-on-surface">Meeting Information</h2>
                                            <button
                                                type="button"
                                                onClick={() => setShowMeetingInfo(false)}
                                                aria-label="Close meeting info"
                                                className="p-1 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-bright"
                                            >
                                                <span className="material-symbols-outlined text-[18px]">close</span>
                                            </button>
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                            <span className="font-label text-label-sm text-on-surface-variant">Direct Room URL</span>
                                            <div className="p-2.5 rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface-variant break-all">
                                                {window.location.href}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleCopyLink}
                                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary-container text-on-primary-container font-label text-label-md hover:brightness-110 transition-colors duration-state-change"
                                        >
                                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                                {copySuccess ? 'check' : 'content_copy'}
                                            </span>
                                            <span>{copySuccess ? 'Link copied!' : 'Copy Link'}</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Telemetry & Session Clock */}
                        <div className="flex items-center gap-3 shrink-0">
                            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant">
                                <span className="w-2 h-2 rounded-full bg-secondary"></span>
                                <span className="font-mono text-mono-sm text-secondary tabular-nums">P2P Mesh • &lt;15ms</span>
                            </div>
                            <span className="font-mono text-mono-md text-on-surface tabular-nums bg-surface-container-low px-3 py-1 rounded border border-outline-variant">
                                {formatClock(currentTime)}
                            </span>
                        </div>
                    </header>

                    {/* Main Stage + Resizable Collaboration Side Panel */}
                    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
                        {/* Main Video / Whiteboard Stage */}
                        <main className="flex-1 relative p-3 sm:p-5 flex flex-col justify-between gap-3 min-h-0 overflow-hidden">
                            {/* Stage Content: Whiteboard or Video Grid */}
                            {showWhiteboard ? (
                                <div className="flex-1 min-h-0">
                                    <Whiteboard
                                        socket={socketRef.current}
                                        room={window.location.href}
                                        initialHistory={whiteboardHistoryRef.current}
                                        onStrokeAdded={handleLocalStroke}
                                        onClearBoard={handleLocalClear}
                                        onUndo={handleLocalUndo}
                                        onClose={() => setShowWhiteboard(false)}
                                    />
                                </div>
                            ) : (
                                <div className="flex-1 min-h-0 overflow-y-auto flex">
                                    {videos.length === 0 ? (
                                        /* Solo Waiting State */
                                        <div className="flex-1 flex items-center justify-center p-4">
                                            <div className="max-w-md w-full rounded-lg bg-surface-container border border-outline-variant p-8 text-center flex flex-col items-center gap-5 shadow-2xl">
                                                <div className="w-14 h-14 rounded-full bg-primary-container/20 border border-primary/30 flex items-center justify-center text-primary">
                                                    <span className="material-symbols-outlined text-[28px]" aria-hidden="true">videocam</span>
                                                </div>
                                                <div className="flex flex-col gap-1.5">
                                                    <h2 className="font-headline text-headline-sm text-on-surface">You are in the meeting</h2>
                                                    <p className="font-body text-body-md text-on-surface-variant">
                                                        Share the link with teammates to start collaborating in real-time.
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={handleCopyLink}
                                                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary-container text-on-primary-container hover:brightness-110 font-label text-label-lg transition-colors duration-state-change"
                                                >
                                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                                        {copySuccess ? 'check' : 'content_copy'}
                                                    </span>
                                                    <span>{copySuccess ? "Link Copied!" : "Copy Invite Link"}</span>
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        /* Multi-Participant Video Grid */
                                        <div className={`w-full grid ${getGridClass()} gap-4 auto-rows-fr`}>
                                            {videos.map((videoObj) => {
                                                const peerName = videoObj.username || "Participant";
                                                const peerInitial = peerName.charAt(0).toUpperCase();
                                                const isVideoOn = videoObj.videoEnabled !== false;
                                                const isAudioOn = videoObj.audioEnabled !== false;

                                                return (
                                                    <article
                                                        key={videoObj.socketId}
                                                        className="relative rounded-md overflow-hidden bg-surface-container border border-outline-variant flex flex-col items-center justify-center min-h-[200px]"
                                                    >
                                                        <video
                                                            ref={(ref) => {
                                                                if (ref && videoObj.stream) {
                                                                    if (ref.srcObject !== videoObj.stream) ref.srcObject = videoObj.stream;
                                                                }
                                                            }}
                                                            autoPlay
                                                            playsInline
                                                            className={`absolute inset-0 w-full h-full object-cover ${isVideoOn ? 'block' : 'hidden'}`}
                                                        />

                                                        {!isVideoOn && (
                                                            <div className="flex flex-col items-center justify-center p-4 text-center">
                                                                <div className="w-16 h-16 rounded-full bg-primary-container/25 border border-primary/40 flex items-center justify-center font-headline text-headline-md text-primary mb-2">
                                                                    {peerInitial}
                                                                </div>
                                                                <span className="font-body text-body-sm text-on-surface-variant">
                                                                    {peerName} (Camera Off)
                                                                </span>
                                                            </div>
                                                        )}

                                                        <div className="absolute inset-x-0 bottom-0 z-10 p-3 bg-surface-dim/80 flex items-center justify-between gap-2">
                                                            <div className="flex items-center gap-2 min-w-0">
                                                                <span className="w-2 h-2 rounded-full bg-secondary shrink-0"></span>
                                                                <span className="font-label text-label-md text-on-surface truncate">{peerName}</span>
                                                            </div>
                                                            <span
                                                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full shrink-0 ${
                                                                    isAudioOn
                                                                        ? 'bg-secondary-container/40 text-secondary'
                                                                        : 'bg-error-container text-on-error-container'
                                                                }`}
                                                            >
                                                                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                                                    {isAudioOn ? 'mic' : 'mic_off'}
                                                                </span>
                                                                <span className="font-label text-label-sm">
                                                                    {isAudioOn ? 'Live' : 'Muted'}
                                                                </span>
                                                            </span>
                                                        </div>
                                                    </article>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Floating Local Self-View Picture-in-Picture (hidden on mobile when Whiteboard is open) */}
                            <div
                                className={`${
                                    showWhiteboard ? 'hidden md:flex' : 'flex'
                                } absolute top-4 right-4 sm:top-6 sm:right-6 w-36 sm:w-48 rounded-md overflow-hidden bg-surface-container-high border border-outline-variant shadow-2xl z-20 aspect-video items-center justify-center`}
                            >
                                <video
                                    ref={localVideoref}
                                    autoPlay
                                    muted
                                    className={`w-full h-full object-cover ${video ? 'block' : 'hidden'}`}
                                />
                                {!video && (
                                    <div className="w-11 h-11 rounded-full bg-primary-container/25 border border-primary/40 flex items-center justify-center font-headline text-headline-sm text-primary">
                                        {initialLetter}
                                    </div>
                                )}
                                <div className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 bg-surface-dim/85 flex items-center justify-between gap-1">
                                    <span className="font-label text-label-sm text-on-surface truncate">{username} (You)</span>
                                    <span
                                        className={`material-symbols-outlined text-[14px] shrink-0 ${audio ? 'text-secondary' : 'text-error'}`}
                                        aria-hidden="true"
                                    >
                                        {audio ? 'mic' : 'mic_off'}
                                    </span>
                                </div>
                            </div>

                            {/* Real-Time Live Closed Captions Banner */}
                            {currentCaption.text && (
                                <div className="mx-auto max-w-2xl w-full rounded-md bg-surface-container-high/95 border border-outline-variant px-4 py-2.5 shadow-2xl flex items-center gap-3 z-20 shrink-0">
                                    <span className="px-2 py-0.5 rounded bg-primary-container text-on-primary-container font-label text-label-sm shrink-0">
                                        CC
                                    </span>
                                    <p className="font-body text-body-md text-on-surface">
                                        <span className="font-semibold text-primary">{currentCaption.username}:</span>{' '}
                                        {currentCaption.text}
                                    </p>
                                </div>
                            )}

                            {/* Primary In-Call Control Bar / Dock */}
                            <div className="mx-auto rounded-full bg-surface-container border border-outline-variant px-3 py-2 shadow-2xl flex items-center gap-2 z-30 shrink-0">
                                {/* Camera Toggle */}
                                <button
                                    type="button"
                                    onClick={() => updateMediaTrack('video')}
                                    title={video ? "Turn Camera Off" : "Turn Camera On"}
                                    aria-label={video ? "Turn Camera Off" : "Turn Camera On"}
                                    className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors duration-state-change ${
                                        video
                                            ? "bg-surface-container-high text-on-surface hover:bg-surface-bright"
                                            : "bg-error-container text-on-error-container hover:brightness-110"
                                    }`}
                                >
                                    <span className="material-symbols-outlined text-[20px]">
                                        {video ? 'videocam' : 'videocam_off'}
                                    </span>
                                </button>

                                {/* Mic Toggle */}
                                <button
                                    type="button"
                                    onClick={() => updateMediaTrack('audio')}
                                    title={audio ? "Mute Microphone" : "Unmute Microphone"}
                                    aria-label={audio ? "Mute Microphone" : "Unmute Microphone"}
                                    className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors duration-state-change ${
                                        audio
                                            ? "bg-surface-container-high text-on-surface hover:bg-surface-bright"
                                            : "bg-error-container text-on-error-container hover:brightness-110"
                                    }`}
                                >
                                    <span className="material-symbols-outlined text-[20px]">
                                        {audio ? 'mic' : 'mic_off'}
                                    </span>
                                </button>

                                {/* Desktop Controls */}
                                {screenAvailable && (
                                    <button
                                        type="button"
                                        onClick={handleScreen}
                                        title={screen ? "Stop Sharing Screen" : "Share Screen"}
                                        aria-label={screen ? "Stop Sharing Screen" : "Share Screen"}
                                        className={`hidden sm:flex w-11 h-11 rounded-full items-center justify-center transition-colors duration-state-change ${
                                            screen
                                                ? "bg-secondary-container text-on-secondary-container"
                                                : "bg-surface-container-high text-on-surface hover:bg-surface-bright"
                                        }`}
                                    >
                                        <span className="material-symbols-outlined text-[20px]">
                                            {screen ? 'stop_screen_share' : 'present_to_all'}
                                        </span>
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={toggleChat}
                                    title="Live Chat"
                                    aria-label="Toggle live chat"
                                    className={`hidden sm:flex relative w-11 h-11 rounded-full items-center justify-center transition-colors duration-state-change ${
                                        showModal
                                            ? "bg-primary-container text-on-primary-container"
                                            : "bg-surface-container-high text-on-surface hover:bg-surface-bright"
                                    }`}
                                >
                                    <span className="material-symbols-outlined text-[20px]">chat</span>
                                    {newMessages > 0 && (
                                        <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-secondary text-on-secondary font-mono text-mono-sm flex items-center justify-center">
                                            {newMessages}
                                        </span>
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={toggleParticipants}
                                    title="Participants Roster"
                                    aria-label="Participants roster"
                                    className={`hidden sm:flex w-11 h-11 rounded-full items-center justify-center transition-colors duration-state-change ${
                                        showParticipants
                                            ? "bg-primary-container text-on-primary-container"
                                            : "bg-surface-container-high text-on-surface hover:bg-surface-bright"
                                    }`}
                                >
                                    <span className="material-symbols-outlined text-[20px]">group</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={toggleTranscript}
                                    title="Live Transcript"
                                    aria-label="Live transcript"
                                    className={`hidden sm:flex w-11 h-11 rounded-full items-center justify-center transition-colors duration-state-change ${
                                        showTranscript
                                            ? "bg-primary-container text-on-primary-container"
                                            : "bg-surface-container-high text-on-surface hover:bg-surface-bright"
                                    }`}
                                >
                                    <span className="material-symbols-outlined text-[20px]">subtitles</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowWhiteboard(!showWhiteboard)}
                                    title="Interactive Whiteboard"
                                    aria-label="Collaborative whiteboard"
                                    className={`hidden sm:flex w-11 h-11 rounded-full items-center justify-center transition-colors duration-state-change ${
                                        showWhiteboard
                                            ? "bg-primary-container text-on-primary-container"
                                            : "bg-surface-container-high text-on-surface hover:bg-surface-bright"
                                    }`}
                                >
                                    <span className="material-symbols-outlined text-[20px]">draw</span>
                                </button>

                                {/* More Options (...) */}
                                <div className="relative" ref={moreMenuRef}>
                                    <button
                                        type="button"
                                        onClick={() => { setMoreMenuOpen(prev => !prev); setEndCallMenuOpen(false); }}
                                        title="More Options"
                                        aria-label="More options"
                                        className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors duration-state-change ${
                                            moreMenuOpen
                                                ? "bg-primary-container text-on-primary-container"
                                                : "bg-surface-container-high text-on-surface hover:bg-surface-bright"
                                        }`}
                                    >
                                        <span className="material-symbols-outlined text-[20px]">more_horiz</span>
                                    </button>

                                    {moreMenuOpen && (
                                        <div className="absolute bottom-14 right-0 w-60 rounded-md bg-surface-container-high border border-outline-variant shadow-2xl p-2 z-50 flex flex-col gap-0.5">
                                            {/* Mobile-only items */}
                                            {screenAvailable && (
                                                <button
                                                    type="button"
                                                    onClick={() => { setMoreMenuOpen(false); handleScreen(); }}
                                                    className="sm:hidden w-full flex items-center gap-2.5 px-3 py-2 rounded text-on-surface hover:bg-surface-bright font-body text-body-md text-left"
                                                >
                                                    <span className={`material-symbols-outlined text-[18px] ${screen ? 'text-error' : 'text-primary'}`}>
                                                        {screen ? 'stop_screen_share' : 'present_to_all'}
                                                    </span>
                                                    <span>{screen ? 'Stop Sharing' : 'Share Screen'}</span>
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => { setMoreMenuOpen(false); toggleChat(); }}
                                                className="sm:hidden w-full flex items-center justify-between px-3 py-2 rounded text-on-surface hover:bg-surface-bright font-body text-body-md text-left"
                                            >
                                                <span className="flex items-center gap-2.5">
                                                    <span className="material-symbols-outlined text-[18px] text-primary">chat</span>
                                                    <span>Chat Room</span>
                                                </span>
                                                {newMessages > 0 && (
                                                    <span className="px-1.5 py-0.5 rounded-full bg-secondary text-on-secondary font-mono text-mono-sm">
                                                        {newMessages}
                                                    </span>
                                                )}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => { setMoreMenuOpen(false); toggleParticipants(); }}
                                                className="sm:hidden w-full flex items-center gap-2.5 px-3 py-2 rounded text-on-surface hover:bg-surface-bright font-body text-body-md text-left"
                                            >
                                                <span className="material-symbols-outlined text-[18px] text-primary">group</span>
                                                <span>Participants ({videos.length + 1})</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => { setMoreMenuOpen(false); toggleTranscript(); }}
                                                className="sm:hidden w-full flex items-center gap-2.5 px-3 py-2 rounded text-on-surface hover:bg-surface-bright font-body text-body-md text-left"
                                            >
                                                <span className="material-symbols-outlined text-[18px] text-primary">subtitles</span>
                                                <span>Live Transcript</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => { setMoreMenuOpen(false); setShowWhiteboard(!showWhiteboard); }}
                                                className="sm:hidden w-full flex items-center gap-2.5 px-3 py-2 rounded text-on-surface hover:bg-surface-bright font-body text-body-md text-left"
                                            >
                                                <span className="material-symbols-outlined text-[18px] text-primary">draw</span>
                                                <span>{showWhiteboard ? 'Close Whiteboard' : 'Whiteboard'}</span>
                                            </button>

                                            {/* Always visible items */}
                                            <button
                                                type="button"
                                                onClick={() => { setMoreMenuOpen(false); setShowMeetingInfo(true); }}
                                                className="w-full flex items-center gap-2.5 px-3 py-2 rounded text-on-surface hover:bg-surface-bright font-body text-body-md text-left"
                                            >
                                                <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">info</span>
                                                <span>Meeting Details</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => { setMoreMenuOpen(false); handleCopyLink(); }}
                                                className="w-full flex items-center gap-2.5 px-3 py-2 rounded text-on-surface hover:bg-surface-bright font-body text-body-md text-left"
                                            >
                                                <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                                                    {copySuccess ? 'check' : 'content_copy'}
                                                </span>
                                                <span>{copySuccess ? 'Link Copied!' : 'Copy Room Link'}</span>
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Leave / Host End Call Menu */}
                                <div className="relative pl-2 border-l border-outline-variant" ref={endCallMenuRef}>
                                    <button
                                        type="button"
                                        onClick={handleEndCallClick}
                                        title="Leave Meeting"
                                        className="inline-flex items-center gap-2 px-4 h-11 rounded-full bg-error-container text-on-error-container hover:brightness-110 font-label text-label-lg transition-colors duration-state-change"
                                    >
                                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">call_end</span>
                                        <span className="hidden sm:inline">Leave</span>
                                    </button>

                                    {isHost && endCallMenuOpen && (
                                        <div className="absolute bottom-14 right-0 w-52 rounded-md bg-surface-container-high border border-outline-variant shadow-2xl p-2 z-50 flex flex-col gap-1">
                                            <button
                                                type="button"
                                                onClick={handleLeaveMeeting}
                                                className="w-full px-3 py-2 rounded text-on-surface hover:bg-surface-bright font-label text-label-md text-left"
                                            >
                                                Leave Meeting
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleEndMeetingForAll}
                                                className="w-full px-3 py-2 rounded bg-error-container text-on-error-container hover:brightness-110 font-label text-label-md text-left"
                                            >
                                                End Call for All
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </main>

                        {/* Resizable & Tabbed Collaboration Side Panel */}
                        {isSidePanelOpen && (
                            <aside
                                className="fixed inset-0 z-40 lg:static lg:z-auto w-full bg-surface border-t lg:border-t-0 lg:border-l border-outline-variant flex flex-col shrink-0"
                                style={typeof window !== 'undefined' && window.innerWidth >= 1024 ? { width: `${sidebarWidth}px` } : undefined}
                            >
                                {/* Draggable Resize Handle (Desktop) */}
                                <div
                                    onMouseDown={handleMouseDown}
                                    title="Drag to resize panel"
                                    className="hidden lg:flex items-center justify-center w-2 absolute inset-y-0 -left-1 cursor-col-resize hover:bg-primary/40 transition-colors z-10"
                                >
                                    <span className="w-0.5 h-8 rounded-full bg-outline-variant"></span>
                                </div>

                                {/* Top Tab Bar */}
                                <div className="px-4 h-14 border-b border-outline-variant flex items-center justify-between gap-2 shrink-0">
                                    <div className="flex items-center gap-1" role="tablist">
                                        <button
                                            type="button"
                                            role="tab"
                                            aria-selected={showModal}
                                            onClick={() => { setModal(true); setShowParticipants(false); setShowTranscript(false); setNewMessages(0); }}
                                            className={`px-3 py-1.5 rounded font-label text-label-md transition-colors duration-state-change ${
                                                showModal
                                                    ? "bg-surface-container-high text-on-surface"
                                                    : "text-on-surface-variant hover:text-on-surface"
                                            }`}
                                        >
                                            Chat{newMessages > 0 ? ` (${newMessages})` : ''}
                                        </button>
                                        <button
                                            type="button"
                                            role="tab"
                                            aria-selected={showParticipants}
                                            onClick={() => { setModal(false); setShowParticipants(true); setShowTranscript(false); }}
                                            className={`px-3 py-1.5 rounded font-label text-label-md transition-colors duration-state-change ${
                                                showParticipants
                                                    ? "bg-surface-container-high text-on-surface"
                                                    : "text-on-surface-variant hover:text-on-surface"
                                            }`}
                                        >
                                            People ({videos.length + 1})
                                        </button>
                                        <button
                                            type="button"
                                            role="tab"
                                            aria-selected={showTranscript}
                                            onClick={() => { setModal(false); setShowParticipants(false); setShowTranscript(true); }}
                                            className={`px-3 py-1.5 rounded font-label text-label-md transition-colors duration-state-change ${
                                                showTranscript
                                                    ? "bg-surface-container-high text-on-surface"
                                                    : "text-on-surface-variant hover:text-on-surface"
                                            }`}
                                        >
                                            Transcript
                                        </button>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => { setModal(false); setShowParticipants(false); setShowTranscript(false); }}
                                        aria-label="Close side panel"
                                        className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-state-change"
                                    >
                                        <span className="material-symbols-outlined text-[18px]">close</span>
                                    </button>
                                </div>

                                {/* Tab 1: In-Call Chat */}
                                {showModal && (
                                    <div className="flex-1 flex flex-col justify-between p-4 gap-4 overflow-hidden min-h-0">
                                        <div className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1">
                                            {messages.length === 0 ? (
                                                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 gap-2 text-on-surface-variant">
                                                    <span className="material-symbols-outlined text-[28px] text-outline" aria-hidden="true">chat_bubble_outline</span>
                                                    <p className="font-body text-body-md">No messages yet. Say hello to everyone!</p>
                                                </div>
                                            ) : (
                                                messages.map((item, index) => {
                                                    const isSelf = item.sender === username;
                                                    return (
                                                        <div
                                                            key={index}
                                                            className={`rounded-md border p-3 flex flex-col gap-1 max-w-[88%] ${
                                                                isSelf
                                                                    ? "self-end bg-primary-container/20 border-primary/30"
                                                                    : "self-start bg-surface-container-low border-outline-variant"
                                                            }`}
                                                        >
                                                            <div className="flex items-center justify-between gap-4">
                                                                <span className={`font-label text-label-sm ${isSelf ? 'text-secondary' : 'text-primary'}`}>
                                                                    {isSelf ? 'You' : item.sender}
                                                                </span>
                                                                {item.timestamp && (
                                                                    <span className="font-mono text-mono-sm text-outline tabular-nums">
                                                                        {formatShortTime(item.timestamp)}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="font-body text-body-md text-on-surface break-words">{item.data}</p>
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>

                                        <form onSubmit={sendMessage} className="flex items-center gap-2 pt-3 border-t border-outline-variant shrink-0">
                                            <input
                                                type="text"
                                                value={message}
                                                onChange={(e) => setMessage(e.target.value)}
                                                placeholder="Type a message to everyone..."
                                                autoComplete="off"
                                                className="flex-1 px-3.5 py-2 rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-body text-body-md"
                                            />
                                            <button
                                                type="submit"
                                                disabled={!message.trim()}
                                                aria-label="Send message"
                                                className="p-2.5 rounded bg-primary-container text-on-primary-container hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-state-change"
                                            >
                                                <span className="material-symbols-outlined text-[18px]">send</span>
                                            </button>
                                        </form>
                                    </div>
                                )}

                                {/* Tab 2: Participants Roster */}
                                {showParticipants && (
                                    <div className="flex-1 flex flex-col p-4 gap-2 overflow-y-auto min-h-0">
                                        <div className="flex items-center justify-between p-3 rounded-md bg-surface-container-low border border-outline-variant">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <span className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label text-label-md shrink-0">
                                                    {initialLetter}
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="font-label text-label-md text-on-surface truncate">{username} (You)</p>
                                                    <p className="font-mono text-mono-sm text-secondary">
                                                        {isHost ? 'Host • Master Stream' : 'Connected • Master Stream'}
                                                    </p>
                                                </div>
                                            </div>
                                            <span
                                                className={`material-symbols-outlined text-[18px] shrink-0 ${audio ? 'text-secondary' : 'text-error'}`}
                                                aria-hidden="true"
                                            >
                                                {audio ? 'mic' : 'mic_off'}
                                            </span>
                                        </div>

                                        {videos.map((v) => {
                                            const pName = v.username || "Participant";
                                            const pAudioOn = v.audioEnabled !== false;
                                            return (
                                                <div
                                                    key={v.socketId}
                                                    className="flex items-center justify-between p-3 rounded-md bg-surface-container-low border border-outline-variant"
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <span className="w-8 h-8 rounded-full bg-surface-container-high text-on-surface flex items-center justify-center font-label text-label-md shrink-0">
                                                            {pName.charAt(0).toUpperCase()}
                                                        </span>
                                                        <div className="min-w-0">
                                                            <p className="font-label text-label-md text-on-surface truncate">{pName}</p>
                                                            <p className="font-mono text-mono-sm text-outline">Peer Mesh Connected</p>
                                                        </div>
                                                    </div>
                                                    <span
                                                        className={`material-symbols-outlined text-[18px] shrink-0 ${pAudioOn ? 'text-secondary' : 'text-error'}`}
                                                        aria-hidden="true"
                                                    >
                                                        {pAudioOn ? 'mic' : 'mic_off'}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                {/* Tab 3: Live Meeting Transcript */}
                                {showTranscript && (
                                    <div className="flex-1 flex flex-col p-4 gap-3 overflow-y-auto min-h-0">
                                        {transcripts.length === 0 ? (
                                            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 gap-3 text-on-surface-variant">
                                                <span className="w-2.5 h-2.5 rounded-full bg-secondary animate-pulse"></span>
                                                <p className="font-body text-body-md">
                                                    Listening for speech... Start speaking and your live captions will transcribe in real time.
                                                </p>
                                            </div>
                                        ) : (
                                            transcripts.map((t, index) => (
                                                <div key={index} className="rounded-md bg-surface-container-low border border-outline-variant p-3 flex flex-col gap-1">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="font-label text-label-sm text-primary">{t.speaker}</span>
                                                        <span className="font-mono text-mono-sm text-outline tabular-nums">
                                                            {t.timestamp ? formatClock(new Date(t.timestamp)) : ''}
                                                        </span>
                                                    </div>
                                                    <p className="font-body text-body-md text-on-surface">{t.text}</p>
                                                </div>
                                            ))
                                        )}
                                        <div ref={transcriptEndRef} />
                                    </div>
                                )}
                            </aside>
                        )}
                    </div>
                </div>
            )}

            {/* Snackbar / Toast Notification */}
            {snackbarOpen && (
                <div
                    className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-md border shadow-2xl ${
                        snackbarSeverity === 'warning' || snackbarSeverity === 'error'
                            ? 'bg-error-container border-error/50 text-on-error-container'
                            : 'bg-surface-container-high border-outline-variant text-on-surface'
                    }`}
                    role="alert"
                >
                    <span
                        className={`material-symbols-outlined text-[18px] ${
                            snackbarSeverity === 'warning' || snackbarSeverity === 'error' ? 'text-error' : 'text-secondary'
                        }`}
                        aria-hidden="true"
                    >
                        {snackbarSeverity === 'warning' || snackbarSeverity === 'error' ? 'warning' : 'info'}
                    </span>
                    <span className="font-body text-body-md">{snackbarMsg}</span>
                    <button
                        type="button"
                        onClick={() => setSnackbarOpen(false)}
                        aria-label="Dismiss notification"
                        className="opacity-70 hover:opacity-100 ml-1"
                    >
                        <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                </div>
            )}
        </div>
    );
}
