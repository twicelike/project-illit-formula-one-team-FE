"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getStoredTokens,
  livestreamApi,
  postApi,
  type LivestreamDto,
  type LivestreamMessageDto,
  type LivestreamProviderType,
} from "@/lib/api";
import {
  downloadVodRecording,
  loadVodBlobFromIdb,
  saveVodBlobToIdb,
} from "@/lib/liveVodVault";
import { CloseIcon, HeartIcon, PlayTriangleIcon, VerifiedBadgeIcon } from "./icons";

export interface LiveArtistMemberOption {
  userId?: number;
  name: string;
  avatar: string;
  followersCount?: number;
}

interface FloatingHeartParticle {
  id: number;
  emoji: string;
  offsetX: number;
  color: string;
}

interface WeverseLiveSectionProps {
  fandomId: number | null;
  fandomName: string;
  artistSlug: string;
  defaultCoverImage: string;
  members: LiveArtistMemberOption[];
  currentUser: {
    id?: number;
    nickname: string;
    email?: string | null;
    role?: string | null;
    avatar?: string | null;
  } | null;
  followingIdsSet: Set<number>;
  onToggleFollowArtist: (
    userId: number,
    name: string,
    avatar: string
  ) => Promise<void>;
  onOpenLoginModal: () => void;
  onShowToast: (msg: string) => void;
  onLiveCountChange?: (liveNowCount: number) => void;
}

const HEART_COLORS = ["#fe5b58", "#ff758f", "#00cbd5", "#c084fc", "#fb923c"];

function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return (n || 0).toLocaleString();
}

function formatClockFromSeconds(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(
      2,
      "0"
    )}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatCountdown(targetIso?: string | null, nowMs = Date.now()): string {
  if (!targetIso) return "Starts soon";
  const target = new Date(targetIso).getTime();
  if (Number.isNaN(target)) return "Starts soon";
  const diffSec = Math.max(0, Math.floor((target - nowMs) / 1000));
  if (diffSec <= 0) return "Ready to go ON AIR";
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  return `${String(hrs).padStart(2, "0")}h : ${String(mins).padStart(
    2,
    "0"
  )}m : ${String(secs).padStart(2, "0")}s`;
}

function formatRelativeTime(iso?: string | null): string {
  if (!iso) return "Just now";
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "Just now";
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 15) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)} days ago`;
}

function formatDateTimeInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function toYouTubeEmbedUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  const reg =
    /(?:youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/;
  const match = reg.exec(trimmed);
  if (match?.[1]) {
    return `https://www.youtube.com/embed/${match[1]}?autoplay=1&rel=0`;
  }
  return null;
}

export function WeverseLiveSection({
  fandomId,
  fandomName,
  artistSlug,
  defaultCoverImage,
  members,
  currentUser,
  followingIdsSet,
  onToggleFollowArtist,
  onOpenLoginModal,
  onShowToast,
  onLiveCountChange,
}: WeverseLiveSectionProps) {
  const [livestreams, setLivestreams] = useState<LivestreamDto[]>([]);
  const [loadingLives, setLoadingLives] = useState(true);
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "LIVE" | "SCHEDULED" | "ENDED" | "HIDDEN"
  >("ALL");
  const [remindedIds, setRemindedIds] = useState<number[]>([]);
  const [nowTick, setNowTick] = useState<number>(Date.now());

  // Management modals state (Edit Broadcast + Delete Confirm)
  const [editingLive, setEditingLive] = useState<LivestreamDto | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCoverUrl, setEditCoverUrl] = useState("");
  const [editPlaybackUrl, setEditPlaybackUrl] = useState("");
  const [editProvider, setEditProvider] = useState<LivestreamProviderType>("MP4");
  const [editScheduledAt, setEditScheduledAt] = useState("");
  const [editVisibility, setEditVisibility] = useState<"PUBLIC" | "HIDDEN">(
    "PUBLIC"
  );
  const [editChatEnabled, setEditChatEnabled] = useState(true);
  const [editIsFeatured, setEditIsFeatured] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [uploadingEditCover, setUploadingEditCover] = useState(false);
  const [uploadingEditVod, setUploadingEditVod] = useState(false);
  const editCoverInputRef = useRef<HTMLInputElement | null>(null);
  const editVodInputRef = useRef<HTMLInputElement | null>(null);

  const [confirmDeleteLive, setConfirmDeleteLive] =
    useState<LivestreamDto | null>(null);
  const [deletingLive, setDeletingLive] = useState(false);

  // Theater Modal states (Screen 2)
  const [activeLive, setActiveLive] = useState<LivestreamDto | null>(null);
  const [chatMessages, setChatMessages] = useState<LivestreamMessageDto[]>([]);
  const [pinnedMessage, setPinnedMessage] =
    useState<LivestreamMessageDto | null>(null);
  const [chatDraft, setChatDraft] = useState("");
  const [sendingChat, setSendingChat] = useState(false);
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeartParticle[]>(
    []
  );
  const [pendingBatchCount, setPendingBatchCount] = useState(0);

  // Artist Go LIVE Studio Creator Modal states (Screen 3 Left)
  const [showStudioModal, setShowStudioModal] = useState(false);
  const [studioProvider, setStudioProvider] =
    useState<LivestreamProviderType>("WEBCAM");
  const [studioTiming, setStudioTiming] = useState<"LIVE" | "SCHEDULED">(
    "LIVE"
  );
  const [studioTitle, setStudioTitle] = useState("");
  const [studioDescription, setStudioDescription] = useState("");
  const [studioInitialPin, setStudioInitialPin] = useState("");
  const [studioCoverUrl, setStudioCoverUrl] = useState(defaultCoverImage);
  const [studioPlaybackUrl, setStudioPlaybackUrl] = useState(
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
  );
  const [studioScheduledAt, setStudioScheduledAt] = useState("");
  const [studioHostArtistId, setStudioHostArtistId] = useState<number | null>(
    members[0]?.userId ?? null
  );
  const [studioAutoSaveVod, setStudioAutoSaveVod] = useState(true);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingVideoFile, setUploadingVideoFile] = useState(false);
  const [creatingStream, setCreatingStream] = useState(false);

  // Broadcaster Webcam / Screen WebRTC + MediaRecorder Auto-VOD states (Screen 3 Right)
  const [isLocalBroadcaster, setIsLocalBroadcaster] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [quickPinDraft, setQuickPinDraft] = useState("");
  const [vodArchiveStep, setVodArchiveStep] = useState<number>(0); // 0=idle, 1=capturing, 2=uploading, 3=done
  const [hasRemoteWebRtcStream, setHasRemoteWebRtcStream] = useState(false);
  const [idbPlaybackUrl, setIdbPlaybackUrl] = useState<string | null>(null);
  const activeRecordingLiveIdRef = useRef<number | null>(null);
  const startingCameraMutexRef = useRef<boolean>(false);
  const activeMimeTypeRef = useRef<string>("video/webm");
  const recordingStartMsRef = useRef<number | null>(null);

  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const videoFileInputRef = useRef<HTMLInputElement | null>(null);
  const videoPlayerRef = useRef<HTMLVideoElement | null>(null);
  const localCamVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteWebRtcVideoRef = useRef<HTMLVideoElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const localMediaStreamRef = useRef<MediaStream | null>(null);
  const rawVideoSourceStreamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const sourceVideoElRef = useRef<HTMLVideoElement | null>(null);
  const compositorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const compositorIntervalRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const micSourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const screenAudioSourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const cameraEnabledRef = useRef<boolean>(true);
  const screenSharingRef = useRef<boolean>(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const clientIdRef = useRef<string>(
    `client-${Math.random().toString(36).substring(2, 10)}`
  );

  // Heart batching queue refs
  const heartQueueRef = useRef<number>(0);
  const heartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isAdmin = useMemo(
    () => currentUser?.role?.toUpperCase() === "ADMIN",
    [currentUser?.role]
  );

  // Check if the logged-in artist actually belongs to THIS community (group)
  const matchedCommunityMember = useMemo(() => {
    if (currentUser?.role?.toUpperCase() !== "ARTIST") return null;
    const uid = currentUser.id;
    const nick = (currentUser.nickname || "").trim().toLowerCase();
    const emailPrefix = (currentUser.email || "").split("@")[0].toLowerCase();
    const slugLower = (artistSlug || fandomName || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "");

    return (
      members.find((m) => {
        if (m.userId != null && uid != null && m.userId === uid) return true;
        const mName = m.name.trim().toLowerCase();
        const mSlug = mName.replace(/[^a-z0-9]+/g, "");
        if (
          emailPrefix &&
          slugLower &&
          emailPrefix === `${slugLower}.${mSlug}`
        ) {
          return true;
        }
        // Only fall back to nickname matching when members have no backend userId yet
        if (m.userId == null && nick && mName === nick) {
          return true;
        }
        return false;
      }) ?? null
    );
  }, [currentUser, members, artistSlug, fandomName]);

  const isCommunityArtist = Boolean(matchedCommunityMember);

  const isArtistOrAdmin = useMemo(
    () => isAdmin || isCommunityArtist,
    [isAdmin, isCommunityArtist]
  );

  const canManageItem = useCallback(
    (item: LivestreamDto): boolean => {
      if (isAdmin) return true;
      if (!isCommunityArtist) return false;
      if (item.artistId == null) return true;
      return (
        item.artistId === matchedCommunityMember?.userId ||
        item.artistId === currentUser?.id
      );
    },
    [isAdmin, isCommunityArtist, matchedCommunityMember?.userId, currentUser?.id]
  );

  // Sync studioHostArtistId to the logged-in artist's own member ID (or first member for Admin)
  useEffect(() => {
    if (matchedCommunityMember?.userId != null) {
      setStudioHostArtistId(matchedCommunityMember.userId);
    } else if (isAdmin && studioHostArtistId == null && members[0]?.userId != null) {
      setStudioHostArtistId(members[0].userId);
    }
  }, [matchedCommunityMember, isAdmin, members, studioHostArtistId]);

  // 1-second clock tick for live elapsed timer and scheduled countdowns
  useEffect(() => {
    const id = setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const loadLivestreams = useCallback(async () => {
    setLoadingLives(true);
    try {
      const page = await livestreamApi.listLivestreams({
        fandomId,
        fandomName,
        includeHidden: isArtistOrAdmin,
        size: 30,
      });
      const items = page.items ?? page.content ?? [];
      setLivestreams(items);
      const liveNow = items.filter(
        (x) =>
          x.status?.toUpperCase() === "LIVE" &&
          (x.visibility || "PUBLIC").toUpperCase() !== "HIDDEN"
      ).length;
      onLiveCountChange?.(liveNow);
    } finally {
      setLoadingLives(false);
    }
  }, [fandomId, fandomName, isArtistOrAdmin, onLiveCountChange]);

  useEffect(() => {
    void loadLivestreams();
  }, [loadLivestreams]);

  // Auto-scroll chat to bottom when new messages arrive
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages.length]);

  const stopLocalMediaAndPeers = useCallback(() => {
    const rec = mediaRecorderRef.current;
    const recLiveId = activeRecordingLiveIdRef.current;
    if (rec) {
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };
      rec.onstop = () => {
        if (recLiveId != null && recordedChunksRef.current.length > 0) {
          const finalBlob = new Blob(recordedChunksRef.current, {
            type: activeMimeTypeRef.current || "video/webm",
          });
          void saveVodBlobToIdb(recLiveId, finalBlob);
        }
      };
      if (rec.state !== "inactive") {
        try {
          rec.stop();
        } catch {
          // ignore
        }
      }
      mediaRecorderRef.current = null;
    }
    if (compositorIntervalRef.current !== null) {
      window.clearInterval(compositorIntervalRef.current);
      compositorIntervalRef.current = null;
    }
    if (sourceVideoElRef.current) {
      try {
        sourceVideoElRef.current.pause();
        sourceVideoElRef.current.srcObject = null;
      } catch {
        // ignore
      }
      sourceVideoElRef.current = null;
    }
    compositorCanvasRef.current = null;
    try {
      screenAudioSourceNodeRef.current?.disconnect();
    } catch {
      // ignore
    }
    screenAudioSourceNodeRef.current = null;
    try {
      micSourceNodeRef.current?.disconnect();
    } catch {
      // ignore
    }
    micSourceNodeRef.current = null;
    audioDestRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (rawVideoSourceStreamRef.current) {
      rawVideoSourceStreamRef.current.getTracks().forEach((t) => t.stop());
      rawVideoSourceStreamRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (localMediaStreamRef.current) {
      localMediaStreamRef.current.getTracks().forEach((t) => t.stop());
      localMediaStreamRef.current = null;
    }
    peerConnectionsRef.current.forEach((pc) => {
      try {
        pc.close();
      } catch {
        // ignore
      }
    });
    peerConnectionsRef.current.clear();
    startingCameraMutexRef.current = false;
    cameraEnabledRef.current = true;
    screenSharingRef.current = false;
    setScreenSharing(false);
    setIsLocalBroadcaster(false);
    setHasRemoteWebRtcStream(false);
  }, []);

  // Attach local MediaStream to preview <video> whenever broadcaster mode turns on
  useEffect(() => {
    if (
      isLocalBroadcaster &&
      localCamVideoRef.current &&
      localMediaStreamRef.current
    ) {
      localCamVideoRef.current.srcObject = localMediaStreamRef.current;
    }
  }, [isLocalBroadcaster, activeLive?.id, screenSharing]);

  const startLocalBroadcasterStream = useCallback(
    async (useScreenShare = false, targetLiveId?: number) => {
      if (startingCameraMutexRef.current) {
        return true;
      }
      startingCameraMutexRef.current = true;

      const isAlreadyCompositing = Boolean(
        localMediaStreamRef.current &&
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive" &&
        sourceVideoElRef.current &&
        compositorIntervalRef.current !== null
      );

      const syncScreenAudio = (screenStream: MediaStream | null) => {
        try {
          screenAudioSourceNodeRef.current?.disconnect();
        } catch {
          // ignore
        }
        screenAudioSourceNodeRef.current = null;

        if (
          screenStream &&
          screenStream.getAudioTracks().length > 0 &&
          audioCtxRef.current &&
          audioDestRef.current
        ) {
          try {
            const screenAudioOnly = new MediaStream(
              screenStream.getAudioTracks()
            );
            const node =
              audioCtxRef.current.createMediaStreamSource(screenAudioOnly);
            node.connect(audioDestRef.current);
            screenAudioSourceNodeRef.current = node;
          } catch {
            // Ignore audio routing error
          }
        }
      };

      const bindVideoSource = (
        nextStream: MediaStream,
        asScreenShare: boolean
      ) => {
        if (rawVideoSourceStreamRef.current) {
          rawVideoSourceStreamRef.current.getTracks().forEach((t) => t.stop());
        }
        rawVideoSourceStreamRef.current = nextStream;

        const sourceVideo = sourceVideoElRef.current;
        if (sourceVideo) {
          sourceVideo.srcObject = nextStream;
          void sourceVideo.play().catch(() => {});
        }

        if (asScreenShare) {
          const vTrack = nextStream.getVideoTracks()[0];
          if (vTrack) {
            vTrack.onended = () => {
              if (
                compositorIntervalRef.current !== null &&
                screenSharingRef.current
              ) {
                void startLocalBroadcasterStream(false);
              }
            };
          }
          syncScreenAudio(nextStream);
        } else {
          syncScreenAudio(null);
        }

        screenSharingRef.current = asScreenShare;
        cameraEnabledRef.current = true;
        setScreenSharing(asScreenShare);
        setCameraEnabled(true);
      };

      try {
        // Case A: Already live & recording -> swap video/screen source seamlessly without breaking MediaRecorder or WebRTC
        if (isAlreadyCompositing) {
          const nextRawStream = useScreenShare
            ? await navigator.mediaDevices.getDisplayMedia({
              video: { frameRate: { ideal: 30 } },
              audio: true,
            })
            : await navigator.mediaDevices.getUserMedia({
              video: { width: { ideal: 1280 }, height: { ideal: 720 } },
              audio: false,
            });

          bindVideoSource(nextRawStream, useScreenShare);
          return true;
        }

        // Case B: Fresh broadcast startup -> create continuous 1280x720 Canvas + AudioContext compositor & single MediaRecorder
        const initialStream = useScreenShare
          ? await navigator.mediaDevices.getDisplayMedia({
            video: { frameRate: { ideal: 30 } },
            audio: true,
          })
          : await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: true,
          });

        let micStream: MediaStream | null = null;
        if (useScreenShare) {
          try {
            micStream = await navigator.mediaDevices.getUserMedia({
              audio: true,
            });
          } catch {
            micStream = null;
          }
        } else if (initialStream.getAudioTracks().length > 0) {
          micStream = new MediaStream(initialStream.getAudioTracks());
        }
        micStreamRef.current = micStream;

        const sourceVideo = document.createElement("video");
        sourceVideo.muted = true;
        sourceVideo.playsInline = true;
        sourceVideo.autoplay = true;
        sourceVideoElRef.current = sourceVideo;

        const canvas = document.createElement("canvas");
        canvas.width = 1280;
        canvas.height = 720;
        compositorCanvasRef.current = canvas;
        const ctx = canvas.getContext("2d");

        const renderFrame = () => {
          if (!ctx) return;
          ctx.fillStyle = "#0b1220";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          const shouldDrawVideo =
            screenSharingRef.current || cameraEnabledRef.current;
          if (
            shouldDrawVideo &&
            sourceVideo.readyState >= 2 &&
            sourceVideo.videoWidth > 0 &&
            sourceVideo.videoHeight > 0
          ) {
            const scale = Math.min(
              canvas.width / sourceVideo.videoWidth,
              canvas.height / sourceVideo.videoHeight
            );
            const drawW = Math.round(sourceVideo.videoWidth * scale);
            const drawH = Math.round(sourceVideo.videoHeight * scale);
            const dx = Math.round((canvas.width - drawW) / 2);
            const dy = Math.round((canvas.height - drawH) / 2);
            ctx.drawImage(sourceVideo, dx, dy, drawW, drawH);
          } else {
            ctx.fillStyle = "#94a3b8";
            ctx.font = "600 28px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(
              "Camera Paused",
              canvas.width / 2,
              canvas.height / 2
            );
          }
        };

        // Route mic + optional screen audio into a continuous Web Audio destination
        let composedAudioTracks: MediaStreamTrack[] = [];
        if (typeof AudioContext !== "undefined") {
          try {
            const audioCtx = new AudioContext();
            if (audioCtx.state === "suspended") {
              void audioCtx.resume().catch(() => {});
            }
            const dest = audioCtx.createMediaStreamDestination();
            audioCtxRef.current = audioCtx;
            audioDestRef.current = dest;

            if (micStream && micStream.getAudioTracks().length > 0) {
              const micNode = audioCtx.createMediaStreamSource(micStream);
              micNode.connect(dest);
              micSourceNodeRef.current = micNode;
            }
            composedAudioTracks = dest.stream.getAudioTracks();
          } catch {
            composedAudioTracks = micStream ? micStream.getAudioTracks() : [];
          }
        } else if (micStream) {
          composedAudioTracks = micStream.getAudioTracks();
        }

        // Bind raw video source (and any initial screen audio track)
        bindVideoSource(initialStream, useScreenShare);
        renderFrame();

        // Use setInterval (~30fps) so screen sharing keeps recording even when broadcaster focuses another window/tab
        compositorIntervalRef.current = window.setInterval(renderFrame, 33);

        const canvasStream = canvas.captureStream(30);
        const compositeStream = new MediaStream([
          ...canvasStream.getVideoTracks(),
          ...composedAudioTracks,
        ]);

        localMediaStreamRef.current = compositeStream;
        if (targetLiveId != null) {
          activeRecordingLiveIdRef.current = targetLiveId;
        }
        setIsLocalBroadcaster(true);
        setMicEnabled(true);

        if (localCamVideoRef.current) {
          localCamVideoRef.current.srcObject = compositeStream;
        }

        const sessionChunks: Blob[] = [];
        recordedChunksRef.current = sessionChunks;

        if (typeof MediaRecorder !== "undefined") {
          const mimeType = MediaRecorder.isTypeSupported(
            "video/webm;codecs=vp8,opus"
          )
            ? "video/webm;codecs=vp8,opus"
            : MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
              ? "video/webm;codecs=vp9,opus"
              : MediaRecorder.isTypeSupported("video/webm")
                ? "video/webm"
                : "";

          activeMimeTypeRef.current = mimeType || "video/webm";
          const recorder = mimeType
            ? new MediaRecorder(compositeStream, { mimeType })
            : new MediaRecorder(compositeStream);

          mediaRecorderRef.current = recorder;
          recorder.ondataavailable = (ev) => {
            if (
              ev.data &&
              ev.data.size > 0 &&
              mediaRecorderRef.current === recorder
            ) {
              sessionChunks.push(ev.data);
            }
          };
          recorder.start(1000);
          recordingStartMsRef.current = Date.now();
        }
        return true;
      } catch {
        if (isAlreadyCompositing) {
          onShowToast(
            useScreenShare
              ? "Screen sharing cancelled — keeping current stream."
              : "Could not switch back to camera — keeping current stream."
          );
          return false;
        }
        onShowToast(
          "Camera/Screen permission was declined — running in Studio Simulation mode."
        );
        setIsLocalBroadcaster(true);
        return false;
      } finally {
        startingCameraMutexRef.current = false;
      }
    },
    [onShowToast]
  );

  // Spawn visual floating heart particles
  const spawnFloatingHearts = useCallback((count = 1) => {
    const burst = Math.min(count, 6);
    const created: FloatingHeartParticle[] = [];
    for (let i = 0; i < burst; i++) {
      created.push({
        id: Date.now() + Math.random(),
        emoji: "",
        offsetX: Math.floor(Math.random() * 64) - 32,
        color: HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
      });
    }
    setFloatingHearts((prev) => [...prev.slice(-18), ...created]);
  }, []);

  // Connect to SSE stream & load messages when activeLive is opened
  useEffect(() => {
    if (!activeLive) {
      stopLocalMediaAndPeers();
      setIdbPlaybackUrl(null);
      return;
    }

    const liveId = activeLive.id;
    activeRecordingLiveIdRef.current = liveId;
    let closed = false;
    let createdObjUrl: string | null = null;

    // 1. Load detail, chat messages, and check IndexedDB for recorded VOD blob
    void (async () => {
      try {
        const [detail, msgs, idbBlob] = await Promise.all([
          livestreamApi.getLivestreamDetail(liveId),
          livestreamApi.getMessages(liveId, 80),
          loadVodBlobFromIdb(liveId),
        ]);
        if (closed) return;

        if (idbBlob && idbBlob.size > 0) {
          createdObjUrl = URL.createObjectURL(idbBlob);
          setIdbPlaybackUrl(createdObjUrl);
        } else {
          setIdbPlaybackUrl(null);
        }

        const effectiveDetail: LivestreamDto = createdObjUrl &&
          detail.status?.toUpperCase() === "ENDED"
          ? { ...detail, playbackUrl: createdObjUrl, provider: "MP4" }
          : detail;

        setActiveLive((prev) =>
          prev && prev.id === liveId ? effectiveDetail : prev
        );
        setChatMessages(msgs);
        const latestPinned =
          [...msgs].reverse().find((m) => m.pinned) ??
          effectiveDetail.pinnedMessage ??
          null;
        setPinnedMessage(latestPinned);

        // Only auto-resume local broadcaster capture for the Artist host / Admin managing this LIVE WEBCAM room
        if (
          canManageItem(effectiveDetail) &&
          effectiveDetail.status?.toUpperCase() === "LIVE" &&
          effectiveDetail.provider?.toUpperCase() === "WEBCAM" &&
          !localMediaStreamRef.current
        ) {
          await startLocalBroadcasterStream(false, liveId);
        }
      } catch {
        // Fallback already handled in livestreamApi
      }
    })();

    // 2. Connect Server-Sent Events (SseEmitter) for real-time Chat, Hearts, Viewers & WebRTC
    let es: EventSource | null = null;
    const notifyLeaveOnce = () => {
      if (clientIdRef.current) {
        const cid = clientIdRef.current;
        clientIdRef.current = "";
        livestreamApi.leaveLivestream(liveId, cid);
      }
    };
    window.addEventListener("pagehide", notifyLeaveOnce);
    window.addEventListener("beforeunload", notifyLeaveOnce);

    void (async () => {
      try {
        const sseTicket = getStoredTokens()?.accessToken
          ? await livestreamApi.createSseTicket(liveId)
          : null;
        if (closed) return;

        const sseUrl = livestreamApi.getEventStreamUrl(liveId, sseTicket);
        es = new EventSource(sseUrl);

        es.addEventListener("CONNECTED", (ev) => {
          try {
            const conn = JSON.parse((ev as MessageEvent).data) as {
              clientId?: string;
              activeViewers?: number;
              peakViewers?: number;
              totalViews?: number;
            };
            if (conn.clientId) {
              clientIdRef.current = conn.clientId;
            }
            if (typeof conn.activeViewers === "number") {
              setActiveLive((prev) =>
                prev && prev.id === liveId
                  ? {
                      ...prev,
                      activeViewers: conn.activeViewers!,
                      peakViewers: conn.peakViewers ?? prev.peakViewers,
                      totalViews: conn.totalViews ?? prev.totalViews,
                    }
                  : prev
              );
              setLivestreams((prev) =>
                prev.map((item) =>
                  item.id === liveId
                    ? {
                        ...item,
                        activeViewers: conn.activeViewers!,
                        peakViewers: conn.peakViewers ?? item.peakViewers,
                        totalViews: conn.totalViews ?? item.totalViews,
                      }
                    : item
                )
              );
            }
          } catch {
            // ignore
          }
          if (
            activeLive.provider?.toUpperCase() === "WEBCAM" &&
            getStoredTokens()?.accessToken &&
            !localMediaStreamRef.current &&
            !closed
          ) {
            void livestreamApi.relaySignal(liveId, {
              type: "VIEWER_JOIN",
              senderId: clientIdRef.current,
            });
          }
        });

        es.addEventListener("CHAT_MESSAGE", (ev) => {
          try {
            const msg = JSON.parse(
              (ev as MessageEvent).data
            ) as LivestreamMessageDto;
            setChatMessages((prev) => {
              if (prev.some((x) => x.id === msg.id)) return prev;
              return [...prev, msg];
            });
            if (msg.pinned) {
              setPinnedMessage(msg);
            }
          } catch {
            // ignore
          }
        });

        es.addEventListener("MESSAGE_PINNED", (ev) => {
          try {
            const msg = JSON.parse(
              (ev as MessageEvent).data
            ) as LivestreamMessageDto;
            setPinnedMessage(msg);
          } catch {
            // ignore
          }
        });

        es.addEventListener("MESSAGE_DELETED", (ev) => {
          try {
            const data = JSON.parse((ev as MessageEvent).data) as {
              messageId: number;
            };
            setChatMessages((prev) =>
              prev.filter((m) => m.id !== data.messageId)
            );
          } catch {
            // ignore
          }
        });

        es.addEventListener("HEART_BURST", (ev) => {
          try {
            const data = JSON.parse((ev as MessageEvent).data) as {
              addedHearts: number;
              totalHearts: number;
              activeViewers?: number;
            };
            spawnFloatingHearts(Math.min(4, data.addedHearts || 1));
            setActiveLive((prev) =>
              prev && prev.id === liveId
                ? {
                  ...prev,
                  totalHearts: Math.max(prev.totalHearts, data.totalHearts),
                }
                : prev
            );
            setLivestreams((prev) =>
              prev.map((item) =>
                item.id === liveId
                  ? {
                    ...item,
                    totalHearts: Math.max(item.totalHearts, data.totalHearts),
                  }
                  : item
              )
            );
          } catch {
            // ignore
          }
        });

        es.addEventListener("VIEWER_COUNT", (ev) => {
          try {
            const data = JSON.parse((ev as MessageEvent).data) as {
              activeViewers: number;
              peakViewers?: number;
              totalViews?: number;
            };
            setActiveLive((prev) =>
              prev && prev.id === liveId
                ? {
                    ...prev,
                    activeViewers: data.activeViewers,
                    peakViewers: data.peakViewers ?? prev.peakViewers,
                    totalViews: data.totalViews ?? prev.totalViews,
                  }
                : prev
            );
            setLivestreams((prev) =>
              prev.map((item) =>
                item.id === liveId
                  ? {
                      ...item,
                      activeViewers: data.activeViewers,
                      peakViewers: data.peakViewers ?? item.peakViewers,
                      totalViews: data.totalViews ?? item.totalViews,
                    }
                  : item
              )
            );
          } catch {
            // ignore
          }
        });

        es.addEventListener("STATUS_CHANGED", (ev) => {
          try {
            const updated = JSON.parse(
              (ev as MessageEvent).data
            ) as LivestreamDto;
            setActiveLive((prev) =>
              prev && prev.id === liveId ? updated : prev
            );
            setLivestreams((prev) =>
              prev.map((item) => (item.id === liveId ? updated : item))
            );
          } catch {
            // ignore
          }
        });

        es.addEventListener("BROADCAST_UPDATED", (ev) => {
          try {
            const updated = JSON.parse(
              (ev as MessageEvent).data
            ) as LivestreamDto;
            setActiveLive((prev) =>
              prev && prev.id === liveId ? updated : prev
            );
            setLivestreams((prev) => {
              const exists = prev.some((item) => item.id === liveId);
              if (!isArtistOrAdmin && updated.visibility?.toUpperCase() === "HIDDEN") {
                return prev.filter((item) => item.id !== liveId);
              }
              if (!exists) return [updated, ...prev];
              return prev.map((item) => (item.id === liveId ? updated : item));
            });
          } catch {
            // ignore
          }
        });

        es.addEventListener("MESSAGE_UNPINNED", () => {
          setPinnedMessage(null);
          setChatMessages((prev) => prev.map((m) => ({ ...m, pinned: false })));
        });

        es.addEventListener("BROADCAST_DELETED", () => {
          setLivestreams((prev) => prev.filter((item) => item.id !== liveId));
          setActiveLive((prev) => (prev && prev.id === liveId ? null : prev));
          onShowToast("This livestream broadcast was removed.");
        });

        // WebRTC P2P Signaling for real Webcam/Screen streaming across browser tabs
        es.addEventListener("WEBRTC_SIGNAL", async (ev) => {
          try {
            const sig = JSON.parse((ev as MessageEvent).data) as {
              type: string;
              senderId: string;
              targetId?: string;
              payload?: Record<string, unknown>;
            };
            if (sig.senderId === clientIdRef.current) return;

            // Broadcaster receives VIEWER_JOIN -> creates RTCPeerConnection & sends OFFER
            if (
              sig.type === "VIEWER_JOIN" &&
              localMediaStreamRef.current &&
              typeof RTCPeerConnection !== "undefined"
            ) {
              const viewerId = sig.senderId;
              const pc = new RTCPeerConnection({
                iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
              });
              peerConnectionsRef.current.set(viewerId, pc);

              localMediaStreamRef.current.getTracks().forEach((track) => {
                if (localMediaStreamRef.current) {
                  pc.addTrack(track, localMediaStreamRef.current);
                }
              });

              pc.onicecandidate = (iceEv) => {
                if (iceEv.candidate && getStoredTokens()?.accessToken) {
                  void livestreamApi.relaySignal(liveId, {
                    type: "ICE_CANDIDATE",
                    senderId: clientIdRef.current,
                    targetId: viewerId,
                    payload: { candidate: iceEv.candidate.toJSON() },
                  });
                }
              };

              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              if (getStoredTokens()?.accessToken) {
                await livestreamApi.relaySignal(liveId, {
                  type: "OFFER",
                  senderId: clientIdRef.current,
                  targetId: viewerId,
                  payload: { sdp: offer },
                });
              }
            } else if (
              sig.type === "OFFER" &&
              !localMediaStreamRef.current &&
              typeof RTCPeerConnection !== "undefined"
            ) {
              // Viewer receives OFFER from broadcaster -> creates ANSWER
              const broadcasterId = sig.senderId;
              const pc = new RTCPeerConnection({
                iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
              });
              peerConnectionsRef.current.set(broadcasterId, pc);

              pc.ontrack = (trackEv) => {
                const [remoteStream] = trackEv.streams;
                if (remoteStream && remoteWebRtcVideoRef.current) {
                  remoteWebRtcVideoRef.current.srcObject = remoteStream;
                  setHasRemoteWebRtcStream(true);
                }
              };

              pc.onicecandidate = (iceEv) => {
                if (iceEv.candidate && getStoredTokens()?.accessToken) {
                  void livestreamApi.relaySignal(liveId, {
                    type: "ICE_CANDIDATE",
                    senderId: clientIdRef.current,
                    targetId: broadcasterId,
                    payload: { candidate: iceEv.candidate.toJSON() },
                  });
                }
              };

              const sdpOffer = sig.payload?.sdp as RTCSessionDescriptionInit;
              if (sdpOffer) {
                await pc.setRemoteDescription(new RTCSessionDescription(sdpOffer));
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                if (getStoredTokens()?.accessToken) {
                  await livestreamApi.relaySignal(liveId, {
                    type: "ANSWER",
                    senderId: clientIdRef.current,
                    targetId: broadcasterId,
                    payload: { sdp: answer },
                  });
                }
              }
            } else if (sig.type === "ANSWER") {
              const pc = peerConnectionsRef.current.get(sig.senderId);
              const sdpAnswer = sig.payload?.sdp as RTCSessionDescriptionInit;
              if (pc && sdpAnswer) {
                await pc.setRemoteDescription(
                  new RTCSessionDescription(sdpAnswer)
                );
              }
            } else if (sig.type === "ICE_CANDIDATE") {
              const pc = peerConnectionsRef.current.get(sig.senderId);
              const cand = sig.payload?.candidate as RTCIceCandidateInit;
              if (pc && cand) {
                await pc.addIceCandidate(new RTCIceCandidate(cand));
              }
            }
          } catch {
            // ignore WebRTC handshake errors
          }
        });
      } catch {
        // SSE fallback
      }
    })();

    return () => {
      closed = true;
      window.removeEventListener("pagehide", notifyLeaveOnce);
      window.removeEventListener("beforeunload", notifyLeaveOnce);
      notifyLeaveOnce();
      if (es) {
        es.close();
      }
    };
  }, [activeLive?.id, spawnFloatingHearts, stopLocalMediaAndPeers]);

  // Synchronize HTML5 video playback offset when joining a LIVE stream (Mode 2)
  const handleVideoLoadedMetadata = () => {
    const vid = videoPlayerRef.current;
    if (!vid || !activeLive) return;
    if (
      activeLive.status?.toUpperCase() === "LIVE" &&
      activeLive.serverElapsedSeconds > 0 &&
      Number.isFinite(vid.duration) &&
      vid.duration > 0
    ) {
      const targetSec = activeLive.serverElapsedSeconds % vid.duration;
      if (Math.abs(vid.currentTime - targetSec) > 3) {
        vid.currentTime = targetSec;
      }
    }
  };

  // Optimistic Heart Tap + 600ms Debounced Batching
  const handleTapHeart = (addCount = 1) => {
    if (!activeLive) return;
    const liveId = activeLive.id;

    spawnFloatingHearts(addCount);
    heartQueueRef.current += addCount;
    setPendingBatchCount(heartQueueRef.current);

    // Optimistically update UI immediately (0ms latency)
    setActiveLive((prev) =>
      prev && prev.id === liveId
        ? { ...prev, totalHearts: (prev.totalHearts || 0) + addCount }
        : prev
    );
    setLivestreams((prev) =>
      prev.map((item) =>
        item.id === liveId
          ? { ...item, totalHearts: (item.totalHearts || 0) + addCount }
          : item
      )
    );

    if (heartTimerRef.current) {
      clearTimeout(heartTimerRef.current);
    }

    heartTimerRef.current = setTimeout(async () => {
      const batchToSend = heartQueueRef.current;
      heartQueueRef.current = 0;
      setPendingBatchCount(0);
      if (batchToSend <= 0) return;

      try {
        const res = await livestreamApi.sendHearts(liveId, batchToSend);
        setActiveLive((prev) =>
          prev && prev.id === liveId
            ? {
              ...prev,
              totalHearts: Math.max(prev.totalHearts, res.totalHearts),
            }
            : prev
        );
      } catch {
        // Optimistic value already applied
      }
    }, 600);
  };

  const handleSendChatMessage = async (
    customText?: string,
    forcePin = false
  ) => {
    if (!activeLive) return;
    const text = (customText ?? chatDraft).trim();
    if (!text) return;

    if (!currentUser) {
      onOpenLoginModal();
      return;
    }

    if (!customText) {
      setChatDraft("");
    }
    setSendingChat(true);
    try {
      const created = await livestreamApi.sendMessage(activeLive.id, {
        content: text,
        pin: forcePin || currentUser.role?.toUpperCase() === "ARTIST",
      });
      setChatMessages((prev) => {
        if (prev.some((m) => m.id === created.id)) return prev;
        return [...prev, created];
      });
      if (created.pinned || forcePin) {
        setPinnedMessage(created);
      }
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not send live chat message"
      );
    } finally {
      setSendingChat(false);
    }
  };

  const handleDeleteChatMessage = async (messageId: number) => {
    if (!activeLive) return;
    try {
      await livestreamApi.deleteMessage(activeLive.id, messageId);
      setChatMessages((prev) => prev.filter((m) => m.id !== messageId));
      if (pinnedMessage?.id === messageId) {
        setPinnedMessage(null);
      }
    } catch {
      // ignore
    }
  };

  // Toggle Camera / Mic in Broadcaster Cockpit
  const handleToggleCameraTrack = () => {
    const next = !cameraEnabled;
    cameraEnabledRef.current = next;
    setCameraEnabled(next);
    if (!screenSharingRef.current && rawVideoSourceStreamRef.current) {
      rawVideoSourceStreamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = next;
      });
    }
  };

  const handleToggleMicTrack = () => {
    const next = !micEnabled;
    setMicEnabled(next);
    const micTracks = micStreamRef.current?.getAudioTracks() ?? [];
    micTracks.forEach((t) => {
      t.enabled = next;
    });
    const compositeAudioTracks =
      localMediaStreamRef.current?.getAudioTracks() ?? [];
    compositeAudioTracks.forEach((t) => {
      t.enabled = next;
    });
  };

  // Start a scheduled broadcast -> LIVE
  const handleStartScheduledBroadcast = async (live: LivestreamDto) => {
    if (!currentUser) {
      onOpenLoginModal();
      return;
    }
    try {
      const updated = await livestreamApi.updateStatus(live.id, {
        status: "LIVE",
      });
      setLivestreams((prev) =>
        prev.map((x) => (x.id === updated.id ? updated : x))
      );
      // Setting activeLive triggers the useEffect which starts the webcam stream once
      setActiveLive(updated);
      onShowToast(`"${updated.title}" is now LIVE ON AIR!`);
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not start broadcast"
      );
    }
  };

  // End LIVE broadcast -> Auto-save MediaRecorder blob to Supabase Storage -> Switch to ENDED (LIVE REPLAY)
  const handleEndBroadcastAndSaveVod = async (live: LivestreamDto) => {
    if (!currentUser) {
      onOpenLoginModal();
      return;
    }

    setVodArchiveStep(1);
    const recordingEndMs = Date.now();
    let uploadedVodUrl: string | undefined = live.playbackUrl ?? undefined;

    try {
      // If MediaRecorder was recording a Webcam/Screen stream, package & upload it
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        const rec = mediaRecorderRef.current;
        await new Promise<void>((resolve) => {
          rec.onstop = () => resolve();
          try {
            rec.requestData();
          } catch {
            // ignore
          }
          rec.stop();
        });
        mediaRecorderRef.current = null;
      }

      setVodArchiveStep(2);
      let recordedBlob: Blob | null = null;
      if (recordedChunksRef.current.length > 0) {
        recordedBlob = new Blob(recordedChunksRef.current, {
          type: activeMimeTypeRef.current || "video/webm",
        });
        await saveVodBlobToIdb(live.id, recordedBlob);
      } else {
        // Recover from IndexedDB if user closed the modal before clicking End Stream
        recordedBlob = await loadVodBlobFromIdb(live.id);
      }

      if (recordedBlob && recordedBlob.size > 0) {
        const localObjUrl = URL.createObjectURL(recordedBlob);
        setIdbPlaybackUrl(localObjUrl);
        const file = new File(
          [recordedBlob],
          `weverse-live-replay-${live.id}-${Date.now()}.webm`,
          { type: "video/webm" }
        );
        try {
          // Use "posts" folder for maximum compatibility with running backend instances
          const uploaded = await postApi.uploadMedia(file, "posts");
          if (uploaded?.mediaUrl) {
            uploadedVodUrl = uploaded.mediaUrl;
          } else {
            uploadedVodUrl = localObjUrl;
          }
        } catch {
          uploadedVodUrl = localObjUrl;
        }
      } else if (!uploadedVodUrl) {
        uploadedVodUrl =
          "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4";
      }

      const exactStartMs =
        recordingStartMsRef.current ??
        (live.startedAt
          ? new Date(live.startedAt).getTime()
          : recordingEndMs - 60 * 1000);
      const elapsedSec = Math.max(
        1,
        Math.round((recordingEndMs - exactStartMs) / 1000)
      );
      recordingStartMsRef.current = null;

      const updated = await livestreamApi.updateStatus(live.id, {
        status: "ENDED",
        playbackUrl: uploadedVodUrl,
        durationSeconds: elapsedSec,
      });

      setVodArchiveStep(3);
      stopLocalMediaAndPeers();
      setLivestreams((prev) =>
        prev.map((x) => (x.id === updated.id ? updated : x))
      );
      setActiveLive((prev) => (prev && prev.id === updated.id ? updated : prev));
      onShowToast(
        "Broadcast ended and saved to LIVE REPLAYS (VOD)!"
      );
      setTimeout(() => setVodArchiveStep(0), 2500);
    } catch (err) {
      setVodArchiveStep(0);
      onShowToast(
        err instanceof Error ? err.message : "Could not end broadcast"
      );
    }
  };

  // Upload Cover Thumbnail in Artist Studio Modal
  const handleStudioCoverUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const uploaded = await postApi.uploadMedia(file, "livestreams");
      setStudioCoverUrl(uploaded.mediaUrl);
      onShowToast("Cover thumbnail uploaded!");
    } catch {
      const localObjUrl = URL.createObjectURL(file);
      setStudioCoverUrl(localObjUrl);
      onShowToast("Cover thumbnail ready!");
    } finally {
      setUploadingCover(false);
    }
  };

  // Upload MP4 Video File in Artist Studio Modal
  const handleStudioVideoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideoFile(true);
    try {
      const uploaded = await postApi.uploadMedia(file, "livestreams");
      setStudioPlaybackUrl(uploaded.mediaUrl);
      onShowToast("Video stream file uploaded!");
    } catch {
      const localObjUrl = URL.createObjectURL(file);
      setStudioPlaybackUrl(localObjUrl);
      onShowToast("Local video stream file attached!");
    } finally {
      setUploadingVideoFile(false);
    }
  };

  // Create / Launch new LIVE or SCHEDULED broadcast from Artist Studio Modal
  const handleCreateStudioBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenLoginModal();
      return;
    }
    const trimmedTitle = studioTitle.trim();
    if (!trimmedTitle) {
      onShowToast("Please enter a broadcast title.");
      return;
    }

    if (!isArtistOrAdmin) {
      onShowToast(
        `Only official ${fandomName} artists or administrators can start a livestream in this community.`
      );
      return;
    }

    const selectedHost =
      matchedCommunityMember ??
      members.find((m) => m.userId === studioHostArtistId) ??
      members[0];

    setCreatingStream(true);
    try {
      const created = await livestreamApi.createLivestream({
        fandomId,
        fandomName,
        artistId: selectedHost?.userId ?? currentUser.id ?? 2,
        artistStageName: selectedHost?.name ?? currentUser.nickname ?? fandomName,
        artistAvatar: selectedHost?.avatar ?? defaultCoverImage,
        title: trimmedTitle,
        description: studioDescription.trim() || undefined,
        coverImageUrl: studioCoverUrl || defaultCoverImage,
        provider: studioProvider,
        playbackUrl:
          studioProvider === "WEBCAM"
            ? undefined
            : studioPlaybackUrl.trim() || undefined,
        status: studioTiming,
        scheduledAt:
          studioTiming === "SCHEDULED" && studioScheduledAt
            ? new Date(studioScheduledAt).toISOString()
            : undefined,
        initialPinnedMessage: studioInitialPin.trim() || undefined,
      });

      setLivestreams((prev) => [
        created,
        ...prev.filter((x) => x.id !== created.id),
      ]);
      setShowStudioModal(false);
      setStudioTitle("");
      setStudioDescription("");
      setStudioInitialPin("");

      if (created.status.toUpperCase() === "LIVE") {
        // Setting activeLive triggers the useEffect which automatically starts the webcam stream once
        setActiveLive(created);
        onShowToast("Your IllitOne LIVE broadcast is now ON AIR!");
      } else {
        onShowToast("Upcoming LIVE broadcast scheduled!");
      }
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not create livestream"
      );
    } finally {
      setCreatingStream(false);
    }
  };

  const openEditBroadcastModal = (live: LivestreamDto) => {
    setEditingLive(live);
    setEditTitle(live.title || "");
    setEditDescription(live.description || "");
    setEditCoverUrl(live.coverImageUrl || defaultCoverImage);
    setEditPlaybackUrl(live.playbackUrl || "");
    const upperProv = (live.provider || "MP4").toUpperCase();
    setEditProvider(
      upperProv === "YOUTUBE" || upperProv === "HLS" || upperProv === "WEBCAM"
        ? (upperProv as LivestreamProviderType)
        : "MP4"
    );
    setEditScheduledAt(formatDateTimeInput(live.scheduledAt));
    setEditVisibility(
      (live.visibility || "PUBLIC").toUpperCase() === "HIDDEN"
        ? "HIDDEN"
        : "PUBLIC"
    );
    setEditChatEnabled(live.chatEnabled !== false);
    setEditIsFeatured(Boolean(live.isFeatured));
  };

  const handleEditCoverUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingEditCover(true);
    try {
      const uploaded = await postApi.uploadMedia(file, "livestreams");
      setEditCoverUrl(uploaded.mediaUrl);
      onShowToast("Cover image uploaded.");
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not upload cover image"
      );
    } finally {
      setUploadingEditCover(false);
    }
  };

  const handleEditVodUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingEditVod(true);
    try {
      const uploaded = await postApi.uploadMedia(file, "livestreams");
      setEditPlaybackUrl(uploaded.mediaUrl);
      setEditProvider("MP4");
      onShowToast("Replay VOD video uploaded.");
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not upload replay video"
      );
    } finally {
      setUploadingEditVod(false);
    }
  };

  const handleSaveEditBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLive) return;
    if (!editTitle.trim()) {
      onShowToast("Please enter a broadcast title.");
      return;
    }
    setSavingEdit(true);
    try {
      const updated = await livestreamApi.updateLivestream(editingLive.id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        coverImageUrl: editCoverUrl.trim() || undefined,
        playbackUrl: editPlaybackUrl.trim() || undefined,
        provider: editProvider,
        scheduledAt: editScheduledAt
          ? new Date(editScheduledAt).toISOString()
          : null,
        visibility: editVisibility,
        chatEnabled: editChatEnabled,
        isFeatured: editIsFeatured,
      });
      await loadLivestreams();
      setActiveLive((prev) =>
        prev && prev.id === updated.id ? updated : prev
      );
      setEditingLive(null);
      onShowToast("Broadcast updated.");
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not update broadcast"
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleQuickToggleVisibility = async (live: LivestreamDto) => {
    const currentVis = (live.visibility || "PUBLIC").toUpperCase();
    const nextVis = currentVis === "HIDDEN" ? "PUBLIC" : "HIDDEN";
    try {
      const updated = await livestreamApi.updateLivestream(live.id, {
        visibility: nextVis,
      });
      await loadLivestreams();
      setActiveLive((prev) =>
        prev && prev.id === updated.id ? updated : prev
      );
      onShowToast(
        nextVis === "HIDDEN"
          ? "Broadcast hidden from public fan feed."
          : "Broadcast published to fan feed."
      );
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not update visibility"
      );
    }
  };

  const handleQuickToggleChat = async (live: LivestreamDto) => {
    const nextChat = live.chatEnabled === false;
    try {
      const updated = await livestreamApi.updateLivestream(live.id, {
        chatEnabled: nextChat,
      });
      setLivestreams((prev) =>
        prev.map((x) => (x.id === updated.id ? updated : x))
      );
      setActiveLive((prev) =>
        prev && prev.id === updated.id ? updated : prev
      );
      onShowToast(
        nextChat
          ? "Live chat unlocked."
          : "Live chat locked for fans."
      );
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not toggle live chat"
      );
    }
  };

  const handleUnpinPinnedMessage = async (liveId: number) => {
    try {
      await livestreamApi.unpinMessage(liveId);
      setPinnedMessage(null);
      setChatMessages((prev) => prev.map((m) => ({ ...m, pinned: false })));
      setLivestreams((prev) =>
        prev.map((x) =>
          x.id === liveId ? { ...x, pinnedMessage: null } : x
        )
      );
      setActiveLive((prev) =>
        prev && prev.id === liveId ? { ...prev, pinnedMessage: null } : prev
      );
      onShowToast("Pinned message removed.");
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not unpin message"
      );
    }
  };

  const handleDownloadVod = async (live: LivestreamDto) => {
    const ok = await downloadVodRecording(live);
    if (ok) {
      onShowToast("VOD download started.");
    } else {
      onShowToast("No downloadable VOD file is attached to this broadcast.");
    }
  };

  const handleConfirmDeleteBroadcast = async () => {
    if (!confirmDeleteLive) return;
    setDeletingLive(true);
    try {
      if (activeLive?.id === confirmDeleteLive.id) {
        stopLocalMediaAndPeers();
      }
      await livestreamApi.deleteLivestream(confirmDeleteLive.id, isAdmin);
      setLivestreams((prev) =>
        prev.filter((x) => x.id !== confirmDeleteLive.id)
      );
      setActiveLive((prev) =>
        prev && prev.id === confirmDeleteLive.id ? null : prev
      );
      const deletedTitle = confirmDeleteLive.title;
      setConfirmDeleteLive(null);
      await loadLivestreams();
      onShowToast(`Deleted broadcast "${deletedTitle}".`);
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not delete broadcast"
      );
    } finally {
      setDeletingLive(false);
    }
  };

  const publicLivestreams = useMemo(
    () =>
      livestreams.filter(
        (x) => (x.visibility || "PUBLIC").toUpperCase() !== "HIDDEN"
      ),
    [livestreams]
  );

  const hiddenStreams = useMemo(
    () =>
      livestreams.filter(
        (x) => (x.visibility || "PUBLIC").toUpperCase() === "HIDDEN"
      ),
    [livestreams]
  );

  const onAirStreams = useMemo(
    () =>
      publicLivestreams.filter((x) => x.status?.toUpperCase() === "LIVE"),
    [publicLivestreams]
  );
  const scheduledStreams = useMemo(
    () =>
      publicLivestreams.filter((x) => x.status?.toUpperCase() === "SCHEDULED"),
    [publicLivestreams]
  );
  const replayStreams = useMemo(
    () =>
      publicLivestreams.filter((x) => x.status?.toUpperCase() === "ENDED"),
    [publicLivestreams]
  );

  const featuredReplay = useMemo(
    () => replayStreams.find((x) => Boolean(x.isFeatured)) ?? null,
    [replayStreams]
  );

  const spotlightLive = onAirStreams[0] ?? featuredReplay ?? null;
  const spotlightIsReplay = Boolean(
    spotlightLive && spotlightLive.status?.toUpperCase() !== "LIVE"
  );

  const displayedGridItems = useMemo(() => {
    if (statusFilter === "LIVE") return onAirStreams;
    if (statusFilter === "SCHEDULED") return scheduledStreams;
    if (statusFilter === "ENDED") return replayStreams;
    if (statusFilter === "HIDDEN") return hiddenStreams;
    return isArtistOrAdmin ? livestreams : publicLivestreams;
  }, [
    statusFilter,
    onAirStreams,
    scheduledStreams,
    replayStreams,
    hiddenStreams,
    isArtistOrAdmin,
    livestreams,
    publicLivestreams,
  ]);

  const computeLiveClock = (live: LivestreamDto): string => {
    if (live.status?.toUpperCase() !== "LIVE") {
      return live.durationLabel || "24:18";
    }
    if (live.startedAt) {
      const startMs = new Date(live.startedAt).getTime();
      if (!Number.isNaN(startMs) && nowTick > startMs) {
        return formatClockFromSeconds((nowTick - startMs) / 1000);
      }
    }
    return formatClockFromSeconds(live.serverElapsedSeconds || 2538);
  };

  return (
    <div className="space-y-[24px]">
      {/* ==================== SCREEN 1.4: ON AIR HERO SPOTLIGHT BANNER ==================== */}
      {spotlightLive && (
        <section
          aria-label="ON AIR Live Spotlight"
          className="overflow-hidden rounded-[24px] border-2 border-[#00cbd5]/50 bg-[#121c2e] p-[24px] text-white shadow-[0_18px_48px_rgba(9,13,22,0.28)]"
        >
          <div className="grid grid-cols-[1.25fr_1fr] items-stretch gap-[26px] max-[960px]:grid-cols-1">
            {/* Left 16:9 Live Stream Preview Window */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => setActiveLive(spotlightLive)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveLive(spotlightLive);
                }
              }}
              className="group relative flex aspect-video min-h-[280px] cursor-pointer flex-col justify-between overflow-hidden rounded-[18px] border-2 border-[#fe5b58]/75 bg-[#090d16] p-[18px]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={spotlightLive.coverImageUrl || defaultCoverImage}
                alt={spotlightLive.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090d16]/90 via-[#090d16]/25 to-[#090d16]/70" />

              {/* Top Overlay Badges */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-[8px]">
                <div className="flex flex-wrap items-center gap-[8px]">
                  <span
                    className={`inline-flex items-center gap-[6px] rounded-[8px] px-[12px] py-[5px] text-[11px] font-extrabold tracking-wide text-white shadow-sm ${spotlightIsReplay ? "bg-[#008b94]" : "bg-[#fe5b58]"
                      }`}
                  >
                    {!spotlightIsReplay && (
                      <span className="h-[7px] w-[7px] animate-ping rounded-full bg-white" />
                    )}
                    <span>
                      {spotlightIsReplay
                        ? "FEATURED REPLAY · VOD"
                        : "LIVE ON AIR"}
                    </span>
                  </span>
                  <span className="rounded-[8px] bg-[#1e293b]/90 px-[10px] py-[5px] text-[11px] font-bold text-[#00cbd5] backdrop-blur-sm">
                    {spotlightLive.provider?.toUpperCase() === "WEBCAM"
                      ? "WEBCAM / STUDIO HD"
                      : `${spotlightLive.provider} STREAM HD`}
                  </span>
                  <span className="rounded-[8px] bg-[#1e293b]/90 px-[10px] py-[5px] font-mono text-[11px] font-bold text-white">
                    {computeLiveClock(spotlightLive)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-[8px]">
                  <span className="rounded-full bg-[#1e293b]/90 px-[12px] py-[5px] text-[11px] font-bold text-white">
                    {spotlightLive.status?.toUpperCase() === "LIVE"
                      ? `${formatCompactCount(spotlightLive.activeViewers)} watching · ${formatCompactCount(
                          spotlightLive.totalViews ?? spotlightLive.peakViewers
                        )} views`
                      : `${formatCompactCount(
                          spotlightLive.totalViews ?? spotlightLive.peakViewers
                        )} views`}
                  </span>
                  <span className="inline-flex items-center gap-[5px] rounded-full bg-[#fe5b58] px-[12px] py-[5px] text-[11px] font-extrabold text-white">
                    <HeartIcon filled className="h-[12px] w-[12px]" />
                    <span>{spotlightLive.totalHearts.toLocaleString()}</span>
                  </span>
                </div>
              </div>

              {/* Center Play CTA */}
              <div className="relative z-10 my-auto flex justify-center">
                <span className="inline-flex items-center gap-[8px] rounded-full bg-[#00cbd5] px-[22px] py-[12px] text-[13px] font-extrabold text-[#090d16] shadow-[0_8px_24px_rgba(0,203,213,0.4)] transition-transform group-hover:scale-105">
                  <PlayTriangleIcon className="h-[16px] w-[16px]" />
                  <span>Enter Real-Time Theater Room</span>
                </span>
              </div>

              {/* Bottom Overlay Bar */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-[8px]">
                <span className="text-[12px] font-semibold text-[#a6b0c3]">
                  Audio: Stereo 48kHz · Synchronized Real-Time Stream
                </span>
              </div>
            </div>

            {/* Right Column: Live Details, Pinned Artist Message & Action Buttons */}
            <div className="flex flex-col justify-between gap-[14px]">
              <div className="space-y-[12px]">
                <div className="flex flex-wrap items-center gap-[8px]">
                  <span className="inline-flex items-center gap-[5px] rounded-[8px] bg-[#00cbd5] px-[12px] py-[4px] text-[12px] font-extrabold text-[#090d16]">
                    <span>{spotlightLive.artistStageName}</span>
                    <VerifiedBadgeIcon className="h-[13px] w-[13px]" />
                  </span>
                  <span className="rounded-[8px] bg-[#1e2b45] px-[10px] py-[4px] text-[11px] font-bold text-[#00cbd5]">
                    OFFICIAL ARTIST ·{" "}
                    {spotlightLive.companyName || `${fandomName} OFFICIAL`}
                  </span>
                </div>

                <h2 className="m-0 text-[24px] font-extrabold leading-[31px] text-white">
                  {spotlightLive.title}
                </h2>

                {spotlightLive.description && (
                  <p className="m-0 text-[14px] leading-[21px] text-[#cbd5e1]">
                    {spotlightLive.description}
                  </p>
                )}

                {/* Pinned Artist Live Chat Preview Box (only shown when an actual pinned message exists) */}
                {spotlightLive.pinnedMessage && (
                  <div className="rounded-[14px] border border-[#00cbd5]/50 bg-[#1a2742] p-[14px]">
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#00cbd5]">
                      PINNED ARTIST MESSAGE
                    </span>
                    <p className="mb-0 mt-[5px] text-[13px] font-semibold leading-[19px] text-white">
                      <strong className="text-[#00cbd5]">
                        {spotlightLive.pinnedMessage.authorName}:{" "}
                      </strong>
                      {spotlightLive.pinnedMessage.content}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-[10px] pt-[6px]">
                <button
                  type="button"
                  onClick={() => setActiveLive(spotlightLive)}
                  className="rounded-full bg-[#00cbd5] px-[22px] py-[12px] text-[14px] font-extrabold text-[#090d16] transition-transform hover:bg-[#00b8c1] active:scale-95"
                >
                  {spotlightIsReplay
                    ? "Watch Featured Replay"
                    : "Join Live Broadcast"}
                </button>

                {!spotlightIsReplay && canManageItem(spotlightLive) && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleEndBroadcastAndSaveVod(spotlightLive)
                    }
                    className="rounded-full border border-[#fe5b58] bg-[#2a1820] px-[18px] py-[12px] text-[13px] font-bold text-[#fe5b58] hover:bg-[#fe5b58] hover:text-white"
                  >
                    End Stream &amp; Save VOD
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ==================== SCREEN 1.5: FILTER BAR & ARTIST STUDIO BUTTON ==================== */}
      <div className="wev-community-card flex flex-wrap items-center justify-between gap-[14px] p-[18px]">
        <div className="flex flex-wrap items-center gap-[8px]">
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`rounded-full px-[16px] py-[8px] text-[13px] font-extrabold transition-colors ${statusFilter === "ALL"
              ? "bg-[#111111] text-white"
              : "bg-[#f2f4f8] text-[#334155] hover:bg-[#e4e7ee]"
              }`}
          >
            All Broadcasts ({livestreams.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("LIVE")}
            className={`inline-flex items-center gap-[6px] rounded-full px-[16px] py-[8px] text-[13px] font-extrabold transition-colors ${statusFilter === "LIVE"
              ? "bg-[#fe5b58] text-white"
              : "bg-[#fff0f0] text-[#fe5b58] hover:bg-[#ffe0e0]"
              }`}
          >
            <span className="h-[7px] w-[7px] rounded-full bg-current" />
            <span>LIVE Now ({onAirStreams.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("SCHEDULED")}
            className={`rounded-full px-[16px] py-[8px] text-[13px] font-bold transition-colors ${statusFilter === "SCHEDULED"
              ? "bg-[#7c3aed] text-white"
              : "bg-[#f2f4f8] text-[#334155] hover:bg-[#e4e7ee]"
              }`}
          >
            Scheduled / Upcoming ({scheduledStreams.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("ENDED")}
            className={`rounded-full px-[16px] py-[8px] text-[13px] font-bold transition-colors ${statusFilter === "ENDED"
              ? "bg-[#111111] text-white"
              : "bg-[#f2f4f8] text-[#334155] hover:bg-[#e4e7ee]"
              }`}
          >
            LIVE Replays · VOD ({replayStreams.length})
          </button>
          {isArtistOrAdmin && hiddenStreams.length > 0 && (
            <button
              type="button"
              onClick={() => setStatusFilter("HIDDEN")}
              className={`rounded-full px-[16px] py-[8px] text-[13px] font-bold transition-colors ${statusFilter === "HIDDEN"
                ? "bg-[#475569] text-white"
                : "bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0]"
                }`}
            >
              Hidden ({hiddenStreams.length})
            </button>
          )}
        </div>

        {isArtistOrAdmin && (
          <button
            type="button"
            onClick={() => {
              if (!currentUser) {
                onOpenLoginModal();
                return;
              }
              setShowStudioModal(true);
            }}
            className="inline-flex items-center gap-[6px] rounded-full bg-[#00cbd5] px-[20px] py-[10px] text-[13px] font-extrabold text-white shadow-sm transition-colors hover:bg-[#00b8c1]"
          >
            <span>+ Start / Schedule LIVE</span>
          </button>
        )}
      </div>

      {/* ==================== SCREEN 1.6: BROADCAST CARDS GRID ==================== */}
      {loadingLives ? (
        <div className="wev-community-card p-[40px] text-center text-[14px] text-[#8e8e8e]">
          Loading {fandomName} IllitOne LIVE broadcasts...
        </div>
      ) : displayedGridItems.length === 0 ? (
        <div className="wev-community-card p-[40px] text-center">
          <strong className="block text-[16px] font-extrabold text-black">
            No broadcasts in this filter right now
          </strong>
          <p className="mx-auto mb-0 mt-[6px] max-w-[420px] text-[13px] text-[#666666]">
            Switch back to All Broadcasts or launch a new live room from the
            Artist Studio.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-[22px] max-[980px]:grid-cols-2 max-[640px]:grid-cols-1">
          {displayedGridItems.map((item) => {
            const st = item.status?.toUpperCase();
            const isLive = st === "LIVE";
            const isScheduled = st === "SCHEDULED";
            const isReminded = remindedIds.includes(item.id);

            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-[18px] border border-[#e2e8f0] bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                {/* 16:9 Thumbnail */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveLive(item)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActiveLive(item);
                    }
                  }}
                  className="group relative aspect-video w-full cursor-pointer overflow-hidden bg-[#111827]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.coverImageUrl || defaultCoverImage}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/45" />

                  <div className="absolute left-[12px] right-[12px] top-[12px] flex flex-wrap items-center justify-between gap-[6px]">
                    <div className="flex flex-wrap items-center gap-[5px]">
                      <span
                        className={`rounded-[6px] px-[10px] py-[4px] text-[10px] font-extrabold text-white ${isLive
                          ? "bg-[#fe5b58]"
                          : isScheduled
                            ? "bg-[#7c3aed]"
                            : "bg-black/85"
                          }`}
                      >
                        {isLive
                          ? "LIVE ON AIR"
                          : isScheduled
                            ? "SCHEDULED"
                            : "LIVE REPLAY · VOD"}
                      </span>
                      {(item.visibility || "PUBLIC").toUpperCase() ===
                        "HIDDEN" && (
                          <span className="rounded-[6px] bg-[#475569]/95 px-[8px] py-[4px] text-[10px] font-extrabold text-white">
                            HIDDEN
                          </span>
                        )}
                      {item.isFeatured && (
                        <span className="rounded-[6px] bg-[#008b94]/95 px-[8px] py-[4px] text-[10px] font-extrabold text-white">
                          FEATURED
                        </span>
                      )}
                      {item.chatEnabled === false && (
                        <span className="rounded-[6px] bg-[#b91c1c]/90 px-[8px] py-[4px] text-[10px] font-extrabold text-white">
                          CHAT OFF
                        </span>
                      )}
                    </div>

                    <span className="rounded-[6px] bg-[#090d16]/90 px-[9px] py-[4px] font-mono text-[11px] font-bold text-[#00cbd5]">
                      {isLive
                        ? computeLiveClock(item)
                        : isScheduled
                          ? formatCountdown(item.scheduledAt, nowTick)
                          : item.durationLabel || "00:00"}
                    </span>
                  </div>

                  {/* Center Play overlay icon */}
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-[48px] w-[48px] items-center justify-center rounded-full bg-black/60 text-white transition-transform group-hover:scale-110">
                      <PlayTriangleIcon className="h-[22px] w-[22px]" />
                    </span>
                  </span>

                  <div className="absolute bottom-[10px] left-[12px] right-[12px] flex items-center justify-between">
                    <span className="rounded-full bg-[#111827]/90 px-[10px] py-[4px] text-[11px] font-bold text-white">
                      {item.artistStageName} · Official Artist
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-[18px]">
                  <div className="space-y-[8px]">
                    <strong
                      onClick={() => setActiveLive(item)}
                      className="line-clamp-2 cursor-pointer text-[16px] font-extrabold leading-[22px] text-[#111111] hover:text-[#008b94]"
                    >
                      {item.title}
                    </strong>

                    {item.description && (
                      <p className="m-0 line-clamp-2 text-[13px] leading-[19px] text-[#64748b]">
                        {item.description}
                      </p>
                    )}

                    <span className="block text-[12px] font-semibold text-[#008b94]">
                      {isScheduled
                        ? `${formatCompactCount(item.activeViewers)} waiting · ${formatCompactCount(
                            item.totalHearts
                          )} hearts`
                        : item.status?.toUpperCase() === "LIVE"
                          ? `${formatCompactCount(item.activeViewers)} watching · ${formatCompactCount(
                              item.totalViews ?? item.peakViewers
                            )} views · ${formatCompactCount(item.totalHearts)} hearts`
                          : `${formatCompactCount(
                              item.totalViews ?? item.peakViewers
                            )} views · ${formatCompactCount(
                              item.totalHearts
                            )} hearts · ${formatRelativeTime(
                              item.startedAt || item.createdAt
                            )}`}
                    </span>
                  </div>

                  <div className="mt-[14px] flex flex-wrap items-center gap-[8px] pt-[6px]">
                    {isScheduled ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setRemindedIds((prev) =>
                              prev.includes(item.id)
                                ? prev.filter((id) => id !== item.id)
                                : [...prev, item.id]
                            );
                            onShowToast(
                              isReminded
                                ? "Reminder removed"
                                : `We'll notify you when "${item.title}" goes LIVE!`
                            );
                          }}
                          className={`rounded-full px-[14px] py-[8px] text-[12px] font-extrabold transition-colors ${isReminded
                            ? "bg-[#dffafb] text-[#008b94]"
                            : "bg-[#f2f4f8] text-[#111111] hover:bg-[#e4e7ee]"
                            }`}
                        >
                          {isReminded ? "Reminder Set" : "Remind Me"}
                        </button>
                        {canManageItem(item) && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleStartScheduledBroadcast(item)
                            }
                            className="rounded-full bg-[#00cbd5] px-[14px] py-[8px] text-[12px] font-extrabold text-white hover:bg-[#00b8c1]"
                          >
                            Start Broadcast
                          </button>
                        )}
                      </>
                    ) : isLive ? (
                      <button
                        type="button"
                        onClick={() => setActiveLive(item)}
                        className="rounded-full bg-[#fe5b58] px-[16px] py-[8px] text-[12px] font-extrabold text-white hover:opacity-95"
                      >
                        Watch Live Room
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveLive(item)}
                        className="rounded-full bg-[#f2f4f8] px-[16px] py-[8px] text-[12px] font-extrabold text-[#111111] hover:bg-[#e4e7ee]"
                      >
                        Watch Replay
                      </button>
                    )}
                  </div>

                  {canManageItem(item) && (
                    <div className="mt-[10px] flex flex-wrap items-center gap-[6px] border-t border-[#f1f5f9] pt-[10px]">
                      <button
                        type="button"
                        onClick={() => openEditBroadcastModal(item)}
                        className="rounded-[8px] bg-[#f1f5f9] px-[10px] py-[5px] text-[11px] font-bold text-[#0f172a] hover:bg-[#e2e8f0]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleQuickToggleVisibility(item)}
                        className="rounded-[8px] bg-[#f1f5f9] px-[10px] py-[5px] text-[11px] font-bold text-[#334155] hover:bg-[#e2e8f0]"
                      >
                        {(item.visibility || "PUBLIC").toUpperCase() === "HIDDEN"
                          ? "Publish"
                          : "Hide"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteLive(item)}
                        className="ml-auto rounded-[8px] bg-[#fff1f2] px-[10px] py-[5px] text-[11px] font-bold text-[#e11d48] hover:bg-[#ffe4e6]"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ==================== SCREEN 2: ILLITONE LIVE 2-COLUMN THEATER ROOM MODAL ==================== */}
      {activeLive && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLive.title}
          className="fixed inset-0 z-[165] flex items-center justify-center overflow-y-auto bg-black/85 p-[16px]"
          onClick={() => setActiveLive(null)}
        >
          <div
            className="my-auto flex max-h-[94vh] w-full max-w-[1260px] flex-col overflow-y-auto rounded-[24px] border border-[#1e293b] bg-[#090d16] p-[24px] text-white shadow-[0_24px_80px_rgba(0,0,0,0.75)] max-[768px]:p-[14px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 2.1 Top Theater Header Bar */}
            <div className="mb-[18px] flex flex-wrap items-center justify-between gap-[12px] rounded-[16px] border border-[#1e293b] bg-[#121c2e] px-[18px] py-[12px]">
              <div className="flex min-w-0 flex-wrap items-center gap-[10px]">
                <button
                  type="button"
                  onClick={() => setActiveLive(null)}
                  className="rounded-full bg-[#1e2b45] px-[14px] py-[7px] text-[12px] font-bold text-white hover:bg-[#283959]"
                >
                  Back to {fandomName} LIVE
                </button>
                <span
                  className={`rounded-[8px] px-[10px] py-[5px] text-[11px] font-extrabold text-white ${activeLive.status?.toUpperCase() === "LIVE"
                    ? "bg-[#fe5b58]"
                    : activeLive.status?.toUpperCase() === "SCHEDULED"
                      ? "bg-[#7c3aed]"
                      : "bg-[#334155]"
                    }`}
                >
                  {activeLive.status?.toUpperCase() === "LIVE"
                    ? "LIVE ON AIR"
                    : activeLive.status?.toUpperCase() === "SCHEDULED"
                      ? "SCHEDULED"
                      : "LIVE REPLAY · VOD"}
                </span>
                <strong className="truncate text-[16px] font-extrabold text-white">
                  {activeLive.title}
                </strong>
              </div>

              <div className="flex flex-wrap items-center gap-[8px]">
                <span className="rounded-full bg-[#17253b] px-[13px] py-[6px] text-[12px] font-extrabold text-[#00cbd5]">
                  {activeLive.status?.toUpperCase() === "LIVE"
                    ? `${activeLive.activeViewers.toLocaleString()} watching now`
                    : `${(activeLive.totalViews ?? activeLive.peakViewers).toLocaleString()} total views`}
                </span>
                {activeLive.status?.toUpperCase() === "LIVE" && (
                  <span className="rounded-full bg-[#111c2d] px-[13px] py-[6px] text-[12px] font-bold text-[#cbd5e1]">
                    {(activeLive.totalViews ?? activeLive.peakViewers).toLocaleString()} total views
                  </span>
                )}
                <span className="inline-flex items-center gap-[5px] rounded-full bg-[#2b1620] px-[13px] py-[6px] text-[12px] font-extrabold text-[#ff758f]">
                  <HeartIcon filled className="h-[13px] w-[13px]" />
                  <span>{activeLive.totalHearts.toLocaleString()} hearts</span>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveLive(null)}
                  className="inline-flex items-center gap-[6px] rounded-full bg-[#1e293b] px-[13px] py-[6px] text-[12px] font-bold text-[#cbd5e1] hover:bg-[#334155] hover:text-white"
                >
                  <CloseIcon className="h-[14px] w-[14px]" />
                  <span>Close</span>
                </button>
              </div>
            </div>

            {/* 2.2 Main 2-Column Theater Body */}
            <div className="grid grid-cols-[1fr_390px] items-start gap-[20px] max-[1040px]:grid-cols-1">
              {/* LEFT COLUMN: 16:9 VIDEO STAGE + BROADCASTER COCKPIT + ARTIST HOST BAR */}
              <div className="min-w-0 space-y-[16px]">
                {/* 16:9 Video Player Stage */}
                <div className="relative aspect-video w-full overflow-hidden rounded-[20px] border-2 border-[#00cbd5]/40 bg-[#111827]">
                  {/* Mode A: Local Broadcaster Webcam / Screen Share */}
                  {isLocalBroadcaster ? (
                    <video
                      ref={localCamVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : hasRemoteWebRtcStream ? (
                    /* Mode B: Remote Viewer receiving WebRTC P2P stream */
                    <video
                      ref={remoteWebRtcVideoRef}
                      autoPlay
                      controls
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : activeLive.provider?.toUpperCase() === "YOUTUBE" &&
                    toYouTubeEmbedUrl(activeLive.playbackUrl) ? (
                    /* Mode C: YouTube Live / Stage Embed */
                    <iframe
                      src={toYouTubeEmbedUrl(activeLive.playbackUrl) ?? ""}
                      title={activeLive.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  ) : idbPlaybackUrl || activeLive.playbackUrl ? (
                    /* Mode D: Synchronized HTML5 Video / MP4 / Recorded WebM VOD */
                    <video
                      key={idbPlaybackUrl || activeLive.playbackUrl}
                      ref={videoPlayerRef}
                      src={idbPlaybackUrl || activeLive.playbackUrl || ""}
                      poster={activeLive.coverImageUrl || defaultCoverImage}
                      autoPlay
                      controls
                      playsInline
                      onLoadedMetadata={handleVideoLoadedMetadata}
                      className="h-full w-full bg-black object-contain"
                    />
                  ) : (
                    /* Mode E: Scheduled / Standby Camera Stage */
                    <div className="relative flex h-full w-full flex-col items-center justify-center p-[24px] text-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={activeLive.coverImageUrl || defaultCoverImage}
                        alt={activeLive.title}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 h-full w-full object-cover opacity-35"
                      />
                      <div className="relative z-10 max-w-[480px] rounded-[18px] border border-[#334155] bg-[#1a2337]/95 p-[24px] shadow-lg">
                        <span className="inline-block rounded-full bg-[#0f172a] px-[14px] py-[6px] text-[12px] font-bold text-[#00cbd5]">
                          {activeLive.status?.toUpperCase() === "SCHEDULED"
                            ? `Starts in ${formatCountdown(
                              activeLive.scheduledAt,
                              nowTick
                            )}`
                            : "WEBCAM / SCREEN LIVE STUDIO"}
                        </span>
                        <h3 className="mb-0 mt-[12px] text-[18px] font-extrabold text-white">
                          {activeLive.title}
                        </h3>
                        <p className="mb-0 mt-[8px] text-[13px] text-[#cbd5e1]">
                          {activeLive.status?.toUpperCase() === "SCHEDULED"
                            ? "Waiting for the artist to start the broadcast. You can chat with fellow fans on the right!"
                            : "Turn on your Camera or Screen Share below to broadcast live via WebRTC."}
                        </p>
                        <div className="mt-[16px] flex flex-wrap justify-center gap-[10px]">
                          {canManageItem(activeLive) ? (
                            activeLive.status?.toUpperCase() === "SCHEDULED" ? (
                              <button
                                type="button"
                                onClick={() =>
                                  void handleStartScheduledBroadcast(activeLive)
                                }
                                className="rounded-full bg-[#00cbd5] px-[20px] py-[10px] text-[13px] font-extrabold text-[#090d16] hover:bg-[#00b8c1]"
                              >
                                Start Live Broadcast Now
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void startLocalBroadcasterStream(false)
                                  }
                                  className="rounded-full bg-[#00cbd5] px-[18px] py-[9px] text-[12px] font-extrabold text-[#090d16]"
                                >
                                  Turn On Camera &amp; Mic
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void startLocalBroadcasterStream(true)
                                  }
                                  className="rounded-full bg-[#1e293b] px-[18px] py-[9px] text-[12px] font-bold text-white hover:bg-[#334155]"
                                >
                                  Share Screen
                                </button>
                              </>
                            )
                          ) : (
                            <span className="rounded-full border border-[#334155] bg-[#0f172a] px-[18px] py-[9px] text-[12px] font-bold text-[#94a3b8]">
                              {activeLive.status?.toUpperCase() === "SCHEDULED"
                                ? "Scheduled Broadcast Standby"
                                : "Waiting for host camera stream"}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Top HUD Overlay inside Video Stage */}
                  <div className="pointer-events-none absolute left-[16px] right-[16px] top-[14px] flex flex-wrap items-center justify-between gap-[8px]">
                    <div className="flex items-center gap-[8px]">
                      <span className="rounded-[8px] bg-[#fe5b58]/95 px-[10px] py-[4px] text-[11px] font-extrabold text-white shadow">
                        {activeLive.status?.toUpperCase() === "LIVE"
                          ? "LIVE 1080p60"
                          : "VOD REPLAY 1080p"}
                      </span>
                      <span className="rounded-[8px] bg-[#1e293b]/90 px-[10px] py-[4px] font-mono text-[11px] font-bold text-[#00cbd5]">
                        {activeLive.status?.toUpperCase() === "LIVE"
                          ? `Elapsed ${computeLiveClock(activeLive)}`
                          : `Duration ${activeLive.durationLabel || "00:00"}`}
                      </span>
                    </div>
                  </div>

                  {/* Floating Hearts Cascade Overlay (Right side of Video Player) */}
                  <div className="absolute bottom-[64px] right-[16px] z-20 flex flex-col items-center gap-[8px]">
                    {/* Animated floating heart bubbles */}
                    <div className="pointer-events-none relative h-[150px] w-[90px]">
                      {floatingHearts.map((h) => (
                        <span
                          key={h.id}
                          style={{
                            left: `calc(50% + ${h.offsetX}px)`,
                            color: h.color,
                          }}
                          className="animate-bounce absolute bottom-0 inline-flex -translate-x-1/2 items-center gap-[4px] rounded-full bg-[#0f172a]/85 px-[8px] py-[3px] text-[12px] font-extrabold shadow"
                        >
                          <HeartIcon filled className="h-[12px] w-[12px]" />
                          <span>+1</span>
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleTapHeart(1)}
                      className="flex flex-col items-center rounded-[16px] bg-[#fe5b58] px-[16px] py-[10px] text-white shadow-[0_8px_24px_rgba(254,91,88,0.5)] transition-transform hover:scale-105 active:scale-90"
                    >
                      <span className="inline-flex items-center gap-[5px] text-[13px] font-extrabold">
                        <HeartIcon filled className="h-[14px] w-[14px]" />
                        <span>HEART</span>
                      </span>
                      <span className="text-[10px] font-bold text-white/90">
                        {pendingBatchCount > 0
                          ? `+${pendingBatchCount} Batching`
                          : "+1 Cheer"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Artist Broadcaster Cockpit & Auto-VOD Pipeline */}
                {(isLocalBroadcaster ||
                  (canManageItem(activeLive) &&
                    activeLive.status?.toUpperCase() === "LIVE") ||
                  vodArchiveStep > 0) && (
                    <div className="grid grid-cols-2 gap-[14px] max-[800px]:grid-cols-1">
                      {/* Hardware & Quick Pin Controls */}
                      <div className="rounded-[18px] border border-[#00cbd5]/50 bg-[#121c2e] p-[16px]">
                        <div className="flex items-center justify-between gap-[8px]">
                          <strong className="text-[14px] font-extrabold text-white">
                            Artist Broadcaster Controls
                          </strong>
                          <span className="rounded-[6px] bg-[#fe5b58] px-[8px] py-[3px] font-mono text-[10px] font-extrabold text-white">
                            STREAMING · {computeLiveClock(activeLive)}
                          </span>
                        </div>

                        <div className="mt-[10px] flex flex-wrap gap-[8px]">
                          <button
                            type="button"
                            onClick={() => {
                              if (!isLocalBroadcaster) {
                                void startLocalBroadcasterStream(false);
                              } else {
                                handleToggleCameraTrack();
                              }
                            }}
                            className={`rounded-[10px] border px-[11px] py-[7px] text-[11px] font-bold ${cameraEnabled && isLocalBroadcaster
                              ? "border-[#00cbd5] bg-[#172e3c] text-[#00cbd5]"
                              : "border-[#334155] bg-[#1e293b] text-[#cbd5e1]"
                              }`}
                          >
                            Camera:{" "}
                            {isLocalBroadcaster
                              ? cameraEnabled
                                ? "ON (HD)"
                                : "OFF"
                              : "Turn On"}
                          </button>

                          <button
                            type="button"
                            onClick={handleToggleMicTrack}
                            className={`rounded-[10px] border px-[11px] py-[7px] text-[11px] font-bold ${micEnabled && isLocalBroadcaster
                              ? "border-[#00cbd5] bg-[#172e3c] text-[#00cbd5]"
                              : "border-[#334155] bg-[#1e293b] text-[#cbd5e1]"
                              }`}
                          >
                            Mic: {micEnabled ? "ON" : "MUTED"}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              void startLocalBroadcasterStream(!screenSharing)
                            }
                            className="rounded-[10px] bg-[#1e293b] px-[11px] py-[7px] text-[11px] font-bold text-[#e2e8f0] hover:bg-[#334155]"
                          >
                            {screenSharing ? "Switch to Camera" : "Share Screen"}
                          </button>
                        </div>

                        {/* Quick Pin Artist Notice Input */}
                        <div className="mt-[12px] rounded-[12px] bg-[#19263e] p-[10px]">
                          <span className="block text-[10px] font-extrabold uppercase text-[#00cbd5]">
                            Pin Artist Notice to Live Chat
                          </span>
                          <div className="mt-[6px] flex items-center gap-[6px]">
                            <input
                              type="text"
                              value={quickPinDraft}
                              onChange={(e) => setQuickPinDraft(e.target.value)}
                              placeholder="Type an announcement to pin at top of chat..."
                              className="h-[30px] flex-1 rounded-[8px] border border-[#334155] bg-[#090d16] px-[10px] text-[11px] text-white outline-none focus:border-[#00cbd5]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!quickPinDraft.trim()) return;
                                void handleSendChatMessage(quickPinDraft, true);
                                setQuickPinDraft("");
                              }}
                              className="h-[30px] shrink-0 rounded-[8px] bg-[#00cbd5] px-[12px] text-[11px] font-extrabold text-[#090d16]"
                            >
                              Send &amp; Pin
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Auto-VOD Archiver Pipeline Box */}
                      <div className="rounded-[18px] border border-[#334155] bg-[#121c2e] p-[16px]">
                        <div className="flex items-center justify-between">
                          <strong className="text-[14px] font-extrabold text-white">
                            End Broadcast → Instant LIVE REPLAY
                          </strong>
                          <span className="rounded-[6px] bg-[#00cbd5] px-[8px] py-[2px] text-[9px] font-extrabold text-[#090d16]">
                            AUTO-ARCHIVE
                          </span>
                        </div>

                        <div className="mt-[10px] space-y-[6px] rounded-[12px] bg-[#090d16] p-[12px] text-[11px] font-bold text-[#00cbd5]">
                          <div>
                            1. Capture WebRTC / MediaRecorder Stream (1080p)
                          </div>
                          <div>
                            2. Upload Recorded Video to Cloud Media Storage
                          </div>
                          <div>
                            3. Switch Status LIVE → ENDED &amp; Publish Replay
                          </div>
                        </div>

                        <div className="mt-[10px] flex items-center justify-between gap-[8px]">
                          <span className="text-[11px] text-[#94a3b8]">
                            Watching: {activeLive.activeViewers.toLocaleString()} ·
                            Views: {(activeLive.totalViews ?? activeLive.peakViewers).toLocaleString()} ·
                            Peak: {activeLive.peakViewers.toLocaleString()} ·
                            Hearts: {activeLive.totalHearts.toLocaleString()}
                          </span>
                          {activeLive.status?.toUpperCase() === "LIVE" && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleEndBroadcastAndSaveVod(activeLive)
                              }
                              className="rounded-full bg-[#fe5b58] px-[14px] py-[7px] text-[11px] font-extrabold text-white hover:opacity-90"
                            >
                              End Stream &amp; Save VOD
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                {/* Artist Host & Quick Controls Card */}
                <div className="flex flex-wrap items-center justify-between gap-[12px] rounded-[18px] border border-[#1e293b] bg-[#121c2e] px-[18px] py-[14px]">
                  <div className="flex items-center gap-[12px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeLive.artistAvatar || defaultCoverImage}
                      alt={activeLive.artistStageName}
                      referrerPolicy="no-referrer"
                      className="h-[44px] w-[44px] rounded-full object-cover ring-2 ring-[#00cbd5]"
                    />
                    <div>
                      <div className="flex items-center gap-[6px]">
                        <strong className="text-[15px] font-extrabold text-white">
                          {activeLive.artistStageName}
                        </strong>
                        <VerifiedBadgeIcon className="h-[14px] w-[14px]" />
                        <span className="rounded-[4px] bg-[#00cbd5]/20 px-[6px] py-[2px] text-[9px] font-extrabold text-[#00cbd5]">
                          OFFICIAL ARTIST ({fandomName})
                        </span>
                      </div>
                      <span className="block text-[12px] text-[#94a3b8]">
                        {activeLive.companyName || "BELIFT LAB"} ·{" "}
                        {formatRelativeTime(
                          activeLive.startedAt || activeLive.createdAt
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-[8px]">
                    {activeLive.artistId != null &&
                      activeLive.artistId !== currentUser?.id && (
                        <button
                          type="button"
                          onClick={() =>
                            void onToggleFollowArtist(
                              activeLive.artistId!,
                              activeLive.artistStageName,
                              activeLive.artistAvatar || defaultCoverImage
                            )
                          }
                          className={`rounded-full px-[14px] py-[8px] text-[12px] font-extrabold transition-colors ${followingIdsSet.has(activeLive.artistId)
                            ? "border border-[#00cbd5] bg-[#17253b] text-[#00cbd5]"
                            : "bg-[#00cbd5] text-[#090d16]"
                            }`}
                        >
                          {followingIdsSet.has(activeLive.artistId)
                            ? "Following Artist"
                            : "+ Follow Artist"}
                        </button>
                      )}

                    <button
                      type="button"
                      onClick={() => handleTapHeart(5)}
                      className="inline-flex items-center gap-[6px] rounded-full bg-[#fe5b58] px-[16px] py-[8px] text-[12px] font-extrabold text-white transition-transform active:scale-95"
                    >
                      <HeartIcon filled className="h-[14px] w-[14px]" />
                      <span>Send Heart (+5)</span>
                    </button>

                    {canManageItem(activeLive) && (
                      <>
                        {activeLive.status?.toUpperCase() === "LIVE" && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleEndBroadcastAndSaveVod(activeLive)
                            }
                            className="rounded-full border border-[#fe5b58] bg-[#2a1820] px-[14px] py-[8px] text-[12px] font-bold text-[#fe5b58] hover:bg-[#fe5b58] hover:text-white"
                          >
                            End Stream
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleQuickToggleChat(activeLive)}
                          className="rounded-full border border-[#334155] bg-[#1e293b] px-[14px] py-[8px] text-[12px] font-bold text-[#e2e8f0] hover:bg-[#334155]"
                        >
                          {activeLive.chatEnabled === false
                            ? "Unlock Chat"
                            : "Lock Chat"}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditBroadcastModal(activeLive)}
                          className="rounded-full border border-[#334155] bg-[#1e293b] px-[14px] py-[8px] text-[12px] font-bold text-white hover:bg-[#334155]"
                        >
                          Edit Details
                        </button>
                        {activeLive.status?.toUpperCase() === "ENDED" && (
                          <button
                            type="button"
                            onClick={() => void handleDownloadVod(activeLive)}
                            className="rounded-full border border-[#00cbd5]/60 bg-[#172e3c] px-[14px] py-[8px] text-[12px] font-bold text-[#00cbd5] hover:bg-[#1e3a4c]"
                          >
                            Download VOD
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteLive(activeLive)}
                          className="rounded-full border border-[#e11d48]/70 bg-[#2a121c] px-[14px] py-[8px] text-[12px] font-bold text-[#fda4af] hover:bg-[#e11d48] hover:text-white"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* About This Broadcast */}
                {activeLive.description && (
                  <div className="rounded-[18px] bg-[#121c2e] p-[18px]">
                    <strong className="block text-[13px] font-extrabold text-[#00cbd5]">
                      About This Broadcast
                    </strong>
                    <p className="mb-0 mt-[6px] text-[13px] leading-[20px] text-[#cbd5e1]">
                      {activeLive.description}
                    </p>
                  </div>
                )}
              </div>

              {/* RIGHT COLUMN: REAL-TIME LIVE CHAT (SSE STREAM) */}
              <div className="flex h-[680px] flex-col justify-between rounded-[22px] border border-[#1e293b] bg-[#121c2e] p-[16px]">
                {/* Chat Header */}
                <div>
                  <div className="flex items-center justify-between pb-[10px]">
                    <strong className="text-[15px] font-extrabold text-white">
                      Live Chat
                    </strong>
                    <span className="rounded-full bg-[#17253b] px-[10px] py-[4px] text-[11px] font-extrabold text-[#00cbd5]">
                      {formatCompactCount(activeLive.activeViewers)} Active
                    </span>
                  </div>

                  {/* Artist Pinned Message Banner at Top of Chat */}
                  {pinnedMessage && (
                    <div className="mb-[10px] rounded-[14px] border border-[#00cbd5] bg-[#162a3a] p-[12px]">
                      <div className="flex items-center justify-between gap-[6px]">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#00cbd5]">
                          PINNED ARTIST MESSAGE
                        </span>
                        <div className="flex items-center gap-[6px]">
                          <span className="rounded-[4px] bg-[#00cbd5] px-[6px] py-[1px] text-[9px] font-extrabold text-[#090d16]">
                            ARTIST
                          </span>
                          {canManageItem(activeLive) && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleUnpinPinnedMessage(activeLive.id)
                              }
                              className="rounded-[4px] border border-[#334155] bg-[#0f172a] px-[6px] py-[1px] text-[9px] font-bold text-[#cbd5e1] hover:border-[#fe5b58] hover:text-[#fe5b58]"
                            >
                              Unpin
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="mb-0 mt-[4px] text-[12px] font-bold leading-[17px] text-white">
                        {pinnedMessage.authorName}: {pinnedMessage.content}
                      </p>
                    </div>
                  )}
                </div>

                {/* Scrolling Chat Messages Feed */}
                <div
                  ref={chatScrollRef}
                  className="my-[6px] flex-1 space-y-[8px] overflow-y-auto pr-[4px]"
                >
                  {chatMessages.length === 0 ? (
                    <div className="flex h-full items-center justify-center p-[20px] text-center text-[12px] text-[#64748b]">
                      No messages in this live chat yet.
                    </div>
                  ) : (
                    chatMessages.map((msg) => {
                      const isArt = msg.artistMessage;
                      const canDelete = Boolean(
                        currentUser &&
                        (msg.userId === currentUser.id || isArtistOrAdmin)
                      );
                      return (
                        <div
                          key={msg.id}
                          className={`rounded-[12px] border p-[10px] ${isArt
                            ? "border-[#00cbd5]/70 bg-[#172e3c]"
                            : "border-[#26324b] bg-[#1a2438]"
                            }`}
                        >
                          <div className="flex items-center justify-between gap-[6px]">
                            <div className="flex items-center gap-[6px]">
                              <strong
                                className={`text-[12px] font-extrabold ${isArt ? "text-[#00cbd5]" : "text-[#e2e8f0]"
                                  }`}
                              >
                                {msg.authorName}
                              </strong>
                              {isArt && (
                                <span className="rounded-[4px] bg-[#00cbd5] px-[5px] py-[1px] text-[8px] font-extrabold text-[#090d16]">
                                  ARTIST
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-[6px]">
                              <span className="text-[10px] text-[#64748b]">
                                {formatRelativeTime(msg.createdAt)}
                              </span>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleDeleteChatMessage(msg.id)
                                  }
                                  title="Delete message"
                                  className="bg-transparent p-0 text-[11px] text-[#64748b] hover:text-[#fe5b58]"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="mb-0 mt-[4px] text-[12px] leading-[17px] text-[#f8fafc]">
                            {msg.content}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Input Composer */}
                <div className="pt-[8px]">
                  {activeLive.chatEnabled === false ? (
                    <div className="flex items-center justify-between gap-[8px] rounded-full border border-[#334155] bg-[#0f172a] px-[14px] py-[10px] text-[12px] text-[#94a3b8]">
                      <span>Live chat is currently locked for fans.</span>
                      {canManageItem(activeLive) && (
                        <button
                          type="button"
                          onClick={() => void handleQuickToggleChat(activeLive)}
                          className="shrink-0 font-bold text-[#00cbd5] hover:underline"
                        >
                          Unlock
                        </button>
                      )}
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSendChatMessage();
                      }}
                      className="flex items-center gap-[8px]"
                    >
                      <input
                        type="text"
                        value={chatDraft}
                        onChange={(e) => setChatDraft(e.target.value)}
                        placeholder={`Write a message to ${activeLive.artistStageName}...`}
                        className="h-[40px] flex-1 rounded-full border border-[#334155] bg-[#090d16] px-[14px] text-[12px] text-white outline-none focus:border-[#00cbd5]"
                      />
                      <button
                        type="submit"
                        disabled={sendingChat}
                        className="h-[40px] shrink-0 rounded-full bg-[#00cbd5] px-[18px] text-[12px] font-extrabold text-[#090d16] hover:bg-[#00b8c1] disabled:opacity-60"
                      >
                        Send
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SCREEN 3: ARTIST GO LIVE STUDIO CREATOR MODAL ==================== */}
      {showStudioModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="IllitOne Artist LIVE Studio"
          className="fixed inset-0 z-[170] flex items-center justify-center overflow-y-auto bg-black/70 p-[16px]"
          onClick={() => setShowStudioModal(false)}
        >
          <div
            className="my-auto max-h-[92vh] w-full max-w-[650px] overflow-y-auto rounded-[24px] bg-white p-[26px] text-[#111111] shadow-[0_24px_64px_rgba(0,0,0,0.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-[10px]">
              <div>
                <h2 className="m-0 text-[20px] font-extrabold text-[#111111]">
                  IllitOne Artist LIVE Studio
                </h2>
                <p className="mb-0 mt-[2px] text-[12px] text-[#64748b]">
                  Broadcast live to {fandomName} via Camera, Screen Share, or
                  Synchronized Video Stream
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowStudioModal(false)}
                className="flex h-[32px] w-[32px] items-center justify-center rounded-full text-black hover:bg-black/5"
              >
                <CloseIcon className="h-[18px] w-[18px]" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleCreateStudioBroadcast(e)}
              className="mt-[18px] space-y-[16px]"
            >
              {/* 1. Select Broadcast Source Engine */}
              <div>
                <span className="mb-[8px] block text-[12px] font-extrabold text-[#334155]">
                  1. Choose Broadcast Source Engine
                </span>
                <div className="grid grid-cols-3 gap-[10px] max-[580px]:grid-cols-1">
                  {(
                    [
                      {
                        id: "WEBCAM",
                        title: "Camera / Screen",
                        sub: "Real-Time WebRTC + Auto VOD",
                      },
                      {
                        id: "MP4",
                        title: "Synced Video / MP4",
                        sub: "Upload or Paste Stream URL",
                      },
                      {
                        id: "YOUTUBE",
                        title: "YouTube Live",
                        sub: "Official Stage Embed",
                      },
                    ] as const
                  ).map((eng) => {
                    const active = studioProvider === eng.id;
                    return (
                      <button
                        key={eng.id}
                        type="button"
                        onClick={() => setStudioProvider(eng.id)}
                        className={`rounded-[12px] border p-[12px] text-left transition-all ${active
                          ? "border-2 border-[#00cbd5] bg-[#f0fcfc]"
                          : "border-[#e2e8f0] bg-[#f8fafc] hover:bg-[#f1f5f9]"
                          }`}
                      >
                        <strong
                          className={`block text-[13px] font-extrabold ${active ? "text-[#008b94]" : "text-[#1e293b]"
                            }`}
                        >
                          {eng.title}
                        </strong>
                        <span className="mt-[2px] block text-[11px] text-[#64748b]">
                          {eng.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Broadcast Timing & Host Artist Member */}
              <div className="grid grid-cols-2 gap-[12px] max-[580px]:grid-cols-1">
                <div>
                  <span className="mb-[6px] block text-[12px] font-extrabold text-[#334155]">
                    2. Broadcast Timing
                  </span>
                  <div className="grid grid-cols-2 gap-[8px]">
                    <button
                      type="button"
                      onClick={() => setStudioTiming("LIVE")}
                      className={`rounded-[10px] border px-[12px] py-[10px] text-[12px] font-extrabold ${studioTiming === "LIVE"
                        ? "border-[#fe5b58] bg-[#fff0f0] text-[#fe5b58]"
                        : "border-[#e2e8f0] bg-[#f2f4f8] text-[#475569]"
                        }`}
                    >
                      Go LIVE Now
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudioTiming("SCHEDULED")}
                      className={`rounded-[10px] border px-[12px] py-[10px] text-[12px] font-bold ${studioTiming === "SCHEDULED"
                        ? "border-[#7c3aed] bg-[#f3e8ff] text-[#7c3aed]"
                        : "border-[#e2e8f0] bg-[#f2f4f8] text-[#475569]"
                        }`}
                    >
                      Schedule Later
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="studio-host-artist"
                    className="mb-[6px] block text-[12px] font-extrabold text-[#334155]"
                  >
                    Host Artist Member
                  </label>
                  <select
                    id="studio-host-artist"
                    disabled={!isAdmin && Boolean(matchedCommunityMember)}
                    value={
                      matchedCommunityMember?.userId ?? studioHostArtistId ?? ""
                    }
                    onChange={(e) =>
                      setStudioHostArtistId(
                        e.target.value ? Number(e.target.value) : null
                      )
                    }
                    className="h-[40px] w-full rounded-[10px] border border-[#cbd5e1] bg-[#f8fafc] px-[12px] text-[13px] font-bold text-[#111111] outline-none disabled:opacity-75"
                  >
                    {(matchedCommunityMember && !isAdmin
                      ? [matchedCommunityMember]
                      : members
                    ).map((m, idx) => (
                      <option
                        key={m.userId ?? `${m.name}-${idx}`}
                        value={m.userId ?? ""}
                      >
                        {m.name} ({fandomName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {studioTiming === "SCHEDULED" && (
                <div>
                  <label
                    htmlFor="studio-schedule-time"
                    className="mb-[6px] block text-[12px] font-extrabold text-[#334155]"
                  >
                    Scheduled Start Date &amp; Time
                  </label>
                  <input
                    id="studio-schedule-time"
                    type="datetime-local"
                    value={studioScheduledAt}
                    onChange={(e) => setStudioScheduledAt(e.target.value)}
                    className="h-[40px] w-full rounded-[10px] border border-[#cbd5e1] bg-[#f8fafc] px-[12px] text-[13px] text-black outline-none"
                  />
                </div>
              )}

              {/* 3. Title & Welcome Pinned Chat */}
              <div className="space-y-[10px]">
                <div className="rounded-[12px] border border-[#cbd5e1] bg-[#f8fafc] px-[14px] py-[10px]">
                  <label
                    htmlFor="studio-title"
                    className="block text-[10px] font-extrabold uppercase text-[#64748b]"
                  >
                    BROADCAST TITLE *
                  </label>
                  <input
                    id="studio-title"
                    type="text"
                    required
                    value={studioTitle}
                    onChange={(e) => setStudioTitle(e.target.value)}
                    placeholder={`e.g. ${members[0]?.name || fandomName
                      } Late Night Live`}
                    className="mt-[4px] w-full bg-transparent text-[14px] font-bold text-[#111111] outline-none"
                  />
                </div>

                <div className="rounded-[12px] border border-[#cbd5e1] bg-[#f8fafc] px-[14px] py-[10px]">
                  <label
                    htmlFor="studio-desc"
                    className="block text-[10px] font-extrabold uppercase text-[#64748b]"
                  >
                    WELCOME DESCRIPTION
                  </label>
                  <textarea
                    id="studio-desc"
                    rows={2}
                    value={studioDescription}
                    onChange={(e) => setStudioDescription(e.target.value)}
                    placeholder="Share what tonight's live stream is about..."
                    className="mt-[4px] w-full bg-transparent text-[13px] text-[#334155] outline-none"
                  />
                </div>

                <div className="rounded-[12px] border border-[#cbd5e1] bg-[#f8fafc] px-[14px] py-[10px]">
                  <label
                    htmlFor="studio-pin"
                    className="block text-[10px] font-extrabold uppercase text-[#008b94]"
                  >
                    INITIAL PINNED ARTIST MESSAGE (OPTIONAL)
                  </label>
                  <input
                    id="studio-pin"
                    type="text"
                    value={studioInitialPin}
                    onChange={(e) => setStudioInitialPin(e.target.value)}
                    placeholder="Optional pinned announcement at top of live chat..."
                    className="mt-[4px] w-full bg-transparent text-[13px] font-semibold text-[#111111] outline-none"
                  />
                </div>
              </div>

              {/* Video URL / Upload when MP4 or YOUTUBE is selected */}
              {studioProvider !== "WEBCAM" && (
                <div className="rounded-[12px] border border-[#cbd5e1] bg-[#f8fafc] p-[12px]">
                  <div className="flex flex-wrap items-center justify-between gap-[8px]">
                    <span className="text-[11px] font-extrabold uppercase text-[#475569]">
                      {studioProvider === "YOUTUBE"
                        ? "YouTube Live / Video URL"
                        : "Video Stream File or MP4 URL"}
                    </span>
                    {studioProvider === "MP4" && (
                      <>
                        <input
                          ref={videoFileInputRef}
                          type="file"
                          accept="video/*"
                          onChange={(e) => void handleStudioVideoUpload(e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploadingVideoFile}
                          onClick={() => videoFileInputRef.current?.click()}
                          className="rounded-[8px] border border-[#cbd5e1] bg-white px-[10px] py-[4px] text-[11px] font-bold text-[#111111]"
                        >
                          {uploadingVideoFile
                            ? "Uploading Video..."
                            : "Upload Video File"}
                        </button>
                      </>
                    )}
                  </div>
                  <input
                    type="text"
                    value={studioPlaybackUrl}
                    onChange={(e) => setStudioPlaybackUrl(e.target.value)}
                    placeholder={
                      studioProvider === "YOUTUBE"
                        ? "https://www.youtube.com/watch?v=..."
                        : "https://.../stream.mp4"
                    }
                    className="mt-[8px] h-[34px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-[10px] text-[12px] text-black outline-none"
                  />
                </div>
              )}

              {/* 4. Cover Thumbnail & Auto-VOD Toggle */}
              <div className="rounded-[12px] border border-[#00cbd5]/50 bg-[#f0fcfc] p-[14px]">
                <div className="flex flex-wrap items-center justify-between gap-[10px]">
                  <div className="flex items-center gap-[10px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={studioCoverUrl || defaultCoverImage}
                      alt="Cover preview"
                      className="h-[38px] w-[64px] rounded-[6px] object-cover"
                    />
                    <span className="text-[12px] font-bold text-[#008b94]">
                      Cover Thumbnail
                    </span>
                  </div>

                  <div>
                    <input
                      ref={coverFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleStudioCoverUpload(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingCover}
                      onClick={() => coverFileInputRef.current?.click()}
                      className="rounded-[8px] border border-[#cbd5e1] bg-white px-[12px] py-[6px] text-[11px] font-bold text-[#111111] hover:bg-[#f8fafc]"
                    >
                      {uploadingCover ? "Uploading..." : "Change Cover"}
                    </button>
                  </div>
                </div>

                <label className="mt-[10px] flex cursor-pointer items-center gap-[8px] text-[12px] font-semibold text-[#0f172a]">
                  <input
                    type="checkbox"
                    checked={studioAutoSaveVod}
                    onChange={(e) => setStudioAutoSaveVod(e.target.checked)}
                    className="h-[15px] w-[15px] accent-[#00cbd5]"
                  />
                  <span>
                    Automatically record Camera/Screen stream and save as LIVE
                    REPLAY (VOD) when ended
                  </span>
                </label>
              </div>

              {/* Footer Buttons */}
              <div className="flex items-center justify-between gap-[12px] pt-[6px]">
                <button
                  type="button"
                  onClick={() => setShowStudioModal(false)}
                  className="rounded-full bg-[#f2f4f8] px-[20px] py-[11px] text-[13px] font-bold text-[#475569] hover:bg-[#e4e7ee]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingStream}
                  className={`rounded-full px-[24px] py-[12px] text-[14px] font-extrabold text-white shadow-md transition-transform active:scale-95 disabled:opacity-60 ${studioTiming === "LIVE"
                    ? "bg-[#fe5b58] hover:opacity-95"
                    : "bg-[#7c3aed] hover:opacity-95"
                    }`}
                >
                  {creatingStream
                    ? "Launching..."
                    : studioTiming === "LIVE"
                      ? "Start Live Broadcast Now"
                      : "Publish Scheduled Broadcast"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== SCREEN 4: EDIT BROADCAST MODAL ==================== */}
      {editingLive && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Broadcast Details"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-[18px] backdrop-blur-sm"
        >
          <div className="max-h-[92vh] w-full max-w-[640px] overflow-y-auto rounded-[24px] bg-white p-[26px] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-[14px]">
              <div>
                <h2 className="m-0 text-[18px] font-extrabold text-[#0f172a]">
                  Edit Broadcast &amp; Replay Details
                </h2>
                <p className="mb-0 mt-[4px] text-[12px] text-[#64748b]">
                  Update title, visibility, live chat lock, cover artwork, or
                  replay video asset.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingLive(null)}
                className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#f1f5f9] text-[15px] font-bold text-[#334155] hover:bg-[#e2e8f0]"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSaveEditBroadcast(e)}
              className="mt-[18px] space-y-[14px]"
            >
              <div>
                <label className="mb-[6px] block text-[12px] font-bold text-[#334155]">
                  Broadcast Title *
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  maxLength={220}
                  required
                  className="h-[42px] w-full rounded-[12px] border border-[#cbd5e1] px-[12px] text-[13px] outline-none focus:border-[#00cbd5]"
                />
              </div>

              <div>
                <label className="mb-[6px] block text-[12px] font-bold text-[#334155]">
                  Description
                </label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={3}
                  className="w-full rounded-[12px] border border-[#cbd5e1] p-[12px] text-[13px] outline-none focus:border-[#00cbd5]"
                />
              </div>

              <div className="grid grid-cols-2 gap-[12px] max-[560px]:grid-cols-1">
                <div>
                  <label className="mb-[6px] block text-[12px] font-bold text-[#334155]">
                    Visibility
                  </label>
                  <select
                    value={editVisibility}
                    onChange={(e) =>
                      setEditVisibility(
                        e.target.value === "HIDDEN" ? "HIDDEN" : "PUBLIC"
                      )
                    }
                    className="h-[42px] w-full rounded-[12px] border border-[#cbd5e1] bg-white px-[12px] text-[13px] outline-none focus:border-[#00cbd5]"
                  >
                    <option value="PUBLIC">PUBLIC (Visible to Fans)</option>
                    <option value="HIDDEN">HIDDEN (Artist / Admin Only)</option>
                  </select>
                </div>

                {editingLive.status?.toUpperCase() === "SCHEDULED" && (
                  <div>
                    <label className="mb-[6px] block text-[12px] font-bold text-[#334155]">
                      Scheduled Start Time
                    </label>
                    <input
                      type="datetime-local"
                      value={editScheduledAt}
                      onChange={(e) => setEditScheduledAt(e.target.value)}
                      className="h-[42px] w-full rounded-[12px] border border-[#cbd5e1] px-[12px] text-[13px] outline-none focus:border-[#00cbd5]"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="mb-[6px] block text-[12px] font-bold text-[#334155]">
                  Cover Thumbnail URL
                </label>
                <div className="flex flex-wrap items-center gap-[8px]">
                  <input
                    type="text"
                    value={editCoverUrl}
                    onChange={(e) => setEditCoverUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-[40px] min-w-[200px] flex-1 rounded-[12px] border border-[#cbd5e1] px-[12px] text-[12px] outline-none focus:border-[#00cbd5]"
                  />
                  <input
                    ref={editCoverInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleEditCoverUpload(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingEditCover}
                    onClick={() => editCoverInputRef.current?.click()}
                    className="h-[40px] rounded-[12px] bg-[#f1f5f9] px-[14px] text-[12px] font-bold text-[#0f172a] hover:bg-[#e2e8f0] disabled:opacity-60"
                  >
                    {uploadingEditCover ? "Uploading..." : "Upload Image"}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-[6px] block text-[12px] font-bold text-[#334155]">
                  Replay Video Source (MP4 / WebM / YouTube / HLS)
                </label>
                <div className="flex flex-wrap items-center gap-[8px]">
                  <select
                    value={editProvider}
                    onChange={(e) =>
                      setEditProvider(e.target.value as LivestreamProviderType)
                    }
                    className="h-[40px] rounded-[12px] border border-[#cbd5e1] bg-white px-[10px] text-[12px] font-semibold outline-none focus:border-[#00cbd5]"
                  >
                    <option value="MP4">MP4 / WebM</option>
                    <option value="YOUTUBE">YouTube</option>
                    <option value="HLS">HLS</option>
                    <option value="WEBCAM">WebRTC</option>
                  </select>
                  <input
                    type="text"
                    value={editPlaybackUrl}
                    onChange={(e) => setEditPlaybackUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-[40px] min-w-[180px] flex-1 rounded-[12px] border border-[#cbd5e1] px-[12px] text-[12px] outline-none focus:border-[#00cbd5]"
                  />
                  <input
                    ref={editVodInputRef}
                    type="file"
                    accept="video/*"
                    onChange={(e) => void handleEditVodUpload(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingEditVod}
                    onClick={() => editVodInputRef.current?.click()}
                    className="h-[40px] rounded-[12px] bg-[#dffafb] px-[14px] text-[12px] font-bold text-[#008b94] hover:bg-[#c8f5f6] disabled:opacity-60"
                  >
                    {uploadingEditVod ? "Uploading..." : "Upload Video"}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-[18px] rounded-[14px] bg-[#f8fafc] p-[12px]">
                <label className="flex cursor-pointer items-center gap-[8px] text-[12px] font-bold text-[#0f172a]">
                  <input
                    type="checkbox"
                    checked={editChatEnabled}
                    onChange={(e) => setEditChatEnabled(e.target.checked)}
                    className="h-[16px] w-[16px] accent-[#00cbd5]"
                  />
                  <span>Allow Live Chat</span>
                </label>

                <label className="flex cursor-pointer items-center gap-[8px] text-[12px] font-bold text-[#0f172a]">
                  <input
                    type="checkbox"
                    checked={editIsFeatured}
                    onChange={(e) => setEditIsFeatured(e.target.checked)}
                    className="h-[16px] w-[16px] accent-[#00cbd5]"
                  />
                  <span>Feature as Community Spotlight Replay</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-[10px] pt-[6px]">
                <button
                  type="button"
                  onClick={() => setEditingLive(null)}
                  className="rounded-full bg-[#f1f5f9] px-[18px] py-[10px] text-[13px] font-bold text-[#475569] hover:bg-[#e2e8f0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit || uploadingEditCover || uploadingEditVod}
                  className="rounded-full bg-[#00cbd5] px-[22px] py-[10px] text-[13px] font-extrabold text-white hover:bg-[#00b8c1] disabled:opacity-60"
                >
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== SCREEN 5: DELETE CONFIRMATION MODAL ==================== */}
      {confirmDeleteLive && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete Broadcast Confirmation"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-[18px] backdrop-blur-sm"
        >
          <div className="w-full max-w-[460px] rounded-[22px] bg-white p-[24px] shadow-2xl">
            <h3 className="m-0 text-[18px] font-extrabold text-[#0f172a]">
              Delete Broadcast Permanently?
            </h3>
            <p className="mb-0 mt-[10px] text-[13px] leading-[20px] text-[#475569]">
              Deleting <strong>&quot;{confirmDeleteLive.title}&quot;</strong>{" "}
              will permanently remove its broadcast record, live chat messages,
              and cloud/local VOD media files. This action cannot be undone.
            </p>
            <div className="mt-[20px] flex items-center justify-end gap-[10px]">
              <button
                type="button"
                disabled={deletingLive}
                onClick={() => setConfirmDeleteLive(null)}
                className="rounded-full bg-[#f1f5f9] px-[18px] py-[10px] text-[13px] font-bold text-[#475569] hover:bg-[#e2e8f0]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingLive}
                onClick={() => void handleConfirmDeleteBroadcast()}
                className="rounded-full bg-[#e11d48] px-[20px] py-[10px] text-[13px] font-extrabold text-white hover:bg-[#be123c] disabled:opacity-60"
              >
                {deletingLive ? "Deleting..." : "Delete Forever"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
