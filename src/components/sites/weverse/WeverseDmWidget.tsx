"use client";

import { ImagePlus, ArrowLeft, Minus, Send, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  dmApi,
  postApi,
  resolveSlugForFandomName,
  type DmArtistItemDto,
  type DmMessageDto,
  type DmRoomSummaryDto,
} from "@/lib/api";
import type { DemoUser } from "./WeverseAppProvider";

export type DmWidgetMode =
  | "closed"
  | "minimized"
  | "home"
  | "artist-list"
  | "chat";

export interface DmSseEventPayload {
  type: "DM_MESSAGE" | "DM_READ" | "DM_LIKED";
  roomId?: number;
  message?: DmMessageDto;
  messageId?: number;
  artistLiked?: boolean;
  remainingFanMessages?: number;
  totalUnreadCount?: number;
  seq: number;
}

interface WeverseDmWidgetProps {
  mode: DmWidgetMode;
  selectedTab: string;
  activeRoomId: number | null;
  rooms: DmRoomSummaryDto[];
  artists: DmArtistItemDto[];
  totalUnreadCount: number;
  lastSseEvent: DmSseEventPayload | null;
  currentUser: DemoUser | null;
  onModeChange: (mode: DmWidgetMode) => void;
  onSelectTab: (tab: string) => void;
  onSelectArtist: (artist: DmArtistItemDto) => void;
  onSelectRoom: (roomId: number) => void;
  onBackFromChat: () => void;
  onRefreshDmData: () => Promise<void>;
  onOpenEditNickname: (fandomName: string) => void;
  onRequestLogin: (onSuccess?: () => void) => void;
  onShowToast: (msg: string) => void;
}

function formatDmTime(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function WeverseDmWidget({
  mode,
  selectedTab,
  activeRoomId,
  rooms,
  artists,
  totalUnreadCount,
  lastSseEvent,
  currentUser,
  onModeChange,
  onSelectTab,
  onSelectArtist,
  onSelectRoom,
  onBackFromChat,
  onRefreshDmData,
  onOpenEditNickname,
  onRequestLogin,
  onShowToast,
}: WeverseDmWidgetProps) {
  const [homeTab, setHomeTab] = useState<"chats" | "studio">("chats");
  const [artistSearch, setArtistSearch] = useState("");

  // Chat state
  const [chatRoom, setChatRoom] = useState<DmRoomSummaryDto | null>(null);
  const [messages, setMessages] = useState<DmMessageDto[]>([]);
  const [remainingFanMessages, setRemainingFanMessages] = useState<number>(3);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [composerText, setComposerText] = useState("");
  const [composerMediaUrl, setComposerMediaUrl] = useState<string | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [mutingAction, setMutingAction] = useState(false);

  // Artist Studio state
  const [studioInfo, setStudioInfo] = useState<DmArtistItemDto | null>(null);
  const [studioStatusDraft, setStudioStatusDraft] = useState("");
  const [studioAllowReplies, setStudioAllowReplies] = useState(true);
  const [broadcastText, setBroadcastText] = useState("");
  const [broadcastMediaUrl, setBroadcastMediaUrl] = useState<string | null>(null);
  const [studioReplies, setStudioReplies] = useState<DmMessageDto[]>([]);
  const [studioLoading, setStudioLoading] = useState(false);
  const [studioBusy, setStudioBusy] = useState(false);
  const [replyingToFanId, setReplyingToFanId] = useState<number | null>(null);
  const [directReplyText, setDirectReplyText] = useState("");

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatFileInputRef = useRef<HTMLInputElement | null>(null);
  const broadcastFileInputRef = useRef<HTMLInputElement | null>(null);

  const isArtistUser = currentUser?.role?.toUpperCase() === "ARTIST";

  const scrollChatToBottom = useCallback(() => {
    window.setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 40);
  }, []);

  // Load room messages when chat opens or activeRoomId changes
  const loadActiveRoomMessages = useCallback(
    async (roomId: number, markRead: boolean) => {
      setLoadingMessages(true);
      try {
        const res = await dmApi.getRoomMessages(roomId, { page: 0, size: 50 });
        setChatRoom(res.room);
        setMessages(res.messages.items ?? res.messages.content ?? []);
        setRemainingFanMessages(res.remainingFanMessages ?? res.room.remainingFanMessages ?? 3);
        if (markRead) {
          await dmApi.markRoomRead(roomId).catch(() => { });
          void onRefreshDmData();
        }
        scrollChatToBottom();
      } catch (err) {
        onShowToast(
          err instanceof Error ? err.message : "Could not load conversation."
        );
      } finally {
        setLoadingMessages(false);
      }
    },
    [onRefreshDmData, onShowToast, scrollChatToBottom]
  );

  useEffect(() => {
    if (mode !== "chat" || activeRoomId == null) return;
    setComposerText("");
    setComposerMediaUrl(null);
    void loadActiveRoomMessages(activeRoomId, true);
  }, [mode, activeRoomId, loadActiveRoomMessages]);

  // Keep chatRoom metadata synced with latest rooms list (e.g. nickname update or mute state)
  useEffect(() => {
    if (activeRoomId == null) return;
    const match = rooms.find((r) => r.roomId === activeRoomId);
    if (match) {
      setChatRoom((prev) => (prev ? { ...prev, ...match } : match));
    }
  }, [rooms, activeRoomId]);

  // React to real-time SSE events in active chat or artist studio
  useEffect(() => {
    if (!lastSseEvent) return;

    if (
      lastSseEvent.type === "DM_MESSAGE" &&
      lastSseEvent.message &&
      mode === "chat" &&
      activeRoomId != null &&
      lastSseEvent.roomId === activeRoomId
    ) {
      const incoming = lastSseEvent.message;
      setMessages((prev) => {
        if (prev.some((m) => m.id === incoming.id)) return prev;
        return [...prev, incoming];
      });
      if (!incoming.mine) {
        void dmApi.markRoomRead(activeRoomId).catch(() => { });
        // Artist message resets fan reply allowance to 3
        if (chatRoom?.type === "ARTIST_CHANNEL") {
          setRemainingFanMessages(3);
        }
      }
      scrollChatToBottom();
    }

    if (
      lastSseEvent.type === "DM_LIKED" &&
      mode === "chat" &&
      activeRoomId != null &&
      lastSseEvent.roomId === activeRoomId &&
      lastSseEvent.messageId != null
    ) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === lastSseEvent.messageId
            ? { ...m, artistLiked: Boolean(lastSseEvent.artistLiked) }
            : m
        )
      );
      if (typeof lastSseEvent.remainingFanMessages === "number") {
        setRemainingFanMessages(lastSseEvent.remainingFanMessages);
      }
    }
  }, [lastSseEvent, mode, activeRoomId, chatRoom?.type, scrollChatToBottom]);

  // Load Artist Studio data when artist switches to studio tab
  const loadArtistStudio = useCallback(async () => {
    if (!isArtistUser) return;
    setStudioLoading(true);
    try {
      const [studio, repliesPage] = await Promise.all([
        dmApi.getArtistStudio(),
        dmApi.getArtistReplies({ page: 0, size: 30 }),
      ]);
      setStudioInfo(studio);
      setStudioStatusDraft(studio.statusText ?? "");
      setStudioAllowReplies(studio.allowFanReplies);
      setStudioReplies(repliesPage.items ?? repliesPage.content ?? []);
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not load Artist DM Studio."
      );
    } finally {
      setStudioLoading(false);
    }
  }, [isArtistUser, onShowToast]);

  useEffect(() => {
    if (mode === "home" && isArtistUser && homeTab === "studio") {
      void loadArtistStudio();
    }
  }, [mode, isArtistUser, homeTab, loadArtistStudio]);

  // Reset studio tab if user logs out or switches away from artist
  useEffect(() => {
    if (!isArtistUser && homeTab === "studio") {
      setHomeTab("chats");
    }
  }, [isArtistUser, homeTab]);

  // Dynamic community tabs for Artist List view
  const communityTabs = useMemo(() => {
    const names = Array.from(
      new Set(artists.map((a) => a.fandomName).filter(Boolean))
    );
    return ["Recommended", ...names];
  }, [artists]);

  const filteredArtists = useMemo(() => {
    const kw = artistSearch.trim().toLowerCase();
    return artists.filter((a) => {
      if (selectedTab && selectedTab !== "Recommended") {
        const matchesTab =
          a.fandomName.toLowerCase() === selectedTab.toLowerCase() ||
          a.stageName.toLowerCase() === selectedTab.toLowerCase() ||
          resolveSlugForFandomName(a.fandomName) ===
          resolveSlugForFandomName(selectedTab);
        if (!matchesTab) return false;
      }
      if (!kw) return true;
      return (
        a.stageName.toLowerCase().includes(kw) ||
        a.fandomName.toLowerCase().includes(kw)
      );
    });
  }, [artists, selectedTab, artistSearch]);

  if (mode === "closed") return null;

  if (mode === "minimized") {
    return (
      <div className="fixed bottom-[20px] right-[20px] z-[130] flex items-center gap-[8px] rounded-full border border-[#d9ecee] bg-white px-[14px] py-[8px] shadow-[0_8px_28px_rgba(0,0,0,0.16)]">
        <button
          type="button"
          onClick={() => onModeChange("home")}
          className="flex items-center gap-[8px] bg-transparent text-[13px] font-extrabold text-[#111111]"
        >
          <span>IllitOne DM</span>
          {currentUser && totalUnreadCount > 0 && (
            <span className="rounded-full bg-[#e53955] px-[7px] py-[2px] text-[11px] font-bold text-white">
              {totalUnreadCount > 99 ? "99+" : totalUnreadCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => onModeChange("closed")}
          aria-label="Close DM widget"
          className="flex h-[22px] w-[22px] items-center justify-center rounded-full text-[#777777] hover:bg-[#f2f3f6] hover:text-[#111111]"
        >
          <X className="h-[14px] w-[14px]" />
        </button>
      </div>
    );
  }

  const handleUploadImage = async (
    file: File,
    target: "chat" | "broadcast"
  ) => {
    setUploadingMedia(true);
    try {
      const uploaded = await postApi.uploadMedia(file, "posts");
      if (target === "chat") {
        setComposerMediaUrl(uploaded.mediaUrl);
      } else {
        setBroadcastMediaUrl(uploaded.mediaUrl);
      }
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not upload image."
      );
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeRoomId == null || sendingMessage) return;
    const content = composerText.trim();
    if (!content && !composerMediaUrl) return;

    setSendingMessage(true);
    try {
      const sent = await dmApi.sendRoomMessage(activeRoomId, {
        content: content || undefined,
        mediaUrl: composerMediaUrl || undefined,
      });
      setMessages((prev) =>
        prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]
      );
      setComposerText("");
      setComposerMediaUrl(null);
      if (chatRoom?.type === "ARTIST_CHANNEL") {
        setRemainingFanMessages((prev) => Math.max(0, prev - 1));
      }
      void onRefreshDmData();
      scrollChatToBottom();
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not send message."
      );
    } finally {
      setSendingMessage(false);
    }
  };

  const handleToggleMute = async () => {
    if (!chatRoom || chatRoom.type !== "ARTIST_CHANNEL" || mutingAction) return;
    setMutingAction(true);
    try {
      const nextMuted = !chatRoom.muted;
      await dmApi.muteArtist(chatRoom.partnerUserId, nextMuted);
      setChatRoom((prev) => (prev ? { ...prev, muted: nextMuted } : prev));
      await onRefreshDmData();
      onShowToast(nextMuted ? "Muted DM notifications" : "Unmuted DM notifications");
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not update mute setting."
      );
    } finally {
      setMutingAction(false);
    }
  };

  const handleUnsubscribe = async () => {
    if (!chatRoom || chatRoom.type !== "ARTIST_CHANNEL" || mutingAction) return;
    setMutingAction(true);
    try {
      await dmApi.unsubscribeArtist(chatRoom.partnerUserId);
      onShowToast(`Unsubscribed from ${chatRoom.partnerName} DM`);
      await onRefreshDmData();
      onBackFromChat();
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not unsubscribe."
      );
    } finally {
      setMutingAction(false);
    }
  };

  const handleSaveStudioSettings = async () => {
    if (studioBusy) return;
    setStudioBusy(true);
    try {
      const updated = await dmApi.updateArtistSettings({
        statusText: studioStatusDraft.trim(),
        allowFanReplies: studioAllowReplies,
      });
      setStudioInfo(updated);
      onShowToast("Artist DM settings saved");
      await onRefreshDmData();
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not save settings."
      );
    } finally {
      setStudioBusy(false);
    }
  };

  const handleToggleAllowReplies = async () => {
    if (studioBusy) return;
    const nextAllow = !studioAllowReplies;
    setStudioAllowReplies(nextAllow);
    setStudioBusy(true);
    try {
      const updated = await dmApi.updateArtistSettings({
        allowFanReplies: nextAllow,
      });
      setStudioInfo(updated);
      onShowToast(nextAllow ? "Fan replies enabled" : "Fan replies paused");
      await onRefreshDmData();
    } catch (err) {
      setStudioAllowReplies(!nextAllow);
      onShowToast(
        err instanceof Error ? err.message : "Could not update reply toggle."
      );
    } finally {
      setStudioBusy(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (studioBusy) return;
    const content = broadcastText.trim();
    if (!content && !broadcastMediaUrl) return;
    setStudioBusy(true);
    try {
      await dmApi.sendBroadcast({
        content: content || undefined,
        mediaUrl: broadcastMediaUrl || undefined,
      });
      setBroadcastText("");
      setBroadcastMediaUrl(null);
      onShowToast("Broadcast sent to all active subscribers");
      await onRefreshDmData();
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not send broadcast."
      );
    } finally {
      setStudioBusy(false);
    }
  };

  const handleArtistToggleLike = async (messageId: number) => {
    try {
      const updated = await dmApi.toggleLikeMessage(messageId);
      setStudioReplies((prev) =>
        prev.map((m) => (m.id === messageId ? updated : m))
      );
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not update like."
      );
    }
  };

  const handleArtistReplyToFan = async (fanUserId: number) => {
    const content = directReplyText.trim();
    if (!content || studioBusy) return;
    setStudioBusy(true);
    try {
      await dmApi.replyToFan(fanUserId, { content });
      setDirectReplyText("");
      setReplyingToFanId(null);
      onShowToast("Sent 1:1 reply to fan");
      await onRefreshDmData();
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not reply to fan."
      );
    } finally {
      setStudioBusy(false);
    }
  };

  const handleArtistBlockFan = async (fanUserId: number) => {
    if (studioBusy) return;
    setStudioBusy(true);
    try {
      await dmApi.blockSubscriber(fanUserId, true);
      setStudioReplies((prev) => prev.filter((m) => m.senderId !== fanUserId));
      onShowToast("Subscriber blocked from DM replies");
      await onRefreshDmData();
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Could not block subscriber."
      );
    } finally {
      setStudioBusy(false);
    }
  };

  const isArtistChannel = chatRoom?.type === "ARTIST_CHANNEL";
  const isChatInputDisabled =
    sendingMessage ||
    uploadingMedia ||
    (isArtistChannel &&
      (!chatRoom?.allowFanReplies || remainingFanMessages <= 0));

  return (
    <aside
      aria-label="IllitOne DM"
      className="fixed bottom-[16px] right-[16px] z-[135] flex h-[590px] max-h-[calc(100vh-32px)] w-[390px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-[20px] border border-black/[0.08] bg-white shadow-[0_20px_60px_rgba(0,0,0,0.22)]"
    >
      {/* Top Bar */}
      <header className="flex shrink-0 items-center justify-between border-b border-[#f0f1f4] bg-white px-[14px] py-[12px]">
        <div className="flex min-w-0 items-center gap-[8px]">
          {(mode === "artist-list" || mode === "chat") && (
            <button
              type="button"
              onClick={
                mode === "chat" ? onBackFromChat : () => onModeChange("home")
              }
              aria-label="Back"
              className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full text-[#333333] hover:bg-[#f2f3f6]"
            >
              <ArrowLeft className="h-[18px] w-[18px]" />
            </button>
          )}
          {mode === "chat" && chatRoom ? (
            <div className="flex min-w-0 items-center gap-[9px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  chatRoom.partnerAvatar || "/sites/weverse/dm/illit.webp"
                }
                alt={chatRoom.partnerName}
                className="h-[32px] w-[32px] shrink-0 rounded-full object-cover border border-[#eceef2]"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-[5px]">
                  <strong className="truncate text-[14px] font-bold text-[#111111]">
                    {chatRoom.partnerName}
                  </strong>
                  <span className="shrink-0 rounded-full bg-[#eefafb] px-[7px] py-[1px] text-[10px] font-bold text-[#008f97]">
                    {chatRoom.type === "DIRECT"
                      ? "Direct 1:1"
                      : chatRoom.fandomName || "Artist"}
                  </span>
                </div>
                {chatRoom.statusText && isArtistChannel && (
                  <p className="m-0 truncate text-[11px] text-[#666666]">
                    {chatRoom.statusText}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-[8px]">
              <h2 className="m-0 text-[16px] font-extrabold text-[#111111]">
                {mode === "artist-list" ? "Select an Artist" : "IllitOne DM"}
              </h2>
              {currentUser && totalUnreadCount > 0 && mode === "home" && (
                <span className="rounded-full bg-[#e53955] px-[7px] py-[2px] text-[10px] font-bold text-white">
                  {totalUnreadCount}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-[4px]">
          <button
            type="button"
            onClick={() => onModeChange("minimized")}
            aria-label="Minimize DM"
            className="flex h-[28px] w-[28px] items-center justify-center rounded-full text-[#666666] hover:bg-[#f2f3f6] hover:text-[#111111]"
          >
            <Minus className="h-[16px] w-[16px]" />
          </button>
          <button
            type="button"
            onClick={() => onModeChange("closed")}
            aria-label="Close DM"
            className="flex h-[28px] w-[28px] items-center justify-center rounded-full text-[#666666] hover:bg-[#f2f3f6] hover:text-[#111111]"
          >
            <X className="h-[16px] w-[16px]" />
          </button>
        </div>
      </header>

      {/* ==================== HOME VIEW ==================== */}
      {mode === "home" && (
        <div className="flex min-h-0 flex-1 flex-col bg-[#f8f9fb]">
          {isArtistUser && (
            <div className="grid grid-cols-2 border-b border-[#eceef2] bg-white px-[12px] pt-[8px]">
              <button
                type="button"
                onClick={() => setHomeTab("chats")}
                className={`border-b-2 pb-[8px] text-[13px] font-bold transition-colors ${homeTab === "chats"
                  ? "border-[#00cbd5] text-[#009ba3]"
                  : "border-transparent text-[#777777]"
                  }`}
              >
                Chats ({rooms.length})
              </button>
              <button
                type="button"
                onClick={() => setHomeTab("studio")}
                className={`border-b-2 pb-[8px] text-[13px] font-bold transition-colors ${homeTab === "studio"
                  ? "border-[#00cbd5] text-[#009ba3]"
                  : "border-transparent text-[#777777]"
                  }`}
              >
                Artist Studio
              </button>
            </div>
          )}

          {/* Artist Studio Tab */}
          {isArtistUser && homeTab === "studio" ? (
            <div className="min-h-0 flex-1 overflow-y-auto p-[14px] space-y-[14px]">
              {studioLoading && !studioInfo ? (
                <p className="py-[28px] text-center text-[13px] text-[#777777]">
                  Loading Artist DM Studio...
                </p>
              ) : (
                <>
                  {/* Status & Reply Toggle */}
                  <div className="rounded-[12px] border border-[#eceef2] bg-white p-[12px]">
                    <div className="flex items-center justify-between gap-[8px]">
                      <strong className="text-[13px] font-bold text-[#111111]">
                        DM Channel Status
                      </strong>
                      {studioInfo && (
                        <span className="text-[11px] font-semibold text-[#008f97]">
                          {studioInfo.subscriberCount} active subscribers
                        </span>
                      )}
                    </div>
                    <div className="mt-[8px] flex gap-[6px]">
                      <input
                        type="text"
                        value={studioStatusDraft}
                        onChange={(e) => setStudioStatusDraft(e.target.value)}
                        maxLength={255}
                        placeholder="Share a quick status message..."
                        className="h-[36px] min-w-0 flex-1 rounded-[8px] border border-[#dcdfe6] bg-[#fafbfc] px-[10px] text-[12px] text-[#111111] outline-none focus:border-[#00cbd5] focus:bg-white"
                      />
                      <button
                        type="button"
                        disabled={studioBusy}
                        onClick={() => void handleSaveStudioSettings()}
                        className="h-[36px] shrink-0 rounded-[8px] bg-[#111111] px-[12px] text-[12px] font-bold text-white hover:bg-[#2a2a2a] disabled:opacity-50"
                      >
                        Save
                      </button>
                    </div>
                    <div className="mt-[10px] flex items-center justify-between border-t border-[#f3f4f6] pt-[10px]">
                      <span className="text-[12px] font-medium text-[#444444]">
                        Allow fan replies
                      </span>
                      <button
                        type="button"
                        disabled={studioBusy}
                        onClick={() => void handleToggleAllowReplies()}
                        className={`rounded-full px-[10px] py-[4px] text-[11px] font-bold transition-colors ${studioAllowReplies
                          ? "bg-[#e3f9fa] text-[#008f97]"
                          : "bg-[#ffecee] text-[#c93344]"
                          }`}
                      >
                        {studioAllowReplies ? "Enabled" : "Paused"}
                      </button>
                    </div>
                  </div>

                  {/* Broadcast Composer */}
                  <form
                    onSubmit={handleSendBroadcast}
                    className="rounded-[12px] border border-[#eceef2] bg-white p-[12px]"
                  >
                    <div className="flex items-center justify-between gap-[8px]">
                      <strong className="text-[13px] font-bold text-[#111111]">
                        Broadcast to Subscribers
                      </strong>
                      <button
                        type="button"
                        onClick={() =>
                          setBroadcastText((prev) =>
                            prev.endsWith(" ") || prev === ""
                              ? `${prev}{{name}} `
                              : `${prev} {{name}}`
                          )
                        }
                        className="rounded-[6px] border border-[#cdecef] bg-[#f1fbfc] px-[8px] py-[3px] text-[11px] font-bold text-[#008f97] hover:bg-[#e1f7f9]"
                      >
                        Insert {"{{name}}"}
                      </button>
                    </div>
                    <p className="mt-[4px] mb-0 text-[11px] text-[#777777]">
                      {"{{name}}"} automatically displays each fan&apos;s community
                      nickname.
                    </p>
                    <textarea
                      value={broadcastText}
                      onChange={(e) => setBroadcastText(e.target.value)}
                      rows={3}
                      placeholder="Write a message to your subscribed fans..."
                      className="mt-[8px] w-full resize-none rounded-[8px] border border-[#dcdfe6] bg-[#fafbfc] p-[10px] text-[12px] text-[#111111] outline-none focus:border-[#00cbd5] focus:bg-white"
                    />
                    {broadcastMediaUrl && (
                      <div className="mt-[8px] flex items-center gap-[8px]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={broadcastMediaUrl}
                          alt="Broadcast attachment"
                          className="h-[48px] w-[48px] rounded-[6px] object-cover border border-[#eceef2]"
                        />
                        <button
                          type="button"
                          onClick={() => setBroadcastMediaUrl(null)}
                          className="text-[11px] font-semibold text-[#c93344] hover:underline"
                        >
                          Remove image
                        </button>
                      </div>
                    )}
                    <div className="mt-[8px] flex items-center justify-between">
                      <input
                        ref={broadcastFileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleUploadImage(file, "broadcast");
                          e.target.value = "";
                        }}
                      />
                      <button
                        type="button"
                        disabled={uploadingMedia}
                        onClick={() => broadcastFileInputRef.current?.click()}
                        className="inline-flex h-[32px] items-center gap-[5px] rounded-[8px] border border-[#e0e3e9] bg-white px-[10px] text-[11px] font-semibold text-[#444444] hover:bg-[#f6f7f9]"
                      >
                        <ImagePlus className="h-[14px] w-[14px]" />
                        <span>{uploadingMedia ? "Uploading..." : "Photo"}</span>
                      </button>
                      <button
                        type="submit"
                        disabled={
                          studioBusy ||
                          uploadingMedia ||
                          (!broadcastText.trim() && !broadcastMediaUrl)
                        }
                        className="h-[32px] rounded-[8px] bg-[#00cbd5] px-[14px] text-[12px] font-bold text-white hover:bg-[#00b6bf] disabled:bg-[#bce8eb]"
                      >
                        Send Broadcast
                      </button>
                    </div>
                  </form>

                  {/* Fan Replies Inbox */}
                  <div className="rounded-[12px] border border-[#eceef2] bg-white p-[12px]">
                    <strong className="text-[13px] font-bold text-[#111111]">
                      Fan Replies Inbox ({studioReplies.length})
                    </strong>
                    {studioReplies.length === 0 ? (
                      <p className="py-[16px] text-center text-[12px] text-[#888888]">
                        No fan replies yet.
                      </p>
                    ) : (
                      <div className="mt-[10px] space-y-[10px]">
                        {studioReplies.map((reply) => (
                          <div
                            key={reply.id}
                            className="rounded-[10px] border border-[#f0f1f4] bg-[#fafbfc] p-[10px]"
                          >
                            <div className="flex items-center justify-between gap-[6px]">
                              <div className="flex min-w-0 items-center gap-[6px]">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={
                                    reply.senderAvatar ||
                                    "/sites/weverse/dm/illit.webp"
                                  }
                                  alt={reply.senderName}
                                  className="h-[24px] w-[24px] rounded-full object-cover"
                                />
                                <strong className="truncate text-[12px] font-bold text-[#111111]">
                                  {reply.senderName}
                                </strong>
                              </div>
                              <span className="shrink-0 text-[10px] text-[#888888]">
                                {formatDmTime(reply.createdAt)}
                              </span>
                            </div>

                            {reply.content && (
                              <p className="mt-[6px] mb-0 whitespace-pre-wrap text-[12px] leading-[17px] text-[#222222]">
                                {reply.content}
                              </p>
                            )}
                            {reply.mediaUrl && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={reply.mediaUrl}
                                alt="Fan attachment"
                                className="mt-[6px] max-h-[120px] rounded-[8px] object-cover"
                              />
                            )}

                            <div className="mt-[8px] flex flex-wrap items-center gap-[6px]">
                              <button
                                type="button"
                                onClick={() => void handleArtistToggleLike(reply.id)}
                                className={`rounded-full px-[9px] py-[3px] text-[11px] font-bold transition-colors ${reply.artistLiked
                                  ? "bg-[#ffe8ee] text-[#d6335a]"
                                  : "border border-[#e0e3e9] bg-white text-[#555555] hover:bg-[#f3f4f6]"
                                  }`}
                              >
                                {reply.artistLiked ? "Liked" : "Like"}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyingToFanId((prev) =>
                                    prev === reply.senderId ? null : reply.senderId
                                  );
                                  setDirectReplyText("");
                                }}
                                className="rounded-full border border-[#e0e3e9] bg-white px-[9px] py-[3px] text-[11px] font-bold text-[#333333] hover:bg-[#f3f4f6]"
                              >
                                Reply 1:1
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleArtistBlockFan(reply.senderId)
                                }
                                className="ml-auto rounded-full px-[8px] py-[3px] text-[11px] font-semibold text-[#c93344] hover:bg-[#fff0f2]"
                              >
                                Block
                              </button>
                            </div>

                            {replyingToFanId === reply.senderId && (
                              <div className="mt-[8px] flex gap-[6px]">
                                <input
                                  type="text"
                                  value={directReplyText}
                                  onChange={(e) =>
                                    setDirectReplyText(e.target.value)
                                  }
                                  placeholder={`Reply to ${reply.senderName}...`}
                                  className="h-[32px] min-w-0 flex-1 rounded-[8px] border border-[#dcdfe6] bg-white px-[9px] text-[12px] outline-none focus:border-[#00cbd5]"
                                />
                                <button
                                  type="button"
                                  disabled={studioBusy || !directReplyText.trim()}
                                  onClick={() =>
                                    void handleArtistReplyToFan(reply.senderId)
                                  }
                                  className="h-[32px] rounded-[8px] bg-[#00cbd5] px-[10px] text-[11px] font-bold text-white disabled:bg-[#bce8eb]"
                                >
                                  Send
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          ) : (
            /* Regular Chats Home View */
            <div className="min-h-0 flex-1 overflow-y-auto p-[14px] space-y-[14px]">
              {!currentUser ? (
                <div className="rounded-[14px] border border-[#e5e8ef] bg-white p-[18px] text-center">
                  <p className="m-0 text-[14px] font-bold text-[#111111]">
                    Connect with Artists & Mutual Friends
                  </p>
                  <p className="mt-[6px] mb-0 text-[12px] leading-[18px] text-[#666666]">
                    Log in to receive personalized DM updates or chat 1:1 with
                    mutual followers.
                  </p>
                  <div className="mt-[14px] flex justify-center gap-[8px]">
                    <button
                      type="button"
                      onClick={() => onRequestLogin()}
                      className="h-[36px] rounded-full bg-[#00cbd5] px-[18px] text-[13px] font-bold text-white hover:bg-[#00b6bf]"
                    >
                      Log in
                    </button>
                    <button
                      type="button"
                      onClick={() => onModeChange("artist-list")}
                      className="h-[36px] rounded-full border border-[#dce0e6] bg-white px-[14px] text-[13px] font-semibold text-[#333333] hover:bg-[#f4f5f7]"
                    >
                      Browse Artists
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <strong className="text-[13px] font-bold text-[#222222]">
                      Recent Conversations
                    </strong>
                    <button
                      type="button"
                      onClick={() => onModeChange("artist-list")}
                      className="text-[12px] font-bold text-[#009ba3] hover:underline"
                    >
                      Explore Artists →
                    </button>
                  </div>

                  {rooms.length === 0 ? (
                    <div className="rounded-[14px] border border-[#e8eaef] bg-white p-[18px] text-center">
                      <p className="m-0 text-[13px] font-semibold text-[#333333]">
                        No active DM conversations yet
                      </p>
                      <p className="mt-[4px] mb-0 text-[12px] text-[#777777]">
                        Select an artist below to subscribe to their DM channel,
                        or message mutual followers from their profile.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-[8px]">
                      {rooms.map((room) => (
                        <button
                          key={room.roomId}
                          type="button"
                          onClick={() => onSelectRoom(room.roomId)}
                          className="flex w-full items-center gap-[10px] rounded-[12px] border border-[#eceef2] bg-white p-[11px] text-left transition-colors hover:border-[#b7ecef] hover:bg-[#fafefe]"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={
                              room.partnerAvatar ||
                              "/sites/weverse/dm/illit.webp"
                            }
                            alt={room.partnerName}
                            className="h-[42px] w-[42px] shrink-0 rounded-full object-cover border border-[#eceef2]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-[6px]">
                              <div className="flex min-w-0 items-center gap-[5px]">
                                <strong className="truncate text-[13px] font-bold text-[#111111]">
                                  {room.partnerName}
                                </strong>
                                <span className="shrink-0 rounded-full bg-[#f1f4f8] px-[6px] py-[1px] text-[10px] font-semibold text-[#555555]">
                                  {room.type === "DIRECT"
                                    ? "Direct"
                                    : room.fandomName || "Artist"}
                                </span>
                              </div>
                              <span className="shrink-0 text-[10px] text-[#888888]">
                                {formatDmTime(room.lastMessageAt)}
                              </span>
                            </div>
                            <div className="mt-[3px] flex items-center justify-between gap-[6px]">
                              <p className="m-0 truncate text-[12px] text-[#666666]">
                                {room.lastMessagePreview ||
                                  room.statusText ||
                                  "Start a conversation"}
                              </p>
                              {room.unreadCount > 0 && (
                                <span className="shrink-0 rounded-full bg-[#e53955] px-[6px] py-[1px] text-[10px] font-bold text-white">
                                  {room.unreadCount}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {artists.length > 0 && (
                <div className="pt-[4px]">
                  <div className="mb-[8px] flex items-center justify-between">
                    <strong className="text-[12px] font-bold text-[#555555]">
                      Available Artists
                    </strong>
                    <button
                      type="button"
                      onClick={() => onModeChange("artist-list")}
                      className="text-[11px] font-semibold text-[#009ba3] hover:underline"
                    >
                      View all ({artists.length})
                    </button>
                  </div>
                  <div className="space-y-[6px]">
                    {artists.slice(0, 4).map((artist) => (
                      <button
                        key={artist.artistUserId}
                        type="button"
                        onClick={() => onSelectArtist(artist)}
                        className="flex w-full items-center justify-between gap-[10px] rounded-[10px] border border-[#eceef2] bg-white px-[10px] py-[8px] text-left hover:bg-[#f9fcfd]"
                      >
                        <div className="flex min-w-0 items-center gap-[9px]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={
                              artist.avatar || "/sites/weverse/dm/illit.webp"
                            }
                            alt={artist.stageName}
                            className="h-[34px] w-[34px] shrink-0 rounded-full object-cover"
                          />
                          <div className="min-w-0">
                            <strong className="block truncate text-[13px] font-bold text-[#111111]">
                              {artist.stageName}
                            </strong>
                            <span className="block truncate text-[11px] text-[#666666]">
                              {artist.fandomName}
                            </span>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#eefafb] px-[10px] py-[4px] text-[11px] font-bold text-[#008f97]">
                          {artist.subscribed
                            ? "Open"
                            : artist.joinedFandom
                              ? "Subscribe"
                              : "Join & DM"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================== ARTIST LIST VIEW ==================== */}
      {mode === "artist-list" && (
        <div className="flex min-h-0 flex-1 flex-col bg-[#f8f9fb]">
          <div className="border-b border-[#eceef2] bg-white px-[14px] py-[10px]">
            <input
              type="search"
              value={artistSearch}
              onChange={(e) => setArtistSearch(e.target.value)}
              placeholder="Search artist or community..."
              className="h-[36px] w-full rounded-[10px] border border-[#dce0e6] bg-[#f7f8fa] px-[12px] text-[13px] text-[#111111] outline-none focus:border-[#00cbd5] focus:bg-white"
            />
            <div className="wev-no-scrollbar mt-[8px] flex gap-[6px] overflow-x-auto pb-[2px]">
              {communityTabs.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onSelectTab(tab)}
                  className={`shrink-0 rounded-full px-[11px] py-[4px] text-[11px] font-bold transition-colors ${selectedTab.toLowerCase() === tab.toLowerCase()
                    ? "bg-[#111111] text-white"
                    : "bg-[#f1f3f6] text-[#555555] hover:bg-[#e5e8ed]"
                    }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-[12px] space-y-[8px]">
            {filteredArtists.length === 0 ? (
              <p className="py-[32px] text-center text-[13px] text-[#777777]">
                No artists match your filter.
              </p>
            ) : (
              filteredArtists.map((artist) => (
                <button
                  key={artist.artistUserId}
                  type="button"
                  onClick={() => onSelectArtist(artist)}
                  className="flex w-full items-center justify-between gap-[10px] rounded-[12px] border border-[#eceef2] bg-white p-[10px] text-left transition-colors hover:border-[#b7ecef] hover:bg-[#fafefe]"
                >
                  <div className="flex min-w-0 items-center gap-[10px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={artist.avatar || "/sites/weverse/dm/illit.webp"}
                      alt={artist.stageName}
                      className="h-[40px] w-[40px] shrink-0 rounded-full object-cover border border-[#eceef2]"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-[6px]">
                        <strong className="truncate text-[13px] font-bold text-[#111111]">
                          {artist.stageName}
                        </strong>
                        <span className="shrink-0 rounded-[4px] bg-[#f2f4f8] px-[5px] py-[1px] text-[10px] font-semibold text-[#555555]">
                          {artist.fandomName}
                        </span>
                      </div>
                      <p className="mt-[2px] mb-0 truncate text-[11px] text-[#666666]">
                        {artist.statusText || "Available for IllitOne DM"}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-[10px] py-[5px] text-[11px] font-bold ${artist.subscribed
                      ? "bg-[#e3f9fa] text-[#008f97]"
                      : "bg-[#111111] text-white"
                      }`}
                  >
                    {artist.subscribed
                      ? "Open Chat"
                      : artist.joinedFandom
                        ? "Subscribe"
                        : "Join & DM"}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* ==================== CHAT VIEW ==================== */}
      {mode === "chat" && (
        <div className="flex min-h-0 flex-1 flex-col bg-[#f5f7fa]">
          {/* Artist Channel Metadata & Controls */}
          {chatRoom && isArtistChannel && (
            <div className="flex flex-wrap items-center justify-between gap-[6px] border-b border-[#e8ecf2] bg-white px-[12px] py-[7px] text-[11px]">
              <div className="flex items-center gap-[6px] min-w-0">
                <span className="truncate text-[#555555]">
                  Nickname:{" "}
                  <strong className="text-[#111111]">
                    {chatRoom.communityNickname || currentUser?.nickname}
                  </strong>
                </span>
                {chatRoom.fandomName && (
                  <button
                    type="button"
                    onClick={() => onOpenEditNickname(chatRoom.fandomName!)}
                    className="font-bold text-[#009ba3] hover:underline"
                  >
                    Edit
                  </button>
                )}
              </div>
              <div className="flex items-center gap-[8px]">
                <button
                  type="button"
                  disabled={mutingAction}
                  onClick={() => void handleToggleMute()}
                  className="font-semibold text-[#555555] hover:text-[#111111]"
                >
                  {chatRoom.muted ? "Unmute" : "Mute"}
                </button>
                <button
                  type="button"
                  disabled={mutingAction}
                  onClick={() => void handleUnsubscribe()}
                  className="font-semibold text-[#c93344] hover:underline"
                >
                  Unsubscribe
                </button>
              </div>
            </div>
          )}

          {/* Messages Scroll Area */}
          <div className="min-h-0 flex-1 overflow-y-auto px-[12px] py-[14px] space-y-[10px]">
            {loadingMessages && messages.length === 0 ? (
              <p className="py-[28px] text-center text-[12px] text-[#777777]">
                Loading messages...
              </p>
            ) : messages.length === 0 ? (
              <p className="py-[28px] text-center text-[12px] text-[#777777]">
                No messages yet. Say hello to {chatRoom?.partnerName ?? "your partner"}!
              </p>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.mine ? "items-end" : "items-start"
                    }`}
                >
                  {!msg.mine && (
                    <div className="mb-[3px] flex items-center gap-[5px]">
                      <span className="text-[11px] font-bold text-[#444444]">
                        {msg.senderName}
                      </span>
                      {msg.isBroadcast && (
                        <span className="rounded bg-[#eefafb] px-[5px] py-[1px] text-[9px] font-bold text-[#008f97]">
                          Broadcast
                        </span>
                      )}
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] rounded-[14px] px-[12px] py-[8px] text-[13px] leading-[18px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] ${msg.mine
                      ? "rounded-br-[4px] bg-[#00cbd5] text-white"
                      : "rounded-bl-[4px] bg-white text-[#111111] border border-[#eaedf2]"
                      }`}
                  >
                    {msg.mediaUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={msg.mediaUrl}
                        alt="DM attachment"
                        className="mb-[6px] max-h-[180px] w-full rounded-[8px] object-cover"
                      />
                    )}
                    {msg.content && (
                      <p className="m-0 whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>
                    )}
                  </div>

                  <div className="mt-[3px] flex items-center gap-[6px] text-[10px] text-[#888888]">
                    <span>{formatDmTime(msg.createdAt)}</span>
                    {msg.artistLiked && (
                      <span className="rounded-full bg-[#ffe8ee] px-[6px] py-[1px] font-bold text-[#d6335a]">
                        Liked by Artist
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Composer Footer */}
          <form
            onSubmit={handleSendChatMessage}
            className="shrink-0 border-t border-[#e8ecf2] bg-white px-[12px] py-[10px]"
          >
            {isArtistChannel && (
              <div className="mb-[6px] text-[11px] font-medium text-[#666666]">
                {!chatRoom?.allowFanReplies ? (
                  <span className="text-[#c93344]">
                    Artist has paused fan replies.
                  </span>
                ) : remainingFanMessages <= 0 ? (
                  <span className="text-[#c93344]">
                    0/3 fan replies left — unlocks when artist replies or likes a
                    message.
                  </span>
                ) : (
                  <span>
                    {remainingFanMessages}/3 consecutive replies available
                  </span>
                )}
              </div>
            )}

            {composerMediaUrl && (
              <div className="mb-[8px] flex items-center gap-[8px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={composerMediaUrl}
                  alt="Selected attachment"
                  className="h-[44px] w-[44px] rounded-[6px] object-cover border border-[#eceef2]"
                />
                <button
                  type="button"
                  onClick={() => setComposerMediaUrl(null)}
                  className="text-[11px] font-semibold text-[#c93344] hover:underline"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="flex items-center gap-[6px]">
              <input
                ref={chatFileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUploadImage(file, "chat");
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                disabled={isChatInputDisabled}
                onClick={() => chatFileInputRef.current?.click()}
                aria-label="Attach image"
                className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full border border-[#e0e3e9] bg-[#f8f9fb] text-[#555555] hover:bg-[#eef0f4] disabled:opacity-40"
              >
                <ImagePlus className="h-[16px] w-[16px]" />
              </button>
              <input
                type="text"
                value={composerText}
                disabled={isChatInputDisabled}
                onChange={(e) => setComposerText(e.target.value)}
                placeholder={
                  isChatInputDisabled && isArtistChannel
                    ? "Replies unavailable right now"
                    : "Write a message..."
                }
                className="h-[36px] min-w-0 flex-1 rounded-full border border-[#dce0e6] bg-[#f8f9fb] px-[14px] text-[13px] text-[#111111] outline-none focus:border-[#00cbd5] focus:bg-white disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={
                  isChatInputDisabled ||
                  (!composerText.trim() && !composerMediaUrl)
                }
                aria-label="Send message"
                className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full bg-[#00cbd5] text-white transition-colors hover:bg-[#00b6bf] disabled:bg-[#bce8eb]"
              >
                <Send className="h-[15px] w-[15px]" />
              </button>
            </div>
          </form>
        </div>
      )}
    </aside>
  );
}
