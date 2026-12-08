import {
  getStoredTokens,
  refreshAccessToken,
  resolveSlugForFandomName,
} from "@/lib/api";

export const AI_API_BASE_URL =
  process.env.NEXT_PUBLIC_AI_API_BASE_URL?.replace(/\/+$/, "") ||
  "http://localhost:8000/api/v1/ai";

export type AiSourceType =
  | "COMPANY"
  | "FANDOM"
  | "ARTIST"
  | "EVENT"
  | "LIVESTREAM"
  | "POST"
  | "PRODUCT"
  | "VOUCHER"
  | "KNOWLEDGE_DOC";

export interface AiCitation {
  index: number;
  sourceType: string;
  sourceId: string;
  title: string;
  fandomName?: string | null;
  sourceUrl?: string | null;
  snippet: string;
  score: number;
}

export interface AiChatMessage {
  id: number | string;
  role: "user" | "assistant";
  content: string;
  citations: AiCitation[];
  model?: string | null;
  createdAt: string;
}

export interface AiChatSessionSummary {
  id: string;
  title: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AiChatSessionDetail {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: AiChatMessage[];
}

export interface AiSyncRun {
  id: number;
  triggeredBy: string;
  status: "RUNNING" | "SUCCEEDED" | "FAILED" | string;
  startedAt: string;
  finishedAt?: string | null;
  totalSeen: number;
  inserted: number;
  updated: number;
  skipped: number;
  deleted: number;
  chunksEmbedded: number;
  errorMessage?: string | null;
}

export interface AiRagStats {
  totalDocuments: number;
  totalChunks: number;
  totalSessions: number;
  totalMessages: number;
  embeddingModel: string;
  embeddingDim: number;
  chatModel: string;
  bySourceType: Array<{
    sourceType: string;
    documentCount: number;
    chunkCount: number;
    lastSyncedAt?: string | null;
  }>;
  latestSync?: AiSyncRun | null;
}

interface AiApiEnvelope<T> {
  success: boolean;
  message?: string | null;
  data: T;
}

export class AiApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AiApiError";
    this.status = status;
  }
}

async function resolveBearerToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh) {
    const existing = getStoredTokens()?.accessToken;
    if (existing) return existing;
  }
  const refreshed = await refreshAccessToken();
  if (refreshed?.accessToken) {
    return refreshed.accessToken;
  }
  throw new AiApiError(
    "Vui lòng đăng nhập bằng tài khoản hợp lệ để sử dụng AI Chatbot.",
    401
  );
}

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string; detail?: string };
    if (body?.message) return body.message;
    if (body?.detail) return body.detail;
  } catch {
    // ignore non-JSON body
  }
  if (res.status === 401) {
    return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
  }
  if (res.status === 403) {
    return "Bạn không có quyền thực hiện thao tác này.";
  }
  if (res.status === 429) {
    return "Bạn gửi hơi nhanh hoặc Gemini free tier đang bận. Vui lòng thử lại sau vài giây.";
  }
  if (res.status === 503) {
    return "AI service chưa sẵn sàng (kiểm tra GEMINI_API_KEY / kết nối DB).";
  }
  return `Lỗi kết nối AI service (HTTP ${res.status}).`;
}

async function aiRequest<T>(
  path: string,
  options: RequestInit = {},
  allowRetry = true
): Promise<T> {
  const token = await resolveBearerToken(false);
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let res: Response;
  try {
    res = await fetch(`${AI_API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new AiApiError(
      "Không kết nối được AI service (kiểm tra FastAPI đang chạy ở cổng 8000).",
      0
    );
  }

  if (res.status === 401 && allowRetry) {
    const refreshed = await refreshAccessToken();
    if (refreshed?.accessToken) {
      return aiRequest<T>(path, options, false);
    }
  }

  if (!res.ok) {
    throw new AiApiError(await parseErrorMessage(res), res.status);
  }

  const envelope = (await res.json()) as AiApiEnvelope<T>;
  if (!envelope.success) {
    throw new AiApiError(envelope.message || "AI request failed.", res.status);
  }
  return envelope.data;
}

export interface StreamAiChatParams {
  message: string;
  sessionId?: string | null;
  fandomName?: string | null;
  sourceTypes?: AiSourceType[] | null;
  signal?: AbortSignal;
  onSession?: (payload: {
    sessionId: string;
    sessionTitle: string;
    userMessage: AiChatMessage;
  }) => void;
  onStatus?: (text: string) => void;
  onCitations?: (payload: {
    citations: AiCitation[];
    indexEmpty: boolean;
  }) => void;
  onDelta?: (text: string) => void;
  onDone?: (payload: {
    assistantMessage: AiChatMessage;
    indexEmpty: boolean;
  }) => void;
}

function dispatchSseFrame(
  rawFrame: string,
  callbacks: Pick<
    StreamAiChatParams,
    "onSession" | "onStatus" | "onCitations" | "onDelta" | "onDone"
  >
): void {
  const normalized = rawFrame.replace(/\r\n/g, "\n").trim();
  if (!normalized) return;

  let eventName = "message";
  const dataLines: string[] = [];

  for (const line of normalized.split("\n")) {
    if (line.startsWith(":")) continue;
    if (line.startsWith("event:")) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  if (dataLines.length === 0) return;
  const rawJson = dataLines.join("\n");

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawJson) as Record<string, unknown>;
  } catch {
    return;
  }

  if (eventName === "session") {
    callbacks.onSession?.(
      parsed as {
        sessionId: string;
        sessionTitle: string;
        userMessage: AiChatMessage;
      }
    );
  } else if (eventName === "status") {
    const text = typeof parsed.text === "string" ? parsed.text : "";
    if (text) callbacks.onStatus?.(text);
  } else if (eventName === "citations") {
    callbacks.onCitations?.(
      parsed as { citations: AiCitation[]; indexEmpty: boolean }
    );
  } else if (eventName === "delta") {
    const text = typeof parsed.text === "string" ? parsed.text : "";
    if (text) callbacks.onDelta?.(text);
  } else if (eventName === "done") {
    callbacks.onDone?.(
      parsed as { assistantMessage: AiChatMessage; indexEmpty: boolean }
    );
  } else if (eventName === "error") {
    const code = typeof parsed.code === "number" ? parsed.code : 500;
    const msg =
      typeof parsed.message === "string" && parsed.message
        ? parsed.message
        : "Đã xảy ra lỗi khi tạo câu trả lời AI.";
    throw new AiApiError(msg, code);
  }
}

export async function streamAiChat(
  params: StreamAiChatParams,
  allowRetry = true
): Promise<void> {
  const token = await resolveBearerToken(false);
  const body = JSON.stringify({
    message: params.message,
    sessionId: params.sessionId ?? null,
    fandomName: params.fandomName ?? null,
    sourceTypes:
      params.sourceTypes && params.sourceTypes.length > 0
        ? params.sourceTypes
        : null,
  });

  let res: Response;
  try {
    res = await fetch(`${AI_API_BASE_URL}/chat/stream`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body,
      signal: params.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return;
    }
    throw new AiApiError(
      "Không kết nối được AI service (kiểm tra FastAPI đang chạy ở cổng 8000).",
      0
    );
  }

  if (res.status === 401 && allowRetry) {
    const refreshed = await refreshAccessToken();
    if (refreshed?.accessToken) {
      return streamAiChat(params, false);
    }
  }

  if (!res.ok) {
    throw new AiApiError(await parseErrorMessage(res), res.status);
  }

  if (!res.body) {
    throw new AiApiError("Trình duyệt không hỗ trợ streaming response.", 500);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");

      let sepIndex = buffer.indexOf("\n\n");
      while (sepIndex !== -1) {
        const frame = buffer.slice(0, sepIndex);
        buffer = buffer.slice(sepIndex + 2);
        dispatchSseFrame(frame, params);
        sepIndex = buffer.indexOf("\n\n");
      }
    }

    buffer += decoder.decode().replace(/\r\n/g, "\n");
    if (buffer.trim()) {
      dispatchSseFrame(buffer, params);
    }
  } finally {
    reader.releaseLock();
  }
}

export function resolveAiCitationHref(citation: AiCitation): string | null {
  const type = citation.sourceType.toUpperCase();
  if (type === "EVENT" && /^\d+$/.test(citation.sourceId)) {
    return `/notice/${citation.sourceId}`;
  }
  if (type === "ARTIST" && /^\d+$/.test(citation.sourceId)) {
    return `/users/${citation.sourceId}`;
  }
  if (
    (type === "FANDOM" || type === "LIVESTREAM" || type === "POST") &&
    citation.fandomName
  ) {
    return `/${resolveSlugForFandomName(citation.fandomName)}`;
  }
  if (
    citation.sourceUrl &&
    citation.sourceUrl.startsWith("/") &&
    !citation.sourceUrl.startsWith("//")
  ) {
    return citation.sourceUrl;
  }
  return null;
}

export const aiChatApi = {
  listSessions: (limit = 30) =>
    aiRequest<AiChatSessionSummary[]>(`/sessions?limit=${limit}`),

  getSession: (sessionId: string) =>
    aiRequest<AiChatSessionDetail>(`/sessions/${encodeURIComponent(sessionId)}`),

  deleteSession: (sessionId: string) =>
    aiRequest<null>(`/sessions/${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
    }),

  getAdminStats: () => aiRequest<AiRagStats>("/admin/stats"),

  triggerAdminSync: (options?: {
    force?: boolean;
    sourceTypes?: AiSourceType[];
    includeFanPosts?: boolean;
  }) =>
    aiRequest<AiSyncRun>("/admin/sync", {
      method: "POST",
      body: JSON.stringify({
        force: options?.force ?? false,
        sourceTypes: options?.sourceTypes ?? null,
        includeFanPosts: options?.includeFanPosts ?? null,
      }),
    }),
};
