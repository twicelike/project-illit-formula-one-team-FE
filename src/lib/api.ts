import { FEATURED_ARTISTS } from "@/components/sites/weverse/data";
import { deleteVodBlobFromIdb } from "@/lib/liveVodVault";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "http://localhost:8080/api/v1";

const TOKEN_STORAGE_KEY = "weverse_jwt_tokens_v1";

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  timestamp?: string;
}

export interface PageResponse<T> {
  items: T[];
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface AuthUserSummary {
  id: number;
  email: string;
  name: string;
  avatar?: string | null;
  role: "FAN" | "ARTIST" | "ADMIN" | string;
  verified: boolean;
  emailVerified?: boolean;
  twoFactorEnabled?: boolean;
}

export interface AuthResponse {
  accessToken?: string;
  refreshToken?: string;
  tokenType?: string;
  expiresIn?: number;
  user?: AuthUserSummary;
  requiresTwoFactor?: boolean;
  challengeToken?: string;
  maskedEmail?: string;
  expiresInSeconds?: number;
  resendAfterSeconds?: number;
}

export interface OtpChallengeDto {
  email?: string;
  maskedEmail: string;
  purpose: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
  challengeToken?: string;
}

export interface TwoFactorStatusDto {
  twoFactorEnabled: boolean;
}

export interface MemberProfileDto {
  membershipTier: string;
  totalLoyaltyPoints: number;
}

export interface CompanyDto {
  id: number;
  name: string;
  bio?: string | null;
}

export interface ArtistProfileDto {
  userId: number;
  stageName: string;
  bio?: string | null;
  avatar?: string | null;
  followersCount: number;
  debutDate?: string | null;
  verified: boolean;
  company?: CompanyDto | null;
}

export interface UserProfileDto {
  id: number;
  email?: string | null;
  name: string;
  avatar?: string | null;
  role: string;
  verified?: boolean;
  totalFollower: number;
  totalFollowing: number;
  isActive?: boolean;
  createdAt?: string;
  memberProfile?: MemberProfileDto | null;
  artistProfile?: ArtistProfileDto | null;
  emailVerified?: boolean;
  twoFactorEnabled?: boolean;
}

export interface FollowActionDto {
  targetUserId: number;
  following: boolean;
  targetTotalFollower: number;
  myTotalFollowing: number;
}

export interface FollowStatusDto {
  targetUserId: number;
  following: boolean;
  followedBy: boolean;
  mutual: boolean;
}

export interface FollowUserDto {
  userId: number;
  name: string;
  stageName?: string | null;
  avatar?: string | null;
  role: string;
  verified: boolean;
  totalFollower: number;
  followedByMe: boolean;
  followedAt?: string;
}

export interface ReactorDto {
  userId: number;
  name: string;
  stageName?: string | null;
  avatar?: string | null;
  role: string;
  verified: boolean;
}

export interface FandomSummaryDto {
  id: number;
  name: string;
  status: string;
  bannerUrl?: string | null;
  createdAt?: string;
  company?: CompanyDto | null;
  memberCount: number;
  artistCount: number;
  joined: boolean;
  myRole?: string | null;
  myNickname?: string | null;
}

export interface FandomDetailDto {
  id: number;
  name: string;
  status: string;
  bannerUrl?: string | null;
  createdAt?: string;
  company?: CompanyDto | null;
  memberCount: number;
  artistCount: number;
  joined: boolean;
  myRole?: string | null;
  myNickname?: string | null;
  artists: ArtistProfileDto[];
  availableTabs: string[];
}

export interface MyCommunityDto {
  fandomId: number;
  fandomName: string;
  bannerUrl?: string | null;
  status: string;
  company?: CompanyDto | null;
  memberCount: number;
  artistCount: number;
  myRole: string;
  myNickname?: string | null;
  joinedAt?: string;
}

export interface NicknameAvailabilityDto {
  available: boolean;
  normalizedNickname?: string | null;
  reason?: string | null;
}

export interface PostAuthorDto {
  id: number;
  name: string;
  stageName?: string | null;
  avatar?: string | null;
  role: string;
  verified: boolean;
}

export interface MediaDto {
  id: number;
  mediaUrl: string;
  thumbnail?: string | null;
  createdAt?: string;
}

export interface MediaItemInput {
  mediaUrl: string;
  thumbnail?: string;
}

export interface MediaUploadDto {
  mediaUrl: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  bucket: string;
}

export interface ArtistBadgeActorDto {
  userId: number;
  stageName: string;
  avatar?: string | null;
}

export interface ArtistInteractionSummaryDto {
  artistReplied: boolean;
  artistLiked: boolean;
  repliedArtists?: ArtistBadgeActorDto[];
  likedArtists?: ArtistBadgeActorDto[];
  highlightText?: string | null;
}

export interface PostDto {
  id: number;
  fandomId: number;
  fandomName: string;
  author: PostAuthorDto;
  content?: string | null;
  media: MediaDto[];
  totalReactions: number;
  totalComments: number;
  artistPost: boolean;
  reactedByMe: boolean;
  artistInteractions?: ArtistInteractionSummaryDto | null;
  status: string;
  createdAt: string;
}

export interface FandomMediaGalleryItemDto {
  mediaId: number;
  postId: number;
  mediaUrl: string;
  thumbnail?: string | null;
  authorName: string;
  artistPost: boolean;
  createdAt: string;
}

export interface CommentDto {
  id: number;
  postId: number;
  parentId?: number | null;
  author: PostAuthorDto;
  content: string;
  totalReactions: number;
  totalReplies: number;
  reactedByMe: boolean;
  artistComment: boolean;
  artistReplied: boolean;
  previewReplies?: CommentDto[];
  createdAt: string;
}

export interface ReactionToggleDto {
  targetId: number;
  targetType: string;
  reacted: boolean;
  totalReactions: number;
}

export interface LetterTemplateDto {
  id: number;
  imageUrl?: string | null;
  isPremium: boolean;
  price: number;
  isActive: boolean;
}

export interface StickerItemDto {
  id: string;
  x: number;
  y: number;
  scale: number;
  rotation?: number;
}

export interface FanLetterSenderDto {
  id: number;
  name: string;
  avatar?: string | null;
}

export interface FanLetterRecipientDto {
  userId: number;
  stageName: string;
  avatar?: string | null;
  companyName?: string | null;
}

export interface FanLetterDto {
  id: number;
  sender: FanLetterSenderDto;
  recipient: FanLetterRecipientDto;
  template?: LetterTemplateDto | null;
  content: string;
  backgroundImageId?: number | null;
  backgroundImage?: MediaDto | null;
  stickerList: StickerItemDto[];
  isPublic: boolean;
  status: string;
  createdAt: string;
}

export interface GlobalSearchDto {
  query: string;
  fandoms: FandomSummaryDto[];
  artists: ArtistProfileDto[];
  posts: PostDto[];
  totals: {
    fandoms: number;
    artists: number;
    posts: number;
  };
}

export interface SearchSuggestionsDto {
  query: string;
  fandoms: Array<{
    id: number;
    name: string;
    bannerUrl?: string | null;
    memberCount: number;
  }>;
  artists: Array<{
    userId: number;
    stageName: string;
    avatar?: string | null;
    companyName?: string | null;
  }>;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

let inMemoryAccessToken: string | null = null;

export function getStoredTokens(): StoredTokens | null {
  if (typeof window === "undefined") return null;
  if (!inMemoryAccessToken) return null;
  return {
    accessToken: inMemoryAccessToken,
    refreshToken: "",
  };
}

export function setStoredTokens(tokens: StoredTokens | null): void {
  inMemoryAccessToken = tokens?.accessToken ?? null;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Maps a backend fandom name (e.g. "LE SSERAFIM", "BAEKHO(KANG DONG HO)")
 * to the canonical frontend artist slug (e.g. "lesserafim", "baekho").
 */
export function resolveSlugForFandomName(fandomName: string): string {
  const normalizedTarget = fandomName
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");

  for (const artist of FEATURED_ARTISTS) {
    const normalizedArtistName = artist.name
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");
    const normalizedSlug = artist.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    if (
      normalizedArtistName === normalizedTarget ||
      normalizedSlug === normalizedTarget
    ) {
      return artist.slug;
    }
  }

  return (
    fandomName
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "community"
  );
}

let refreshPromise: Promise<StoredTokens | null> | null = null;

async function tryRefreshTokens(): Promise<StoredTokens | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        setStoredTokens(null);
        return null;
      }
      const payload = (await res.json()) as ApiResponse<AuthResponse>;
      if (!payload?.success || !payload.data?.accessToken) {
        setStoredTokens(null);
        return null;
      }
      const next: StoredTokens = {
        accessToken: payload.data.accessToken,
        refreshToken: "",
      };
      setStoredTokens(next);
      return next;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export function refreshAccessToken(): Promise<StoredTokens | null> {
  return tryRefreshTokens();
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  allowRetry = true
): Promise<T> {
  const tokens = getStoredTokens();
  const headers = new Headers(options.headers || {});

  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (tokens?.accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${tokens.accessToken}`);
  }

  const credentials = path.startsWith("/auth/")
    ? "include"
    : options.credentials;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    ...(credentials ? { credentials } : {}),
    headers,
  });

  if (
    res.status === 401 &&
    allowRetry &&
    tokens?.accessToken &&
    !path.startsWith("/auth/login") &&
    !path.startsWith("/auth/register") &&
    !path.startsWith("/auth/refresh")
  ) {
    const refreshed = await tryRefreshTokens();
    if (refreshed?.accessToken) {
      const retryHeaders = new Headers(options.headers || {});
      if (
        !(options.body instanceof FormData) &&
        !retryHeaders.has("Content-Type")
      ) {
        retryHeaders.set("Content-Type", "application/json");
      }
      retryHeaders.set("Authorization", `Bearer ${refreshed.accessToken}`);
      const retryRes = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        ...(credentials ? { credentials } : {}),
        headers: retryHeaders,
      });
      return parseApiResponse<T>(retryRes);
    }
  }

  return parseApiResponse<T>(res);
}

async function parseApiResponse<T>(res: Response): Promise<T> {
  let json: ApiResponse<T> | null = null;
  try {
    json = (await res.json()) as ApiResponse<T>;
  } catch {
    // Non-JSON response
  }

  if (!res.ok || (json && json.success === false)) {
    const msg =
      json?.message ||
      (res.status === 429
        ? "Too many requests. Please wait a moment and try again."
        : `Request failed (${res.status})`);
    throw new ApiError(msg, res.status);
  }

  const data = json ? json.data : (undefined as unknown as T);
  if (
    data &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    Array.isArray((data as unknown as Record<string, unknown>).items) &&
    !Array.isArray((data as unknown as Record<string, unknown>).content)
  ) {
    (data as unknown as Record<string, unknown>).content = (
      data as unknown as Record<string, unknown>
    ).items;
  }

  return data;
}

// ==================== 1. AUTH & USER PROFILE API ====================

export const authApi = {
  async sendRegisterOtp(email: string): Promise<OtpChallengeDto> {
    return request<OtpChallengeDto>("/auth/register/otp", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  async register(input: {
    email: string;
    name: string;
    password: string;
    otpCode: string;
    avatar?: string;
  }): Promise<AuthResponse> {
    const data = await request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
    if (data.accessToken) {
      setStoredTokens({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken ?? "",
      });
    }
    return data;
  },

  async login(input: {
    email: string;
    password: string;
  }): Promise<AuthResponse> {
    const data = await request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
    if (!data.requiresTwoFactor && data.accessToken) {
      setStoredTokens({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken ?? "",
      });
    }
    return data;
  },

  async verifyLoginOtp(input: {
    challengeToken: string;
    otpCode: string;
  }): Promise<AuthResponse> {
    const data = await request<AuthResponse>("/auth/login/verify-otp", {
      method: "POST",
      body: JSON.stringify(input),
    });
    if (data.accessToken) {
      setStoredTokens({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken ?? "",
      });
    }
    return data;
  },

  async resendLoginOtp(challengeToken: string): Promise<OtpChallengeDto> {
    return request<OtpChallengeDto>("/auth/login/resend-otp", {
      method: "POST",
      body: JSON.stringify({ challengeToken }),
    });
  },

  async forgotPassword(email: string): Promise<OtpChallengeDto> {
    return request<OtpChallengeDto>("/auth/password/forgot", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(input: {
    email: string;
    otpCode: string;
    newPassword: string;
  }): Promise<void> {
    await request<void>("/auth/password/reset", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async sendTwoFactorOtp(enable: boolean): Promise<OtpChallengeDto> {
    return request<OtpChallengeDto>("/auth/2fa/send-otp", {
      method: "POST",
      body: JSON.stringify({ enable }),
    });
  },

  async confirmTwoFactor(input: {
    enable: boolean;
    otpCode: string;
    currentPassword: string;
  }): Promise<TwoFactorStatusDto> {
    return request<TwoFactorStatusDto>("/auth/2fa/confirm", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async logoutAllDevices(): Promise<void> {
    try {
      await request<void>("/auth/logout-all", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setStoredTokens(null);
    }
  },

  async sendChangeEmailOtp(input: {
    newEmail: string;
    currentPassword: string;
  }): Promise<OtpChallengeDto> {
    return request<OtpChallengeDto>("/auth/email/change-otp", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async confirmChangeEmail(input: {
    newEmail: string;
    otpCode: string;
    currentPassword: string;
  }): Promise<AuthResponse> {
    const data = await request<AuthResponse>("/auth/email/confirm", {
      method: "POST",
      body: JSON.stringify(input),
    });
    if (data.accessToken) {
      setStoredTokens({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken ?? "",
      });
    }
    return data;
  },

  async sendDeactivateAccountOtp(): Promise<OtpChallengeDto> {
    return request<OtpChallengeDto>("/auth/account/deactivate-otp", {
      method: "POST",
    });
  },

  async deactivateAccount(input: {
    currentPassword: string;
    otpCode: string;
  }): Promise<void> {
    try {
      await request<void>("/auth/account/deactivate", {
        method: "POST",
        credentials: "include",
        body: JSON.stringify(input),
      });
    } finally {
      setStoredTokens(null);
    }
  },

  async restoreSession(): Promise<StoredTokens | null> {
    return tryRefreshTokens();
  },

  async logout(): Promise<void> {
    const tokens = getStoredTokens();
    try {
      await request<void>(
        "/auth/logout",
        {
          method: "POST",
          credentials: "include",
          ...(tokens?.accessToken ? {} : {}),
        },
        false
      );
    } catch {
      // Ignore logout network error
    } finally {
      setStoredTokens(null);
    }
  },

  async getMyProfile(): Promise<UserProfileDto> {
    return request<UserProfileDto>("/users/me");
  },

  async updateMyProfile(input: {
    name: string;
    avatar?: string | null;
  }): Promise<UserProfileDto> {
    return request<UserProfileDto>("/users/me", {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },

  async changeMyPassword(input: {
    currentPassword: string;
    newPassword: string;
  }): Promise<void> {
    await request<void>("/users/me/password", {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },

  async getPublicProfile(userId: number): Promise<UserProfileDto> {
    return request<UserProfileDto>(`/users/${userId}`);
  },

  async getArtistDetail(userId: number): Promise<ArtistProfileDto> {
    return request<ArtistProfileDto>(`/artists/${userId}`);
  },

  async updateMyArtistProfile(input: {
    stageName: string;
    bio?: string | null;
    avatar?: string | null;
  }): Promise<ArtistProfileDto> {
    return request<ArtistProfileDto>("/artists/me", {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },
};

// ==================== 1B. FOLLOW API ====================

export const followApi = {
  async followUser(targetUserId: number): Promise<FollowActionDto> {
    return request<FollowActionDto>(`/users/${targetUserId}/follow`, {
      method: "POST",
    });
  },

  async unfollowUser(targetUserId: number): Promise<FollowActionDto> {
    return request<FollowActionDto>(`/users/${targetUserId}/follow`, {
      method: "DELETE",
    });
  },

  async getFollowStatus(targetUserId: number): Promise<FollowStatusDto> {
    return request<FollowStatusDto>(`/users/${targetUserId}/follow-status`);
  },

  async getFollowers(
    userId: number,
    params?: { page?: number; size?: number }
  ): Promise<PageResponse<FollowUserDto>> {
    const qs = new URLSearchParams();
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 40));
    return request<PageResponse<FollowUserDto>>(
      `/users/${userId}/followers?${qs.toString()}`
    );
  },

  async getFollowing(
    userId: number,
    params?: { page?: number; size?: number }
  ): Promise<PageResponse<FollowUserDto>> {
    const qs = new URLSearchParams();
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 40));
    return request<PageResponse<FollowUserDto>>(
      `/users/${userId}/following?${qs.toString()}`
    );
  },
};

// ==================== 2. COMMUNITY HUB (FANDOMS) API ====================

export const fandomApi = {
  async discoverFandoms(params?: {
    companyId?: number;
    keyword?: string;
    sortBy?: "newest" | "name";
    page?: number;
    size?: number;
  }): Promise<PageResponse<FandomSummaryDto>> {
    const qs = new URLSearchParams();
    if (params?.companyId != null) qs.set("companyId", String(params.companyId));
    if (params?.keyword) qs.set("keyword", params.keyword);
    if (params?.sortBy) qs.set("sortBy", params.sortBy);
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 100));
    return request<PageResponse<FandomSummaryDto>>(`/fandoms?${qs.toString()}`);
  },

  async getMyCommunities(params?: {
    page?: number;
    size?: number;
  }): Promise<PageResponse<MyCommunityDto>> {
    const qs = new URLSearchParams();
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 100));
    return request<PageResponse<MyCommunityDto>>(`/fandoms/me?${qs.toString()}`);
  },

  async getFandomDetail(fandomId: number): Promise<FandomDetailDto> {
    return request<FandomDetailDto>(`/fandoms/${fandomId}`);
  },

  async getFandomArtists(fandomId: number): Promise<ArtistProfileDto[]> {
    return request<ArtistProfileDto[]>(`/fandoms/${fandomId}/artists`);
  },

  async checkNicknameAvailability(
    fandomId: number,
    nickname: string
  ): Promise<NicknameAvailabilityDto> {
    const qs = new URLSearchParams({ nickname });
    return request<NicknameAvailabilityDto>(
      `/fandoms/${fandomId}/nickname-availability?${qs.toString()}`
    );
  },

  async joinFandom(
    fandomId: number,
    nickname?: string
  ): Promise<FandomMemberDto> {
    return request<FandomMemberDto>(
      `/fandoms/${fandomId}/join`,
      nickname !== undefined
        ? { method: "POST", body: JSON.stringify({ nickname }) }
        : { method: "POST" }
    );
  },

  async updateMyNickname(
    fandomId: number,
    nickname: string
  ): Promise<FandomMemberDto> {
    return request<FandomMemberDto>(`/fandoms/${fandomId}/me/nickname`, {
      method: "PATCH",
      body: JSON.stringify({ nickname }),
    });
  },

  async leaveFandom(fandomId: number): Promise<void> {
    await request(`/fandoms/${fandomId}/leave`, { method: "DELETE" });
  },
};

// ==================== 3. SEARCH API ====================

export const searchApi = {
  async globalSearch(params: {
    q: string;
    fandomId?: number;
    limit?: number;
  }): Promise<GlobalSearchDto> {
    const qs = new URLSearchParams({ q: params.q });
    if (params.fandomId != null) qs.set("fandomId", String(params.fandomId));
    if (params.limit != null) qs.set("limit", String(params.limit));
    return request<GlobalSearchDto>(`/search?${qs.toString()}`);
  },

  async getSuggestions(q: string, limit = 6): Promise<SearchSuggestionsDto> {
    const qs = new URLSearchParams({ q, limit: String(limit) });
    return request<SearchSuggestionsDto>(`/search/suggestions?${qs.toString()}`);
  },
};

// ==================== 4. POSTS & MEDIA API ====================

export const postApi = {
  async getFandomFeed(
    fandomId: number,
    params?: {
      tab?: "FEED" | "FAN" | "ARTIST";
      sortBy?: "latest" | "popular";
      hasMedia?: boolean;
      page?: number;
      size?: number;
    }
  ): Promise<PageResponse<PostDto>> {
    const qs = new URLSearchParams();
    qs.set("tab", params?.tab ?? "FEED");
    qs.set("sortBy", params?.sortBy ?? "latest");
    if (params?.hasMedia) qs.set("hasMedia", "true");
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 30));
    return request<PageResponse<PostDto>>(
      `/fandoms/${fandomId}/posts?${qs.toString()}`
    );
  },

  async getFandomMediaGallery(
    fandomId: number,
    params?: {
      artistOnly?: boolean;
      page?: number;
      size?: number;
    }
  ): Promise<PageResponse<FandomMediaGalleryItemDto>> {
    const qs = new URLSearchParams();
    if (params?.artistOnly) qs.set("artistOnly", "true");
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 24));
    return request<PageResponse<FandomMediaGalleryItemDto>>(
      `/fandoms/${fandomId}/media?${qs.toString()}`
    );
  },

  async getUserPosts(
    userId: number,
    params?: { page?: number; size?: number }
  ): Promise<PageResponse<PostDto>> {
    const qs = new URLSearchParams();
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 30));
    return request<PageResponse<PostDto>>(
      `/users/${userId}/posts?${qs.toString()}`
    );
  },

  async getFollowingFeed(params?: {
    artistOnly?: boolean;
    hasMedia?: boolean;
    page?: number;
    size?: number;
  }): Promise<PageResponse<PostDto>> {
    const qs = new URLSearchParams();
    if (params?.artistOnly) qs.set("artistOnly", "true");
    if (params?.hasMedia) qs.set("hasMedia", "true");
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 30));
    return request<PageResponse<PostDto>>(`/feed/following?${qs.toString()}`);
  },

  async createPost(
    fandomId: number,
    input: {
      content?: string;
      media?: MediaItemInput[];
    }
  ): Promise<PostDto> {
    return request<PostDto>(`/fandoms/${fandomId}/posts`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async updatePost(
    postId: number,
    input: {
      content?: string;
      media?: MediaItemInput[];
    }
  ): Promise<PostDto> {
    return request<PostDto>(`/posts/${postId}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },

  async deletePost(postId: number): Promise<void> {
    await request<void>(`/posts/${postId}`, { method: "DELETE" });
  },

  async uploadMedia(
    file: File,
    folder:
      | "posts"
      | "avatars"
      | "banners"
      | "fan-letters"
      | "livestreams" = "posts"
  ): Promise<MediaUploadDto> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);
    return request<MediaUploadDto>("/media/upload", {
      method: "POST",
      body: formData,
    });
  },
};

// ==================== 5. INTERACTIONS (REACTIONS & NESTED COMMENTS) API ====================

export const interactionApi = {
  async togglePostReaction(postId: number): Promise<ReactionToggleDto> {
    return request<ReactionToggleDto>(`/posts/${postId}/reactions/toggle`, {
      method: "POST",
    });
  },

  async toggleCommentReaction(commentId: number): Promise<ReactionToggleDto> {
    return request<ReactionToggleDto>(
      `/comments/${commentId}/reactions/toggle`,
      {
        method: "POST",
      }
    );
  },

  async getPostReactors(
    postId: number,
    params?: { page?: number; size?: number }
  ): Promise<PageResponse<ReactorDto>> {
    const qs = new URLSearchParams();
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 40));
    return request<PageResponse<ReactorDto>>(
      `/posts/${postId}/reactions?${qs.toString()}`
    );
  },

  async getPostComments(
    postId: number,
    params?: {
      sortBy?: "latest" | "popular";
      page?: number;
      size?: number;
    }
  ): Promise<PageResponse<CommentDto>> {
    const qs = new URLSearchParams();
    qs.set("sortBy", params?.sortBy ?? "latest");
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 30));
    return request<PageResponse<CommentDto>>(
      `/posts/${postId}/comments?${qs.toString()}`
    );
  },

  async getCommentReplies(
    commentId: number,
    params?: { page?: number; size?: number }
  ): Promise<PageResponse<CommentDto>> {
    const qs = new URLSearchParams();
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 30));
    return request<PageResponse<CommentDto>>(
      `/comments/${commentId}/replies?${qs.toString()}`
    );
  },

  async createComment(
    postId: number,
    input: { content: string; parentId?: number | null }
  ): Promise<CommentDto> {
    return request<CommentDto>(`/posts/${postId}/comments`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async updateComment(
    commentId: number,
    input: { content: string }
  ): Promise<CommentDto> {
    return request<CommentDto>(`/comments/${commentId}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },

  async deleteComment(commentId: number): Promise<void> {
    await request<void>(`/comments/${commentId}`, { method: "DELETE" });
  },
};

// ==================== 6. FAN LETTERS API ====================

export const fanLetterApi = {
  async getLetterTemplates(freeOnly = false): Promise<LetterTemplateDto[]> {
    return request<LetterTemplateDto[]>(
      `/letter-templates?freeOnly=${freeOnly ? "true" : "false"}`
    );
  },

  async getFandomFanLetters(
    fandomId: number,
    params?: {
      artistId?: number;
      page?: number;
      size?: number;
    }
  ): Promise<PageResponse<FanLetterDto>> {
    const qs = new URLSearchParams();
    if (params?.artistId != null) qs.set("artistId", String(params.artistId));
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 24));
    return request<PageResponse<FanLetterDto>>(
      `/fandoms/${fandomId}/fan-letters?${qs.toString()}`
    );
  },

  async getMySentLetters(params?: {
    artistId?: number;
    page?: number;
    size?: number;
  }): Promise<PageResponse<FanLetterDto>> {
    const qs = new URLSearchParams();
    if (params?.artistId != null) qs.set("artistId", String(params.artistId));
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 24));
    return request<PageResponse<FanLetterDto>>(
      `/fan-letters/me?${qs.toString()}`
    );
  },

  async getArtistInbox(params?: {
    visibility?: "ALL" | "PUBLIC" | "PRIVATE";
    page?: number;
    size?: number;
  }): Promise<PageResponse<FanLetterDto>> {
    const qs = new URLSearchParams();
    qs.set("visibility", params?.visibility ?? "ALL");
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 24));
    return request<PageResponse<FanLetterDto>>(
      `/artists/me/fan-letters?${qs.toString()}`
    );
  },

  async createFanLetter(input: {
    artistId: number;
    templateId?: number | null;
    content: string;
    backgroundImageId?: number | null;
    backgroundImageUrl?: string | null;
    stickerList?: StickerItemDto[];
    isPublic?: boolean;
  }): Promise<FanLetterDto> {
    return request<FanLetterDto>("/fan-letters", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async updateFanLetter(
    letterId: number,
    input: {
      templateId?: number | null;
      content: string;
      backgroundImageId?: number | null;
      backgroundImageUrl?: string | null;
      clearBackgroundImage?: boolean;
      stickerList?: StickerItemDto[];
      isPublic?: boolean;
    }
  ): Promise<FanLetterDto> {
    return request<FanLetterDto>(`/fan-letters/${letterId}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },

  async deleteFanLetter(letterId: number): Promise<void> {
    await request<void>(`/fan-letters/${letterId}`, { method: "DELETE" });
  },
};

// ==================== 7. ADMIN & MODERATION CONSOLE API ====================

export interface FandomMemberDto {
  membershipId: number;
  fandomId: number;
  userId: number;
  name: string;
  nickname?: string | null;
  avatar: string | null;
  userRole: string;
  fandomRole: "MEMBER" | "VIP_MEMBER" | "ARTIST" | "MODERATOR" | string;
  verified: boolean;
  joinedAt: string;
}

export const adminApi = {
  // 7.1 Entertainment Companies
  async listCompanies(): Promise<CompanyDto[]> {
    return request<CompanyDto[]>("/companies");
  },

  async createCompany(input: {
    name: string;
    bio?: string | null;
  }): Promise<CompanyDto> {
    return request<CompanyDto>("/admin/companies", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async updateCompany(
    companyId: number,
    input: { name: string; bio?: string | null }
  ): Promise<CompanyDto> {
    return request<CompanyDto>(`/admin/companies/${companyId}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },

  async deleteCompany(companyId: number): Promise<void> {
    await request<void>(`/admin/companies/${companyId}`, {
      method: "DELETE",
    });
  },

  // 7.2 Communities (Fandoms), Artist Roster & Member Roles
  async listFandoms(params?: {
    status?: string;
    companyId?: number;
    keyword?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<FandomSummaryDto>> {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.companyId != null)
      qs.set("companyId", String(params.companyId));
    if (params?.keyword) qs.set("keyword", params.keyword);
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 50));
    return request<PageResponse<FandomSummaryDto>>(
      `/admin/fandoms?${qs.toString()}`
    );
  },

  async createFandom(input: {
    companyId: number;
    name: string;
    bannerUrl?: string | null;
    status?: "ACTIVE" | "INACTIVE" | "ARCHIVED";
  }): Promise<FandomSummaryDto> {
    return request<FandomSummaryDto>("/admin/fandoms", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async updateFandom(
    fandomId: number,
    input: {
      companyId: number;
      name: string;
      bannerUrl?: string | null;
      status: "ACTIVE" | "INACTIVE" | "ARCHIVED" | string;
    }
  ): Promise<FandomSummaryDto> {
    return request<FandomSummaryDto>(`/admin/fandoms/${fandomId}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },

  async updateFandomStatus(
    fandomId: number,
    status: "ACTIVE" | "INACTIVE" | "ARCHIVED"
  ): Promise<FandomSummaryDto> {
    return request<FandomSummaryDto>(`/admin/fandoms/${fandomId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },

  async deleteFandom(fandomId: number): Promise<void> {
    await request<void>(`/admin/fandoms/${fandomId}`, { method: "DELETE" });
  },

  async listFandomMembers(
    fandomId: number,
    params?: { role?: string; page?: number; size?: number }
  ): Promise<PageResponse<FandomMemberDto>> {
    const qs = new URLSearchParams();
    if (params?.role) qs.set("role", params.role);
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 60));
    return request<PageResponse<FandomMemberDto>>(
      `/fandoms/${fandomId}/members?${qs.toString()}`
    );
  },

  async assignArtistToFandom(
    fandomId: number,
    artistUserId: number
  ): Promise<FandomMemberDto> {
    return request<FandomMemberDto>(`/admin/fandoms/${fandomId}/artists`, {
      method: "POST",
      body: JSON.stringify({ artistUserId }),
    });
  },

  async removeArtistFromFandom(
    fandomId: number,
    artistUserId: number
  ): Promise<void> {
    await request<void>(`/admin/fandoms/${fandomId}/artists/${artistUserId}`, {
      method: "DELETE",
    });
  },

  async updateFandomMemberRole(
    fandomId: number,
    userId: number,
    role: "MEMBER" | "VIP_MEMBER" | "ARTIST" | "MODERATOR"
  ): Promise<FandomMemberDto> {
    return request<FandomMemberDto>(
      `/admin/fandoms/${fandomId}/members/${userId}/role`,
      {
        method: "PATCH",
        body: JSON.stringify({ role }),
      }
    );
  },

  async removeFandomMember(fandomId: number, userId: number): Promise<void> {
    await request<void>(`/admin/fandoms/${fandomId}/members/${userId}`, {
      method: "DELETE",
    });
  },

  // 7.3 Artists Directory & Provisioning
  async listArtists(params?: {
    companyId?: number;
    keyword?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<ArtistProfileDto>> {
    const qs = new URLSearchParams();
    if (params?.companyId != null)
      qs.set("companyId", String(params.companyId));
    if (params?.keyword) qs.set("keyword", params.keyword);
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 60));
    return request<PageResponse<ArtistProfileDto>>(`/artists?${qs.toString()}`);
  },

  async createArtistAccount(input: {
    email: string;
    name: string;
    password: string;
    stageName: string;
    bio?: string | null;
    avatar?: string | null;
    companyId: number;
    debutDate?: string | null;
  }): Promise<ArtistProfileDto> {
    return request<ArtistProfileDto>("/admin/artists", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  // 7.4 Fan Letter Paper Templates
  async listLetterTemplates(): Promise<LetterTemplateDto[]> {
    return request<LetterTemplateDto[]>("/admin/letter-templates");
  },

  async createLetterTemplate(input: {
    imageUrl: string;
    isPremium?: boolean;
    price?: number;
    isActive?: boolean;
  }): Promise<LetterTemplateDto> {
    return request<LetterTemplateDto>("/admin/letter-templates", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async updateLetterTemplate(
    templateId: number,
    input: {
      imageUrl: string;
      isPremium?: boolean;
      price?: number;
      isActive?: boolean;
    }
  ): Promise<LetterTemplateDto> {
    return request<LetterTemplateDto>(`/admin/letter-templates/${templateId}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },

  async updateLetterTemplateStatus(
    templateId: number,
    isActive: boolean
  ): Promise<LetterTemplateDto> {
    return request<LetterTemplateDto>(
      `/admin/letter-templates/${templateId}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
      }
    );
  },

  async deleteLetterTemplate(templateId: number): Promise<void> {
    await request<void>(`/admin/letter-templates/${templateId}`, {
      method: "DELETE",
    });
  },

  // 7.5 Users, Posts & Fan Letters Content Moderation
  async listUsers(params?: {
    role?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<UserProfileDto>> {
    const qs = new URLSearchParams();
    if (params?.role) qs.set("role", params.role);
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 60));
    return request<PageResponse<UserProfileDto>>(
      `/admin/users?${qs.toString()}`
    );
  },

  async updateUserStatus(
    userId: number,
    isActive: boolean
  ): Promise<UserProfileDto> {
    return request<UserProfileDto>(`/admin/users/${userId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
  },

  async listPosts(params?: {
    fandomId?: number;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<PostDto>> {
    const qs = new URLSearchParams();
    if (params?.fandomId != null) qs.set("fandomId", String(params.fandomId));
    if (params?.status) qs.set("status", params.status);
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 60));
    return request<PageResponse<PostDto>>(`/admin/posts?${qs.toString()}`);
  },

  async updatePostStatus(
    postId: number,
    status: "PUBLISHED" | "HIDDEN" | "DELETED"
  ): Promise<PostDto> {
    return request<PostDto>(`/admin/posts/${postId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },

  async listFanLetters(params?: {
    artistId?: number;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<FanLetterDto>> {
    const qs = new URLSearchParams();
    if (params?.artistId != null) qs.set("artistId", String(params.artistId));
    if (params?.status) qs.set("status", params.status);
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 60));
    return request<PageResponse<FanLetterDto>>(
      `/admin/fan-letters?${qs.toString()}`
    );
  },

  async updateFanLetterStatus(
    letterId: number,
    status: "PUBLISHED" | "HIDDEN" | "DELETED"
  ): Promise<FanLetterDto> {
    return request<FanLetterDto>(`/admin/fan-letters/${letterId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },
};

// ==================== 8. EVENTS & COMMUNITY NOTICES API ====================

export type EventTypeDto = "NOTICE" | "FANSIGN" | "CONCERT" | "GIVEAWAY" | string;
export type EventApplicationStatusDto =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | string;

export interface EventApplicationDto {
  id: number;
  eventId: number;
  fandomId?: number | null;
  fandomName?: string | null;
  eventTitle: string;
  eventType: EventTypeDto;
  eventStartTime: string | null;
  eventEndTime: string | null;
  userId: number;
  userName: string;
  userEmail: string | null;
  userAvatar: string | null;
  ticketCode: string;
  status: EventApplicationStatusDto;
  createdAt: string;
}

export interface EventDto {
  id: number;
  fandomId?: number | null;
  fandomName?: string | null;
  adminId: number | null;
  adminName: string | null;
  type: EventTypeDto;
  title: string;
  description: string | null;
  applyStartTime: string | null;
  applyEndTime: string | null;
  eventStartTime: string | null;
  eventEndTime: string | null;
  capacity: number | null;
  registeredCount: number;
  remainingCapacity: number | null;
  applicationOpen: boolean;
  myApplication: EventApplicationDto | null;
  createdAt: string;
}

export interface EventInputDto {
  fandomId?: number | null;
  fandomName?: string | null;
  type?: EventTypeDto;
  title: string;
  description?: string | null;
  applyStartTime?: string | null;
  applyEndTime?: string | null;
  eventStartTime?: string | null;
  eventEndTime?: string | null;
  capacity?: number | null;
}

const LOCAL_EVENTS_KEY = "weverse_events_store_v1";
const LOCAL_TICKETS_KEY = "weverse_event_tickets_store_v1";
const LOCAL_DELETED_EVENTS_KEY = "weverse_deleted_event_ids_v1";

function isApplyWindowOpen(
  applyStartTime?: string | null,
  applyEndTime?: string | null,
  capacity?: number | null,
  registeredCount = 0
): boolean {
  const now = Date.now();
  if (applyStartTime) {
    const startMs = new Date(applyStartTime).getTime();
    if (!Number.isNaN(startMs) && now < startMs) return false;
  }
  if (applyEndTime) {
    const endMs = new Date(applyEndTime).getTime();
    if (!Number.isNaN(endMs) && now > endMs) return false;
  }
  if (capacity != null && capacity > 0 && registeredCount >= capacity) {
    return false;
  }
  return true;
}

function getDefaultSeededEvents(): EventDto[] {
  const now = new Date();
  const plusDays = (d: number) =>
    new Date(now.getTime() + d * 86400000).toISOString();
  const minusDays = (d: number) =>
    new Date(now.getTime() - d * 86400000).toISOString();

  return [
    {
      id: 9001,
      fandomId: 1,
      fandomName: "ILLIT",
      adminId: 1,
      adminName: "IllitOne Admin",
      type: "FANSIGN",
      title: "[FANSIGN] ILLIT Global Fan Sign & Video Call Application",
      description:
        "Apply for the official ILLIT fan sign event. Selected members will receive a verified electronic pass and session schedule.",
      applyStartTime: minusDays(5),
      applyEndTime: plusDays(14),
      eventStartTime: plusDays(20),
      eventEndTime: plusDays(21),
      capacity: 100,
      registeredCount: 1,
      remainingCapacity: 99,
      applicationOpen: true,
      myApplication: null,
      createdAt: minusDays(2),
    },
    {
      id: 9002,
      fandomId: 1,
      fandomName: "ILLIT",
      adminId: 1,
      adminName: "IllitOne Admin",
      type: "CONCERT",
      title: "[CONCERT] 2026 IllitOne Global Stage — Member Presale Registration",
      description:
        "Register your community membership to participate in the early ticket reservation round for the upcoming live stage.",
      applyStartTime: minusDays(3),
      applyEndTime: plusDays(21),
      eventStartTime: plusDays(35),
      eventEndTime: plusDays(36),
      capacity: 250,
      registeredCount: 0,
      remainingCapacity: 250,
      applicationOpen: true,
      myApplication: null,
      createdAt: minusDays(1),
    },
    {
      id: 9003,
      fandomId: 1,
      fandomName: "ILLIT",
      adminId: 1,
      adminName: "IllitOne Admin",
      type: "GIVEAWAY",
      title: "[GIVEAWAY] Official Polaroid & Signed Photocard Lucky Draw",
      description:
        "Exclusive community giveaway for active members. Claim your entry ticket before capacity fills up.",
      applyStartTime: minusDays(2),
      applyEndTime: plusDays(10),
      eventStartTime: plusDays(12),
      eventEndTime: plusDays(13),
      capacity: 50,
      registeredCount: 0,
      remainingCapacity: 50,
      applicationOpen: true,
      myApplication: null,
      createdAt: minusDays(1),
    },
  ];
}

function readLocalEvents(): EventDto[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_EVENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as EventDto[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalEvents(events: EventDto[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(events));
  } catch {
    // Ignore storage quota errors
  }
}

function readDeletedEventIds(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_DELETED_EVENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as number[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function addDeletedEventId(eventId: number): void {
  if (typeof window === "undefined") return;
  const current = new Set(readDeletedEventIds());
  current.add(eventId);
  try {
    window.localStorage.setItem(
      LOCAL_DELETED_EVENTS_KEY,
      JSON.stringify(Array.from(current))
    );
  } catch {
    // Ignore
  }
}

function readLocalTickets(): EventApplicationDto[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_TICKETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as EventApplicationDto[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalTickets(tickets: EventApplicationDto[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_TICKETS_KEY, JSON.stringify(tickets));
  } catch {
    // Ignore
  }
}

function getCurrentStoredUserSummary(): {
  id: number;
  name: string;
  email: string | null;
  avatar: string | null;
  role: string;
} {
  if (typeof window !== "undefined") {
    try {
      const appRaw = window.localStorage.getItem("weverse_app_state_v2");
      if (appRaw) {
        const parsedApp = JSON.parse(appRaw) as {
          user?: {
            id?: number;
            nickname?: string;
            email?: string;
            avatar?: string | null;
            role?: string | null;
          } | null;
        };
        if (parsedApp?.user && typeof parsedApp.user.id === "number") {
          return {
            id: parsedApp.user.id,
            name: parsedApp.user.nickname || "IllitOne Fan",
            email: parsedApp.user.email || null,
            avatar: parsedApp.user.avatar || null,
            role: parsedApp.user.role || "FAN",
          };
        }
      }
      const raw = window.localStorage.getItem("weverse_auth_user_v1");
      if (raw) {
        const u = JSON.parse(raw) as {
          id?: number;
          name?: string;
          email?: string;
          avatar?: string;
          role?: string;
        };
        if (u && typeof u.id === "number") {
          return {
            id: u.id,
            name: u.name || "IllitOne Fan",
            email: u.email || null,
            avatar: u.avatar || null,
            role: u.role || "FAN",
          };
        }
      }
    } catch {
      // Fallback below
    }
  }
  return {
    id: 1,
    name: "IllitOne Member",
    email: "fan@weverse.local",
    avatar: null,
    role: "FAN",
  };
}

function enrichEventWithLocalTickets(ev: EventDto): EventDto {
  const tickets = readLocalTickets().filter((t) => t.eventId === ev.id);
  const activeLocalCount = tickets.filter(
    (t) => t.status !== "REJECTED"
  ).length;
  const currentUser = getCurrentStoredUserSummary();
  const myLocalTicket =
    tickets.find((t) => t.userId === currentUser.id) ?? null;

  const regCount = Math.max(ev.registeredCount ?? 0, activeLocalCount);
  const cap = ev.capacity;
  const rem =
    cap != null && cap > 0 ? Math.max(0, cap - regCount) : null;
  const myApp = ev.myApplication ?? myLocalTicket;

  return {
    ...ev,
    registeredCount: regCount,
    remainingCapacity: rem,
    applicationOpen: isApplyWindowOpen(
      ev.applyStartTime,
      ev.applyEndTime,
      cap,
      regCount
    ),
    myApplication: myApp,
  };
}

function upsertLocalEvent(ev: EventDto): EventDto {
  const list = readLocalEvents();
  const idx = list.findIndex((item) => item.id === ev.id);
  const enriched = enrichEventWithLocalTickets(ev);
  if (idx >= 0) {
    list[idx] = enriched;
  } else {
    list.unshift(enriched);
  }
  writeLocalEvents(list);
  return enriched;
}

export const eventApi = {
  async listEvents(params?: {
    fandomId?: number;
    fandomName?: string;
    includeGlobal?: boolean;
    type?: string;
    keyword?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<EventDto>> {
    const includeGlobal = params?.includeGlobal === true;
    const qs = new URLSearchParams();
    if (params?.fandomId != null) qs.set("fandomId", String(params.fandomId));
    if (params?.fandomName) qs.set("fandomName", params.fandomName);
    qs.set("includeGlobal", includeGlobal ? "true" : "false");
    if (params?.type) qs.set("type", params.type);
    if (params?.keyword) qs.set("keyword", params.keyword);
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 60));

    let backendItems: EventDto[] = [];
    let backendSucceeded = false;
    try {
      const res = await request<PageResponse<EventDto>>(
        `/events?${qs.toString()}`
      );
      backendItems = res.items ?? res.content ?? [];
      backendSucceeded = true;
    } catch {
      backendItems = [];
    }

    const deletedSet = new Set(readDeletedEventIds());
    const localItems = readLocalEvents();
    const byId = new Map<number, EventDto>();

    // Local items first so newly created/edited events always have latest fandomName & fields
    for (const loc of localItems) {
      if (!deletedSet.has(loc.id)) {
        byId.set(loc.id, enrichEventWithLocalTickets(loc));
      }
    }
    for (const be of backendItems) {
      if (!deletedSet.has(be.id)) {
        const existingLocal = byId.get(be.id);
        const merged: EventDto = {
          ...be,
          fandomId: be.fandomId ?? existingLocal?.fandomId ?? null,
          fandomName: be.fandomName ?? existingLocal?.fandomName ?? null,
        };
        byId.set(be.id, enrichEventWithLocalTickets(merged));
      }
    }

    if (!backendSucceeded && byId.size === 0) {
      for (const seed of getDefaultSeededEvents()) {
        if (!deletedSet.has(seed.id)) {
          byId.set(seed.id, enrichEventWithLocalTickets(seed));
        }
      }
    }

    const filterFandomId = params?.fandomId;
    const filterFandomName = params?.fandomName?.trim().toLowerCase();
    const filterType = params?.type?.trim().toUpperCase();
    const filterKeyword = params?.keyword?.trim().toLowerCase();

    const mergedList = Array.from(byId.values())
      .filter((ev) => {
        if (filterFandomId != null || filterFandomName) {
          const isGlobal = ev.fandomId == null && !ev.fandomName;
          const matchesId =
            filterFandomId != null && ev.fandomId === filterFandomId;
          const matchesName =
            Boolean(filterFandomName) &&
            ev.fandomName?.trim().toLowerCase() === filterFandomName;
          if (!matchesId && !matchesName && !(includeGlobal && isGlobal)) {
            return false;
          }
        }
        if (filterType && ev.type?.toUpperCase() !== filterType) {
          return false;
        }
        if (
          filterKeyword &&
          !ev.title.toLowerCase().includes(filterKeyword) &&
          !(ev.description || "").toLowerCase().includes(filterKeyword)
        ) {
          return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    return {
      content: mergedList,
      items: mergedList,
      page: 0,
      size: mergedList.length,
      totalElements: mergedList.length,
      totalPages: 1,
      last: true,
    };
  },

  async getEventDetail(eventId: number): Promise<EventDto> {
    const localMatch =
      readLocalEvents().find((e) => e.id === eventId) ??
      getDefaultSeededEvents().find((e) => e.id === eventId) ??
      null;
    try {
      const be = await request<EventDto>(`/events/${eventId}`);
      return upsertLocalEvent({
        ...be,
        fandomId: be.fandomId ?? localMatch?.fandomId ?? null,
        fandomName: be.fandomName ?? localMatch?.fandomName ?? null,
      });
    } catch (err) {
      if (localMatch) {
        return enrichEventWithLocalTickets(localMatch);
      }
      throw err;
    }
  },

  async applyForEvent(eventId: number): Promise<EventApplicationDto> {
    try {
      const ticket = await request<EventApplicationDto>(
        `/events/${eventId}/apply`,
        {
          method: "POST",
        }
      );
      const tickets = readLocalTickets().filter((t) => t.id !== ticket.id);
      tickets.unshift(ticket);
      writeLocalTickets(tickets);
      return ticket;
    } catch {
      const ev = await this.getEventDetail(eventId);
      const currentUser = getCurrentStoredUserSummary();
      const tickets = readLocalTickets();
      const existing = tickets.find(
        (t) => t.eventId === eventId && t.userId === currentUser.id
      );
      if (existing) {
        return existing;
      }
      const randomHex = Math.random()
        .toString(36)
        .substring(2, 8)
        .toUpperCase();
      const newTicket: EventApplicationDto = {
        id: Date.now(),
        eventId: ev.id,
        fandomId: ev.fandomId ?? null,
        fandomName: ev.fandomName ?? null,
        eventTitle: ev.title,
        eventType: ev.type,
        eventStartTime: ev.eventStartTime,
        eventEndTime: ev.eventEndTime,
        userId: currentUser.id,
        userName: currentUser.name,
        userEmail: currentUser.email,
        userAvatar: currentUser.avatar,
        ticketCode: `WEV-2026-${randomHex}`,
        status: "PENDING",
        createdAt: new Date().toISOString(),
      };
      tickets.unshift(newTicket);
      writeLocalTickets(tickets);
      upsertLocalEvent({
        ...ev,
        registeredCount: (ev.registeredCount ?? 0) + 1,
        myApplication: newTicket,
      });
      return newTicket;
    }
  },

  async getMyApplications(params?: {
    page?: number;
    size?: number;
  }): Promise<PageResponse<EventApplicationDto>> {
    const qs = new URLSearchParams();
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 40));

    let beItems: EventApplicationDto[] = [];
    try {
      const res = await request<PageResponse<EventApplicationDto>>(
        `/events/applications/me?${qs.toString()}`
      );
      beItems = res.items ?? res.content ?? [];
    } catch {
      beItems = [];
    }

    const currentUser = getCurrentStoredUserSummary();
    const localMine = readLocalTickets().filter(
      (t) => t.userId === currentUser.id
    );
    const byCode = new Map<string, EventApplicationDto>();
    for (const loc of localMine) byCode.set(loc.ticketCode, loc);
    for (const be of beItems) byCode.set(be.ticketCode, be);

    const combined = Array.from(byCode.values()).sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return {
      content: combined,
      items: combined,
      page: 0,
      size: combined.length,
      totalElements: combined.length,
      totalPages: 1,
      last: true,
    };
  },

  // Admin Event & Ticket Management
  async createEvent(input: EventInputDto): Promise<EventDto> {
    try {
      const created = await request<EventDto>("/admin/events", {
        method: "POST",
        body: JSON.stringify(input),
      });
      return upsertLocalEvent({
        ...created,
        fandomId: created.fandomId ?? input.fandomId ?? null,
        fandomName: created.fandomName ?? input.fandomName ?? null,
      });
    } catch {
      const cap =
        input.capacity != null && input.capacity > 0 ? input.capacity : null;
      const fallbackEvent: EventDto = {
        id: Date.now(),
        fandomId: input.fandomId ?? null,
        fandomName: input.fandomName ?? null,
        adminId: 1,
        adminName: "IllitOne Admin",
        type: (input.type || "NOTICE").toUpperCase(),
        title: input.title.trim(),
        description: input.description ?? null,
        applyStartTime: input.applyStartTime ?? null,
        applyEndTime: input.applyEndTime ?? null,
        eventStartTime: input.eventStartTime ?? null,
        eventEndTime: input.eventEndTime ?? null,
        capacity: cap,
        registeredCount: 0,
        remainingCapacity: cap,
        applicationOpen: isApplyWindowOpen(
          input.applyStartTime,
          input.applyEndTime,
          cap,
          0
        ),
        myApplication: null,
        createdAt: new Date().toISOString(),
      };
      return upsertLocalEvent(fallbackEvent);
    }
  },

  async updateEvent(eventId: number, input: EventInputDto): Promise<EventDto> {
    try {
      const updated = await request<EventDto>(`/admin/events/${eventId}`, {
        method: "PUT",
        body: JSON.stringify(input),
      });
      return upsertLocalEvent({
        ...updated,
        fandomId: updated.fandomId ?? input.fandomId ?? null,
        fandomName: updated.fandomName ?? input.fandomName ?? null,
      });
    } catch {
      const existing =
        readLocalEvents().find((e) => e.id === eventId) ??
        getDefaultSeededEvents().find((e) => e.id === eventId);
      const cap =
        input.capacity != null && input.capacity > 0 ? input.capacity : null;
      const reg = existing?.registeredCount ?? 0;
      const updatedLocal: EventDto = {
        id: eventId,
        fandomId: input.fandomId ?? null,
        fandomName: input.fandomName ?? null,
        adminId: existing?.adminId ?? 1,
        adminName: existing?.adminName ?? "IllitOne Admin",
        type: (input.type || existing?.type || "NOTICE").toUpperCase(),
        title: input.title.trim(),
        description: input.description ?? null,
        applyStartTime: input.applyStartTime ?? null,
        applyEndTime: input.applyEndTime ?? null,
        eventStartTime: input.eventStartTime ?? null,
        eventEndTime: input.eventEndTime ?? null,
        capacity: cap,
        registeredCount: reg,
        remainingCapacity:
          cap != null && cap > 0 ? Math.max(0, cap - reg) : null,
        applicationOpen: isApplyWindowOpen(
          input.applyStartTime,
          input.applyEndTime,
          cap,
          reg
        ),
        myApplication: existing?.myApplication ?? null,
        createdAt: existing?.createdAt ?? new Date().toISOString(),
      };
      return upsertLocalEvent(updatedLocal);
    }
  },

  async deleteEvent(eventId: number): Promise<void> {
    addDeletedEventId(eventId);
    const remaining = readLocalEvents().filter((e) => e.id !== eventId);
    writeLocalEvents(remaining);
    try {
      await request<void>(`/admin/events/${eventId}`, {
        method: "DELETE",
      });
    } catch {
      // Already removed locally
    }
  },

  async listApplicationsForAdmin(params?: {
    eventId?: number;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<EventApplicationDto>> {
    const qs = new URLSearchParams();
    if (params?.eventId != null) qs.set("eventId", String(params.eventId));
    if (params?.status) qs.set("status", params.status);
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 60));

    let beItems: EventApplicationDto[] = [];
    try {
      const res = await request<PageResponse<EventApplicationDto>>(
        `/admin/event-applications?${qs.toString()}`
      );
      beItems = res.items ?? res.content ?? [];
    } catch {
      beItems = [];
    }

    const localItems = readLocalTickets();
    const byCode = new Map<string, EventApplicationDto>();
    for (const loc of localItems) byCode.set(loc.ticketCode, loc);
    for (const be of beItems) {
      const loc = byCode.get(be.ticketCode);
      byCode.set(be.ticketCode, loc ? { ...be, status: loc.status } : be);
    }

    const filtered = Array.from(byCode.values())
      .filter((t) => {
        if (params?.eventId != null && t.eventId !== params.eventId) {
          return false;
        }
        if (
          params?.status &&
          t.status.toUpperCase() !== params.status.toUpperCase()
        ) {
          return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    return {
      content: filtered,
      items: filtered,
      page: 0,
      size: filtered.length,
      totalElements: filtered.length,
      totalPages: 1,
      last: true,
    };
  },

  async updateApplicationStatus(
    applicationId: number,
    status: "PENDING" | "APPROVED" | "REJECTED"
  ): Promise<EventApplicationDto> {
    const localTickets = readLocalTickets();
    const localIdx = localTickets.findIndex((t) => t.id === applicationId);
    if (localIdx >= 0) {
      localTickets[localIdx] = { ...localTickets[localIdx], status };
      writeLocalTickets(localTickets);
    }

    try {
      const updated = await request<EventApplicationDto>(
        `/admin/event-applications/${applicationId}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );
      return updated;
    } catch (err) {
      if (localIdx >= 0) {
        return localTickets[localIdx];
      }
      throw err;
    }
  },
};

// ==================== ILLITONE LIVE (LIVESTREAM + REALTIME CHAT + WEBRTC) ====================

export type LivestreamStatusType = "LIVE" | "SCHEDULED" | "ENDED" | string;
export type LivestreamProviderType = "WEBCAM" | "MP4" | "YOUTUBE" | "HLS" | string;

export interface LivestreamMessageDto {
  id: number;
  livestreamId: number;
  userId?: number | null;
  authorName: string;
  authorAvatar?: string | null;
  authorRole: string;
  artistMessage: boolean;
  pinned: boolean;
  content: string;
  createdAt: string;
}

export interface LivestreamDto {
  id: number;
  fandomId?: number | null;
  fandomName?: string | null;
  artistId?: number | null;
  artistStageName: string;
  artistAvatar?: string | null;
  companyName?: string | null;
  title: string;
  description?: string | null;
  coverImageUrl?: string | null;
  provider: LivestreamProviderType;
  providerChannelId?: string | null;
  playbackUrl?: string | null;
  status: LivestreamStatusType;
  scheduledAt?: string | null;
  startedAt?: string | null;
  endedAt?: string | null;
  createdAt: string;
  durationSeconds: number;
  durationLabel: string;
  serverElapsedSeconds: number;
  activeViewers: number;
  peakViewers: number;
  totalViews?: number;
  totalHearts: number;
  totalMessages: number;
  pinnedMessage?: LivestreamMessageDto | null;
  visibility?: "PUBLIC" | "HIDDEN" | string;
  chatEnabled?: boolean;
  isFeatured?: boolean;
  updatedAt?: string | null;
}

export interface UpdateLivestreamInput {
  title?: string;
  description?: string | null;
  coverImageUrl?: string | null;
  playbackUrl?: string | null;
  provider?: LivestreamProviderType;
  scheduledAt?: string | null;
  visibility?: "PUBLIC" | "HIDDEN";
  chatEnabled?: boolean;
  isFeatured?: boolean;
}

export interface AdminLivestreamModerationInput {
  visibility?: "PUBLIC" | "HIDDEN";
  chatEnabled?: boolean;
  forceEnd?: boolean;
}

export interface ArtistLivestreamDashboardDto {
  totalBroadcasts: number;
  liveCount: number;
  scheduledCount: number;
  replayCount: number;
  hiddenCount: number;
  totalViews: number;
  totalHearts: number;
  totalMessages: number;
  items: PageResponse<LivestreamDto>;
}

export interface CreateLivestreamInput {
  fandomId?: number | null;
  fandomName?: string | null;
  artistId?: number | null;
  artistStageName?: string | null;
  artistAvatar?: string | null;
  title: string;
  description?: string;
  coverImageUrl?: string;
  provider?: LivestreamProviderType;
  providerChannelId?: string;
  playbackUrl?: string;
  status?: LivestreamStatusType;
  scheduledAt?: string | null;
  initialPinnedMessage?: string;
}

export interface UpdateLivestreamStatusInput {
  status: "LIVE" | "SCHEDULED" | "ENDED";
  playbackUrl?: string;
  coverImageUrl?: string;
  durationSeconds?: number;
}

export interface LivestreamHeartDto {
  livestreamId: number;
  addedHearts: number;
  totalHearts: number;
  activeViewers: number;
  peakViewers: number;
  totalViews?: number;
}

export interface WebRtcSignalInput {
  type: "VIEWER_JOIN" | "OFFER" | "ANSWER" | "ICE_CANDIDATE" | "BROADCASTER_READY";
  senderId: string;
  targetId?: string;
  payload?: Record<string, unknown>;
}

const LOCAL_LIVESTREAMS_KEY = "weverse_local_livestreams_v1";
const LOCAL_LIVE_MESSAGES_KEY = "weverse_local_live_messages_v2";
const LOCAL_DELETED_LIVE_IDS_KEY = "weverse_deleted_livestream_ids_v1";

function getDefaultSeededLivestreams(): LivestreamDto[] {
  const now = Date.now();

  return [
    {
      id: 802,
      fandomId: 1,
      fandomName: "ILLIT",
      artistId: 2,
      artistStageName: "YUNAH",
      artistAvatar: "/sites/weverse/artists/hyolyn-logo.webp",
      companyName: "BELIFT LAB",
      title: "ILLIT Comeback Countdown & Album Unboxing Together",
      description:
        "Countdown to our new mini album release! We will unbox all 3 photobook versions live and share behind-the-scenes stories.",
      coverImageUrl: "/sites/weverse/hero/slide-07.webp",
      provider: "WEBCAM",
      providerChannelId: "illit-comeback-unboxing",
      playbackUrl: null,
      status: "SCHEDULED",
      scheduledAt: new Date(now + 4 * 3600 * 1000 + 18 * 60 * 1000).toISOString(),
      startedAt: null,
      endedAt: null,
      createdAt: new Date(now - 2 * 3600 * 1000).toISOString(),
      durationSeconds: 0,
      durationLabel: "UPCOMING",
      serverElapsedSeconds: 0,
      activeViewers: 3420,
      peakViewers: 3420,
      totalHearts: 18200,
      totalMessages: 0,
      pinnedMessage: null,
      visibility: "PUBLIC",
      chatEnabled: true,
      isFeatured: false,
    },
    {
      id: 803,
      fandomId: 1,
      fandomName: "ILLIT",
      artistId: 2,
      artistStageName: "YUNAH",
      artistAvatar: "/sites/weverse/artists/hyolyn-logo.webp",
      companyName: "BELIFT LAB",
      title: "After Music Bank 1st Win Stage! Thank You So Much GLLIT",
      description:
        "Celebrating our trophy backstage with cake and reading GLLIT's congratulation messages!",
      coverImageUrl: "/sites/weverse/hero/slide-04.webp",
      provider: "MP4",
      providerChannelId: "illit-musicbank-win-replay",
      playbackUrl:
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
      status: "ENDED",
      scheduledAt: new Date(now - 2 * 86400 * 1000).toISOString(),
      startedAt: new Date(now - 2 * 86400 * 1000).toISOString(),
      endedAt: new Date(now - 2 * 86400 * 1000 + 1458 * 1000).toISOString(),
      createdAt: new Date(now - 2 * 86400 * 1000).toISOString(),
      durationSeconds: 1458,
      durationLabel: "24:18",
      serverElapsedSeconds: 0,
      activeViewers: 0,
      peakViewers: 182400,
      totalHearts: 1240000,
      totalMessages: 0,
      pinnedMessage: null,
      visibility: "PUBLIC",
      chatEnabled: true,
      isFeatured: false,
    },
    {
      id: 804,
      fandomId: 1,
      fandomName: "ILLIT",
      artistId: 3,
      artistStageName: "MINJU",
      artistAvatar: "/sites/weverse/artists/hyolyn-logo.webp",
      companyName: "BELIFT LAB",
      title: "MINJU's Birthday Cafe & Late Night Acoustic Playlist Q&A",
      description:
        "Singing acoustic covers requested by fans in the live chat and decorating birthday cookies.",
      coverImageUrl: "/sites/weverse/hero/slide-06.webp",
      provider: "MP4",
      providerChannelId: "illit-minju-bday-replay",
      playbackUrl:
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
      status: "ENDED",
      scheduledAt: new Date(now - 5 * 86400 * 1000).toISOString(),
      startedAt: new Date(now - 5 * 86400 * 1000).toISOString(),
      endedAt: new Date(now - 5 * 86400 * 1000 + 2325 * 1000).toISOString(),
      createdAt: new Date(now - 5 * 86400 * 1000).toISOString(),
      durationSeconds: 2325,
      durationLabel: "38:45",
      serverElapsedSeconds: 0,
      activeViewers: 0,
      peakViewers: 145900,
      totalHearts: 940800,
      totalMessages: 0,
      pinnedMessage: null,
      visibility: "PUBLIC",
      chatEnabled: true,
      isFeatured: false,
    },
  ];
}

function readLocalLivestreams(): LivestreamDto[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_LIVESTREAMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LivestreamDto[];
    return parsed.filter(
      (x) => x.id !== 801 && x.providerChannelId !== "illit-yunah-practice-live"
    );
  } catch {
    return [];
  }
}

function writeLocalLivestreams(items: LivestreamDto[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_LIVESTREAMS_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

function upsertLocalLivestream(item: LivestreamDto): LivestreamDto {
  const existing = readLocalLivestreams();
  const idx = existing.findIndex((x) => x.id === item.id);
  if (idx >= 0) {
    existing[idx] = { ...existing[idx], ...item };
  } else {
    existing.unshift(item);
  }
  writeLocalLivestreams(existing);
  return item;
}

function readDeletedLivestreamIds(): Set<number> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(LOCAL_DELETED_LIVE_IDS_KEY);
    return new Set(raw ? (JSON.parse(raw) as number[]) : []);
  } catch {
    return new Set();
  }
}

function addDeletedLivestreamId(id: number): void {
  if (typeof window === "undefined") return;
  try {
    const set = readDeletedLivestreamIds();
    set.add(id);
    window.localStorage.setItem(
      LOCAL_DELETED_LIVE_IDS_KEY,
      JSON.stringify(Array.from(set))
    );
  } catch {
    // ignore
  }
}

function readLocalLiveMessages(liveId: number): LivestreamMessageDto[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_LIVE_MESSAGES_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, LivestreamMessageDto[]>) : {};
    return map[String(liveId)] ?? [];
  } catch {
    return [];
  }
}

function writeLocalLiveMessages(liveId: number, msgs: LivestreamMessageDto[]): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(LOCAL_LIVE_MESSAGES_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, LivestreamMessageDto[]>) : {};
    map[String(liveId)] = msgs;
    window.localStorage.setItem(LOCAL_LIVE_MESSAGES_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function removeLocalLiveMessages(liveId: number): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(LOCAL_LIVE_MESSAGES_KEY);
    if (!raw) return;
    const map = JSON.parse(raw) as Record<string, LivestreamMessageDto[]>;
    delete map[String(liveId)];
    window.localStorage.setItem(LOCAL_LIVE_MESSAGES_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

const LIVE_VIEWER_SESSION_KEY = "illitone_live_viewer_session_v1";

export function getLiveViewerSessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.sessionStorage.getItem(LIVE_VIEWER_SESSION_KEY);
    if (existing && existing.trim()) {
      return existing.trim();
    }
    const generated =
      typeof window.crypto?.randomUUID === "function"
        ? window.crypto.randomUUID()
        : `vs-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(LIVE_VIEWER_SESSION_KEY, generated);
    return generated;
  } catch {
    return "";
  }
}

export const livestreamApi = {
  getEventStreamUrl(liveId: number, ticket?: string | null): string {
    const qs = new URLSearchParams();
    if (ticket && ticket.trim()) {
      qs.set("ticket", ticket.trim());
    }
    const viewerSession = getLiveViewerSessionId();
    if (viewerSession) {
      qs.set("viewerSession", viewerSession);
    }
    const query = qs.toString();
    return query
      ? `${API_BASE_URL}/livestreams/${liveId}/events?${query}`
      : `${API_BASE_URL}/livestreams/${liveId}/events`;
  },

  leaveLivestream(liveId: number, clientId?: string | null): void {
    if (typeof window === "undefined" || !clientId || !clientId.trim()) {
      return;
    }
    const url = `${API_BASE_URL}/livestreams/${liveId}/leave?clientId=${encodeURIComponent(
      clientId.trim()
    )}`;
    try {
      if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        const sent = navigator.sendBeacon(url, new Blob([], { type: "text/plain" }));
        if (sent) return;
      }
      void fetch(url, { method: "POST", keepalive: true });
    } catch {
      // Ignore leave error on unload
    }
  },

  async createSseTicket(liveId: number): Promise<string | null> {
    try {
      const res = await request<{ ticket: string }>(
        `/livestreams/${liveId}/events-ticket`,
        {
          method: "POST",
        }
      );
      return res?.ticket ?? null;
    } catch {
      return null;
    }
  },

  async listLivestreams(params?: {
    fandomId?: number | null;
    fandomName?: string | null;
    artistId?: number | null;
    status?: string;
    visibility?: string;
    includeHidden?: boolean;
    keyword?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<LivestreamDto>> {
    const qs = new URLSearchParams();
    if (params?.fandomId != null) qs.set("fandomId", String(params.fandomId));
    if (params?.fandomName) qs.set("fandomName", params.fandomName);
    if (params?.artistId != null) qs.set("artistId", String(params.artistId));
    if (params?.status && params.status !== "ALL") qs.set("status", params.status);
    if (params?.visibility && params.visibility !== "ALL")
      qs.set("visibility", params.visibility);
    if (params?.includeHidden) qs.set("includeHidden", "true");
    if (params?.keyword) qs.set("keyword", params.keyword);
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 24));

    let beItems: LivestreamDto[] = [];
    let backendSucceeded = false;
    try {
      const res = await request<PageResponse<LivestreamDto>>(
        `/livestreams?${qs.toString()}`
      );
      beItems = res.items ?? res.content ?? [];
      backendSucceeded = true;
    } catch {
      beItems = [];
    }

    const deletedIds = readDeletedLivestreamIds();
    const localItems = readLocalLivestreams();
    const byId = new Map<number, LivestreamDto>();

    if (!backendSucceeded && beItems.length === 0) {
      for (const seed of getDefaultSeededLivestreams()) {
        if (!deletedIds.has(seed.id)) byId.set(seed.id, seed);
      }
    }
    for (const loc of localItems) {
      if (!deletedIds.has(loc.id)) byId.set(loc.id, loc);
    }
    for (const be of beItems) {
      if (!deletedIds.has(be.id)) {
        const loc = byId.get(be.id);
        byId.set(
          be.id,
          loc
            ? {
                ...be,
                fandomId: be.fandomId ?? loc.fandomId ?? null,
                fandomName: be.fandomName ?? loc.fandomName ?? null,
                visibility: be.visibility ?? loc.visibility ?? "PUBLIC",
                chatEnabled: be.chatEnabled ?? loc.chatEnabled ?? true,
                isFeatured: be.isFeatured ?? loc.isFeatured ?? false,
                status:
                  loc.status?.toUpperCase() === "ENDED" ? "ENDED" : be.status,
                provider:
                  loc.status?.toUpperCase() === "ENDED" && loc.playbackUrl
                    ? "MP4"
                    : be.provider,
                playbackUrl: be.playbackUrl || loc.playbackUrl || null,
                durationSeconds:
                  be.durationSeconds || loc.durationSeconds || 0,
                durationLabel:
                  loc.status?.toUpperCase() === "ENDED" && loc.durationLabel
                    ? loc.durationLabel
                    : be.durationLabel,
                totalHearts: Math.max(be.totalHearts ?? 0, loc.totalHearts ?? 0),
                peakViewers: Math.max(be.peakViewers ?? 0, loc.peakViewers ?? 0),
              }
            : be
        );
      }
    }

    const statusOrder = (s: string) => {
      const u = (s || "").toUpperCase();
      if (u === "LIVE") return 0;
      if (u === "SCHEDULED") return 1;
      return 2;
    };

    const targetFandomId = params?.fandomId ?? null;
    const targetFandomName = params?.fandomName?.trim().toLowerCase() ?? null;
    const targetArtistId = params?.artistId ?? null;
    const includeHidden = Boolean(params?.includeHidden);

    const filtered = Array.from(byId.values())
      .filter((item) => {
        if (targetFandomId != null || targetFandomName) {
          const matchesFandomId =
            targetFandomId != null &&
            item.fandomId != null &&
            item.fandomId === targetFandomId;
          const matchesFandomName =
            Boolean(targetFandomName) &&
            Boolean(item.fandomName) &&
            item.fandomName!.trim().toLowerCase() === targetFandomName;
          if (!matchesFandomId && !matchesFandomName) {
            return false;
          }
        }
        if (targetArtistId != null && item.artistId !== targetArtistId) {
          return false;
        }
        const itemVis = (item.visibility || "PUBLIC").toUpperCase();
        if (!includeHidden && itemVis === "HIDDEN") {
          return false;
        }
        if (
          params?.visibility &&
          params.visibility !== "ALL" &&
          itemVis !== params.visibility.toUpperCase()
        ) {
          return false;
        }
        if (
          params?.status &&
          params.status !== "ALL" &&
          item.status.toUpperCase() !== params.status.toUpperCase()
        ) {
          return false;
        }
        if (params?.keyword) {
          const kw = params.keyword.toLowerCase();
          const hit =
            item.title.toLowerCase().includes(kw) ||
            (item.description ?? "").toLowerCase().includes(kw) ||
            item.artistStageName.toLowerCase().includes(kw);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ord = statusOrder(a.status) - statusOrder(b.status);
        if (ord !== 0) return ord;
        const feat = (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
        if (feat !== 0) return feat;
        return (
          new Date(b.startedAt || b.scheduledAt || b.createdAt).getTime() -
          new Date(a.startedAt || a.scheduledAt || a.createdAt).getTime()
        );
      });

    return {
      content: filtered,
      items: filtered,
      page: 0,
      size: filtered.length,
      totalElements: filtered.length,
      totalPages: 1,
      last: true,
    };
  },

  async getLivestreamDetail(liveId: number): Promise<LivestreamDto> {
    const localExisting = readLocalLivestreams().find((x) => x.id === liveId);
    try {
      const viewerSession = getLiveViewerSessionId();
      const qs = viewerSession
        ? `?viewerSession=${encodeURIComponent(viewerSession)}`
        : "";
      const dto = await request<LivestreamDto>(`/livestreams/${liveId}${qs}`);
      const merged: LivestreamDto = localExisting
        ? {
            ...dto,
            status:
              localExisting.status?.toUpperCase() === "ENDED"
                ? "ENDED"
                : dto.status,
            provider:
              localExisting.status?.toUpperCase() === "ENDED" &&
              localExisting.playbackUrl
                ? "MP4"
                : dto.provider,
            playbackUrl: dto.playbackUrl || localExisting.playbackUrl || null,
            durationSeconds:
              dto.durationSeconds || localExisting.durationSeconds || 0,
            durationLabel:
              localExisting.status?.toUpperCase() === "ENDED" &&
              localExisting.durationLabel
                ? localExisting.durationLabel
                : dto.durationLabel,
            totalHearts: Math.max(
              dto.totalHearts ?? 0,
              localExisting.totalHearts ?? 0
            ),
            activeViewers: dto.activeViewers,
            peakViewers: Math.max(
              dto.peakViewers ?? 0,
              localExisting.peakViewers ?? 0
            ),
            totalViews: Math.max(
              dto.totalViews ?? 0,
              localExisting.totalViews ?? 0
            ),
          }
        : dto;
      return upsertLocalLivestream(merged);
    } catch {
      const local =
        readLocalLivestreams().find((x) => x.id === liveId) ??
        getDefaultSeededLivestreams().find((x) => x.id === liveId);
      if (!local) {
        throw new ApiError("Livestream not found", 404);
      }
      const bumped: LivestreamDto = {
        ...local,
        activeViewers: (local.activeViewers || 0) + 1,
        peakViewers: Math.max(local.peakViewers || 0, (local.activeViewers || 0) + 1),
      };
      return upsertLocalLivestream(bumped);
    }
  },

  async sendHearts(liveId: number, count = 1): Promise<LivestreamHeartDto> {
    const safeCount = Math.max(1, Math.min(count, 50));
    try {
      const res = await request<LivestreamHeartDto>(
        `/livestreams/${liveId}/hearts`,
        {
          method: "POST",
          body: JSON.stringify({ count: safeCount }),
        }
      );
      const local = readLocalLivestreams().find((x) => x.id === liveId);
      if (local) {
        upsertLocalLivestream({
          ...local,
          totalHearts: Math.max(local.totalHearts + safeCount, res.totalHearts),
        });
      }
      return res;
    } catch {
      const local =
        readLocalLivestreams().find((x) => x.id === liveId) ??
        getDefaultSeededLivestreams().find((x) => x.id === liveId);
      const nextHearts = (local?.totalHearts ?? 1000) + safeCount;
      if (local) {
        upsertLocalLivestream({ ...local, totalHearts: nextHearts });
      }
      return {
        livestreamId: liveId,
        addedHearts: safeCount,
        totalHearts: nextHearts,
        activeViewers: local?.activeViewers ?? 1,
        peakViewers: local?.peakViewers ?? 1,
      };
    }
  },

  async getMessages(liveId: number, limit = 80): Promise<LivestreamMessageDto[]> {
    let beMsgs: LivestreamMessageDto[] = [];
    try {
      beMsgs = await request<LivestreamMessageDto[]>(
        `/livestreams/${liveId}/messages?limit=${limit}`
      );
    } catch {
      beMsgs = [];
    }

    const localMsgs = readLocalLiveMessages(liveId);
    const byId = new Map<number, LivestreamMessageDto>();
    for (const m of localMsgs) byId.set(m.id, m);
    for (const m of beMsgs) byId.set(m.id, m);

    return Array.from(byId.values()).sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  },

  async sendMessage(
    liveId: number,
    input: { content: string; pin?: boolean }
  ): Promise<LivestreamMessageDto> {
    try {
      const created = await request<LivestreamMessageDto>(
        `/livestreams/${liveId}/messages`,
        {
          method: "POST",
          body: JSON.stringify(input),
        }
      );
      const current = readLocalLiveMessages(liveId);
      const next = created.pinned
        ? [...current.map((m) => ({ ...m, pinned: false })), created]
        : [...current, created];
      writeLocalLiveMessages(liveId, next);
      return created;
    } catch {
      const user = getCurrentStoredUserSummary();
      const isArt = user.role?.toUpperCase() === "ARTIST";
      const shouldPin = isArt || Boolean(input.pin);
      const current = readLocalLiveMessages(liveId);

      const fallbackMsg: LivestreamMessageDto = {
        id: Date.now(),
        livestreamId: liveId,
        userId: user.id,
        authorName: user.name || "IllitOne Fan",
        authorAvatar: user.avatar ?? null,
        authorRole: user.role || "FAN",
        artistMessage: isArt,
        pinned: shouldPin,
        content: input.content.trim(),
        createdAt: new Date().toISOString(),
      };

      const updatedList = shouldPin
        ? [...current.map((m) => ({ ...m, pinned: false })), fallbackMsg]
        : [...current, fallbackMsg];
      writeLocalLiveMessages(liveId, updatedList);
      return fallbackMsg;
    }
  },

  async deleteMessage(liveId: number, messageId: number): Promise<void> {
    const remaining = readLocalLiveMessages(liveId).filter(
      (m) => m.id !== messageId
    );
    writeLocalLiveMessages(liveId, remaining);
    try {
      await request<void>(`/livestreams/${liveId}/messages/${messageId}`, {
        method: "DELETE",
      });
    } catch {
      // Removed locally
    }
  },

  async createLivestream(input: CreateLivestreamInput): Promise<LivestreamDto> {
    try {
      const created = await request<LivestreamDto>("/artists/me/livestreams", {
        method: "POST",
        body: JSON.stringify(input),
      });
      return upsertLocalLivestream(created);
    } catch {
      const user = getCurrentStoredUserSummary();
      const nowIso = new Date().toISOString();
      const isLive = (input.status || "LIVE").toUpperCase() === "LIVE";
      const newId = Date.now();
      let pinned: LivestreamMessageDto | null = null;
      if (input.initialPinnedMessage?.trim()) {
        pinned = {
          id: newId + 1,
          livestreamId: newId,
          userId: user.id,
          authorName: input.artistStageName || user.name || "Official Artist",
          authorAvatar: input.artistAvatar ?? user.avatar ?? null,
          authorRole: "ARTIST",
          artistMessage: true,
          pinned: true,
          content: input.initialPinnedMessage.trim(),
          createdAt: nowIso,
        };
        writeLocalLiveMessages(newId, [pinned]);
      }

      const fallbackLive: LivestreamDto = {
        id: newId,
        fandomId: input.fandomId ?? 1,
        fandomName: input.fandomName ?? "ILLIT",
        artistId: input.artistId ?? user.id,
        artistStageName: input.artistStageName || user.name || "YUNAH",
        artistAvatar:
          input.artistAvatar ??
          user.avatar ??
          "/sites/weverse/artists/hyolyn-logo.webp",
        companyName: "BELIFT LAB",
        title: input.title.trim(),
        description: input.description ?? null,
        coverImageUrl:
          input.coverImageUrl || "/sites/weverse/hero/slide-15.webp",
        provider: (input.provider || "WEBCAM").toUpperCase(),
        providerChannelId: input.providerChannelId || `room-${newId}`,
        playbackUrl: input.playbackUrl ?? null,
        status: isLive ? "LIVE" : "SCHEDULED",
        scheduledAt: input.scheduledAt ?? nowIso,
        startedAt: isLive ? nowIso : null,
        endedAt: null,
        createdAt: nowIso,
        durationSeconds: 0,
        durationLabel: isLive ? "00:01" : "UPCOMING",
        serverElapsedSeconds: 0,
        activeViewers: isLive ? 1 : 0,
        peakViewers: isLive ? 1 : 0,
        totalHearts: 0,
        totalMessages: pinned ? 1 : 0,
        pinnedMessage: pinned,
        visibility: "PUBLIC",
        chatEnabled: true,
        isFeatured: false,
      };
      return upsertLocalLivestream(fallbackLive);
    }
  },

  async updateLivestream(
    liveId: number,
    input: UpdateLivestreamInput
  ): Promise<LivestreamDto> {
    try {
      const updated = await request<LivestreamDto>(
        `/artists/me/livestreams/${liveId}`,
        {
          method: "PUT",
          body: JSON.stringify(input),
        }
      );
      if (input.isFeatured && updated.fandomId != null) {
        const current = readLocalLivestreams();
        writeLocalLivestreams(
          current.map((item) =>
            item.fandomId === updated.fandomId && item.id !== updated.id
              ? { ...item, isFeatured: false }
              : item
          )
        );
      }
      return upsertLocalLivestream(updated);
    } catch {
      const existing =
        readLocalLivestreams().find((x) => x.id === liveId) ??
        getDefaultSeededLivestreams().find((x) => x.id === liveId);
      if (!existing) {
        throw new ApiError("Livestream not found", 404);
      }
      if (input.isFeatured && existing.fandomId != null) {
        const current = readLocalLivestreams();
        writeLocalLivestreams(
          current.map((item) =>
            item.fandomId === existing.fandomId && item.id !== existing.id
              ? { ...item, isFeatured: false }
              : item
          )
        );
      }
      const next: LivestreamDto = {
        ...existing,
        title: input.title !== undefined ? input.title.trim() : existing.title,
        description:
          input.description !== undefined
            ? (input.description ?? "").trim() || null
            : existing.description,
        coverImageUrl:
          input.coverImageUrl != null && input.coverImageUrl.trim()
            ? input.coverImageUrl.trim()
            : existing.coverImageUrl,
        playbackUrl:
          input.playbackUrl != null && input.playbackUrl.trim()
            ? input.playbackUrl.trim()
            : existing.playbackUrl,
        provider:
          input.provider !== undefined
            ? input.provider.toUpperCase()
            : input.playbackUrl &&
                existing.status?.toUpperCase() === "ENDED" &&
                existing.provider?.toUpperCase() === "WEBCAM"
              ? "MP4"
              : existing.provider,
        scheduledAt:
          input.scheduledAt !== undefined
            ? input.scheduledAt
            : existing.scheduledAt,
        visibility: input.visibility ?? existing.visibility ?? "PUBLIC",
        chatEnabled:
          input.chatEnabled !== undefined
            ? input.chatEnabled
            : existing.chatEnabled ?? true,
        isFeatured:
          input.isFeatured !== undefined
            ? input.isFeatured
            : existing.isFeatured ?? false,
        updatedAt: new Date().toISOString(),
      };
      return upsertLocalLivestream(next);
    }
  },

  async unpinMessage(liveId: number): Promise<void> {
    const msgs = readLocalLiveMessages(liveId).map((m) => ({
      ...m,
      pinned: false,
    }));
    writeLocalLiveMessages(liveId, msgs);
    const localLive = readLocalLivestreams().find((x) => x.id === liveId);
    if (localLive) {
      upsertLocalLivestream({ ...localLive, pinnedMessage: null });
    }
    try {
      await request<void>(`/livestreams/${liveId}/pin`, {
        method: "DELETE",
      });
    } catch {
      // Unpinned locally
    }
  },

  async getMyDashboard(params?: {
    artistId?: number;
    status?: string;
    visibility?: string;
    keyword?: string;
    page?: number;
    size?: number;
  }): Promise<ArtistLivestreamDashboardDto> {
    const qs = new URLSearchParams();
    if (params?.artistId != null) qs.set("artistId", String(params.artistId));
    if (params?.status && params.status !== "ALL") qs.set("status", params.status);
    if (params?.visibility && params.visibility !== "ALL")
      qs.set("visibility", params.visibility);
    if (params?.keyword) qs.set("keyword", params.keyword);
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 30));

    try {
      return await request<ArtistLivestreamDashboardDto>(
        `/artists/me/livestreams?${qs.toString()}`
      );
    } catch {
      const currentUser = getCurrentStoredUserSummary();
      const targetArtistId = params?.artistId ?? currentUser.id;
      const all = await this.listLivestreams({
        artistId: targetArtistId,
        includeHidden: true,
        size: 100,
      });
      const filtered = await this.listLivestreams({
        artistId: targetArtistId,
        status: params?.status,
        visibility: params?.visibility,
        includeHidden: true,
        keyword: params?.keyword,
        size: params?.size ?? 30,
      });
      const allItems = all.items;
      return {
        totalBroadcasts: allItems.length,
        liveCount: allItems.filter((x) => x.status?.toUpperCase() === "LIVE")
          .length,
        scheduledCount: allItems.filter(
          (x) => x.status?.toUpperCase() === "SCHEDULED"
        ).length,
        replayCount: allItems.filter((x) => x.status?.toUpperCase() === "ENDED")
          .length,
        hiddenCount: allItems.filter(
          (x) => (x.visibility || "PUBLIC").toUpperCase() === "HIDDEN"
        ).length,
        totalViews: allItems.reduce((acc, x) => acc + (x.peakViewers || 0), 0),
        totalHearts: allItems.reduce((acc, x) => acc + (x.totalHearts || 0), 0),
        totalMessages: allItems.reduce(
          (acc, x) => acc + (x.totalMessages || 0),
          0
        ),
        items: filtered,
      };
    }
  },

  async listForAdmin(params?: {
    fandomId?: number | null;
    fandomName?: string | null;
    artistId?: number | null;
    status?: string;
    visibility?: string;
    keyword?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<LivestreamDto>> {
    const qs = new URLSearchParams();
    if (params?.fandomId != null) qs.set("fandomId", String(params.fandomId));
    if (params?.fandomName) qs.set("fandomName", params.fandomName);
    if (params?.artistId != null) qs.set("artistId", String(params.artistId));
    if (params?.status && params.status !== "ALL") qs.set("status", params.status);
    if (params?.visibility && params.visibility !== "ALL")
      qs.set("visibility", params.visibility);
    if (params?.keyword) qs.set("keyword", params.keyword);
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 40));

    try {
      return await request<PageResponse<LivestreamDto>>(
        `/admin/livestreams?${qs.toString()}`
      );
    } catch {
      return this.listLivestreams({
        ...params,
        includeHidden: true,
      });
    }
  },

  async moderateByAdmin(
    liveId: number,
    input: AdminLivestreamModerationInput
  ): Promise<LivestreamDto> {
    try {
      const updated = await request<LivestreamDto>(
        `/admin/livestreams/${liveId}/moderation`,
        {
          method: "PATCH",
          body: JSON.stringify(input),
        }
      );
      return upsertLocalLivestream(updated);
    } catch {
      const existing =
        readLocalLivestreams().find((x) => x.id === liveId) ??
        getDefaultSeededLivestreams().find((x) => x.id === liveId);
      if (!existing) {
        throw new ApiError("Livestream not found", 404);
      }
      const nowIso = new Date().toISOString();
      const forceEnd =
        Boolean(input.forceEnd) && existing.status?.toUpperCase() === "LIVE";
      const next: LivestreamDto = {
        ...existing,
        status: forceEnd ? "ENDED" : existing.status,
        endedAt: forceEnd ? nowIso : existing.endedAt,
        visibility: input.visibility ?? existing.visibility ?? "PUBLIC",
        chatEnabled:
          input.chatEnabled !== undefined
            ? input.chatEnabled
            : existing.chatEnabled ?? true,
        updatedAt: nowIso,
      };
      return upsertLocalLivestream(next);
    }
  },

  async updateStatus(
    liveId: number,
    input: UpdateLivestreamStatusInput
  ): Promise<LivestreamDto> {
    try {
      const updated = await request<LivestreamDto>(
        `/artists/me/livestreams/${liveId}/status`,
        {
          method: "PATCH",
          body: JSON.stringify(input),
        }
      );
      return upsertLocalLivestream(updated);
    } catch {
      const existing =
        readLocalLivestreams().find((x) => x.id === liveId) ??
        getDefaultSeededLivestreams().find((x) => x.id === liveId);
      if (!existing) {
        throw new ApiError("Livestream not found", 404);
      }
      const nowIso = new Date().toISOString();
      const dur = input.durationSeconds ?? existing.durationSeconds ?? 1200;
      const mins = Math.floor(dur / 60);
      const secs = dur % 60;
      const durLabel =
        input.status === "LIVE"
          ? "00:01"
          : input.status === "SCHEDULED"
            ? "UPCOMING"
            : `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

      const next: LivestreamDto = {
        ...existing,
        id: liveId,
        status: input.status,
        playbackUrl: input.playbackUrl ?? existing?.playbackUrl ?? null,
        coverImageUrl: input.coverImageUrl ?? existing?.coverImageUrl ?? null,
        provider:
          input.status === "ENDED" && input.playbackUrl
            ? "MP4"
            : existing?.provider ?? "MP4",
        startedAt:
          input.status === "LIVE"
            ? existing?.startedAt ?? nowIso
            : existing?.startedAt ?? nowIso,
        endedAt: input.status === "ENDED" ? nowIso : null,
        durationSeconds: dur,
        durationLabel: durLabel,
      };
      return upsertLocalLivestream(next);
    }
  },

  async relaySignal(liveId: number, signal: WebRtcSignalInput): Promise<void> {
    try {
      await request<void>(`/livestreams/${liveId}/signal`, {
        method: "POST",
        body: JSON.stringify(signal),
      });
    } catch {
      // Ignore signaling error if offline
    }
  },

  async deleteLivestream(liveId: number, asAdmin = false): Promise<void> {
    addDeletedLivestreamId(liveId);
    const remaining = readLocalLivestreams().filter((x) => x.id !== liveId);
    writeLocalLivestreams(remaining);
    removeLocalLiveMessages(liveId);
    await deleteVodBlobFromIdb(liveId);
    try {
      await request<void>(
        asAdmin
          ? `/admin/livestreams/${liveId}`
          : `/artists/me/livestreams/${liveId}`,
        {
          method: "DELETE",
        }
      );
    } catch {
      // Removed locally
    }
  },
};

// ==================== 11. ADMIN AUDIT LOG API ====================

export interface AuditLogDto {
  id: number;
  adminId?: number | null;
  adminName: string;
  adminEmail?: string | null;
  adminAvatar?: string | null;
  action: string;
  tableName: string;
  recordId?: number | null;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  createdAt: string;
}

export interface AuditLogSummaryDto {
  totalLogs: number;
  last24hCount: number;
  distinctTableCount: number;
  availableTables: string[];
  availableActions: string[];
  countsByTable: Record<string, number>;
}

export const auditLogApi = {
  async list(params?: {
    action?: string;
    tableName?: string;
    adminId?: number;
    recordId?: number;
    keyword?: string;
    from?: string;
    to?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<AuditLogDto>> {
    const qs = new URLSearchParams();
    if (params?.action) qs.set("action", params.action);
    if (params?.tableName) qs.set("tableName", params.tableName);
    if (params?.adminId != null) qs.set("adminId", String(params.adminId));
    if (params?.recordId != null) qs.set("recordId", String(params.recordId));
    if (params?.keyword) qs.set("keyword", params.keyword);
    if (params?.from) qs.set("from", params.from);
    if (params?.to) qs.set("to", params.to);
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 20));
    return request<PageResponse<AuditLogDto>>(`/admin/audit-logs?${qs.toString()}`);
  },

  async getSummary(): Promise<AuditLogSummaryDto> {
    return request<AuditLogSummaryDto>("/admin/audit-logs/summary");
  },

  async getDetail(id: number): Promise<AuditLogDto> {
    return request<AuditLogDto>(`/admin/audit-logs/${id}`);
  },
};

// ==================== 12. REALTIME NOTIFICATIONS API ====================

export type NotificationType =
  | "POST_REACTION"
  | "COMMENT_REACTION"
  | "POST_COMMENT"
  | "COMMENT_REPLY"
  | "NEW_FOLLOWER"
  | "FAN_LETTER"
  | "ARTIST_POST"
  | "ARTIST_LIVE"
  | "EVENT_STATUS"
  | "DM_MESSAGE"
  | "DM_LIKED"
  | "SYSTEM";

export interface NotificationDto {
  id: number;
  type: NotificationType | string;
  title?: string | null;
  message: string;
  targetId?: number | null;
  targetType?: string | null;
  read: boolean;
  isRead?: boolean;
  readAt?: string | null;
  createdAt: string;
  actorId?: number | null;
  actorName: string;
  actorAvatar?: string | null;
  actorRole?: string | null;
  actorVerified: boolean;
  fandomId?: number | null;
  fandomName?: string | null;
}

export interface UnreadCountDto {
  unreadCount: number;
}

export const notificationApi = {
  async list(params?: {
    unreadOnly?: boolean;
    types?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<NotificationDto>> {
    const qs = new URLSearchParams();
    if (params?.unreadOnly) qs.set("unreadOnly", "true");
    if (params?.types) qs.set("types", params.types);
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 20));
    return request<PageResponse<NotificationDto>>(`/notifications?${qs.toString()}`);
  },

  async getUnreadCount(): Promise<UnreadCountDto> {
    return request<UnreadCountDto>("/notifications/unread-count");
  },

  async createStreamTicket(): Promise<string> {
    const res = await request<{ ticket: string }>("/notifications/stream-ticket", {
      method: "POST",
    });
    return res.ticket;
  },

  getStreamUrl(ticket: string): string {
    return `${API_BASE_URL}/notifications/stream?ticket=${encodeURIComponent(ticket)}`;
  },

  async markAsRead(id: number): Promise<NotificationDto> {
    return request<NotificationDto>(`/notifications/${id}/read`, {
      method: "PATCH",
    });
  },

  async markAllAsRead(): Promise<UnreadCountDto> {
    return request<UnreadCountDto>("/notifications/read-all", {
      method: "PATCH",
    });
  },

  async deleteOne(id: number): Promise<void> {
    await request<void>(`/notifications/${id}`, {
      method: "DELETE",
    });
  },

  async clearRead(): Promise<{ deletedCount: number }> {
    return request<{ deletedCount: number }>("/notifications/read", {
      method: "DELETE",
    });
  },

  async getSettings(): Promise<NotificationSettingsDto> {
    return request<NotificationSettingsDto>("/notifications/settings");
  },

  async updateSettings(
    input: NotificationSettingsDto
  ): Promise<NotificationSettingsDto> {
    return request<NotificationSettingsDto>("/notifications/settings", {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },
};

export interface NotificationSettingsDto {
  notifySocial: boolean;
  notifyArtistUpdates: boolean;
  notifyDm: boolean;
  notifyShopOrders: boolean;
  notifyEvents: boolean;
}

// ==================== 12. DIRECT MESSAGE (ILLITONE DM) API ====================

export type DmRoomType = "ARTIST_CHANNEL" | "DIRECT";
export type DmMessageType = "TEXT" | "IMAGE";

export interface DmArtistItemDto {
  artistUserId: number;
  stageName: string;
  avatar?: string | null;
  verified: boolean;
  fandomId: number;
  fandomName: string;
  statusText?: string | null;
  allowFanReplies: boolean;
  subscribed: boolean;
  muted: boolean;
  blocked: boolean;
  joinedFandom: boolean;
  communityNickname?: string | null;
  roomId?: number | null;
  unreadCount: number;
  subscriberCount: number;
}

export interface DmRoomSummaryDto {
  roomId: number;
  type: DmRoomType | string;
  fandomId?: number | null;
  fandomName?: string | null;
  partnerUserId: number;
  partnerName: string;
  partnerAvatar?: string | null;
  partnerRole: string;
  partnerVerified: boolean;
  statusText?: string | null;
  allowFanReplies: boolean;
  muted: boolean;
  communityNickname?: string | null;
  lastMessagePreview?: string | null;
  lastMessageAt?: string | null;
  unreadCount: number;
  remainingFanMessages: number;
}

export interface DmMessageDto {
  id: number;
  roomId: number;
  senderId: number;
  senderName: string;
  senderAvatar?: string | null;
  senderRole: string;
  senderVerified: boolean;
  recipientUserId?: number | null;
  isBroadcast: boolean;
  messageType: DmMessageType | string;
  content?: string | null;
  mediaUrl?: string | null;
  artistLiked: boolean;
  createdAt: string;
  mine: boolean;
}

export interface DmArtistFanThreadDto {
  fanUserId: number;
  fanNickname: string;
  fanAvatar?: string | null;
  blocked: boolean;
  messageCount: number;
  lastMessagePreview?: string | null;
  lastMessageAt?: string | null;
  lastMessageFromFan: boolean;
}

export interface DmMessagesResponseDto {
  room: DmRoomSummaryDto;
  messages: PageResponse<DmMessageDto>;
  remainingFanMessages: number;
}

export const dmApi = {
  async listArtists(params?: {
    fandomId?: number;
    keyword?: string;
  }): Promise<DmArtistItemDto[]> {
    const qs = new URLSearchParams();
    if (params?.fandomId != null) qs.set("fandomId", String(params.fandomId));
    if (params?.keyword) qs.set("keyword", params.keyword);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<DmArtistItemDto[]>(`/dm/artists${suffix}`);
  },

  async subscribeArtist(artistId: number): Promise<DmRoomSummaryDto> {
    return request<DmRoomSummaryDto>(`/dm/artists/${artistId}/subscribe`, {
      method: "POST",
    });
  },

  async unsubscribeArtist(artistId: number): Promise<void> {
    await request<void>(`/dm/artists/${artistId}/subscribe`, {
      method: "DELETE",
    });
  },

  async muteArtist(artistId: number, muted: boolean): Promise<DmArtistItemDto> {
    return request<DmArtistItemDto>(`/dm/artists/${artistId}/mute`, {
      method: "PATCH",
      body: JSON.stringify({ muted }),
    });
  },

  async listRooms(): Promise<DmRoomSummaryDto[]> {
    return request<DmRoomSummaryDto[]>("/dm/rooms");
  },

  async getUnreadCount(): Promise<{ totalUnreadCount: number }> {
    return request<{ totalUnreadCount: number }>("/dm/unread-count");
  },

  async openDirectRoom(targetUserId: number): Promise<DmRoomSummaryDto> {
    return request<DmRoomSummaryDto>(`/dm/direct/${targetUserId}`, {
      method: "POST",
    });
  },

  async getRoomMessages(
    roomId: number,
    params?: { page?: number; size?: number }
  ): Promise<DmMessagesResponseDto> {
    const qs = new URLSearchParams();
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 30));
    return request<DmMessagesResponseDto>(
      `/dm/rooms/${roomId}/messages?${qs.toString()}`
    );
  },

  async sendRoomMessage(
    roomId: number,
    input: { content?: string; mediaUrl?: string }
  ): Promise<DmMessageDto> {
    return request<DmMessageDto>(`/dm/rooms/${roomId}/messages`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async markRoomRead(roomId: number): Promise<{ totalUnreadCount: number }> {
    return request<{ totalUnreadCount: number }>(`/dm/rooms/${roomId}/read`, {
      method: "PATCH",
    });
  },

  async getArtistStudio(): Promise<DmArtistItemDto> {
    return request<DmArtistItemDto>("/dm/artist/studio");
  },

  async sendBroadcast(input: {
    content?: string;
    mediaUrl?: string;
  }): Promise<DmMessageDto> {
    return request<DmMessageDto>("/dm/artist/broadcast", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async listArtistBroadcasts(params?: {
    page?: number;
    size?: number;
  }): Promise<PageResponse<DmMessageDto>> {
    const qs = new URLSearchParams();
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 30));
    return request<PageResponse<DmMessageDto>>(
      `/dm/artist/broadcasts?${qs.toString()}`
    );
  },

  async listArtistFanThreads(): Promise<DmArtistFanThreadDto[]> {
    return request<DmArtistFanThreadDto[]>("/dm/artist/threads");
  },

  async getArtistFanThreadMessages(
    fanUserId: number,
    params?: { page?: number; size?: number }
  ): Promise<PageResponse<DmMessageDto>> {
    const qs = new URLSearchParams();
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 50));
    return request<PageResponse<DmMessageDto>>(
      `/dm/artist/threads/${fanUserId}/messages?${qs.toString()}`
    );
  },

  async getArtistReplies(params?: {
    page?: number;
    size?: number;
  }): Promise<PageResponse<DmMessageDto>> {
    const qs = new URLSearchParams();
    qs.set("page", String(params?.page ?? 0));
    qs.set("size", String(params?.size ?? 30));
    return request<PageResponse<DmMessageDto>>(
      `/dm/artist/replies?${qs.toString()}`
    );
  },

  async replyToFan(
    fanUserId: number,
    input: { content?: string; mediaUrl?: string }
  ): Promise<DmMessageDto> {
    return request<DmMessageDto>(`/dm/artist/replies/${fanUserId}`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async toggleLikeMessage(messageId: number): Promise<DmMessageDto> {
    return request<DmMessageDto>(`/dm/messages/${messageId}/like`, {
      method: "PATCH",
    });
  },

  async updateArtistSettings(input: {
    statusText?: string;
    allowFanReplies?: boolean;
  }): Promise<DmArtistItemDto> {
    return request<DmArtistItemDto>("/dm/artist/settings", {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },

  async blockSubscriber(fanUserId: number, blocked: boolean): Promise<void> {
    await request<void>(`/dm/artist/subscribers/${fanUserId}/block`, {
      method: "PATCH",
      body: JSON.stringify({ blocked }),
    });
  },

  async createStreamTicket(): Promise<string> {
    const res = await request<{ ticket: string }>("/dm/stream-ticket", {
      method: "POST",
    });
    return res.ticket;
  },

  getStreamUrl(ticket: string): string {
    return `${API_BASE_URL}/dm/stream?ticket=${encodeURIComponent(ticket)}`;
  },
};
