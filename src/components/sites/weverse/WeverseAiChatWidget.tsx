"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  ChevronLeft,
  Database,
  ExternalLink,
  History,
  Lock,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";
import {
  aiChatApi,
  AiApiError,
  resolveAiCitationHref,
  streamAiChat,
  type AiChatMessage,
  type AiChatSessionSummary,
  type AiCitation,
  type AiRagStats,
  type AiSourceType,
} from "@/lib/aiApi";
import { getStoredTokens } from "@/lib/api";

interface WeverseAiChatWidgetProps {
  user: {
    id?: number;
    nickname: string;
    email: string;
    role?: string;
  } | null;
  onRequestLogin: (onSuccess?: () => void) => void;
  onShowToast: (message: string) => void;
}

const MAX_INPUT_CHARS = 1500;

const SOURCE_FILTERS: Array<{
  key: "ALL" | AiSourceType;
  label: string;
}> = [
  { key: "ALL", label: "Tất cả" },
  { key: "ARTIST", label: "Nghệ sĩ" },
  { key: "FANDOM", label: "Fandom" },
  { key: "EVENT", label: "Sự kiện" },
  { key: "LIVESTREAM", label: "Live" },
  { key: "POST", label: "Bài viết" },
];

const SUGGESTED_PROMPTS = [
  "Cộng đồng nào có đông thành viên nhất?",
  "Top nghệ sĩ nhiều follower nhất hiện tại?",
  "Tôi đã tham gia những fandom nào?",
  "Sắp tới có sự kiện hoặc livestream nào không?",
];

const SOURCE_BADGE_STYLES: Record<string, string> = {
  COMPANY: "bg-slate-100 text-slate-700 border-slate-200",
  FANDOM: "bg-cyan-50 text-cyan-700 border-cyan-200",
  ARTIST: "bg-pink-50 text-pink-700 border-pink-200",
  EVENT: "bg-amber-50 text-amber-700 border-amber-200",
  LIVESTREAM: "bg-rose-50 text-rose-700 border-rose-200",
  POST: "bg-indigo-50 text-indigo-700 border-indigo-200",
  KNOWLEDGE_DOC: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const SOURCE_LABELS: Record<string, string> = {
  COMPANY: "Company",
  FANDOM: "Fandom",
  ARTIST: "Artist",
  EVENT: "Event",
  LIVESTREAM: "Live",
  POST: "Post",
  KNOWLEDGE_DOC: "Doc",
};

function parseCitationNumbers(inner: string): number[] {
  const nums: number[] = [];
  for (const rawPart of inner.split(/[,;]+/)) {
    const part = rawPart.trim();
    if (!part) continue;
    const rangeMatch = /^(\d+)\s*[-–]\s*(\d+)$/.exec(part);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (start >= 1 && end >= start && end <= start + 20) {
        for (let n = start; n <= end; n += 1) {
          nums.push(n);
        }
      }
    } else if (/^\d+$/.test(part)) {
      const val = Number(part);
      if (val >= 1 && val <= 100) {
        nums.push(val);
      }
    }
  }
  return nums;
}

function getUsedCitations(
  content: string,
  citations: AiCitation[]
): AiCitation[] {
  if (citations.length === 0) return [];
  const used = new Set<number>();
  const regex = /\[([\d,\s;\-–]+)\]/g;
  let match: RegExpExecArray | null = regex.exec(content);
  while (match !== null) {
    for (const n of parseCitationNumbers(match[1])) {
      used.add(n);
    }
    match = regex.exec(content);
  }
  if (used.size === 0) return [];
  return citations.filter((c) => used.has(c.index));
}

function renderInlineFormatted(
  text: string,
  citations: AiCitation[],
  keyPrefix: string
): ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[\d,\s;\-–]+\])/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-[#111111]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={key}
          className="rounded bg-black/[0.06] px-[4px] py-[1px] font-mono text-[11.5px] text-[#111111]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const citeMatch = /^\[([\d,\s;\-–]+)\]$/.exec(part);
    if (citeMatch) {
      const nums = parseCitationNumbers(citeMatch[1]);
      const matchedItems = nums
        .map((n) => citations.find((c) => c.index === n))
        .filter((item): item is AiCitation => Boolean(item));
      if (matchedItems.length > 0) {
        const badgeClass =
          "mx-[1px] inline-flex items-center rounded-full bg-[#e6fafb] px-[5px] py-[0.5px] text-[10px] font-bold text-[#008d94] align-baseline border border-[#bceff2]";
        return (
          <span key={key} className="inline-flex flex-wrap items-baseline">
            {matchedItems.map((matched, mIdx) => {
              const href = resolveAiCitationHref(matched);
              const subKey = `${key}-c-${matched.index}-${mIdx}`;
              if (href) {
                return (
                  <Link
                    key={subKey}
                    href={href}
                    title={matched.title}
                    className={`${badgeClass} hover:bg-[#cdf4f6]`}
                  >
                    {matched.index}
                  </Link>
                );
              }
              return (
                <span key={subKey} title={matched.title} className={badgeClass}>
                  {matched.index}
                </span>
              );
            })}
          </span>
        );
      }
    }
    return <span key={key}>{part}</span>;
  });
}

function RichMessageBody({
  content,
  citations,
}: {
  content: string;
  citations: AiCitation[];
}) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (idx: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul
        key={`ul-${idx}`}
        className="my-[4px] list-disc space-y-[3px] pl-[18px]"
      >
        {listItems.map((item, liIdx) => (
          <li key={`li-${idx}-${liIdx}`}>
            {renderInlineFormatted(item, citations, `li-${idx}-${liIdx}`)}
          </li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    const bulletMatch = /^(?:[-*•]|\d+\.)\s+(.*)$/.exec(trimmed);
    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      return;
    }
    flushList(idx);
    if (!trimmed) {
      blocks.push(<div key={`sp-${idx}`} className="h-[6px]" />);
      return;
    }
    blocks.push(
      <p key={`p-${idx}`} className="m-0 break-words">
        {renderInlineFormatted(rawLine, citations, `p-${idx}`)}
      </p>
    );
  });
  flushList(lines.length);

  return <div className="space-y-[2px] leading-[1.52]">{blocks}</div>;
}

function formatShortTime(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
    });
  } catch {
    return "";
  }
}

export function WeverseAiChatWidget({
  user,
  onRequestLogin,
  onShowToast,
}: WeverseAiChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"chat" | "history">("chat");
  const [sessions, setSessions] = useState<AiChatSessionSummary[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<"ALL" | AiSourceType>(
    "ALL"
  );
  const [isStreaming, setIsStreaming] = useState(false);
  const [statusText, setStatusText] = useState<string>("Đang suy nghĩ...");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [stats, setStats] = useState<AiRagStats | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const isAdmin = useMemo(
    () => (user?.role || "").toUpperCase() === "ADMIN",
    [user?.role]
  );

  const userIdentityKey = user ? `${user.id ?? "demo"}:${user.email}` : "guest";
  const prevIdentityRef = useRef<string>(userIdentityKey);

  // Abort in-flight streams and reset conversation state whenever user logs out or switches accounts.
  useEffect(() => {
    if (prevIdentityRef.current === userIdentityKey) return;
    prevIdentityRef.current = userIdentityKey;
    abortRef.current?.abort();
    abortRef.current = null;
    queueMicrotask(() => {
      setSessions([]);
      setActiveSessionId(null);
      setMessages([]);
      setErrorBanner(null);
      setIsStreaming(false);
      setStats(null);
      setView("chat");
    });
  }, [userIdentityKey]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!open || view !== "chat") return;
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, open, view, isStreaming]);

  const loadSessions = useCallback(async () => {
    if (!user || !getStoredTokens()?.accessToken) return;
    setLoadingSessions(true);
    try {
      const list = await aiChatApi.listSessions(30);
      setSessions(list);
    } catch (err) {
      if (err instanceof AiApiError && err.status !== 401) {
        setErrorBanner(err.message);
      }
    } finally {
      setLoadingSessions(false);
    }
  }, [user]);

  const loadAdminStats = useCallback(async () => {
    if (!isAdmin || !getStoredTokens()?.accessToken) return;
    try {
      const data = await aiChatApi.getAdminStats();
      setStats(data);
    } catch {
      // non-blocking stats pill
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!open || !user || !getStoredTokens()?.accessToken) return;
    void loadSessions();
    if (isAdmin) {
      void loadAdminStats();
    }
  }, [open, user, isAdmin, loadSessions, loadAdminStats]);

  const handleOpenSession = async (sessionId: string) => {
    if (isStreaming) return;
    setErrorBanner(null);
    try {
      const detail = await aiChatApi.getSession(sessionId);
      setActiveSessionId(detail.id);
      setMessages(detail.messages);
      setView("chat");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Không tải được phiên chat.";
      setErrorBanner(msg);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      await aiChatApi.deleteSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (activeSessionId === sessionId) {
        setActiveSessionId(null);
        setMessages([]);
      }
      onShowToast("Đã xóa cuộc trò chuyện AI.");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Không thể xóa phiên chat.";
      onShowToast(msg);
    }
  };

  const handleNewChat = () => {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
    }
    setActiveSessionId(null);
    setMessages([]);
    setErrorBanner(null);
    setView("chat");
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const handleAdminSync = async () => {
    if (!isAdmin || syncing) return;
    setSyncing(true);
    setErrorBanner(null);
    try {
      const run = await aiChatApi.triggerAdminSync();
      onShowToast(
        `RAG Sync xong: +${run.inserted} mới, ~${run.updated} cập nhật, ${run.skipped} giữ nguyên, -${run.deleted} xóa (${run.chunksEmbedded} chunks).`
      );
      void loadAdminStats();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Không thể đồng bộ dữ liệu RAG.";
      setErrorBanner(msg);
      onShowToast(msg);
    } finally {
      setSyncing(false);
    }
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || isStreaming) return;

    if (!user) {
      onRequestLogin(() => setOpen(true));
      return;
    }

    if (text.length > MAX_INPUT_CHARS) {
      setErrorBanner(`Tin nhắn tối đa ${MAX_INPUT_CHARS} ký tự.`);
      return;
    }

    setErrorBanner(null);
    setView("chat");
    if (!overrideText) {
      setInput("");
    }

    const tempUserId = `temp-user-${Date.now()}`;
    const tempAssistantId = `temp-ai-${Date.now()}`;
    const nowIso = new Date().toISOString();

    setMessages((prev) => [
      ...prev,
      {
        id: tempUserId,
        role: "user",
        content: text,
        citations: [],
        createdAt: nowIso,
      },
      {
        id: tempAssistantId,
        role: "assistant",
        content: "",
        citations: [],
        createdAt: nowIso,
      },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);
    setStatusText("Đang phân tích câu hỏi...");

    let streamedCitations: AiCitation[] = [];
    let resolvedSessionId = activeSessionId;

    try {
      await streamAiChat({
        message: text,
        sessionId: activeSessionId,
        sourceTypes: selectedFilter === "ALL" ? null : [selectedFilter],
        signal: controller.signal,
        onSession: ({ sessionId, userMessage }) => {
          resolvedSessionId = sessionId;
          setActiveSessionId(sessionId);
          setMessages((prev) =>
            prev.map((m) => (m.id === tempUserId ? userMessage : m))
          );
        },
        onStatus: (label) => {
          setStatusText(label);
        },
        onCitations: ({ citations }) => {
          streamedCitations = citations;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempAssistantId ? { ...m, citations } : m
            )
          );
        },
        onDelta: (delta) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempAssistantId
                ? {
                    ...m,
                    content: m.content + delta,
                    citations: streamedCitations,
                  }
                : m
            )
          );
        },
        onDone: ({ assistantMessage }) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === tempAssistantId ? assistantMessage : m))
          );
        },
      });

      if (resolvedSessionId) {
        void loadSessions();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : "Đã xảy ra lỗi khi trò chuyện với AI.";
      setErrorBanner(message);
      setMessages((prev) =>
        prev.filter((m) => !(m.id === tempAssistantId && !m.content.trim()))
      );
      if (err instanceof AiApiError && err.status === 401) {
        onRequestLogin(() => setOpen(true));
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsStreaming(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Mở trợ lý AI Weverse"
        className="fixed bottom-[20px] left-[20px] z-[128] flex items-center gap-[8px] rounded-full border border-[#c6eff2] bg-white px-[15px] py-[9px] text-[13px] font-bold text-[#111111] shadow-[0_8px_28px_rgba(0,0,0,0.16)] transition-all hover:-translate-y-[1px] hover:border-[#00cbd5] hover:shadow-[0_10px_30px_rgba(0,203,213,0.24)]"
      >
        <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-gradient-to-br from-[#00cbd5] to-[#009ea8] text-white">
          <Sparkles className="h-[14px] w-[14px]" />
        </span>
        <span>Weverse AI</span>
        {!user && <Lock className="h-[12px] w-[12px] text-[#7a7f87]" />}
      </button>
    );
  }

  return (
    <section
      role="dialog"
      aria-label="Weverse AI RAG Chatbot"
      className="fixed bottom-[16px] left-[16px] z-[136] flex h-[600px] max-h-[calc(100vh-32px)] w-[400px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-[20px] border border-black/[0.08] bg-white shadow-[0_20px_60px_rgba(0,0,0,0.22)]"
    >
      {/* Header */}
      <header className="flex items-center justify-between border-b border-black/[0.06] bg-gradient-to-r from-[#f2fcfd] via-white to-white px-[14px] py-[11px]">
        <div className="flex min-w-0 items-center gap-[9px]">
          {view === "history" ? (
            <button
              type="button"
              onClick={() => setView("chat")}
              aria-label="Quay lại chat"
              className="flex h-[30px] w-[30px] items-center justify-center rounded-full text-[#333333] hover:bg-black/[0.05]"
            >
              <ChevronLeft className="h-[18px] w-[18px]" />
            </button>
          ) : (
            <span className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#00cbd5] to-[#009ea8] text-white shadow-sm">
              <Sparkles className="h-[16px] w-[16px]" />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="m-0 truncate text-[14px] font-bold leading-[18px] text-[#111111]">
              {view === "history" ? "Lịch sử hội thoại" : "Weverse AI"}
            </h2>
            <p className="m-0 truncate text-[11px] text-[#666d76]">
              {view === "history"
                ? `${sessions.length} cuộc trò chuyện đã lưu`
                : isAdmin && stats
                  ? `Agentic RAG · ${stats.totalDocuments} tài liệu · SQL live`
                  : "Agentic RAG · Hỏi đáp & thống kê trực tiếp"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-[3px]">
          {user && isAdmin && (
            <button
              type="button"
              onClick={() => void handleAdminSync()}
              disabled={syncing}
              title="Đồng bộ dữ liệu PostgreSQL vào kho vector RAG (Admin)"
              className="flex h-[30px] items-center gap-[4px] rounded-full border border-[#bceff2] bg-[#e9fbfc] px-[9px] text-[11px] font-bold text-[#00828a] transition-colors hover:bg-[#d6f6f8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-[12px] w-[12px] ${syncing ? "animate-spin" : ""}`}
              />
              <span>{syncing ? "Sync..." : "Sync"}</span>
            </button>
          )}
          {user && (
            <>
              <button
                type="button"
                onClick={handleNewChat}
                title="Cuộc trò chuyện mới"
                className="flex h-[30px] w-[30px] items-center justify-center rounded-full text-[#444444] hover:bg-black/[0.06]"
              >
                <Plus className="h-[16px] w-[16px]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = view === "history" ? "chat" : "history";
                  setView(next);
                  if (next === "history") void loadSessions();
                }}
                title="Lịch sử chat"
                className={`flex h-[30px] w-[30px] items-center justify-center rounded-full hover:bg-black/[0.06] ${
                  view === "history"
                    ? "bg-[#e9fbfc] text-[#008d94]"
                    : "text-[#444444]"
                }`}
              >
                <History className="h-[15px] w-[15px]" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Đóng trợ lý AI"
            className="flex h-[30px] w-[30px] items-center justify-center rounded-full text-[#444444] hover:bg-black/[0.06]"
          >
            <X className="h-[16px] w-[16px]" />
          </button>
        </div>
      </header>

      {/* Body: strictly gated for logged-in users */}
      {!user ? (
        <div className="flex flex-1 flex-col items-center justify-center px-[28px] text-center">
          <div className="mb-[14px] flex h-[56px] w-[56px] items-center justify-center rounded-full bg-[#e9fbfc] text-[#00a6b0]">
            <Lock className="h-[24px] w-[24px]" />
          </div>
          <h3 className="m-0 text-[16px] font-bold text-[#111111]">
            Đăng nhập để dùng Weverse AI
          </h3>
          <p className="mb-0 mt-[8px] text-[13px] leading-[1.55] text-[#5e646d]">
            Tính năng hỏi đáp AI RAG chỉ dành cho thành viên đã đăng nhập. Đăng
            nhập để tra cứu nhanh nghệ sĩ, fandom, sự kiện, livestream và bài
            viết chính thức kèm lưu lịch sử chat.
          </p>
          <button
            type="button"
            onClick={() => onRequestLogin(() => setOpen(true))}
            className="mt-[20px] h-[42px] w-full max-w-[220px] rounded-full bg-[#00cbd5] text-[13.5px] font-bold text-white shadow-sm transition-colors hover:bg-[#00b5be]"
          >
            Đăng nhập ngay
          </button>
        </div>
      ) : view === "history" ? (
        <div className="flex-1 overflow-y-auto p-[12px]">
          {loadingSessions ? (
            <p className="py-[32px] text-center text-[13px] text-[#7a7f87]">
              Đang tải lịch sử...
            </p>
          ) : sessions.length === 0 ? (
            <div className="py-[48px] text-center">
              <p className="m-0 text-[13px] font-medium text-[#5e646d]">
                Bạn chưa có cuộc trò chuyện nào.
              </p>
              <button
                type="button"
                onClick={handleNewChat}
                className="mt-[12px] rounded-full border border-[#bceff2] bg-[#e9fbfc] px-[14px] py-[7px] text-[12px] font-bold text-[#008d94] hover:bg-[#d7f6f8]"
              >
                Bắt đầu chat mới
              </button>
            </div>
          ) : (
            <div className="space-y-[6px]">
              {sessions.map((session) => {
                const isActive = session.id === activeSessionId;
                return (
                  <div
                    key={session.id}
                    className={`group flex items-center justify-between gap-[8px] rounded-[12px] border px-[12px] py-[10px] transition-colors ${
                      isActive
                        ? "border-[#00cbd5] bg-[#f2fcfd]"
                        : "border-black/[0.06] bg-white hover:bg-[#f7f8fa]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleOpenSession(session.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="m-0 truncate text-[13px] font-semibold text-[#111111]">
                        {session.title}
                      </p>
                      <p className="m-0 mt-[2px] text-[11px] text-[#7a7f87]">
                        {session.messageCount} tin nhắn ·{" "}
                        {formatShortTime(session.updatedAt)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteSession(session.id)}
                      aria-label="Xóa phiên chat"
                      className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full text-[#8b929a] hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-[14px] w-[14px]" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Source type filter bar */}
          <div className="flex items-center gap-[5px] overflow-x-auto border-b border-black/[0.05] bg-[#fafbfc] px-[12px] py-[7px]">
            {SOURCE_FILTERS.map((f) => {
              const active = selectedFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setSelectedFilter(f.key)}
                  className={`shrink-0 rounded-full px-[10px] py-[4px] text-[11px] font-semibold transition-colors ${
                    active
                      ? "bg-[#111111] text-white"
                      : "border border-black/[0.08] bg-white text-[#525860] hover:border-[#00cbd5] hover:text-[#008d94]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-[12px] overflow-y-auto px-[14px] py-[14px]"
          >
            {messages.length === 0 ? (
              <div className="flex h-full flex-col justify-center">
                <div className="rounded-[16px] border border-[#d9f3f5] bg-[#f4fcfd] p-[14px]">
                  <p className="m-0 text-[13.5px] font-bold text-[#111111]">
                    Xin chào {user.nickname}!
                  </p>
                  <p className="mb-0 mt-[4px] text-[12px] leading-[1.5] text-[#4b525a]">
                    Mình tra cứu trực tiếp từ cơ sở dữ liệu nền tảng:{" "}
                    <strong>
                      nghệ sĩ, công ty, fandom, sự kiện/notice, livestream công
                      khai và bài đăng chính thức
                    </strong>
                    .
                  </p>
                  {isAdmin && stats && stats.totalChunks === 0 && (
                    <div className="mt-[10px] flex items-center gap-[6px] rounded-[10px] border border-amber-200 bg-amber-50 px-[10px] py-[7px] text-[11.5px] text-amber-800">
                      <Database className="h-[14px] w-[14px] shrink-0" />
                      <span>
                        Kho vector đang trống — bấm nút <strong>Sync</strong> ở
                        góc trên để nạp dữ liệu lần đầu.
                      </span>
                    </div>
                  )}
                </div>

                <p className="mb-[7px] mt-[14px] text-[11px] font-semibold uppercase tracking-wide text-[#7a7f87]">
                  Gợi ý câu hỏi
                </p>
                <div className="space-y-[6px]">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void handleSend(prompt)}
                      className="block w-full rounded-[12px] border border-black/[0.08] bg-white px-[12px] py-[9px] text-left text-[12.5px] text-[#222222] transition-colors hover:border-[#00cbd5] hover:bg-[#f4fcfd]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isUser = msg.role === "user";
                const isLastStreaming =
                  !isUser && isStreaming && idx === messages.length - 1;
                const visibleCitations = isUser
                  ? []
                  : getUsedCitations(msg.content, msg.citations);

                return (
                  <div
                    key={String(msg.id)}
                    className={`flex flex-col ${
                      isUser ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-[16px] px-[13px] py-[9px] text-[13px] ${
                        isUser
                          ? "rounded-br-[4px] bg-[#00cbd5] font-medium text-white"
                          : "rounded-bl-[4px] border border-black/[0.06] bg-[#f6f8fa] text-[#1a1d21]"
                      }`}
                    >
                      {isUser ? (
                        <p className="m-0 whitespace-pre-wrap break-words leading-[1.48]">
                          {msg.content}
                        </p>
                      ) : msg.content ? (
                        <RichMessageBody
                          content={msg.content}
                          citations={msg.citations}
                        />
                      ) : (
                        <span className="inline-flex items-center gap-[4px] text-[12px] text-[#6d747d]">
                          <span className="h-[6px] w-[6px] animate-bounce rounded-full bg-[#00cbd5]" />
                          <span className="h-[6px] w-[6px] animate-bounce rounded-full bg-[#00cbd5] [animation-delay:120ms]" />
                          <span className="h-[6px] w-[6px] animate-bounce rounded-full bg-[#00cbd5] [animation-delay:240ms]" />
                          <span className="ml-[4px]">{statusText}</span>
                        </span>
                      )}
                      {isLastStreaming && msg.content && (
                        <span className="ml-[2px] inline-block h-[13px] w-[2px] animate-pulse bg-[#00a6b0] align-middle" />
                      )}
                    </div>

                    {/* Citations strip (only sources actually cited in this answer) */}
                    {!isUser && visibleCitations.length > 0 && (
                      <div className="mt-[6px] flex max-w-[92%] flex-wrap gap-[5px]">
                        {visibleCitations.map((cite) => {
                          const href = resolveAiCitationHref(cite);
                          const typeKey = cite.sourceType.toUpperCase();
                          const badgeStyle =
                            SOURCE_BADGE_STYLES[typeKey] ||
                            "bg-slate-100 text-slate-700 border-slate-200";
                          const label = SOURCE_LABELS[typeKey] || typeKey;
                          const inner = (
                            <>
                              <span className="font-bold">[{cite.index}]</span>
                              <span className="opacity-75">{label}</span>
                              <span className="max-w-[140px] truncate font-medium">
                                {cite.title}
                              </span>
                              {href && (
                                <ExternalLink className="h-[10px] w-[10px] shrink-0 opacity-65" />
                              )}
                            </>
                          );
                          return href ? (
                            <Link
                              key={`${cite.sourceType}-${cite.sourceId}-${cite.index}`}
                              href={href}
                              title={`${cite.title} (score ${cite.score.toFixed(2)})`}
                              className={`inline-flex items-center gap-[4px] rounded-full border px-[8px] py-[2.5px] text-[10.5px] transition-opacity hover:opacity-80 ${badgeStyle}`}
                            >
                              {inner}
                            </Link>
                          ) : (
                            <span
                              key={`${cite.sourceType}-${cite.sourceId}-${cite.index}`}
                              title={`${cite.title} (score ${cite.score.toFixed(2)})`}
                              className={`inline-flex items-center gap-[4px] rounded-full border px-[8px] py-[2.5px] text-[10.5px] ${badgeStyle}`}
                            >
                              {inner}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Error banner */}
          {errorBanner && (
            <div className="mx-[12px] mb-[6px] flex items-start justify-between gap-[8px] rounded-[10px] border border-rose-200 bg-rose-50 px-[10px] py-[7px] text-[11.5px] text-rose-700">
              <span className="leading-[1.4]">{errorBanner}</span>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                aria-label="Ẩn thông báo lỗi"
                className="shrink-0 text-rose-500 hover:text-rose-700"
              >
                <X className="h-[13px] w-[13px]" />
              </button>
            </div>
          )}

          {/* Composer */}
          <div className="border-t border-black/[0.06] bg-white p-[10px]">
            <div className="flex items-end gap-[7px] rounded-[14px] border border-black/[0.12] bg-[#f8f9fb] px-[11px] py-[7px] focus-within:border-[#00cbd5] focus-within:bg-white">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                maxLength={MAX_INPUT_CHARS}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Hỏi về nghệ sĩ, fandom, sự kiện, live, bài viết..."
                disabled={isStreaming}
                className="max-h-[96px] min-h-[24px] flex-1 resize-none border-0 bg-transparent text-[13px] leading-[1.45] text-[#111111] outline-none placeholder:text-[#8b929a] disabled:opacity-60"
              />
              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStopStream}
                  aria-label="Dừng trả lời"
                  className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full bg-[#111111] text-white transition-colors hover:bg-[#333333]"
                >
                  <Square className="h-[12px] w-[12px] fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSend()}
                  disabled={!input.trim()}
                  aria-label="Gửi câu hỏi"
                  className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full bg-[#00cbd5] text-white transition-colors hover:bg-[#00b5be] disabled:cursor-not-allowed disabled:bg-[#cfd4da]"
                >
                  <Send className="h-[14px] w-[14px]" />
                </button>
              )}
            </div>
            <div className="mt-[4px] flex items-center justify-between px-[3px] text-[10px] text-[#8b929a]">
              <span>Enter để gửi · Shift+Enter xuống dòng</span>
              <span>
                {input.length}/{MAX_INPUT_CHARS}
              </span>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
