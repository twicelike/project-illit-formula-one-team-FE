"use client";

import { usePathname } from "next/navigation";
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  createContext,
  type ReactNode,
} from "react";
import {
  authApi,
  dmApi,
  fandomApi,
  getStoredTokens,
  notificationApi,
  resolveSlugForFandomName,
  setStoredTokens,
  type AuthResponse,
  type DmArtistItemDto,
  type DmMessageDto,
  type DmRoomSummaryDto,
  type FandomSummaryDto,
  type NotificationDto,
} from "@/lib/api";
import {
  shopCartApi,
  walletApi,
  type CartDto,
  type CartItemDto,
} from "@/lib/shopApi";
import {
  FEATURED_ARTISTS,
  type DmArtistChip,
  type FeaturedArtist,
} from "./data";
import { JoinCommunityNicknameModal } from "./JoinCommunityNicknameModal";
import {
  BlackFridayModal,
  CookieConsentBar,
  CookieCustomizeModal,
  LoginPromptModal,
  type CookiePreferences,
} from "./Overlays";
import {
  WeverseDmWidget,
  type DmSseEventPayload,
  type DmWidgetMode,
} from "./WeverseDmWidget";
import { WeverseAiChatWidget } from "./WeverseAiChatWidget";

export interface DemoUser {
  id?: number;
  nickname: string;
  email: string;
  avatar?: string | null;
  role?: "FAN" | "ARTIST" | "ADMIN" | string;
  verified?: boolean;
  membershipTier?: string;
  jellyBalance: number;
}

export interface UserPostComment {
  id: string;
  author: string;
  text: string;
  timestamp: string;
}

export interface UserCreatedPost {
  id: string;
  artistSlug: string;
  authorName: string;
  timestamp: string;
  body: string;
  likes: number;
}

export interface CartItem {
  id: string;
  name: string;
  artistName: string;
  priceUsd: number;
  image: string;
  quantity: number;
  skuId?: number;
  cartItemId?: number;
  productSlug?: string;
  skuLabel?: string;
  stock?: number;
  maxPerOrder?: number;
  available?: boolean;
  unavailableReason?: string | null;
}

interface WeverseAppContextValue {
  user: DemoUser | null;
  authHydrated: boolean;
  backendConnected: boolean;
  fandomsBySlug: Record<string, FandomSummaryDto>;
  allArtistsCatalog: FeaturedArtist[];
  refreshCommunitiesFromBackend: () => Promise<void>;

  loginDemo: (nickname?: string) => void;
  loginWithCredentials: (input: {
    email: string;
    password: string;
  }) => Promise<AuthResponse>;
  verifyLoginOtpWithCode: (input: {
    challengeToken: string;
    otpCode: string;
  }) => Promise<void>;
  registerWithCredentials: (input: {
    name: string;
    email: string;
    password: string;
    otpCode: string;
  }) => Promise<void>;
  logoutDemo: () => void;
  addJelly: (amount: number) => void;

  joinedSlugs: string[];
  communityNicknamesBySlug: Record<string, string>;
  toggleJoinCommunity: (slug: string) => Promise<void>;
  openJoinNicknameModal: (
    slug: string,
    mode?: "join" | "edit",
    onSuccess?: () => void
  ) => void;

  likedPostIds: string[];
  toggleLikePost: (postId: string) => void;

  postComments: Record<string, UserPostComment[]>;
  addPostComment: (postId: string, text: string) => void;

  userPosts: UserCreatedPost[];
  createFanPost: (artistSlug: string, body: string) => void;

  dmMode: DmWidgetMode;
  setDmMode: (mode: DmWidgetMode) => void;
  dmSelectedTab: string;
  setDmSelectedTab: (tab: string) => void;
  dmArtists: DmArtistItemDto[];
  dmRooms: DmRoomSummaryDto[];
  activeDmRoomId: number | null;
  setActiveDmRoomId: (roomId: number | null) => void;
  dmTotalUnreadCount: number;
  lastDmSseEvent: DmSseEventPayload | null;
  refreshDmData: () => Promise<void>;
  openDmHome: () => void;
  openDmArtistList: (tab?: string) => void;
  openDmForChip: (chip: DmArtistChip) => void;
  openDmWithArtist: (artistUserId: number, fallbackSlug?: string) => Promise<void>;
  openDmRoom: (roomId: number) => void;
  openDirectChat: (targetUserId: number) => Promise<void>;
  closeDmChat: () => void;

  cart: CartItem[];
  serverCart: CartDto | null;
  cartLoading: boolean;
  walletBalance: number;
  jellyRateCents: number;
  refreshWallet: () => Promise<void>;
  refreshCart: () => Promise<void>;
  addSkuToCart: (
    skuId: number,
    quantity?: number,
    guestFallback?: Omit<CartItem, "quantity">
  ) => Promise<boolean>;
  setCartItemQuantity: (item: CartItem, nextQty: number) => Promise<void>;
  removeCartItem: (item: CartItem) => Promise<void>;
  addToCart: (item: Omit<CartItem, "quantity">) => void;
  updateCartQty: (id: string, delta: number) => void;
  clearCart: () => void;

  openLoginModal: (onSuccess?: () => void) => void;
  openCookieModal: () => void;
  cookiePreferences: CookiePreferences;
  updateCookiePreferences: (next: CookiePreferences) => void;
  showToast: (message: string) => void;

  notifications: NotificationDto[];
  unreadNotificationCount: number;
  notificationsLoading: boolean;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: number) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  deleteNotificationItem: (id: number) => Promise<void>;
  clearReadNotifications: () => Promise<void>;
}

const WeverseAppContext = createContext<WeverseAppContextValue | null>(null);

const STORAGE_KEY = "weverse_local_clone_state_v1";

interface PersistedAppState {
  user: DemoUser | null;
  joinedSlugs: string[];
  likedPostIds: string[];
  postComments: Record<string, UserPostComment[]>;
  userPosts: UserCreatedPost[];
  cart: CartItem[];
  bfDismissed: boolean;
  cookieDismissed: boolean;
  cookiePreferences: CookiePreferences;
}

const DEFAULT_COOKIE_PREFERENCES: CookiePreferences = {
  analytics: true,
  functional: true,
  advertising: false,
};

const DEFAULT_PERSISTED_STATE: PersistedAppState = {
  user: null,
  joinedSlugs: ["illit"],
  likedPostIds: [],
  postComments: {},
  userPosts: [],
  cart: [],
  bfDismissed: false,
  cookieDismissed: false,
  cookiePreferences: DEFAULT_COOKIE_PREFERENCES,
};

let cachedClientState: PersistedAppState | null = null;
const storeListeners = new Set<() => void>();

function readClientStore(): PersistedAppState {
  if (cachedClientState) return cachedClientState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedClientState = DEFAULT_PERSISTED_STATE;
      return cachedClientState;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    cachedClientState = {
      user: parsed.user ?? null,
      joinedSlugs: Array.isArray(parsed.joinedSlugs)
        ? Array.from(new Set(parsed.joinedSlugs))
        : DEFAULT_PERSISTED_STATE.joinedSlugs,
      likedPostIds: Array.isArray(parsed.likedPostIds)
        ? Array.from(new Set(parsed.likedPostIds))
        : [],
      postComments: parsed.postComments ?? {},
      userPosts: Array.isArray(parsed.userPosts) ? parsed.userPosts : [],
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      bfDismissed: Boolean(parsed.bfDismissed),
      cookieDismissed: Boolean(parsed.cookieDismissed),
      cookiePreferences: parsed.cookiePreferences
        ? {
            analytics: Boolean(parsed.cookiePreferences.analytics),
            functional: Boolean(parsed.cookiePreferences.functional),
            advertising: Boolean(parsed.cookiePreferences.advertising),
          }
        : DEFAULT_COOKIE_PREFERENCES,
    };
    return cachedClientState;
  } catch {
    cachedClientState = DEFAULT_PERSISTED_STATE;
    return cachedClientState;
  }
}

function updateClientStore(
  updater: (prev: PersistedAppState) => PersistedAppState
) {
  const prev = readClientStore();
  const next = updater(prev);
  cachedClientState = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  storeListeners.forEach((fn) => fn());
}

function subscribeClientStore(listener: () => void) {
  storeListeners.add(listener);
  return () => {
    storeListeners.delete(listener);
  };
}

function getServerStoreSnapshot(): PersistedAppState {
  return DEFAULT_PERSISTED_STATE;
}

export function WeverseAppProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const persisted = useSyncExternalStore(
    subscribeClientStore,
    readClientStore,
    getServerStoreSnapshot
  );

  const {
    user,
    joinedSlugs,
    likedPostIds,
    postComments,
    userPosts,
    cart,
    bfDismissed,
    cookieDismissed,
    cookiePreferences,
  } = persisted;

  const [backendConnected, setBackendConnected] = useState(false);
  const [authHydrated, setAuthHydrated] = useState(false);
  const [fandomsBySlug, setFandomsBySlug] = useState<
    Record<string, FandomSummaryDto>
  >({});

  const [dmMode, setDmMode] = useState<DmWidgetMode>("closed");
  const [dmSelectedTab, setDmSelectedTab] = useState("Recommended");
  const [dmArtists, setDmArtists] = useState<DmArtistItemDto[]>([]);
  const [dmRooms, setDmRooms] = useState<DmRoomSummaryDto[]>([]);
  const [activeDmRoomId, setActiveDmRoomId] = useState<number | null>(null);
  const [dmTotalUnreadCount, setDmTotalUnreadCount] = useState(0);
  const [lastDmSseEvent, setLastDmSseEvent] =
    useState<DmSseEventPayload | null>(null);
  const dmSseSeqRef = useRef(0);

  const [communityNicknamesBySlug, setCommunityNicknamesBySlug] = useState<
    Record<string, string>
  >({});
  const [nicknameModalState, setNicknameModalState] = useState<{
    open: boolean;
    mode: "join" | "edit";
    slug: string;
    fandomId: number;
    fandomName: string;
    bannerUrl?: string | null;
    initialNickname?: string | null;
    onSuccess?: () => void;
  } | null>(null);

  const [showCookieModal, setShowCookieModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pendingLoginAction, setPendingLoginAction] = useState<
    (() => void) | null
  >(null);
  const [pendingDmLoginAction, setPendingDmLoginAction] = useState<
    (() => void) | null
  >(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  const [serverCart, setServerCart] = useState<CartDto | null>(null);
  const [cartLoading, setCartLoading] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [jellyRateCents, setJellyRateCents] = useState(25);

  const refreshWallet = useCallback(async () => {
    const tokens = getStoredTokens();
    if (!tokens?.accessToken) {
      setWalletBalance(0);
      return;
    }
    try {
      const w = await walletApi.getMyWallet();
      setWalletBalance(w.balance ?? 0);
      if (w.jellyRateCents > 0) {
        setJellyRateCents(w.jellyRateCents);
      }
      updateClientStore((prev) =>
        prev.user
          ? { ...prev, user: { ...prev.user, jellyBalance: w.balance ?? 0 } }
          : prev
      );
    } catch {
      // Keep existing wallet state if request fails
    }
  }, []);

  const refreshCart = useCallback(async () => {
    const tokens = getStoredTokens();
    if (!tokens?.accessToken) {
      setServerCart(null);
      return;
    }
    setCartLoading(true);
    try {
      const dto = await shopCartApi.getMyCart();
      setServerCart(dto);
    } catch {
      // Keep existing cart state if request fails
    } finally {
      setCartLoading(false);
    }
  }, []);

  const syncCartAndWalletOnAuth = useCallback(async () => {
    const tokens = getStoredTokens();
    if (!tokens?.accessToken) return;
    const guestItems = readClientStore().cart
      .filter((c) => typeof c.skuId === "number" && c.skuId > 0 && c.quantity > 0)
      .map((c) => ({ skuId: c.skuId as number, quantity: c.quantity }));
    try {
      if (guestItems.length > 0) {
        const merged = await shopCartApi.mergeGuestCart(guestItems);
        setServerCart(merged);
        updateClientStore((prev) => ({ ...prev, cart: [] }));
      } else {
        await refreshCart();
      }
    } catch {
      await refreshCart();
    }
    await refreshWallet();
  }, [refreshCart, refreshWallet]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === message ? null : curr));
    }, 2600);
  }, []);

  const refreshNotifications = useCallback(async () => {
    const tokens = getStoredTokens();
    if (!tokens?.accessToken) {
      setNotifications([]);
      setUnreadNotificationCount(0);
      return;
    }
    setNotificationsLoading(true);
    try {
      const [page, countRes] = await Promise.all([
        notificationApi.list({ page: 0, size: 20 }),
        notificationApi.getUnreadCount(),
      ]);
      setNotifications(page.content ?? []);
      setUnreadNotificationCount(countRes.unreadCount ?? 0);
    } catch {
      // Keep existing state if backend unreachable
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  const markNotificationRead = useCallback(async (id: number) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, read: true, isRead: true, readAt: new Date().toISOString() }
          : item
      )
    );
    try {
      await notificationApi.markAsRead(id);
      const countRes = await notificationApi.getUnreadCount();
      setUnreadNotificationCount(countRes.unreadCount ?? 0);
    } catch {
      // Ignore transient error
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) =>
      prev.map((item) => ({
        ...item,
        read: true,
        isRead: true,
        readAt: item.readAt ?? new Date().toISOString(),
      }))
    );
    setUnreadNotificationCount(0);
    try {
      await notificationApi.markAllAsRead();
    } catch {
      // Ignore transient error
    }
  }, []);

  const deleteNotificationItem = useCallback(async (id: number) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
    try {
      await notificationApi.deleteOne(id);
      const countRes = await notificationApi.getUnreadCount();
      setUnreadNotificationCount(countRes.unreadCount ?? 0);
    } catch {
      // Ignore transient error
    }
  }, []);

  const clearReadNotifications = useCallback(async () => {
    setNotifications((prev) =>
      prev.filter((item) => !(item.read ?? item.isRead))
    );
    try {
      await notificationApi.clearRead();
      const countRes = await notificationApi.getUnreadCount();
      setUnreadNotificationCount(countRes.unreadCount ?? 0);
    } catch {
      // Ignore transient error
    }
  }, []);

  const refreshCommunitiesFromBackend = useCallback(async () => {
    try {
      const page = await fandomApi.discoverFandoms({ size: 100 });
      const bySlug: Record<string, FandomSummaryDto> = {};
      const joinedFromBe: string[] = [];
      const nicknames: Record<string, string> = {};

      for (const fandom of page.content) {
        const slug = resolveSlugForFandomName(fandom.name);
        bySlug[slug] = fandom;
        if (fandom.joined) {
          joinedFromBe.push(slug);
          if (fandom.myNickname) {
            nicknames[slug] = fandom.myNickname;
          }
        }
      }

      setFandomsBySlug(bySlug);
      setBackendConnected(true);

      const tokens = getStoredTokens();
      if (tokens?.accessToken) {
        try {
          const freshProfile = await authApi.getMyProfile();
          updateClientStore((prev) => ({
            ...prev,
            user: {
              id: freshProfile.id,
              nickname:
                freshProfile.artistProfile?.stageName ||
                freshProfile.name ||
                prev.user?.nickname ||
                "IllitOne Fan",
              email: freshProfile.email ?? prev.user?.email ?? "",
              avatar:
                freshProfile.artistProfile?.avatar ||
                freshProfile.avatar ||
                null,
              role: freshProfile.role,
              verified:
                freshProfile.role?.toUpperCase() === "ARTIST" ||
                Boolean(freshProfile.artistProfile?.verified),
              membershipTier:
                freshProfile.memberProfile?.membershipTier ??
                prev.user?.membershipTier ??
                "STANDARD",
              jellyBalance: prev.user?.jellyBalance ?? 0,
            },
          }));
        } catch {
          // Keep existing cached user if profile refresh fails
        }
        try {
          const myComms = await fandomApi.getMyCommunities({ size: 100 });
          const mySlugs = myComms.content.map((c) => {
            const slug = resolveSlugForFandomName(c.fandomName);
            if (c.myNickname) {
              nicknames[slug] = c.myNickname;
            }
            return slug;
          });
          setCommunityNicknamesBySlug(nicknames);
          updateClientStore((prev) => ({
            ...prev,
            joinedSlugs: Array.from(new Set([...mySlugs, ...joinedFromBe])),
          }));
        } catch {
          setCommunityNicknamesBySlug(nicknames);
          if (joinedFromBe.length > 0) {
            updateClientStore((prev) => ({
              ...prev,
              joinedSlugs: Array.from(new Set(joinedFromBe)),
            }));
          }
        }
      } else {
        setCommunityNicknamesBySlug({});
      }
    } catch {
      setBackendConnected(false);
    }
  }, []);

  // Hydrate backend session & communities on mount
  useEffect(() => {
    let active = true;
    (async () => {
      let tokens = getStoredTokens();
      if (!tokens?.accessToken) {
        tokens = await authApi.restoreSession();
      }
      if (tokens?.accessToken) {
        try {
          const profile = await authApi.getMyProfile();
          if (active) {
            updateClientStore((prev) => ({
              ...prev,
              user: {
                id: profile.id,
                nickname:
                  profile.artistProfile?.stageName ||
                  profile.name ||
                  "IllitOne Fan",
                email: profile.email ?? "",
                avatar:
                  profile.artistProfile?.avatar || profile.avatar || null,
                role: profile.role,
                verified:
                  profile.role?.toUpperCase() === "ARTIST" ||
                  Boolean(profile.artistProfile?.verified),
                membershipTier:
                  profile.memberProfile?.membershipTier ?? "STANDARD",
                jellyBalance: prev.user?.jellyBalance ?? 0,
              },
            }));
          }
        } catch {
          setStoredTokens(null);
          if (active) {
            updateClientStore((prev) => ({ ...prev, user: null }));
          }
        }
      } else if (active) {
        updateClientStore((prev) => (prev.user ? { ...prev, user: null } : prev));
      }
      if (active) {
        setAuthHydrated(true);
        await refreshCommunitiesFromBackend();
        if (getStoredTokens()?.accessToken) {
          await syncCartAndWalletOnAuth();
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshCommunitiesFromBackend, syncCartAndWalletOnAuth]);

  useEffect(() => {
    if (!authHydrated || !user?.id) {
      setNotifications([]);
      setUnreadNotificationCount(0);
      return;
    }
    const tokens = getStoredTokens();
    if (!tokens?.accessToken) {
      return;
    }

    let cancelled = false;
    let source: EventSource | null = null;
    let retryTimer: number | null = null;
    let retryCount = 0;

    void refreshNotifications();

    const connectSse = async () => {
      if (cancelled) return;
      try {
        const ticket = await notificationApi.createStreamTicket();
        if (cancelled) return;
        source = new EventSource(notificationApi.getStreamUrl(ticket));

        source.addEventListener("CONNECTED", (ev) => {
          retryCount = 0;
          try {
            const payload = JSON.parse((ev as MessageEvent).data) as {
              unreadCount?: number;
            };
            if (typeof payload.unreadCount === "number") {
              setUnreadNotificationCount(payload.unreadCount);
            }
          } catch {
            // Ignore parse error
          }
        });

        source.addEventListener("NOTIFICATION", (ev) => {
          try {
            const payload = JSON.parse((ev as MessageEvent).data) as {
              notification?: NotificationDto;
              unreadCount?: number;
            };
            if (payload.notification) {
              const incoming = payload.notification;
              setNotifications((prev) => {
                const filtered = prev.filter((item) => item.id !== incoming.id);
                return [incoming, ...filtered].slice(0, 50);
              });
              showToast(incoming.title || incoming.message);
            }
            if (typeof payload.unreadCount === "number") {
              setUnreadNotificationCount(payload.unreadCount);
            }
          } catch {
            // Ignore malformed SSE payload
          }
        });

        source.addEventListener("UNREAD_COUNT", (ev) => {
          try {
            const payload = JSON.parse((ev as MessageEvent).data) as {
              unreadCount?: number;
            };
            if (typeof payload.unreadCount === "number") {
              setUnreadNotificationCount(payload.unreadCount);
            }
          } catch {
            // Ignore malformed SSE payload
          }
        });

        source.onerror = () => {
          if (source) {
            source.close();
            source = null;
          }
          if (!cancelled && retryCount < 5) {
            const delays = [3000, 6000, 15000, 30000, 30000];
            const delay = delays[Math.min(retryCount, delays.length - 1)];
            retryCount += 1;
            retryTimer = window.setTimeout(() => {
              void connectSse();
            }, delay);
          }
        };
      } catch {
        if (!cancelled && retryCount < 5) {
          const delays = [3000, 6000, 15000, 30000, 30000];
          const delay = delays[Math.min(retryCount, delays.length - 1)];
          retryCount += 1;
          retryTimer = window.setTimeout(() => {
            void connectSse();
          }, delay);
        }
      }
    };

    void connectSse();

    const handleFocus = () => {
      void refreshNotifications();
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", handleFocus);
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
      }
      if (source) {
        source.close();
      }
    };
  }, [authHydrated, user?.id, refreshNotifications, showToast]);

  const refreshDmData = useCallback(async () => {
    try {
      const artistsList = await dmApi.listArtists();
      setDmArtists(artistsList);
    } catch {
      // Ignore if backend unreachable
    }
    const tokens = getStoredTokens();
    if (!tokens?.accessToken) {
      setDmRooms([]);
      setDmTotalUnreadCount(0);
      return;
    }
    try {
      const [roomsList, unreadRes] = await Promise.all([
        dmApi.listRooms(),
        dmApi.getUnreadCount(),
      ]);
      setDmRooms(roomsList);
      setDmTotalUnreadCount(unreadRes.totalUnreadCount ?? 0);
    } catch {
      // Keep existing state if backend unreachable
    }
  }, []);

  useEffect(() => {
    if (!authHydrated) return;
    void refreshDmData();
  }, [authHydrated, user?.id, refreshDmData]);

  useEffect(() => {
    if (!authHydrated || !user?.id) {
      setDmRooms([]);
      setDmTotalUnreadCount(0);
      setActiveDmRoomId(null);
      return;
    }
    const tokens = getStoredTokens();
    if (!tokens?.accessToken) {
      return;
    }

    let cancelled = false;
    let source: EventSource | null = null;
    let retryTimer: number | null = null;
    let retryCount = 0;

    const connectDmSse = async () => {
      if (cancelled) return;
      try {
        const ticket = await dmApi.createStreamTicket();
        if (cancelled) return;
        source = new EventSource(dmApi.getStreamUrl(ticket));

        source.addEventListener("CONNECTED", (ev) => {
          retryCount = 0;
          try {
            const payload = JSON.parse((ev as MessageEvent).data) as {
              totalUnreadCount?: number;
            };
            if (typeof payload.totalUnreadCount === "number") {
              setDmTotalUnreadCount(payload.totalUnreadCount);
            }
          } catch {
            // Ignore malformed SSE payload
          }
        });

        source.addEventListener("DM_MESSAGE", (ev) => {
          try {
            const payload = JSON.parse((ev as MessageEvent).data) as {
              roomId?: number;
              message?: DmMessageDto;
              totalUnreadCount?: number;
            };
            if (typeof payload.totalUnreadCount === "number") {
              setDmTotalUnreadCount(payload.totalUnreadCount);
            }
            const nextSeq = ++dmSseSeqRef.current;
            setLastDmSseEvent({
              type: "DM_MESSAGE",
              roomId: payload.roomId,
              message: payload.message,
              totalUnreadCount: payload.totalUnreadCount,
              seq: nextSeq,
            });
            void dmApi
              .listRooms()
              .then((rooms) => {
                if (!cancelled) setDmRooms(rooms);
              })
              .catch(() => {});
          } catch {
            // Ignore malformed SSE payload
          }
        });

        source.addEventListener("DM_READ", (ev) => {
          try {
            const payload = JSON.parse((ev as MessageEvent).data) as {
              roomId?: number;
              totalUnreadCount?: number;
            };
            if (typeof payload.totalUnreadCount === "number") {
              setDmTotalUnreadCount(payload.totalUnreadCount);
            }
            if (typeof payload.roomId === "number") {
              setDmRooms((prev) =>
                prev.map((r) =>
                  r.roomId === payload.roomId ? { ...r, unreadCount: 0 } : r
                )
              );
            }
            const nextSeq = ++dmSseSeqRef.current;
            setLastDmSseEvent({
              type: "DM_READ",
              roomId: payload.roomId,
              totalUnreadCount: payload.totalUnreadCount,
              seq: nextSeq,
            });
          } catch {
            // Ignore malformed SSE payload
          }
        });

        source.addEventListener("DM_LIKED", (ev) => {
          try {
            const payload = JSON.parse((ev as MessageEvent).data) as {
              roomId?: number;
              messageId?: number;
              artistLiked?: boolean;
              remainingFanMessages?: number;
            };
            if (
              typeof payload.roomId === "number" &&
              typeof payload.remainingFanMessages === "number"
            ) {
              setDmRooms((prev) =>
                prev.map((r) =>
                  r.roomId === payload.roomId
                    ? {
                        ...r,
                        remainingFanMessages:
                          payload.remainingFanMessages ?? r.remainingFanMessages,
                      }
                    : r
                )
              );
            }
            const nextSeq = ++dmSseSeqRef.current;
            setLastDmSseEvent({
              type: "DM_LIKED",
              roomId: payload.roomId,
              messageId: payload.messageId,
              artistLiked: payload.artistLiked,
              remainingFanMessages: payload.remainingFanMessages,
              seq: nextSeq,
            });
          } catch {
            // Ignore malformed SSE payload
          }
        });

        source.onerror = () => {
          if (source) {
            source.close();
            source = null;
          }
          if (!cancelled && retryCount < 5) {
            const delays = [3000, 6000, 15000, 30000, 30000];
            const delay = delays[Math.min(retryCount, delays.length - 1)];
            retryCount += 1;
            retryTimer = window.setTimeout(() => {
              void connectDmSse();
            }, delay);
          }
        };
      } catch {
        if (!cancelled && retryCount < 5) {
          const delays = [3000, 6000, 15000, 30000, 30000];
          const delay = delays[Math.min(retryCount, delays.length - 1)];
          retryCount += 1;
          retryTimer = window.setTimeout(() => {
            void connectDmSse();
          }, delay);
        }
      }
    };

    void connectDmSse();

    const handleFocus = () => {
      void refreshDmData();
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", handleFocus);
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
      }
      if (source) {
        source.close();
      }
    };
  }, [authHydrated, user?.id, refreshDmData]);

  // Merge static catalog with any additional communities created on BE
  const allArtistsCatalog: FeaturedArtist[] = useMemo(() => {
    const seenSlugs = new Set<string>();
    const dedupedBase: FeaturedArtist[] = [];
    for (const a of FEATURED_ARTISTS) {
      if (!seenSlugs.has(a.slug)) {
        seenSlugs.add(a.slug);
        dedupedBase.push(a);
      }
    }
    const extras: FeaturedArtist[] = [];
    for (const [slug, fandom] of Object.entries(fandomsBySlug)) {
      if (!seenSlugs.has(slug)) {
        seenSlugs.add(slug);
        extras.push({
          id: 10000 + fandom.id,
          name: fandom.name,
          slug,
          headerImage:
            fandom.bannerUrl || "/sites/weverse/hero/slide-15.webp",
          logoImage:
            fandom.bannerUrl || "/sites/weverse/artists/kep1er-logo.webp",
          members: [fandom.name],
          isNew: true,
          category: "Group",
        });
      }
    }
    return [...dedupedBase, ...extras];
  }, [fandomsBySlug]);

  const finishAuthSuccess = useCallback(
    async (nextUser: DemoUser) => {
      updateClientStore((prev) => ({ ...prev, user: nextUser }));
      setShowLoginModal(false);
      showToast(`Signed in as ${nextUser.nickname}`);
      await Promise.all([
        refreshCommunitiesFromBackend(),
        syncCartAndWalletOnAuth(),
      ]);
      if (pendingLoginAction) {
        const fn = pendingLoginAction;
        setPendingLoginAction(null);
        fn();
      }
    },
    [
      pendingLoginAction,
      refreshCommunitiesFromBackend,
      showToast,
      syncCartAndWalletOnAuth,
    ]
  );

  const completeAuthenticatedSession = useCallback(
    async (authRes: AuthResponse) => {
      if (!authRes.user) {
        throw new Error("Missing authenticated user details.");
      }
      let membershipTier = "STANDARD";
      let displayName = authRes.user.name;
      let avatar = authRes.user.avatar ?? null;

      try {
        const profile = await authApi.getMyProfile();
        membershipTier = profile.memberProfile?.membershipTier ?? "STANDARD";
        displayName =
          profile.artistProfile?.stageName || profile.name || displayName;
        avatar = profile.artistProfile?.avatar || profile.avatar || avatar;
      } catch {
        // Fallback to auth summary
      }

      await finishAuthSuccess({
        id: authRes.user.id,
        nickname: displayName,
        email: authRes.user.email,
        avatar,
        role: authRes.user.role,
        verified: authRes.user.verified,
        membershipTier,
        jellyBalance: 0,
      });
    },
    [finishAuthSuccess]
  );

  const loginWithCredentials = useCallback(
    async (input: { email: string; password: string }): Promise<AuthResponse> => {
      const authRes = await authApi.login(input);
      if (authRes.requiresTwoFactor) {
        return authRes;
      }
      await completeAuthenticatedSession(authRes);
      return authRes;
    },
    [completeAuthenticatedSession]
  );

  const verifyLoginOtpWithCode = useCallback(
    async (input: { challengeToken: string; otpCode: string }) => {
      const authRes = await authApi.verifyLoginOtp(input);
      await completeAuthenticatedSession(authRes);
    },
    [completeAuthenticatedSession]
  );

  const registerWithCredentials = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      otpCode: string;
    }) => {
      const authRes = await authApi.register(input);
      if (!authRes.user) {
        throw new Error("Registration succeeded without user profile.");
      }
      await finishAuthSuccess({
        id: authRes.user.id,
        nickname: authRes.user.name,
        email: authRes.user.email,
        avatar: authRes.user.avatar ?? null,
        role: authRes.user.role,
        verified: authRes.user.verified,
        membershipTier: "STANDARD",
        jellyBalance: 0,
      });
    },
    [finishAuthSuccess]
  );

  const loginDemo = useCallback(
    (nickname = "IllitOne Fan") => {
      const nextUser: DemoUser = {
        nickname: nickname.trim() || "IllitOne Fan",
        email: "fan@weverse.local",
        role: "FAN",
        jellyBalance: 350,
      };
      updateClientStore((prev) => ({ ...prev, user: nextUser }));
      setShowLoginModal(false);
      showToast(`Signed in as ${nextUser.nickname}`);
      if (pendingLoginAction) {
        const fn = pendingLoginAction;
        setPendingLoginAction(null);
        fn();
      }
    },
    [pendingLoginAction, showToast]
  );

  const logoutDemo = useCallback(() => {
    void authApi.logout();
    updateClientStore((prev) => ({ ...prev, user: null }));
    setActiveDmRoomId(null);
    setDmRooms([]);
    setDmTotalUnreadCount(0);
    setCommunityNicknamesBySlug({});
    setDmMode("closed");
    setServerCart(null);
    setWalletBalance(0);
    showToast("Signed out");
  }, [showToast]);

  const addJelly = useCallback(
    (amount: number) => {
      updateClientStore((prev) => {
        const base = prev.user ?? {
          nickname: "IllitOne Fan",
          email: "fan@weverse.local",
          jellyBalance: 350,
        };
        return {
          ...prev,
          user: { ...base, jellyBalance: base.jellyBalance + amount },
        };
      });
      showToast(`+${amount} Jelly added to your balance!`);
    },
    [showToast]
  );

  const openLoginModal = useCallback((onSuccess?: () => void) => {
    setPendingLoginAction(() => onSuccess ?? null);
    setShowLoginModal(true);
  }, []);

  const openJoinNicknameModal = useCallback(
    (slug: string, mode: "join" | "edit" = "join", onSuccess?: () => void) => {
      if (!user) {
        openLoginModal(() => {
          openJoinNicknameModal(slug, mode, onSuccess);
        });
        return;
      }
      const beFandom = fandomsBySlug[slug];
      if (!beFandom) {
        showToast("Community data is still loading, please try again.");
        return;
      }
      setNicknameModalState({
        open: true,
        mode,
        slug,
        fandomId: beFandom.id,
        fandomName: beFandom.name,
        bannerUrl: beFandom.bannerUrl,
        initialNickname:
          communityNicknamesBySlug[slug] ??
          beFandom.myNickname ??
          user.nickname ??
          "",
        onSuccess,
      });
    },
    [user, fandomsBySlug, communityNicknamesBySlug, openLoginModal, showToast]
  );

  const toggleJoinCommunity = useCallback(
    async (slug: string) => {
      if (!user) {
        openLoginModal(() => {
          void toggleJoinCommunity(slug);
        });
        return;
      }

      const exists = joinedSlugs.includes(slug);
      const beFandom = fandomsBySlug[slug];

      if (!exists && beFandom && getStoredTokens()?.accessToken) {
        openJoinNicknameModal(slug, "join");
        return;
      }

      if (beFandom && getStoredTokens()?.accessToken) {
        try {
          if (exists) {
            await fandomApi.leaveFandom(beFandom.id);
          } else {
            await fandomApi.joinFandom(beFandom.id);
          }
          setFandomsBySlug((prev) => ({
            ...prev,
            [slug]: {
              ...beFandom,
              joined: !exists,
              myNickname: exists ? null : beFandom.myNickname,
              memberCount: Math.max(
                0,
                beFandom.memberCount + (exists ? -1 : 1)
              ),
            },
          }));
        } catch (err) {
          const msg = err instanceof Error ? err.message : "";
          // If backend reports already joined / not a member, sync local state gracefully
          if (
            !msg.toLowerCase().includes("already joined") &&
            !msg.toLowerCase().includes("not a member")
          ) {
            showToast(msg || "Could not update community membership");
            return;
          }
        }
      }

      if (exists) {
        setCommunityNicknamesBySlug((prev) => {
          const next = { ...prev };
          delete next[slug];
          return next;
        });
      }

      updateClientStore((prev) => ({
        ...prev,
        joinedSlugs: exists
          ? prev.joinedSlugs.filter((s) => s !== slug)
          : Array.from(new Set([slug, ...prev.joinedSlugs])),
      }));
      showToast(exists ? "Left community" : "Joined community!");
      if (getStoredTokens()?.accessToken) {
        void refreshDmData();
      }
    },
    [
      user,
      joinedSlugs,
      fandomsBySlug,
      openLoginModal,
      openJoinNicknameModal,
      showToast,
      refreshDmData,
    ]
  );

  const toggleLikePost = useCallback((postId: string) => {
    updateClientStore((prev) => ({
      ...prev,
      likedPostIds: prev.likedPostIds.includes(postId)
        ? prev.likedPostIds.filter((id) => id !== postId)
        : [...prev.likedPostIds, postId],
    }));
  }, []);

  const addPostComment = useCallback(
    (postId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const author = user?.nickname ?? "IllitOne Fan";
      const comment: UserPostComment = {
        id: `uc-${Date.now()}`,
        author,
        text: trimmed,
        timestamp: "Just now",
      };
      updateClientStore((prev) => ({
        ...prev,
        postComments: {
          ...prev.postComments,
          [postId]: [...(prev.postComments[postId] ?? []), comment],
        },
      }));
    },
    [user]
  );

  const createFanPost = useCallback(
    (artistSlug: string, body: string) => {
      const trimmed = body.trim();
      if (!trimmed) return;
      const newPost: UserCreatedPost = {
        id: `up-${Date.now()}`,
        artistSlug,
        authorName: user?.nickname ?? "IllitOne Fan",
        timestamp: "Just now",
        body: trimmed,
        likes: 1,
      };
      updateClientStore((prev) => ({
        ...prev,
        userPosts: [newPost, ...prev.userPosts],
      }));
      showToast("Your fan post has been published!");
    },
    [user, showToast]
  );

  const openDmHome = useCallback(() => {
    setActiveDmRoomId(null);
    setDmMode("home");
    void refreshDmData();
  }, [refreshDmData]);

  const openDmArtistList = useCallback(
    (tab = "Recommended") => {
      setActiveDmRoomId(null);
      setDmSelectedTab(tab);
      setDmMode("artist-list");
      void refreshDmData();
    },
    [refreshDmData]
  );

  const openDmRoom = useCallback(
    (roomId: number) => {
      if (!user) {
        setPendingDmLoginAction(() => () => {
          setActiveDmRoomId(roomId);
          setDmMode("chat");
        });
        return;
      }
      setActiveDmRoomId(roomId);
      setDmMode("chat");
    },
    [user]
  );

  const openDmWithArtist = useCallback(
    async (artistUserId: number, fallbackSlug?: string) => {
      if (!user) {
        setPendingDmLoginAction(() => () => {
          void openDmWithArtist(artistUserId, fallbackSlug);
        });
        return;
      }

      const artist = dmArtists.find((a) => a.artistUserId === artistUserId);
      if (artist?.subscribed && artist.roomId) {
        setActiveDmRoomId(artist.roomId);
        setDmMode("chat");
        return;
      }

      const subscribeAndOpen = async () => {
        try {
          const room = await dmApi.subscribeArtist(artistUserId);
          await refreshDmData();
          setActiveDmRoomId(room.roomId);
          setDmMode("chat");
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : "Could not open artist DM."
          );
        }
      };

      const slug = artist
        ? resolveSlugForFandomName(artist.fandomName)
        : fallbackSlug;

      if (artist && !artist.joinedFandom && slug && fandomsBySlug[slug]) {
        openJoinNicknameModal(slug, "join", () => {
          void subscribeAndOpen();
        });
        return;
      }

      await subscribeAndOpen();
    },
    [user, dmArtists, fandomsBySlug, openJoinNicknameModal, refreshDmData, showToast]
  );

  const openDmForChip = useCallback(
    (chip: DmArtistChip) => {
      const matched = dmArtists.find(
        (a) =>
          a.stageName.toLowerCase() === chip.name.toLowerCase() ||
          resolveSlugForFandomName(a.fandomName) === chip.slug
      );
      if (matched) {
        void openDmWithArtist(matched.artistUserId, chip.slug);
        return;
      }
      setActiveDmRoomId(null);
      setDmSelectedTab(chip.name);
      setDmMode("artist-list");
    },
    [dmArtists, openDmWithArtist]
  );

  const openDirectChat = useCallback(
    async (targetUserId: number) => {
      if (!user) {
        openLoginModal(() => {
          void openDirectChat(targetUserId);
        });
        return;
      }
      try {
        const room = await dmApi.openDirectRoom(targetUserId);
        await refreshDmData();
        setActiveDmRoomId(room.roomId);
        setDmMode("chat");
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : "Only mutually followed users can message directly."
        );
      }
    },
    [user, openLoginModal, refreshDmData, showToast]
  );

  const closeDmChat = useCallback(() => {
    setActiveDmRoomId(null);
    setDmMode("home");
    void refreshDmData();
  }, [refreshDmData]);

  const mappedCart: CartItem[] = useMemo(() => {
    if (user && getStoredTokens()?.accessToken && serverCart) {
      return serverCart.items.map((ci: CartItemDto) => {
        const attrVals = Object.values(ci.attributeCombination || {});
        return {
          id: `sku-${ci.skuId}`,
          cartItemId: ci.id,
          skuId: ci.skuId,
          productSlug: ci.productSlug,
          skuLabel: attrVals.length > 0 ? attrVals.join(" / ") : ci.skuCode,
          name: ci.productName,
          artistName: ci.fandomName || "IllitOne Shop",
          priceUsd: Number((ci.unitPrice / 100).toFixed(2)),
          image: ci.thumbnailUrl || "/sites/weverse/hero/slide-15.webp",
          quantity: ci.quantity,
          stock: ci.stock,
          maxPerOrder: ci.maxPerOrder ?? undefined,
          available: ci.available,
          unavailableReason: ci.unavailableReason,
        };
      });
    }
    return cart;
  }, [user, serverCart, cart]);

  const addSkuToCart = useCallback(
    async (
      skuId: number,
      quantity = 1,
      guestFallback?: Omit<CartItem, "quantity">
    ): Promise<boolean> => {
      if (user && getStoredTokens()?.accessToken) {
        try {
          const updated = await shopCartApi.addItem({ skuId, quantity });
          setServerCart(updated);
          showToast(
            `Added "${guestFallback?.name || "item"}" to your bag`
          );
          return true;
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Could not add item to bag";
          showToast(msg);
          return false;
        }
      }
      if (!guestFallback) return false;
      updateClientStore((prev) => {
        const key = guestFallback.id || `sku-${skuId}`;
        const existing = prev.cart.find((c) => c.id === key);
        const nextCart = existing
          ? prev.cart.map((c) =>
              c.id === key ? { ...c, quantity: c.quantity + quantity } : c
            )
          : [...prev.cart, { ...guestFallback, id: key, skuId, quantity }];
        return { ...prev, cart: nextCart };
      });
      showToast(`Added "${guestFallback.name}" to your bag`);
      return true;
    },
    [user, showToast]
  );

  const setCartItemQuantity = useCallback(
    async (item: CartItem, nextQty: number) => {
      if (user && getStoredTokens()?.accessToken && item.cartItemId) {
        try {
          const updated =
            nextQty <= 0
              ? await shopCartApi.removeItem(item.cartItemId)
              : await shopCartApi.updateItem(item.cartItemId, nextQty);
          setServerCart(updated);
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : "Failed to update bag"
          );
        }
        return;
      }
      updateClientStore((prev) => ({
        ...prev,
        cart:
          nextQty <= 0
            ? prev.cart.filter((c) => c.id !== item.id)
            : prev.cart.map((c) =>
                c.id === item.id ? { ...c, quantity: nextQty } : c
              ),
      }));
    },
    [user, showToast]
  );

  const removeCartItem = useCallback(
    async (item: CartItem) => {
      await setCartItemQuantity(item, 0);
    },
    [setCartItemQuantity]
  );

  const addToCart = useCallback(
    (item: Omit<CartItem, "quantity">) => {
      if (typeof item.skuId === "number" && item.skuId > 0) {
        void addSkuToCart(item.skuId, 1, item);
        return;
      }
      updateClientStore((prev) => {
        const existing = prev.cart.find((c) => c.id === item.id);
        const nextCart = existing
          ? prev.cart.map((c) =>
              c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
            )
          : [...prev.cart, { ...item, quantity: 1 }];
        return { ...prev, cart: nextCart };
      });
      showToast(`Added "${item.name}" to your bag`);
    },
    [addSkuToCart, showToast]
  );

  const updateCartQty = useCallback(
    (id: string, delta: number) => {
      const target = mappedCart.find((c) => c.id === id);
      if (target) {
        void setCartItemQuantity(target, target.quantity + delta);
        return;
      }
      updateClientStore((prev) => ({
        ...prev,
        cart: prev.cart
          .map((item) =>
            item.id === id ? { ...item, quantity: item.quantity + delta } : item
          )
          .filter((item) => item.quantity > 0),
      }));
    },
    [mappedCart, setCartItemQuantity]
  );

  const clearCart = useCallback(() => {
    if (user && getStoredTokens()?.accessToken) {
      void shopCartApi
        .clearCart()
        .then((res) => setServerCart(res))
        .catch(() => {
          // Ignore error
        });
      return;
    }
    updateClientStore((prev) => ({ ...prev, cart: [] }));
  }, [user]);

  return (
    <WeverseAppContext.Provider
      value={{
        user,
        authHydrated,
        backendConnected,
        fandomsBySlug,
        allArtistsCatalog,
        refreshCommunitiesFromBackend,
        loginDemo,
        loginWithCredentials,
        verifyLoginOtpWithCode,
        registerWithCredentials,
        logoutDemo,
        addJelly,
        joinedSlugs,
        communityNicknamesBySlug,
        toggleJoinCommunity,
        openJoinNicknameModal,
        likedPostIds,
        toggleLikePost,
        postComments,
        addPostComment,
        userPosts,
        createFanPost,
        dmMode,
        setDmMode,
        dmSelectedTab,
        setDmSelectedTab,
        dmArtists,
        dmRooms,
        activeDmRoomId,
        setActiveDmRoomId,
        dmTotalUnreadCount,
        lastDmSseEvent,
        refreshDmData,
        openDmHome,
        openDmArtistList,
        openDmForChip,
        openDmWithArtist,
        openDmRoom,
        openDirectChat,
        closeDmChat,
        cart: mappedCart,
        serverCart,
        cartLoading,
        walletBalance,
        jellyRateCents,
        refreshWallet,
        refreshCart,
        addSkuToCart,
        setCartItemQuantity,
        removeCartItem,
        addToCart,
        updateCartQty,
        clearCart,
        openLoginModal,
        openCookieModal: () => setShowCookieModal(true),
        cookiePreferences,
        updateCookiePreferences: (next: CookiePreferences) => {
          updateClientStore((prev) => ({
            ...prev,
            cookieDismissed: true,
            cookiePreferences: next,
          }));
        },
        showToast,
        notifications,
        unreadNotificationCount,
        notificationsLoading,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotificationItem,
        clearReadNotifications,
      }}
    >
      {children}

      {/* Global Floating IllitOne DM Widget */}
      <WeverseDmWidget
        mode={dmMode}
        selectedTab={dmSelectedTab}
        activeRoomId={activeDmRoomId}
        rooms={dmRooms}
        artists={dmArtists}
        totalUnreadCount={dmTotalUnreadCount}
        lastSseEvent={lastDmSseEvent}
        currentUser={user}
        onModeChange={setDmMode}
        onSelectTab={setDmSelectedTab}
        onSelectArtist={(artist) => {
          void openDmWithArtist(artist.artistUserId);
        }}
        onSelectRoom={openDmRoom}
        onBackFromChat={closeDmChat}
        onRefreshDmData={refreshDmData}
        onOpenEditNickname={(fandomName) => {
          const slug = resolveSlugForFandomName(fandomName);
          openJoinNicknameModal(slug, "edit");
        }}
        onRequestLogin={openLoginModal}
        onShowToast={showToast}
      />

      {/* Global IllitOne AI RAG Chatbot Widget (authenticated users only) */}
      <WeverseAiChatWidget
        user={user}
        onRequestLogin={openLoginModal}
        onShowToast={showToast}
      />

      {/* Community Nickname Modal (Join or Edit per community) */}
      {nicknameModalState && (
        <JoinCommunityNicknameModal
          open={nicknameModalState.open}
          mode={nicknameModalState.mode}
          fandomId={nicknameModalState.fandomId}
          fandomName={nicknameModalState.fandomName}
          bannerUrl={nicknameModalState.bannerUrl}
          initialNickname={nicknameModalState.initialNickname}
          onClose={() => setNicknameModalState(null)}
          onSubmit={async (nick) => {
            const modal = nicknameModalState;
            const res =
              modal.mode === "join"
                ? await fandomApi.joinFandom(modal.fandomId, nick)
                : await fandomApi.updateMyNickname(modal.fandomId, nick);
            const savedNick = res.nickname ?? nick;
            setCommunityNicknamesBySlug((prev) => ({
              ...prev,
              [modal.slug]: savedNick,
            }));
            setFandomsBySlug((prev) => {
              const existing = prev[modal.slug];
              if (!existing) return prev;
              return {
                ...prev,
                [modal.slug]: {
                  ...existing,
                  joined: true,
                  myNickname: savedNick,
                  memberCount:
                    modal.mode === "join" && !existing.joined
                      ? existing.memberCount + 1
                      : existing.memberCount,
                },
              };
            });
            updateClientStore((prev) => ({
              ...prev,
              joinedSlugs: Array.from(new Set([modal.slug, ...prev.joinedSlugs])),
            }));
            setNicknameModalState(null);
            showToast(
              modal.mode === "join"
                ? `Joined ${modal.fandomName} as ${savedNick}`
                : `Updated ${modal.fandomName} nickname to ${savedNick}`
            );
            await refreshCommunitiesFromBackend();
            await refreshDmData();
            modal.onSuccess?.();
          }}
        />
      )}

      {/* Authentic IllitOne DM Notification Modal */}
      {pendingDmLoginAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Notification"
          className="fixed inset-0 z-[155] flex items-center justify-center bg-black/45 px-[16px]"
          onClick={() => setPendingDmLoginAction(null)}
        >
          <div
            className="w-full max-w-[400px] rounded-[16px] bg-white px-[24px] pb-[24px] pt-[28px] text-center shadow-[0_16px_48px_rgba(0,0,0,0.24)]"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="m-0 text-[18px] font-bold leading-[24px] text-black">
              Notification
            </h2>
            <p className="mb-0 mt-[14px] text-[14px] leading-[21px] text-[#484848]">
              You need to log in.
              <br />
              Log in now?
            </p>
            <div className="mt-[24px] grid grid-cols-2 gap-[10px]">
              <button
                type="button"
                onClick={() => setPendingDmLoginAction(null)}
                className="h-[46px] rounded-[8px] border border-[#e4e4e4] bg-white text-[14px] font-bold text-[#111111] transition-colors hover:bg-[#f7f8fa]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextAction = pendingDmLoginAction;
                  setPendingDmLoginAction(null);
                  openLoginModal(nextAction);
                }}
                className="h-[46px] rounded-[8px] bg-[#00cbd5] text-[14px] font-bold text-white transition-colors hover:bg-[#00b8c1]"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Initial Overlays */}
      <BlackFridayModal
        open={!bfDismissed && pathname === "/"}
        onClose={() =>
          updateClientStore((prev) => ({ ...prev, bfDismissed: true }))
        }
        onDismissForever={() =>
          updateClientStore((prev) => ({ ...prev, bfDismissed: true }))
        }
      />

      <CookieConsentBar
        open={!cookieDismissed}
        onRefuse={() =>
          updateClientStore((prev) => ({
            ...prev,
            cookieDismissed: true,
            cookiePreferences: {
              analytics: false,
              functional: false,
              advertising: false,
            },
          }))
        }
        onCustomize={() => setShowCookieModal(true)}
        onAcceptAll={() =>
          updateClientStore((prev) => ({
            ...prev,
            cookieDismissed: true,
            cookiePreferences: {
              analytics: true,
              functional: true,
              advertising: true,
            },
          }))
        }
      />

      <CookieCustomizeModal
        key={
          showCookieModal
            ? `open-${cookiePreferences.analytics}-${cookiePreferences.functional}-${cookiePreferences.advertising}`
            : "closed"
        }
        open={showCookieModal}
        preferences={cookiePreferences}
        onClose={() => setShowCookieModal(false)}
        onSave={(nextPrefs) => {
          setShowCookieModal(false);
          updateClientStore((prev) => ({
            ...prev,
            cookieDismissed: true,
            cookiePreferences: nextPrefs,
          }));
        }}
      />

      <LoginPromptModal
        open={showLoginModal}
        onClose={() => {
          setShowLoginModal(false);
          setPendingLoginAction(null);
        }}
        onConfirmLogin={loginDemo}
        onAuthLogin={loginWithCredentials}
        onAuthVerifyLoginOtp={verifyLoginOtpWithCode}
        onAuthRegister={registerWithCredentials}
      />

      {/* Subtle Toast Banner */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-[24px] left-1/2 z-[180] -translate-x-1/2 rounded-full bg-[#111111]/90 px-[20px] py-[10px] text-[13px] font-medium text-white shadow-[0_8px_24px_rgba(0,0,0,0.22)]"
        >
          {toastMessage}
        </div>
      )}
    </WeverseAppContext.Provider>
  );
}

export function useWeverseApp(): WeverseAppContextValue {
  const ctx = useContext(WeverseAppContext);
  if (!ctx) {
    throw new Error("useWeverseApp must be used within WeverseAppProvider");
  }
  return ctx;
}
