import { useCallback, useEffect, useRef, useState } from "react";
import "./VideoConsultation.css";

const API_URL = import.meta.env.VITE_API_URL || "/api";

function buildSignalingWebSocketUrl(appointmentId, authToken) {
    const cleanBase = API_URL.replace(/\/$/, "");
    const wsBase = cleanBase.startsWith("http")
        ? cleanBase.replace(/^http/, "ws")
        : `${window.location.origin.replace(/^http/, "ws")}${cleanBase}`;
    return `${wsBase}/video-consultations/ws/${appointmentId}?token=${encodeURIComponent(
        (authToken || "").trim()
    )}`;
}

/**
 * Build ICE server configuration for WebRTC.
 * Uses STUN servers by default and automatically includes a TURN server
 * when VITE_TURN_URL (+ optional VITE_TURN_USERNAME / VITE_TURN_CREDENTIAL)
 * are configured in frontend/.env for reliable cross-network connections.
 */
function getIceServers() {
    const servers = [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
    ];

    const turnUrl = import.meta.env.VITE_TURN_URL?.trim();
    if (turnUrl) {
        const turnConfig = { urls: turnUrl.split(",").map((u) => u.trim()).filter(Boolean) };
        if (import.meta.env.VITE_TURN_USERNAME) {
            turnConfig.username = import.meta.env.VITE_TURN_USERNAME;
        }
        if (import.meta.env.VITE_TURN_CREDENTIAL) {
            turnConfig.credential = import.meta.env.VITE_TURN_CREDENTIAL;
        }
        servers.push(turnConfig);
    }

    return servers;
}

/**
 * Translate browser getUserMedia errors into clear, actionable guidance.
 */
function getMediaErrorMessage(err) {
    if (!err) return "Unable to access camera or microphone.";

    switch (err.name) {
        case "NotAllowedError":
        case "PermissionDeniedError":
            return "Camera and microphone permissions were denied. Please click the camera/lock icon in your browser address bar, allow access, and click Retry.";
        case "NotFoundError":
        case "DevicesNotFoundError":
            return "No camera or microphone was detected on this device. Please connect a webcam/microphone and click Retry.";
        case "NotReadableError":
        case "TrackStartError":
            return "Your camera or microphone is currently in use by another app or browser tab. Please close the other app using the camera and click Retry.";
        case "OverconstrainedError":
        case "ConstraintNotSatisfiedError":
            return "Your camera or microphone does not support the requested settings. Please check your device configuration and click Retry.";
        case "SecurityError":
            return "Camera and microphone access requires a secure browser context (HTTPS or localhost).";
        case "AbortError":
            return "Media device initialization was interrupted. Please click Retry.";
        default:
            return err.message || "Unable to access camera or microphone. Please check your hardware and permissions.";
    }
}

function formatParticipantLabel(peerInfo, currentUserRole) {
    if (peerInfo?.name) {
        const roleTag = peerInfo.role
            ? peerInfo.role.charAt(0).toUpperCase() + peerInfo.role.slice(1)
            : "";
        return roleTag ? `${peerInfo.name} (${roleTag})` : peerInfo.name;
    }
    if (peerInfo?.role) {
        return peerInfo.role.charAt(0).toUpperCase() + peerInfo.role.slice(1);
    }
    return currentUserRole === "doctor" ? "Patient" : "Doctor";
}

export default function VideoConsultation({
    appointment,
    token,
    currentUser,
    onClose,
    onSessionChange,
}) {
    const localVideo = useRef(null);
    const remoteVideo = useRef(null);
    const peerRef = useRef(null);
    const socketRef = useRef(null);
    const localStreamRef = useRef(null);
    const pendingCandidates = useRef([]);
    const onSessionChangeRef = useRef(onSessionChange);
    onSessionChangeRef.current = onSessionChange;

    // Explicit 4-state connection lifecycle: Waiting | Connecting | Connected | Disconnected
    const [connectionStatus, setConnectionStatus] = useState("Connecting");
    const [statusDetail, setStatusDetail] = useState("Initializing camera and microphone...");
    const [error, setError] = useState("");
    const [mediaWarning, setMediaWarning] = useState("");
    const [eventNotice, setEventNotice] = useState("");
    const [peerInfo, setPeerInfo] = useState(null);
    const [micOn, setMicOn] = useState(true);
    const [cameraOn, setCameraOn] = useState(true);
    const [hasAudioTrack, setHasAudioTrack] = useState(false);
    const [hasVideoTrack, setHasVideoTrack] = useState(false);
    const [reconnectAttempt, setReconnectAttempt] = useState(0);

    const isConnected = connectionStatus === "Connected";

    const showNotice = useCallback((text) => {
        setEventNotice(text);
    }, []);

    useEffect(() => {
        if (!eventNotice) return;
        const timer = setTimeout(() => setEventNotice(""), 6000);
        return () => clearTimeout(timer);
    }, [eventNotice]);

    useEffect(() => {
        let disposed = false;

        const attachLocalTracks = (peer, stream) => {
            if (!stream) return;
            stream.getTracks().forEach((track) => {
                peer.addTrack(track, stream);
            });
        };

        const createPeerConnection = () => {
            if (peerRef.current) {
                try {
                    peerRef.current.ontrack = null;
                    peerRef.current.onicecandidate = null;
                    peerRef.current.onconnectionstatechange = null;
                    peerRef.current.oniceconnectionstatechange = null;
                    peerRef.current.close();
                } catch {
                    // ignore cleanup error
                }
            }

            pendingCandidates.current = [];

            const peer = new RTCPeerConnection({
                iceServers: getIceServers(),
            });

            peerRef.current = peer;
            attachLocalTracks(peer, localStreamRef.current);

            // Receive the other participant's audio/video stream
            peer.ontrack = (event) => {
                if (disposed) return;
                if (remoteVideo.current && event.streams[0]) {
                    remoteVideo.current.srcObject = event.streams[0];
                }
                setConnectionStatus("Connected");
                setStatusDetail("Live two-way consultation active");
            };

            peer.onicecandidate = (event) => {
                if (
                    event.candidate &&
                    socketRef.current?.readyState === WebSocket.OPEN
                ) {
                    socketRef.current.send(
                        JSON.stringify({
                            type: "ice-candidate",
                            data: event.candidate,
                        })
                    );
                }
            };

            peer.onconnectionstatechange = () => {
                if (disposed) return;
                switch (peer.connectionState) {
                    case "connecting":
                        setConnectionStatus("Connecting");
                        setStatusDetail("Establishing encrypted audio & video...");
                        break;
                    case "connected":
                        setConnectionStatus("Connected");
                        setStatusDetail("Live two-way consultation active");
                        break;
                    case "disconnected":
                        setConnectionStatus("Disconnected");
                        setStatusDetail("Connection interrupted. Attempting to recover...");
                        break;
                    case "failed":
                        setConnectionStatus("Disconnected");
                        setStatusDetail("Connection lost. Click Retry or wait for participant to rejoin.");
                        break;
                    case "closed":
                        setConnectionStatus("Disconnected");
                        setStatusDetail("Consultation session closed.");
                        break;
                    default:
                        break;
                }
            };

            peer.oniceconnectionstatechange = () => {
                if (disposed) return;
                if (peer.iceConnectionState === "checking") {
                    setConnectionStatus("Connecting");
                    setStatusDetail("Negotiating network path...");
                } else if (
                    peer.iceConnectionState === "connected" ||
                    peer.iceConnectionState === "completed"
                ) {
                    setConnectionStatus("Connected");
                    setStatusDetail("Live two-way consultation active");
                } else if (peer.iceConnectionState === "failed") {
                    setConnectionStatus("Disconnected");
                    setStatusDetail(
                        "Unable to connect across networks. A TURN server may be required on restricted networks."
                    );
                }
            };

            return peer;
        };

        const requestMediaStream = async () => {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw {
                    name: "SecurityError",
                    message:
                        "Your browser blocked camera/microphone access. Please use HTTPS or localhost in a modern browser.",
                };
            }

            try {
                const fullStream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                    },
                    audio: {
                        echoCancellation: true,
                        noiseSuppression: true,
                    },
                });
                return { stream: fullStream, warning: "" };
            } catch (videoErr) {
                // If camera is missing or busy, gracefully fall back to audio-only
                if (
                    videoErr.name === "NotFoundError" ||
                    videoErr.name === "DevicesNotFoundError" ||
                    videoErr.name === "NotReadableError" ||
                    videoErr.name === "TrackStartError" ||
                    videoErr.name === "OverconstrainedError"
                ) {
                    try {
                        const audioOnlyStream = await navigator.mediaDevices.getUserMedia({
                            video: false,
                            audio: {
                                echoCancellation: true,
                                noiseSuppression: true,
                            },
                        });
                        const reason =
                            videoErr.name === "NotReadableError" || videoErr.name === "TrackStartError"
                                ? "Camera is in use by another app or tab."
                                : "No working camera detected.";
                        return {
                            stream: audioOnlyStream,
                            warning: `${reason} Joined with microphone (audio-only) mode.`,
                        };
                    } catch (audioErr) {
                        throw audioErr;
                    }
                }
                throw videoErr;
            }
        };

        const initializeCall = async () => {
            setError("");
            setMediaWarning("");
            setConnectionStatus("Connecting");
            setStatusDetail("Requesting camera and microphone access...");

            try {
                const { stream, warning } = await requestMediaStream();

                if (disposed) {
                    stream.getTracks().forEach((track) => track.stop());
                    return;
                }

                localStreamRef.current = stream;

                const audioTrack = stream.getAudioTracks()[0];
                const videoTrack = stream.getVideoTracks()[0];
                setHasAudioTrack(Boolean(audioTrack));
                setHasVideoTrack(Boolean(videoTrack));
                setMicOn(Boolean(audioTrack && audioTrack.enabled));
                setCameraOn(Boolean(videoTrack && videoTrack.enabled));
                if (warning) setMediaWarning(warning);

                if (localVideo.current) {
                    localVideo.current.srcObject = stream;
                }

                createPeerConnection();

                setStatusDetail("Connecting to consultation room...");
                const socketUrl = buildSignalingWebSocketUrl(appointment.id, token);

                const socket = new WebSocket(socketUrl);
                socketRef.current = socket;

                socket.onopen = () => {
                    if (disposed) return;
                    setConnectionStatus("Waiting");
                    setStatusDetail(
                        currentUser?.role === "doctor"
                            ? "Waiting for the patient to join..."
                            : "Waiting for the doctor to join..."
                    );
                };

                socket.onmessage = async (event) => {
                    if (disposed) return;
                    try {
                        const message = JSON.parse(event.data);

                        if (message.type === "joined") {
                            onSessionChangeRef.current?.();
                            if (message.participants < 2) {
                                setConnectionStatus("Waiting");
                                setStatusDetail(
                                    currentUser?.role === "doctor"
                                        ? "Room open. Waiting for the patient to join..."
                                        : "Room open. Waiting for the doctor to join..."
                                );
                            }
                        }

                        if (message.type === "peer-joined") {
                            const incomingPeer = {
                                role: message.role,
                                name: message.name,
                            };
                            setPeerInfo(incomingPeer);

                            const peerLabel = formatParticipantLabel(incomingPeer, currentUser?.role);
                            showNotice(`${peerLabel} joined the consultation.`);
                            setConnectionStatus("Connecting");
                            setStatusDetail(`${peerLabel} joined — connecting audio & video...`);

                            // Ensure we have a clean peer connection ready
                            let peer = peerRef.current;
                            if (!peer || peer.signalingState === "closed") {
                                peer = createPeerConnection();
                            }

                            // Doctor (or admin initiating) creates the WebRTC offer
                            if (currentUser?.role === "doctor" || currentUser?.role === "admin") {
                                const offer = await peer.createOffer();
                                await peer.setLocalDescription(offer);

                                if (socket.readyState === WebSocket.OPEN) {
                                    socket.send(
                                        JSON.stringify({
                                            type: "offer",
                                            data: peer.localDescription,
                                        })
                                    );
                                }
                            }
                        }

                        if (message.type === "offer") {
                            setConnectionStatus("Connecting");
                            setStatusDetail("Accepting consultation stream...");

                            let peer = peerRef.current;
                            if (!peer || peer.signalingState === "closed") {
                                peer = createPeerConnection();
                            }

                            await peer.setRemoteDescription(
                                new RTCSessionDescription(message.data)
                            );

                            const answer = await peer.createAnswer();
                            await peer.setLocalDescription(answer);

                            if (socket.readyState === WebSocket.OPEN) {
                                socket.send(
                                    JSON.stringify({
                                        type: "answer",
                                        data: peer.localDescription,
                                    })
                                );
                            }

                            for (const candidate of pendingCandidates.current) {
                                await peer.addIceCandidate(
                                    new RTCIceCandidate(candidate)
                                );
                            }
                            pendingCandidates.current = [];
                        }

                        if (message.type === "answer") {
                            const peer = peerRef.current;
                            if (peer && peer.signalingState !== "closed") {
                                await peer.setRemoteDescription(
                                    new RTCSessionDescription(message.data)
                                );

                                for (const candidate of pendingCandidates.current) {
                                    await peer.addIceCandidate(
                                        new RTCIceCandidate(candidate)
                                    );
                                }
                                pendingCandidates.current = [];
                            }
                        }

                        if (message.type === "ice-candidate") {
                            const peer = peerRef.current;
                            if (peer && peer.remoteDescription) {
                                await peer.addIceCandidate(
                                    new RTCIceCandidate(message.data)
                                );
                            } else {
                                pendingCandidates.current.push(message.data);
                            }
                        }

                        if (message.type === "peer-left") {
                            const departedLabel = formatParticipantLabel(
                                { role: message.role || peerInfo?.role, name: message.name || peerInfo?.name },
                                currentUser?.role
                            );

                            // Clear remote video immediately so no frozen frame remains
                            if (remoteVideo.current) {
                                remoteVideo.current.srcObject = null;
                            }

                            // Reset peer connection cleanly so the participant can rejoin seamlessly
                            createPeerConnection();
                            setPeerInfo(null);
                            setConnectionStatus("Waiting");
                            setStatusDetail(`${departedLabel} left. Waiting for them to rejoin...`);
                            showNotice(`${departedLabel} left the consultation.`);
                        }

                        if (message.type === "error") {
                            setError(message.message || "Consultation room error.");
                            setConnectionStatus("Disconnected");
                            setStatusDetail("Unable to remain connected to room.");
                        }
                    } catch (err) {
                        console.error("WebRTC signaling error:", err);
                        setError("Unable to establish the video connection. Please click Retry.");
                        setConnectionStatus("Disconnected");
                        setStatusDetail("Signaling handshake failed.");
                    }
                };

                socket.onerror = () => {
                    if (disposed) return;
                    setError(
                        "Unable to reach the consultation server. Please check your network and verify the appointment is confirmed."
                    );
                    setConnectionStatus("Disconnected");
                    setStatusDetail("Server connection failed.");
                };

                socket.onclose = (event) => {
                    if (disposed) return;
                    if (event.code !== 1000) {
                        setConnectionStatus("Disconnected");
                        setStatusDetail("Disconnected from consultation room.");
                        if (event.code === 1008) {
                            setError(
                                "Access to this video room was closed. Ensure the appointment is confirmed and the video room is started."
                            );
                        }
                    }
                };
            } catch (err) {
                console.error("Video initialization error:", err);
                setError(getMediaErrorMessage(err));
                setConnectionStatus("Disconnected");
                setStatusDetail("Camera or microphone could not be started.");
            }
        };

        initializeCall();

        return () => {
            disposed = true;

            if (socketRef.current?.readyState === WebSocket.OPEN) {
                try {
                    socketRef.current.send(JSON.stringify({ type: "leave" }));
                } catch {
                    // ignore
                }
            }

            socketRef.current?.close(1000);
            peerRef.current?.close();

            localStreamRef.current?.getTracks().forEach((track) => {
                track.stop();
            });
            localStreamRef.current = null;

            if (localVideo.current) localVideo.current.srcObject = null;
            if (remoteVideo.current) remoteVideo.current.srcObject = null;
        };
    }, [appointment.id, token, currentUser?.role, reconnectAttempt, showNotice]);

    const toggleMicrophone = () => {
        const track = localStreamRef.current?.getAudioTracks()[0];
        if (!track) {
            setError("No microphone track is available on this device.");
            return;
        }
        track.enabled = !track.enabled;
        setMicOn(track.enabled);
    };

    const toggleCamera = () => {
        const track = localStreamRef.current?.getVideoTracks()[0];
        if (!track) {
            setMediaWarning("No camera is available on this device.");
            return;
        }
        track.enabled = !track.enabled;
        setCameraOn(track.enabled);
    };

    const handleRetry = () => {
        setError("");
        setMediaWarning("");
        setPeerInfo(null);
        setReconnectAttempt((count) => count + 1);
    };

    const endCall = async () => {
        try {
            if (currentUser?.role === "doctor" || currentUser?.role === "admin") {
                await fetch(`${API_URL}/appointments/${appointment.id}`, {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ status: "completed" }),
                });
            }
        } catch (e) {
            console.error("Error completing appointment upon end call:", e);
        }
        onClose();
    };

    const statusBadgeClass = `video-status status-${connectionStatus.toLowerCase()}`;
    const remoteLabel = formatParticipantLabel(peerInfo, currentUser?.role);

    return (
        <div className="video-consultation-overlay">
            <div className="video-consultation-container">
                <header className="video-header">
                    <div>
                        <h2>MediCare AI Video Consultation</h2>
                        <p>
                            Appointment #{appointment.id} · {statusDetail}
                        </p>
                    </div>

                    <div className="video-status-group">
                        <span className={statusBadgeClass}>
                            <span className="status-indicator-dot"></span>
                            {connectionStatus}
                        </span>
                    </div>
                </header>

                {eventNotice && (
                    <div className="video-notice" role="status">
                        <span>🔔</span>
                        <span>{eventNotice}</span>
                    </div>
                )}

                {mediaWarning && (
                    <div className="video-warning" role="alert">
                        <span>⚠️</span>
                        <span>{mediaWarning}</span>
                    </div>
                )}

                {error && (
                    <div className="video-error" role="alert">
                        <div className="video-error-content">
                            <strong>Device / Connection Issue:</strong> {error}
                        </div>
                        <button
                            type="button"
                            className="video-retry-btn"
                            onClick={handleRetry}
                        >
                            ↻ Retry
                        </button>
                    </div>
                )}

                <div className="video-grid">
                    <div className="video-panel remote-video-panel">
                        <video ref={remoteVideo} autoPlay playsInline />

                        {!isConnected && (
                            <div className="video-placeholder">
                                <span className="placeholder-avatar">
                                    {connectionStatus === "Disconnected" ? "⚠️" : "👤"}
                                </span>
                                <strong>{connectionStatus}</strong>
                                <p>{statusDetail}</p>
                            </div>
                        )}

                        <span className="video-label">{remoteLabel}</span>
                    </div>

                    <div className="video-panel local-video-panel">
                        <video ref={localVideo} autoPlay playsInline muted />

                        {(!hasVideoTrack || !cameraOn) && (
                            <div className="video-placeholder local-muted-overlay">
                                <span className="placeholder-avatar">
                                    {hasVideoTrack ? "🚫" : "🎙"}
                                </span>
                                <p>
                                    {hasVideoTrack
                                        ? "Camera turned off"
                                        : "Audio-only mode (no camera)"}
                                </p>
                            </div>
                        )}

                        <span className="video-label">
                            You ({currentUser?.full_name || currentUser?.role || "Participant"})
                        </span>
                    </div>
                </div>

                <div className="video-controls">
                    <button
                        type="button"
                        onClick={toggleMicrophone}
                        disabled={!hasAudioTrack}
                        className={!micOn || !hasAudioTrack ? "control-off" : ""}
                    >
                        {!hasAudioTrack
                            ? "🔇 No Microphone"
                            : micOn
                                ? "🎙 Microphone On"
                                : "🔇 Microphone Off"}
                    </button>

                    <button
                        type="button"
                        onClick={toggleCamera}
                        disabled={!hasVideoTrack}
                        className={!cameraOn || !hasVideoTrack ? "control-off" : ""}
                    >
                        {!hasVideoTrack
                            ? "🚫 No Camera"
                            : cameraOn
                                ? "📷 Camera On"
                                : "🚫 Camera Off"}
                    </button>

                    {connectionStatus === "Disconnected" && (
                        <button
                            type="button"
                            className="reconnect-call-button"
                            onClick={handleRetry}
                        >
                            ↻ Reconnect
                        </button>
                    )}

                    <button
                        type="button"
                        className="end-call-button"
                        onClick={endCall}
                    >
                        {currentUser?.role === "doctor" || currentUser?.role === "admin"
                            ? "End & Complete Consultation"
                            : "End Call"}
                    </button>
                </div>

                <p className="video-security-note">
                    Encrypted peer-to-peer consultation. Use a private network and headphones for best audio quality.
                </p>
            </div>
        </div>
    );
}
