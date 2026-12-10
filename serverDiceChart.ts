import crypto from 'crypto';
import type { Express, Request, RequestHandler, Response as ExpressResponse } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  DiceChartAdminStateResponse,
  DiceChartArtist,
  DiceChartEntryType,
  DiceChartHistoryPoint,
  DiceChartOverviewResponse,
  DiceChartPlatformConfig,
  DiceChartPlatformResponse,
  DiceChartPlatformSlug,
  DiceChartRankingRecord,
  DiceChartResolvedRankingRow,
  DiceChartSong,
  DiceChartSongDetailResponse,
  DiceChartStreamingStatRecord,
  DiceChartSyncLog,
} from './src/types/diceChart';

interface StoredDiceChartPlatform {
  platform: DiceChartPlatformSlug;
  displayName: string;
  subtitle: string;
  enabled: boolean;
  syncIntervalMinutes: number;
  countryScope: string;
  lastSyncedAt: string | null;
  lastStatus: 'connected' | 'not_connected' | 'error' | 'disabled';
  lastError: string | null;
}

interface DiceChartStoreData {
  seededStarter?: boolean;
  lastUpdated: string | null;
  platforms: StoredDiceChartPlatform[];
  artists: DiceChartArtist[];
  songs: DiceChartSong[];
  rankings: DiceChartRankingRecord[];
  stats: DiceChartStreamingStatRecord[];
  history: DiceChartHistoryPoint[];
  syncLogs: DiceChartSyncLog[];
}

export interface RegisterDiceChartDeps {
  app: Express;
  diceChartFile: string;
  readCloudBackedJson: <T>(
    filePath: string,
    fallback: T,
    options?: { bypassCache?: boolean }
  ) => Promise<T>;
  writeJsonAtomic: (
    filePath: string,
    data: unknown,
    options?: { skipRelay?: boolean; backgroundCloudSync?: boolean }
  ) => Promise<boolean | void>;
  withFileLock: <T>(key: string, fn: () => Promise<T>) => Promise<T>;
  getSupabaseAdminClient: () => SupabaseClient | null;
  requireAdminRole: RequestHandler;
  getAdminFromReq: (req: Request) => { id: string; email: string; role: string; displayName?: string } | undefined;
  checkRateLimit: (key: string, maxRequests?: number, windowMs?: number) => boolean;
  sanitizeText: (raw: unknown, maxLen: number) => string;
}

const VALID_PLATFORMS: DiceChartPlatformSlug[] = ['youtube', 'spotify'];

const DEFAULT_PLATFORMS: StoredDiceChartPlatform[] = [
  {
    platform: 'youtube',
    displayName: 'YouTube / YouTube Music',
    subtitle: 'YouTube Data API v3 · Official Views & Engagement',
    enabled: true,
    syncIntervalMinutes: 60,
    countryScope: 'TH',
    lastSyncedAt: null,
    lastStatus: 'not_connected',
    lastError: null,
  },
  {
    platform: 'spotify',
    displayName: 'Spotify',
    subtitle: 'Spotify Web API · Track Metadata & Popularity Index',
    enabled: true,
    syncIntervalMinutes: 60,
    countryScope: 'TH',
    lastSyncedAt: null,
    lastStatus: 'not_connected',
    lastError: null,
  },
];

const STARTER_ARTISTS: DiceChartArtist[] = [
  {
    id: 'art-dice',
    name: 'DICE',
    unitName: 'ALL 10 MEMBERS · SONRAY MUSIC',
    youtubeChannelId: '@DICE.SONRAY',
    spotifyArtistId: '',
    isPrimary: true,
    createdAt: '2024-03-19T00:00:00.000Z',
  },
  {
    id: 'art-diceblue',
    name: 'DICEBLUE',
    unitName: 'ALEX · JAY · JISANG · OBO · CHEESE',
    youtubeChannelId: '@DICE.SONRAY',
    spotifyArtistId: '',
    isPrimary: false,
    createdAt: '2026-07-22T00:00:00.000Z',
  },
  {
    id: 'art-dicered',
    name: 'DICERED',
    unitName: 'MIN · APO · MADDOC · OTTO · FRAME',
    youtubeChannelId: '@DICE.SONRAY',
    spotifyArtistId: '',
    isPrimary: false,
    createdAt: '2026-07-29T00:00:00.000Z',
  },
];

const STARTER_SONGS: DiceChartSong[] = [
  {
    id: 'song-mona-lisa',
    slug: 'mona-lisa',
    title: 'Mona Lisa',
    subtitle: 'DICE Debut Digital Single',
    artistId: 'art-dice',
    artistName: 'DICE',
    albumName: 'POSSIBILITIES (1st Studio Album)',
    releaseDate: '2024-03-19',
    coverUrl: '/src/assets/images/work_mv_twilight_1795877649422.jpg',
    description: 'ซิงเกิลเดบิวต์แรกของ DICE กับสมาชิกทั้ง 10 คน ภายใต้สังกัด SONRAY MUSIC',
    youtubeVideoId: '',
    youtubeUrl: 'https://www.youtube.com/@DICE.SONRAY',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2024-03-19T00:00:00.000Z',
    updatedAt: '2024-03-19T00:00:00.000Z',
  },
  {
    id: 'song-hey-i-like-you',
    slug: 'hey-i-like-you',
    title: 'โคตรชอบเลยอ่ะ (Hey! I Like You)',
    subtitle: 'DICE 2nd Single',
    artistId: 'art-dice',
    artistName: 'DICE',
    albumName: 'POSSIBILITIES (1st Studio Album)',
    releaseDate: '2024-05-20',
    coverUrl: '/src/assets/images/work_album_vinyl_1795877649867.jpg',
    description: 'ซิงเกิลลำดับที่ 2 จากอัลบั้ม POSSIBILITIES',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2024-05-20T00:00:00.000Z',
    updatedAt: '2024-05-20T00:00:00.000Z',
  },
  {
    id: 'song-trap-u',
    slug: 'trap-u',
    title: 'TRAP U',
    subtitle: 'DICE 3rd Single',
    artistId: 'art-dice',
    artistName: 'DICE',
    albumName: 'POSSIBILITIES (1st Studio Album)',
    releaseDate: '2024-08-22',
    coverUrl: '/src/assets/images/hero_concert_stage_1795877648971.jpg',
    description: 'ซิงเกิลแดนซ์ป็อปลำดับที่ 3 จากอัลบั้ม POSSIBILITIES',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2024-08-22T00:00:00.000Z',
    updatedAt: '2024-08-22T00:00:00.000Z',
  },
  {
    id: 'song-yes-man',
    slug: 'yes-man',
    title: 'YES MAN',
    subtitle: 'DICE 4th Single',
    artistId: 'art-dice',
    artistName: 'DICE',
    albumName: 'POSSIBILITIES (1st Studio Album)',
    releaseDate: '2024-11-12',
    coverUrl: '/src/assets/images/news_lead_showcase_1795877650029.jpg',
    description: 'ซิงเกิลลำดับที่ 4 จากสตูดิโออัลบั้ม POSSIBILITIES',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2024-11-12T00:00:00.000Z',
    updatedAt: '2024-11-12T00:00:00.000Z',
  },
  {
    id: 'song-comeback-no-comeback',
    slug: 'comeback-no-comeback',
    title: 'พูดไม่ฟัง (Comeback No Comeback)',
    subtitle: 'DICE 5th Single',
    artistId: 'art-dice',
    artistName: 'DICE',
    albumName: 'POSSIBILITIES (1st Studio Album)',
    releaseDate: '2025-02-14',
    coverUrl: '/src/assets/images/work_mv_twilight_1795877649422.jpg',
    description: 'ซิงเกิลลำดับที่ 5 จากอัลบั้ม POSSIBILITIES',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2025-02-14T00:00:00.000Z',
    updatedAt: '2025-02-14T00:00:00.000Z',
  },
  {
    id: 'song-why',
    slug: 'why',
    title: 'ยิ่งคบยิ่งไม่รัก (Why?)',
    subtitle: 'DICE 6th Single',
    artistId: 'art-dice',
    artistName: 'DICE',
    albumName: 'POSSIBILITIES (1st Studio Album)',
    releaseDate: '2025-04-28',
    coverUrl: '/src/assets/images/gallery_fan_ocean_1795877650776.jpg',
    description: 'ซิงเกิลอารมณ์ลึกซึ้งลำดับที่ 6 จากอัลบั้ม POSSIBILITIES',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2025-04-28T00:00:00.000Z',
    updatedAt: '2025-04-28T00:00:00.000Z',
  },
  {
    id: 'song-bang',
    slug: 'bang',
    title: 'BANG!',
    subtitle: 'DICE 7th Single',
    artistId: 'art-dice',
    artistName: 'DICE',
    albumName: 'POSSIBILITIES (1st Studio Album)',
    releaseDate: '2025-06-19',
    coverUrl: '/src/assets/images/hero_concert_stage_1795877648971.jpg',
    description: 'ซิงเกิลจังหวะหนักแน่นทรงพลังจากอัลบั้ม POSSIBILITIES',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2025-06-19T00:00:00.000Z',
    updatedAt: '2025-06-19T00:00:00.000Z',
  },
  {
    id: 'song-your-song',
    slug: 'your-song',
    title: 'อยากแชร์เพลงรักทุกเพลงให้เธอ อยากแชร์เพลงรักให้เธอทุกวัน y(our) song',
    subtitle: 'DICE 8th Single',
    artistId: 'art-dice',
    artistName: 'DICE',
    albumName: 'POSSIBILITIES (1st Studio Album)',
    releaseDate: '2025-08-05',
    coverUrl: '/src/assets/images/work_album_vinyl_1795877649867.jpg',
    description: 'ซิงเกิลลำดับที่ 8 จากอัลบั้ม POSSIBILITIES',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2025-08-05T00:00:00.000Z',
    updatedAt: '2025-08-05T00:00:00.000Z',
  },
  {
    id: 'song-billionaire',
    slug: 'billionaire',
    title: 'BILLIONAIRE',
    subtitle: 'DICE 9th Single',
    artistId: 'art-dice',
    artistName: 'DICE',
    albumName: 'POSSIBILITIES (1st Studio Album)',
    releaseDate: '2025-09-01',
    coverUrl: '/src/assets/images/news_lead_showcase_1795877650029.jpg',
    description: 'ซิงเกิลลำดับที่ 9 ปิดท้ายอัลบั้ม POSSIBILITIES',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2025-09-01T00:00:00.000Z',
    updatedAt: '2025-09-01T00:00:00.000Z',
  },
  {
    id: 'song-swipe-up',
    slug: 'swipe-up',
    title: 'SWIPE UP',
    subtitle: 'DICE 1st Single Album 2 · Track 01',
    artistId: 'art-dice',
    artistName: 'DICE',
    albumName: 'DICE 1st Single Album 2',
    releaseDate: '2026-01-15',
    coverUrl: '/src/assets/images/hero_concert_stage_1795877648971.jpg',
    description: 'เพลงเปิดจาก DICE 1st Single Album 2',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2026-01-15T00:00:00.000Z',
    updatedAt: '2026-01-15T00:00:00.000Z',
  },
  {
    id: 'song-not-that-bad',
    slug: 'not-that-bad',
    title: 'แค่อกยังไม่เท่าไหล่ (Not That Bad)',
    subtitle: 'DICE 1st Single Album 2 · Track 02',
    artistId: 'art-dice',
    artistName: 'DICE',
    albumName: 'DICE 1st Single Album 2',
    releaseDate: '2026-02-10',
    coverUrl: '/src/assets/images/work_mv_twilight_1795877649422.jpg',
    description: 'ผลงานจาก DICE 1st Single Album 2',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2026-02-10T00:00:00.000Z',
    updatedAt: '2026-02-10T00:00:00.000Z',
  },
  {
    id: 'song-so-dern',
    slug: 'so-dern',
    title: 'โซ๊ะ เดิ้น (SO DERN)',
    subtitle: 'DICE 1st Single Album 2 · Track 03',
    artistId: 'art-dice',
    artistName: 'DICE',
    albumName: 'DICE 1st Single Album 2',
    releaseDate: '2026-03-08',
    coverUrl: '/src/assets/images/gallery_fan_ocean_1795877650776.jpg',
    description: 'เพลงจังหวะสนุกจาก DICE 1st Single Album 2',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2026-03-08T00:00:00.000Z',
    updatedAt: '2026-03-08T00:00:00.000Z',
  },
  {
    id: 'song-smoke',
    slug: 'smoke',
    title: 'ลองกอด (smoke)',
    subtitle: 'DICEBLUE Unit Debut Single',
    artistId: 'art-diceblue',
    artistName: 'DICEBLUE',
    albumName: 'DICEBLUE UNIT DEBUT SINGLE',
    releaseDate: '2026-07-22',
    coverUrl: '/src/assets/images/work_album_vinyl_1795877649867.jpg',
    description: 'ซิงเกิลเปิดตัวยูนิต DICEBLUE (อเล็กซ์, เจย์, จีซัง, โอโบ, ชีส)',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2026-07-22T00:00:00.000Z',
    updatedAt: '2026-07-22T00:00:00.000Z',
  },
  {
    id: 'song-ter',
    slug: 'ter',
    title: 'รอ SIS (TER)',
    subtitle: 'DICEBLUE Unit Single',
    artistId: 'art-diceblue',
    artistName: 'DICEBLUE',
    albumName: 'DICEBLUE UNIT DEBUT SINGLE',
    releaseDate: '2026-08-18',
    coverUrl: '/src/assets/images/news_lead_showcase_1795877650029.jpg',
    description: 'ซิงเกิลจากยูนิต DICEBLUE',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2026-08-18T00:00:00.000Z',
    updatedAt: '2026-08-18T00:00:00.000Z',
  },
  {
    id: 'song-lock-pao',
    slug: 'lock-pao',
    title: 'ล็อกเป้า (LOCK PAO)',
    subtitle: 'DICERED Unit Debut Single',
    artistId: 'art-dicered',
    artistName: 'DICERED',
    albumName: 'DICERED UNIT DEBUT SINGLE',
    releaseDate: '2026-07-29',
    coverUrl: '/src/assets/images/hero_concert_stage_1795877648971.jpg',
    description: 'ซิงเกิลเปิดตัวยูนิต DICERED (มิน, อาโป, แมดดอค, อ๊อตโต้, เฟรม)',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2026-07-29T00:00:00.000Z',
    updatedAt: '2026-07-29T00:00:00.000Z',
  },
  {
    id: 'song-teach-me',
    slug: 'teach-me',
    title: 'สอนที (Teach Me) ft. GALCHANIE',
    subtitle: 'DICERED Collaboration Single',
    artistId: 'art-dicered',
    artistName: 'DICERED ft. GALCHANIE',
    albumName: 'DICERED UNIT DEBUT SINGLE',
    releaseDate: '2026-08-25',
    coverUrl: '/src/assets/images/work_mv_twilight_1795877649422.jpg',
    description: 'ผลงานคอลแลบส์ของยูนิต DICERED ร่วมกับ GALCHANIE',
    youtubeVideoId: '',
    youtubeUrl: '',
    spotifyTrackId: '',
    spotifyUrl: '',
    createdAt: '2026-08-25T00:00:00.000Z',
    updatedAt: '2026-08-25T00:00:00.000Z',
  },
];

function createDefaultStore(): DiceChartStoreData {
  return {
    seededStarter: true,
    lastUpdated: null,
    platforms: DEFAULT_PLATFORMS.map((p) => ({ ...p })),
    artists: STARTER_ARTISTS.map((a) => ({ ...a })),
    songs: STARTER_SONGS.map((s) => ({ ...s })),
    rankings: [],
    stats: [],
    history: [],
    syncLogs: [],
  };
}

function sanitizeSafeUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function extractYouTubeVideoId(raw: string): string {
  const input = (raw || '').trim();
  if (!input) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;
  try {
    const url = new URL(input);
    const host = url.hostname.toLowerCase();
    if (host.includes('youtu.be')) {
      const seg = url.pathname.replace(/^\/+/, '').split('/')[0] || '';
      if (/^[a-zA-Z0-9_-]{11}$/.test(seg)) return seg;
    }
    if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
      const vParam = url.searchParams.get('v') || '';
      if (/^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
      const parts = url.pathname.split('/').filter(Boolean);
      const markerIdx = parts.findIndex((p) => p === 'shorts' || p === 'embed' || p === 'live' || p === 'v');
      if (markerIdx >= 0 && parts[markerIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[markerIdx + 1])) {
        return parts[markerIdx + 1];
      }
    }
  } catch {
    // Not a URL
  }
  return '';
}

export function extractSpotifyTrackId(raw: string): string {
  const input = (raw || '').trim();
  if (!input) return '';
  if (/^[a-zA-Z0-9]{22}$/.test(input)) return input;
  if (input.startsWith('spotify:track:')) {
    const id = input.slice('spotify:track:'.length);
    return /^[a-zA-Z0-9]{22}$/.test(id) ? id : '';
  }
  try {
    const url = new URL(input);
    if (url.hostname.toLowerCase().includes('spotify.com')) {
      const parts = url.pathname.split('/').filter(Boolean);
      const trackIdx = parts.findIndex((p) => p === 'track');
      if (trackIdx >= 0 && parts[trackIdx + 1] && /^[a-zA-Z0-9]{22}$/.test(parts[trackIdx + 1])) {
        return parts[trackIdx + 1];
      }
    }
  } catch {
    // Not a URL
  }
  return '';
}

function makeSlug(raw: string): string {
  const base = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return base || `song-${Date.now()}`;
}

function getEnvConnectionState(platform: DiceChartPlatformSlug): {
  isConnected: boolean;
  connectionNote: string;
} {
  if (platform === 'youtube') {
    const key = (process.env.YOUTUBE_API_KEY || '').trim();
    return {
      isConnected: Boolean(key),
      connectionNote: key
        ? 'Connected via YouTube Data API v3'
        : 'Not Connected (ต้องตั้งค่า YOUTUBE_API_KEY ใน Secrets)',
    };
  }
  const cid = (process.env.SPOTIFY_CLIENT_ID || '').trim();
  const csec = (process.env.SPOTIFY_CLIENT_SECRET || '').trim();
  return {
    isConnected: Boolean(cid && csec),
    connectionNote:
      cid && csec
        ? 'Connected via Spotify Web API'
        : 'Not Connected (ต้องตั้งค่า SPOTIFY_CLIENT_ID และ SPOTIFY_CLIENT_SECRET ใน Secrets)',
  };
}

function enrichPlatformConfigs(stored: StoredDiceChartPlatform[]): DiceChartPlatformConfig[] {
  const map = new Map(stored.map((p) => [p.platform, p]));
  return VALID_PLATFORMS.map((slug) => {
    const def = DEFAULT_PLATFORMS.find((d) => d.platform === slug)!;
    const raw = map.get(slug) || def;
    const env = getEnvConnectionState(slug);
    let lastStatus: DiceChartPlatformConfig['lastStatus'] = raw.lastStatus;
    if (!raw.enabled) {
      lastStatus = 'disabled';
    } else if (!env.isConnected) {
      lastStatus = 'not_connected';
    } else if (raw.lastStatus === 'not_connected') {
      lastStatus = 'connected';
    }
    return {
      platform: slug,
      displayName: raw.displayName || def.displayName,
      subtitle: raw.subtitle || def.subtitle,
      enabled: raw.enabled,
      isConnected: env.isConnected,
      connectionNote: env.connectionNote,
      syncIntervalMinutes: Math.max(5, Math.min(1440, raw.syncIntervalMinutes || 60)),
      countryScope: raw.countryScope || 'TH',
      lastSyncedAt: raw.lastSyncedAt || null,
      lastStatus,
      lastError: env.isConnected ? raw.lastError || null : null,
    };
  });
}

async function fetchWithRetry(url: string, init?: RequestInit, retries = 2): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(8500),
      });
      if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) {
        return res;
      }
      lastError = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
    }
    if (attempt < retries) {
      await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Network error');
}

function computePeriodGrowth(
  historyPoints: DiceChartHistoryPoint[],
  latestValue: number | null
): {
  dailyGrowth: number | null;
  weeklyGrowth: number | null;
  monthlyGrowth: number | null;
} {
  if (latestValue === null || historyPoints.length === 0) {
    return { dailyGrowth: null, weeklyGrowth: null, monthlyGrowth: null };
  }
  const now = Date.now();
  const findClosestBefore = (msAgo: number): number | null => {
    const target = now - msAgo;
    let best: DiceChartHistoryPoint | null = null;
    for (const pt of historyPoints) {
      if (pt.metricValue === null) continue;
      const t = new Date(pt.recordedAt).getTime();
      if (!Number.isFinite(t)) continue;
      if (t <= target && (!best || t > new Date(best.recordedAt).getTime())) {
        best = pt;
      }
    }
    return best?.metricValue ?? null;
  };

  const dayAgo = findClosestBefore(24 * 3600_000);
  const weekAgo = findClosestBefore(7 * 24 * 3600_000);
  const monthAgo = findClosestBefore(30 * 24 * 3600_000);

  return {
    dailyGrowth: dayAgo !== null ? latestValue - dayAgo : null,
    weeklyGrowth: weekAgo !== null ? latestValue - weekAgo : null,
    monthlyGrowth: monthAgo !== null ? latestValue - monthAgo : null,
  };
}

export function registerDiceChartRoutes(deps: RegisterDiceChartDeps): void {
  const {
    app,
    diceChartFile,
    readCloudBackedJson,
    writeJsonAtomic,
    withFileLock,
    getSupabaseAdminClient,
    requireAdminRole,
    getAdminFromReq,
    checkRateLimit,
    sanitizeText,
  } = deps;

  let overviewCache: { expiresAt: number; payload: DiceChartOverviewResponse } | null = null;
  let syncInFlight: Promise<{ ok: boolean; results: Record<string, unknown> }> | null = null;
  let spotifyTokenCache: { token: string; expiresAt: number } | null = null;
  let supabaseTablesVerified: boolean | null = null;
  const sseClients = new Set<ExpressResponse>();

  const invalidateCachesAndBroadcast = () => {
    overviewCache = null;
    const payload = `event: dice_chart_updated\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`;
    for (const client of sseClients) {
      try {
        if (!client.writableEnded) client.write(payload);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  const getActiveStorageMode = async (): Promise<'supabase' | 'local-fallback'> => {
    const sb = getSupabaseAdminClient();
    if (!sb) return 'local-fallback';
    if (supabaseTablesVerified === true) return 'supabase';
    if (supabaseTablesVerified === false) return 'local-fallback';
    try {
      const { error } = await sb.from('platforms').select('slug', { head: true, count: 'exact' });
      if (error) {
        supabaseTablesVerified = false;
        return 'local-fallback';
      }
      supabaseTablesVerified = true;
      return 'supabase';
    } catch {
      supabaseTablesVerified = false;
      return 'local-fallback';
    }
  };

  const readStore = async (): Promise<{
    data: DiceChartStoreData;
    storageMode: 'supabase' | 'local-fallback';
  }> => {
    const storageMode = await getActiveStorageMode();
    const localData = await readCloudBackedJson<DiceChartStoreData>(
      diceChartFile,
      createDefaultStore()
    );

    if (!localData.seededStarter || !Array.isArray(localData.songs)) {
      const seeded = createDefaultStore();
      await writeJsonAtomic(diceChartFile, seeded, { backgroundCloudSync: true });
      return { data: seeded, storageMode };
    }

    if (storageMode === 'supabase') {
      const sb = getSupabaseAdminClient();
      if (sb) {
        try {
          const [
            { data: sbPlatforms },
            { data: sbArtists },
            { data: sbSongs },
            { data: sbLinks },
            { data: sbRankings },
            { data: sbStats },
            { data: sbHistory },
            { data: sbLogs },
          ] = await Promise.all([
            sb.from('platforms').select('*'),
            sb.from('artists').select('*').order('is_primary', { ascending: false }),
            sb.from('songs').select('*').order('release_date', { ascending: false }),
            sb.from('song_platform_links').select('*'),
            sb.from('chart_rankings').select('*').order('rank', { ascending: true }),
            sb.from('streaming_statistics').select('*').order('recorded_at', { ascending: false }).limit(500),
            sb.from('chart_history').select('*').order('recorded_at', { ascending: true }).limit(1500),
            sb.from('sync_logs').select('*').order('created_at', { ascending: false }).limit(80),
          ]);

          if (Array.isArray(sbSongs) && sbSongs.length > 0) {
            const linksBySong = new Map<string, Record<string, { trackId: string; url: string }>>();
            for (const lnk of sbLinks || []) {
              const entry = linksBySong.get(lnk.song_id) || {};
              entry[lnk.platform_slug] = {
                trackId: lnk.platform_track_id || '',
                url: lnk.external_url || '',
              };
              linksBySong.set(lnk.song_id, entry);
            }

            const mapped: DiceChartStoreData = {
              seededStarter: true,
              lastUpdated:
                (sbPlatforms || [])
                  .map((p) => p.last_synced_at)
                  .filter(Boolean)
                  .sort()
                  .pop() || localData.lastUpdated,
              platforms:
                Array.isArray(sbPlatforms) && sbPlatforms.length > 0
                  ? sbPlatforms.map((p) => ({
                      platform: p.slug as DiceChartPlatformSlug,
                      displayName: p.display_name,
                      subtitle: p.subtitle || '',
                      enabled: Boolean(p.enabled),
                      syncIntervalMinutes: p.sync_interval_minutes || 60,
                      countryScope: p.country_scope || 'TH',
                      lastSyncedAt: p.last_synced_at || null,
                      lastStatus: p.last_status || 'not_connected',
                      lastError: p.last_error || null,
                    }))
                  : DEFAULT_PLATFORMS,
              artists: (sbArtists || []).map((a) => ({
                id: a.id,
                name: a.name,
                unitName: a.unit_name || undefined,
                spotifyArtistId: a.spotify_artist_id || '',
                youtubeChannelId: a.youtube_channel_id || '',
                imageUrl: a.image_url || undefined,
                isPrimary: Boolean(a.is_primary),
                createdAt: a.created_at,
              })),
              songs: sbSongs.map((s) => {
                const links = linksBySong.get(s.id) || {};
                return {
                  id: s.id,
                  slug: s.slug,
                  title: s.title,
                  subtitle: s.subtitle || undefined,
                  artistId: s.artist_id,
                  artistName: s.artist_name,
                  albumName: s.album_name || '',
                  releaseDate: s.release_date || '',
                  coverUrl: s.cover_url || undefined,
                  description: s.description || undefined,
                  youtubeVideoId: links.youtube?.trackId || '',
                  youtubeUrl: links.youtube?.url || '',
                  spotifyTrackId: links.spotify?.trackId || '',
                  spotifyUrl: links.spotify?.url || '',
                  createdAt: s.created_at,
                  updatedAt: s.updated_at,
                };
              }),
              rankings: (sbRankings || []).map((r) => ({
                id: r.id,
                songId: r.song_id,
                platform: r.platform_slug as DiceChartPlatformSlug,
                chartCategory: r.chart_category || 'Top Tracks',
                country: r.country || 'TH',
                timeframe: (r.timeframe as 'daily' | 'weekly' | 'monthly') || 'daily',
                rank: r.rank,
                previousRank: r.previous_rank ?? null,
                peakRank: r.peak_rank,
                rankDelta: r.rank_delta ?? null,
                isNew: Boolean(r.is_new),
                entryType: (r.entry_type as DiceChartEntryType) || 'api',
                metricLabel: r.metric_label || '',
                metricValue: r.metric_value ?? null,
                sourceNote: r.source_note || undefined,
                recordedAt: r.recorded_at,
              })),
              stats: (sbStats || []).map((st) => ({
                id: st.id,
                songId: st.song_id,
                platform: st.platform_slug as DiceChartPlatformSlug,
                recordedAt: st.recorded_at,
                youtubeViews: st.youtube_views ?? null,
                youtubeLikes: st.youtube_likes ?? null,
                youtubeComments: st.youtube_comments ?? null,
                spotifyPopularity: st.spotify_popularity ?? null,
                dailyGrowth: st.daily_growth ?? null,
                weeklyGrowth: st.weekly_growth ?? null,
                monthlyGrowth: st.monthly_growth ?? null,
                entryType: (st.entry_type as DiceChartEntryType) || 'api',
                sourceNote: st.source_note || undefined,
              })),
              history: (sbHistory || []).map((h) => ({
                id: h.id,
                songId: h.song_id,
                platform: h.platform_slug as DiceChartPlatformSlug,
                rank: h.rank ?? null,
                metricValue: h.metric_value ?? null,
                entryType: (h.entry_type as DiceChartEntryType) || 'api',
                recordedAt: h.recorded_at,
              })),
              syncLogs: (sbLogs || []).map((lg) => ({
                id: lg.id,
                platform: lg.platform_slug as DiceChartPlatformSlug | 'all',
                status: lg.status,
                triggerType: lg.trigger_type,
                songsProcessed: lg.songs_processed ?? 0,
                recordsUpdated: lg.records_updated ?? 0,
                message: lg.message || '',
                createdAt: lg.created_at,
              })),
            };
            return { data: mapped, storageMode };
          }
        } catch {
          // Fall back cleanly to local atomic store
        }
      }
    }

    return {
      data: {
        ...createDefaultStore(),
        ...localData,
        platforms:
          Array.isArray(localData.platforms) && localData.platforms.length > 0
            ? localData.platforms.filter((p) => VALID_PLATFORMS.includes(p.platform))
            : DEFAULT_PLATFORMS,
        artists: Array.isArray(localData.artists) ? localData.artists : STARTER_ARTISTS,
        songs: Array.isArray(localData.songs) ? localData.songs : STARTER_SONGS,
        rankings: Array.isArray(localData.rankings)
          ? localData.rankings.filter((r) => VALID_PLATFORMS.includes(r.platform))
          : [],
        stats: Array.isArray(localData.stats)
          ? localData.stats.filter((s) => VALID_PLATFORMS.includes(s.platform))
          : [],
        history: Array.isArray(localData.history)
          ? localData.history.filter((h) => VALID_PLATFORMS.includes(h.platform))
          : [],
        syncLogs: Array.isArray(localData.syncLogs) ? localData.syncLogs : [],
      },
      storageMode,
    };
  };

  const persistStore = async (next: DiceChartStoreData): Promise<void> => {
    const trimmed: DiceChartStoreData = {
      ...next,
      history: next.history.slice(-2500),
      stats: next.stats.slice(0, 800),
      syncLogs: next.syncLogs.slice(0, 120),
    };
    await writeJsonAtomic(diceChartFile, trimmed, { backgroundCloudSync: true });
    invalidateCachesAndBroadcast();
  };

  const getSpotifyAccessToken = async (): Promise<string> => {
    const clientId = (process.env.SPOTIFY_CLIENT_ID || '').trim();
    const clientSecret = (process.env.SPOTIFY_CLIENT_SECRET || '').trim();
    if (!clientId || !clientSecret) {
      throw new Error('SPOTIFY_CREDENTIALS_MISSING');
    }
    if (spotifyTokenCache && spotifyTokenCache.expiresAt > Date.now() + 30_000) {
      return spotifyTokenCache.token;
    }
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const res = await fetchWithRetry('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    if (!res.ok) {
      throw new Error(`Spotify Auth HTTP ${res.status}`);
    }
    const data = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) {
      throw new Error('Spotify Auth returned empty access token');
    }
    spotifyTokenCache = {
      token: data.access_token,
      expiresAt: Date.now() + Math.max(60, (data.expires_in || 3600) - 60) * 1000,
    };
    return spotifyTokenCache.token;
  };

  const runPlatformSync = async (
    targetPlatform: DiceChartPlatformSlug | 'all',
    triggerType: 'scheduled' | 'manual'
  ): Promise<{ ok: boolean; results: Record<string, unknown> }> => {
    if (syncInFlight) return syncInFlight;

    syncInFlight = (async () => {
      return await withFileLock('dice-chart-store', async () => {
        const { data: store } = await readStore();
        const sb = (await getActiveStorageMode()) === 'supabase' ? getSupabaseAdminClient() : null;
        const nowIso = new Date().toISOString();
        const results: Record<string, unknown> = {};
        const targets: DiceChartPlatformSlug[] =
          targetPlatform === 'all' ? ['youtube', 'spotify'] : [targetPlatform];

        for (const platSlug of targets) {
          const platIdx = store.platforms.findIndex((p) => p.platform === platSlug);
          if (platIdx < 0) continue;
          const plat = store.platforms[platIdx];

          if (!plat.enabled) {
            results[platSlug] = { status: 'disabled' };
            continue;
          }

          const envState = getEnvConnectionState(platSlug);
          if (!envState.isConnected) {
            store.platforms[platIdx] = {
              ...plat,
              lastStatus: 'not_connected',
              lastError: null,
            };
            store.syncLogs.unshift({
              id: `log-${platSlug}-${Date.now()}`,
              platform: platSlug,
              status: 'skipped',
              triggerType,
              songsProcessed: 0,
              recordsUpdated: 0,
              message: envState.connectionNote,
              createdAt: nowIso,
            });
            results[platSlug] = { status: 'not_connected' };
            continue;
          }

          if (platSlug === 'youtube') {
            const linkedSongs = store.songs.filter(
              (s) => s.youtubeVideoId && /^[a-zA-Z0-9_-]{11}$/.test(s.youtubeVideoId)
            );
            if (linkedSongs.length === 0) {
              store.platforms[platIdx] = {
                ...plat,
                lastStatus: 'connected',
                lastSyncedAt: nowIso,
                lastError: null,
              };
              store.syncLogs.unshift({
                id: `log-yt-${Date.now()}`,
                platform: 'youtube',
                status: 'skipped',
                triggerType,
                songsProcessed: 0,
                recordsUpdated: 0,
                message: 'เชื่อมต่อ API สำเร็จ แต่ยังไม่มีเพลงที่ผูก YouTube Video ID',
                createdAt: nowIso,
              });
              results.youtube = { status: 'no_linked_songs', updated: 0 };
              continue;
            }

            try {
              const apiKey = (process.env.YOUTUBE_API_KEY || '').trim();
              const fetchedVideos: Array<{
                song: DiceChartSong;
                views: number;
                likes: number;
                comments: number;
                thumbnail?: string;
              }> = [];

              for (let i = 0; i < linkedSongs.length; i += 50) {
                const batch = linkedSongs.slice(i, i + 50);
                const ids = batch.map((s) => s.youtubeVideoId).join(',');
                const url = `https://www.googleapis.com/youtube/v3/videos?part=statistics,snippet&id=${encodeURIComponent(
                  ids
                )}&key=${encodeURIComponent(apiKey)}`;
                const res = await fetchWithRetry(url);
                if (!res.ok) {
                  throw new Error(`YouTube Data API v3 HTTP ${res.status}`);
                }
                const json = (await res.json()) as {
                  items?: Array<{
                    id: string;
                    statistics?: {
                      viewCount?: string;
                      likeCount?: string;
                      commentCount?: string;
                    };
                    snippet?: {
                      thumbnails?: {
                        maxres?: { url?: string };
                        high?: { url?: string };
                        medium?: { url?: string };
                      };
                    };
                  }>;
                };
                for (const item of json.items || []) {
                  const matched = batch.find((s) => s.youtubeVideoId === item.id);
                  if (!matched) continue;
                  const thumb =
                    item.snippet?.thumbnails?.maxres?.url ||
                    item.snippet?.thumbnails?.high?.url ||
                    item.snippet?.thumbnails?.medium?.url;
                  fetchedVideos.push({
                    song: matched,
                    views: Number(item.statistics?.viewCount || 0),
                    likes: Number(item.statistics?.likeCount || 0),
                    comments: Number(item.statistics?.commentCount || 0),
                    thumbnail: thumb,
                  });
                }
              }

              fetchedVideos.sort((a, b) => b.views - a.views);
              const prevApiRankings = store.rankings.filter(
                (r) => r.platform === 'youtube' && r.entryType === 'api'
              );
              const nextYoutubeApiRankings: DiceChartRankingRecord[] = [];
              let updated = 0;

              for (let idx = 0; idx < fetchedVideos.length; idx += 1) {
                const entry = fetchedVideos[idx];
                const newRank = idx + 1;
                const prevRow = prevApiRankings.find((r) => r.songId === entry.song.id);
                const previousRank = prevRow ? prevRow.rank : null;
                const peakRank = prevRow ? Math.min(prevRow.peakRank, newRank) : newRank;
                const rankDelta = previousRank !== null ? previousRank - newRank : null;

                if (entry.thumbnail && !entry.song.coverUrl) {
                  entry.song.coverUrl = entry.thumbnail;
                }

                const songHist = store.history.filter(
                  (h) => h.songId === entry.song.id && h.platform === 'youtube'
                );
                const growth = computePeriodGrowth(songHist, entry.views);

                const statRow: DiceChartStreamingStatRecord = {
                  id: `stat-yt-${entry.song.id}-${Date.now()}-${idx}`,
                  songId: entry.song.id,
                  platform: 'youtube',
                  recordedAt: nowIso,
                  youtubeViews: entry.views,
                  youtubeLikes: entry.likes,
                  youtubeComments: entry.comments,
                  spotifyPopularity: null,
                  dailyGrowth: growth.dailyGrowth,
                  weeklyGrowth: growth.weeklyGrowth,
                  monthlyGrowth: growth.monthlyGrowth,
                  entryType: 'api',
                  sourceNote: 'YouTube Data API v3',
                };
                store.stats.unshift(statRow);

                const histRow: DiceChartHistoryPoint = {
                  id: `hist-yt-${entry.song.id}-${Date.now()}-${idx}`,
                  songId: entry.song.id,
                  platform: 'youtube',
                  rank: newRank,
                  metricValue: entry.views,
                  entryType: 'api',
                  recordedAt: nowIso,
                };
                store.history.push(histRow);

                const rankRow: DiceChartRankingRecord = {
                  id: `rank-yt-api-${entry.song.id}`,
                  songId: entry.song.id,
                  platform: 'youtube',
                  chartCategory: 'YouTube Views Ranking',
                  country: plat.countryScope || 'TH',
                  timeframe: 'daily',
                  rank: newRank,
                  previousRank,
                  peakRank,
                  rankDelta,
                  isNew: prevRow === undefined,
                  entryType: 'api',
                  metricLabel: 'YouTube Views',
                  metricValue: entry.views,
                  sourceNote: 'YouTube Data API v3',
                  recordedAt: nowIso,
                };
                nextYoutubeApiRankings.push(rankRow);
                updated += 1;

                if (sb) {
                  await sb.from('streaming_statistics').insert({
                    id: statRow.id,
                    song_id: statRow.songId,
                    platform_slug: 'youtube',
                    recorded_at: statRow.recordedAt,
                    youtube_views: statRow.youtubeViews,
                    youtube_likes: statRow.youtubeLikes,
                    youtube_comments: statRow.youtubeComments,
                    daily_growth: statRow.dailyGrowth,
                    weekly_growth: statRow.weeklyGrowth,
                    monthly_growth: statRow.monthlyGrowth,
                    entry_type: 'api',
                    source_note: statRow.sourceNote,
                  });
                  await sb.from('chart_history').insert({
                    id: histRow.id,
                    song_id: histRow.songId,
                    platform_slug: 'youtube',
                    rank: histRow.rank,
                    metric_value: histRow.metricValue,
                    entry_type: 'api',
                    recorded_at: histRow.recordedAt,
                  });
                  await sb.from('chart_rankings').upsert({
                    id: rankRow.id,
                    song_id: rankRow.songId,
                    platform_slug: 'youtube',
                    chart_category: rankRow.chartCategory,
                    country: rankRow.country,
                    timeframe: rankRow.timeframe,
                    rank: rankRow.rank,
                    previous_rank: rankRow.previousRank,
                    peak_rank: rankRow.peakRank,
                    rank_delta: rankRow.rankDelta,
                    is_new: rankRow.isNew,
                    entry_type: 'api',
                    metric_label: rankRow.metricLabel,
                    metric_value: rankRow.metricValue,
                    source_note: rankRow.sourceNote,
                    recorded_at: rankRow.recordedAt,
                  });
                }
              }

              store.rankings = [
                ...store.rankings.filter((r) => !(r.platform === 'youtube' && r.entryType === 'api')),
                ...nextYoutubeApiRankings,
              ];
              store.platforms[platIdx] = {
                ...plat,
                lastSyncedAt: nowIso,
                lastStatus: 'connected',
                lastError: null,
              };
              store.lastUpdated = nowIso;
              const logEntry: DiceChartSyncLog = {
                id: `log-yt-${Date.now()}`,
                platform: 'youtube',
                status: 'success',
                triggerType,
                songsProcessed: linkedSongs.length,
                recordsUpdated: updated,
                message: `อัปเดตข้อมูล YouTube สำเร็จ ${updated} เพลง`,
                createdAt: nowIso,
              };
              store.syncLogs.unshift(logEntry);
              if (sb) {
                await sb
                  .from('platforms')
                  .update({ last_synced_at: nowIso, last_status: 'connected', last_error: null })
                  .eq('slug', 'youtube');
                await sb.from('sync_logs').insert({
                  id: logEntry.id,
                  platform_slug: 'youtube',
                  status: logEntry.status,
                  trigger_type: logEntry.triggerType,
                  songs_processed: logEntry.songsProcessed,
                  records_updated: logEntry.recordsUpdated,
                  message: logEntry.message,
                  created_at: logEntry.createdAt,
                });
              }
              results.youtube = { status: 'success', updated };
            } catch (err) {
              const msg = err instanceof Error ? err.message : 'YouTube sync failed';
              store.platforms[platIdx] = {
                ...plat,
                lastStatus: 'error',
                lastError: msg,
              };
              store.syncLogs.unshift({
                id: `log-yt-${Date.now()}`,
                platform: 'youtube',
                status: 'error',
                triggerType,
                songsProcessed: linkedSongs.length,
                recordsUpdated: 0,
                message: msg,
                createdAt: nowIso,
              });
              results.youtube = { status: 'error', error: msg };
            }
          }

          if (platSlug === 'spotify') {
            const linkedSongs = store.songs.filter(
              (s) => s.spotifyTrackId && /^[a-zA-Z0-9]{22}$/.test(s.spotifyTrackId)
            );
            if (linkedSongs.length === 0) {
              store.platforms[platIdx] = {
                ...plat,
                lastStatus: 'connected',
                lastSyncedAt: nowIso,
                lastError: null,
              };
              store.syncLogs.unshift({
                id: `log-sp-${Date.now()}`,
                platform: 'spotify',
                status: 'skipped',
                triggerType,
                songsProcessed: 0,
                recordsUpdated: 0,
                message: 'เชื่อมต่อ API สำเร็จ แต่ยังไม่มีเพลงที่ผูก Spotify Track ID',
                createdAt: nowIso,
              });
              results.spotify = { status: 'no_linked_songs', updated: 0 };
              continue;
            }

            try {
              const accessToken = await getSpotifyAccessToken();
              const fetchedTracks: Array<{
                song: DiceChartSong;
                popularity: number;
                coverUrl?: string;
                externalUrl?: string;
              }> = [];

              for (let i = 0; i < linkedSongs.length; i += 50) {
                const batch = linkedSongs.slice(i, i + 50);
                const ids = batch.map((s) => s.spotifyTrackId).join(',');
                const res = await fetchWithRetry(
                  `https://api.spotify.com/v1/tracks?ids=${encodeURIComponent(ids)}&market=${encodeURIComponent(
                    plat.countryScope || 'TH'
                  )}`,
                  { headers: { Authorization: `Bearer ${accessToken}` } }
                );
                if (!res.ok) {
                  throw new Error(`Spotify Web API HTTP ${res.status}`);
                }
                const json = (await res.json()) as {
                  tracks?: Array<{
                    id: string;
                    popularity?: number;
                    external_urls?: { spotify?: string };
                    album?: { images?: Array<{ url?: string }> };
                  } | null>;
                };
                for (const trk of json.tracks || []) {
                  if (!trk) continue;
                  const matched = batch.find((s) => s.spotifyTrackId === trk.id);
                  if (!matched) continue;
                  fetchedTracks.push({
                    song: matched,
                    popularity: Number(trk.popularity ?? 0),
                    coverUrl: trk.album?.images?.[0]?.url,
                    externalUrl: trk.external_urls?.spotify,
                  });
                }
              }

              fetchedTracks.sort((a, b) => b.popularity - a.popularity);
              const prevApiRankings = store.rankings.filter(
                (r) => r.platform === 'spotify' && r.entryType === 'api'
              );
              const nextSpotifyApiRankings: DiceChartRankingRecord[] = [];
              let updated = 0;

              for (let idx = 0; idx < fetchedTracks.length; idx += 1) {
                const entry = fetchedTracks[idx];
                const newRank = idx + 1;
                const prevRow = prevApiRankings.find((r) => r.songId === entry.song.id);
                const previousRank = prevRow ? prevRow.rank : null;
                const peakRank = prevRow ? Math.min(prevRow.peakRank, newRank) : newRank;
                const rankDelta = previousRank !== null ? previousRank - newRank : null;

                if (entry.coverUrl && !entry.song.coverUrl) {
                  entry.song.coverUrl = entry.coverUrl;
                }
                if (entry.externalUrl && !entry.song.spotifyUrl) {
                  entry.song.spotifyUrl = entry.externalUrl;
                }

                const songHist = store.history.filter(
                  (h) => h.songId === entry.song.id && h.platform === 'spotify'
                );
                const growth = computePeriodGrowth(songHist, entry.popularity);

                const statRow: DiceChartStreamingStatRecord = {
                  id: `stat-sp-${entry.song.id}-${Date.now()}-${idx}`,
                  songId: entry.song.id,
                  platform: 'spotify',
                  recordedAt: nowIso,
                  youtubeViews: null,
                  youtubeLikes: null,
                  youtubeComments: null,
                  spotifyPopularity: entry.popularity,
                  dailyGrowth: growth.dailyGrowth,
                  weeklyGrowth: growth.weeklyGrowth,
                  monthlyGrowth: growth.monthlyGrowth,
                  entryType: 'api',
                  sourceNote: 'Spotify Web API (Popularity 0-100)',
                };
                store.stats.unshift(statRow);

                const histRow: DiceChartHistoryPoint = {
                  id: `hist-sp-${entry.song.id}-${Date.now()}-${idx}`,
                  songId: entry.song.id,
                  platform: 'spotify',
                  rank: newRank,
                  metricValue: entry.popularity,
                  entryType: 'api',
                  recordedAt: nowIso,
                };
                store.history.push(histRow);

                const rankRow: DiceChartRankingRecord = {
                  id: `rank-sp-api-${entry.song.id}`,
                  songId: entry.song.id,
                  platform: 'spotify',
                  chartCategory: 'Spotify Popularity Index',
                  country: plat.countryScope || 'TH',
                  timeframe: 'daily',
                  rank: newRank,
                  previousRank,
                  peakRank,
                  rankDelta,
                  isNew: prevRow === undefined,
                  entryType: 'api',
                  metricLabel: 'Popularity Index',
                  metricValue: entry.popularity,
                  sourceNote: 'Spotify Web API',
                  recordedAt: nowIso,
                };
                nextSpotifyApiRankings.push(rankRow);
                updated += 1;

                if (sb) {
                  await sb.from('streaming_statistics').insert({
                    id: statRow.id,
                    song_id: statRow.songId,
                    platform_slug: 'spotify',
                    recorded_at: statRow.recordedAt,
                    spotify_popularity: statRow.spotifyPopularity,
                    daily_growth: statRow.dailyGrowth,
                    weekly_growth: statRow.weeklyGrowth,
                    monthly_growth: statRow.monthlyGrowth,
                    entry_type: 'api',
                    source_note: statRow.sourceNote,
                  });
                  await sb.from('chart_history').insert({
                    id: histRow.id,
                    song_id: histRow.songId,
                    platform_slug: 'spotify',
                    rank: histRow.rank,
                    metric_value: histRow.metricValue,
                    entry_type: 'api',
                    recorded_at: histRow.recordedAt,
                  });
                  await sb.from('chart_rankings').upsert({
                    id: rankRow.id,
                    song_id: rankRow.songId,
                    platform_slug: 'spotify',
                    chart_category: rankRow.chartCategory,
                    country: rankRow.country,
                    timeframe: rankRow.timeframe,
                    rank: rankRow.rank,
                    previous_rank: rankRow.previousRank,
                    peak_rank: rankRow.peakRank,
                    rank_delta: rankRow.rankDelta,
                    is_new: rankRow.isNew,
                    entry_type: 'api',
                    metric_label: rankRow.metricLabel,
                    metric_value: rankRow.metricValue,
                    source_note: rankRow.sourceNote,
                    recorded_at: rankRow.recordedAt,
                  });
                }
              }

              store.rankings = [
                ...store.rankings.filter((r) => !(r.platform === 'spotify' && r.entryType === 'api')),
                ...nextSpotifyApiRankings,
              ];
              store.platforms[platIdx] = {
                ...plat,
                lastSyncedAt: nowIso,
                lastStatus: 'connected',
                lastError: null,
              };
              store.lastUpdated = nowIso;
              const logEntry: DiceChartSyncLog = {
                id: `log-sp-${Date.now()}`,
                platform: 'spotify',
                status: 'success',
                triggerType,
                songsProcessed: linkedSongs.length,
                recordsUpdated: updated,
                message: `อัปเดตข้อมูล Spotify สำเร็จ ${updated} เพลง`,
                createdAt: nowIso,
              };
              store.syncLogs.unshift(logEntry);
              if (sb) {
                await sb
                  .from('platforms')
                  .update({ last_synced_at: nowIso, last_status: 'connected', last_error: null })
                  .eq('slug', 'spotify');
                await sb.from('sync_logs').insert({
                  id: logEntry.id,
                  platform_slug: 'spotify',
                  status: logEntry.status,
                  trigger_type: logEntry.triggerType,
                  songs_processed: logEntry.songsProcessed,
                  records_updated: logEntry.recordsUpdated,
                  message: logEntry.message,
                  created_at: logEntry.createdAt,
                });
              }
              results.spotify = { status: 'success', updated };
            } catch (err) {
              const msg = err instanceof Error ? err.message : 'Spotify sync failed';
              store.platforms[platIdx] = {
                ...plat,
                lastStatus: 'error',
                lastError: msg,
              };
              store.syncLogs.unshift({
                id: `log-sp-${Date.now()}`,
                platform: 'spotify',
                status: 'error',
                triggerType,
                songsProcessed: linkedSongs.length,
                recordsUpdated: 0,
                message: msg,
                createdAt: nowIso,
              });
              results.spotify = { status: 'error', error: msg };
            }
          }
        }

        await persistStore(store);
        return { ok: true, results };
      });
    })().finally(() => {
      syncInFlight = null;
    });

    return syncInFlight;
  };

  // Scheduled background sync check every 60s (strictly respects interval & API connection)
  const scheduledTimer = setInterval(() => {
    void (async () => {
      try {
        const { data: store } = await readStore();
        const now = Date.now();
        for (const plat of store.platforms) {
          if (!plat.enabled) continue;
          const env = getEnvConnectionState(plat.platform);
          if (!env.isConnected) continue;
          const lastMs = plat.lastSyncedAt ? new Date(plat.lastSyncedAt).getTime() : 0;
          const intervalMs = Math.max(5, plat.syncIntervalMinutes || 60) * 60_000;
          if (!lastMs || now - lastMs >= intervalMs) {
            await runPlatformSync(plat.platform, 'scheduled');
          }
        }
      } catch {
        // Non-fatal scheduled check
      }
    })();
  }, 60_000);
  scheduledTimer.unref();

  // ============================================================================
  // PUBLIC READ ENDPOINTS (Cached, Paginated, Zero Secret Exposure)
  // ============================================================================
  app.get('/api/dice-chart/overview', async (req: Request, res: ExpressResponse) => {
    try {
      const bypass = req.query.fresh === '1';
      if (!bypass && overviewCache && overviewCache.expiresAt > Date.now()) {
        res.setHeader('Cache-Control', 'public, max-age=15');
        res.json(overviewCache.payload);
        return;
      }

      const { data: store, storageMode } = await readStore();
      const platforms = enrichPlatformConfigs(store.platforms);
      const songMap = new Map(store.songs.map((s) => [s.id, s]));

      const resolvedRankings: DiceChartResolvedRankingRow[] = store.rankings
        .map((r) => {
          const song = songMap.get(r.songId);
          return song ? { ...r, song } : null;
        })
        .filter((r): r is DiceChartResolvedRankingRow => r !== null)
        .sort((a, b) => a.rank - b.rank || b.recordedAt.localeCompare(a.recordedAt));

      const topRankings = resolvedRankings.slice(0, 10);
      const trendingSongs = [...resolvedRankings]
        .filter((r) => (r.rankDelta !== null && r.rankDelta > 0) || r.isNew)
        .sort((a, b) => (b.rankDelta ?? 0) - (a.rankDelta ?? 0) || a.rank - b.rank)
        .slice(0, 6);

      const latestStatMap = new Map<string, DiceChartStreamingStatRecord>();
      for (const st of store.stats) {
        const key = `${st.songId}:${st.platform}`;
        if (!latestStatMap.has(key)) {
          latestStatMap.set(key, st);
        }
      }

      const fastestGrowing = Array.from(latestStatMap.values())
        .map((st) => {
          const song = songMap.get(st.songId);
          if (!song) return null;
          const latestVal = st.platform === 'youtube' ? st.youtubeViews : st.spotifyPopularity;
          return {
            song,
            platform: st.platform,
            dailyGrowth: st.dailyGrowth,
            weeklyGrowth: st.weeklyGrowth,
            latestValue: latestVal,
            metricLabel: st.platform === 'youtube' ? 'YouTube Views' : 'Spotify Popularity',
            entryType: st.entryType,
            recordedAt: st.recordedAt,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .sort(
          (a, b) =>
            (b.dailyGrowth ?? b.weeklyGrowth ?? b.latestValue ?? 0) -
            (a.dailyGrowth ?? a.weeklyGrowth ?? a.latestValue ?? 0)
        )
        .slice(0, 6);

      const payload: DiceChartOverviewResponse = {
        ok: true,
        brand: {
          name: 'DICE CHART',
          subtitle: 'DICE Music Ranking & Streaming Tracker',
        },
        storageMode,
        lastUpdated: store.lastUpdated,
        platforms,
        summary: {
          totalSongs: store.songs.length,
          totalArtists: store.artists.length,
          connectedPlatforms: platforms.filter((p) => p.enabled && p.isConnected).length,
          totalPlatforms: platforms.length,
          rankedEntries: resolvedRankings.length,
        },
        topRankings,
        trendingSongs,
        fastestGrowing,
        songs: store.songs,
        artists: store.artists,
      };

      overviewCache = { expiresAt: Date.now() + 15_000, payload };
      res.setHeader('Cache-Control', 'public, max-age=15');
      res.json(payload);
    } catch {
      res.status(500).json({ error: 'DICE_CHART_OVERVIEW_FAILED' });
    }
  });

  app.get('/api/dice-chart/platform/:slug', async (req: Request, res: Response) => {
    const slug = String(req.params.slug || '').toLowerCase() as DiceChartPlatformSlug;
    if (!VALID_PLATFORMS.includes(slug)) {
      res.status(404).json({ error: 'PLATFORM_NOT_FOUND' });
      return;
    }

    const q = String(req.query.q || '').trim().toLowerCase();
    const country = String(req.query.country || '').trim().toUpperCase();
    const timeframe = String(req.query.timeframe || '').trim().toLowerCase();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(5, Number(req.query.limit) || 20));

    const { data: store } = await readStore();
    const platforms = enrichPlatformConfigs(store.platforms);
    const platform = platforms.find((p) => p.platform === slug)!;
    const songMap = new Map(store.songs.map((s) => [s.id, s]));

    let rows = store.rankings
      .filter((r) => r.platform === slug)
      .filter((r) => (!country || country === 'ALL' ? true : r.country.toUpperCase() === country))
      .filter((r) => (!timeframe || timeframe === 'all' ? true : r.timeframe === timeframe))
      .map((r) => {
        const song = songMap.get(r.songId);
        return song ? { ...r, song } : null;
      })
      .filter((r): r is DiceChartResolvedRankingRow => r !== null);

    if (q) {
      rows = rows.filter(
        (r) =>
          r.song.title.toLowerCase().includes(q) ||
          r.song.artistName.toLowerCase().includes(q) ||
          r.song.albumName.toLowerCase().includes(q)
      );
    }

    rows.sort((a, b) => a.rank - b.rank || b.recordedAt.localeCompare(a.recordedAt));

    const latestStatsBySong: Record<string, DiceChartStreamingStatRecord> = {};
    for (const st of store.stats) {
      if (st.platform === slug && !latestStatsBySong[st.songId]) {
        latestStatsBySong[st.songId] = st;
      }
    }

    const total = rows.length;
    const paged = rows.slice((page - 1) * limit, page * limit);

    const payload: DiceChartPlatformResponse = {
      ok: true,
      platform,
      lastUpdated: platform.lastSyncedAt || store.lastUpdated,
      page,
      limit,
      total,
      rankings: paged,
      latestStatsBySong,
    };

    res.setHeader('Cache-Control', 'public, max-age=15');
    res.json(payload);
  });

  app.get('/api/dice-chart/songs', async (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const platformFilter = String(req.query.platform || 'all').toLowerCase();
    const artistId = String(req.query.artistId || 'all');
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(4, Number(req.query.limit) || 16));

    const { data: store } = await readStore();
    let list = [...store.songs];

    if (q) {
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.artistName.toLowerCase().includes(q) ||
          s.albumName.toLowerCase().includes(q) ||
          (s.subtitle || '').toLowerCase().includes(q)
      );
    }

    if (platformFilter === 'youtube') {
      list = list.filter((s) => Boolean(s.youtubeUrl || s.youtubeVideoId));
    } else if (platformFilter === 'spotify') {
      list = list.filter((s) => Boolean(s.spotifyUrl || s.spotifyTrackId));
    }

    if (artistId !== 'all') {
      list = list.filter((s) => s.artistId === artistId);
    }

    const total = list.length;
    const items = list.slice((page - 1) * limit, page * limit);

    res.setHeader('Cache-Control', 'public, max-age=15');
    res.json({ ok: true, page, limit, total, items });
  });

  app.get('/api/dice-chart/songs/:slug', async (req: Request, res: Response) => {
    const slug = String(req.params.slug || '').trim();
    const period = String(req.query.period || '30d').toLowerCase();
    const { data: store } = await readStore();

    const song = store.songs.find((s) => s.slug === slug || s.id === slug);
    if (!song) {
      res.status(404).json({ error: 'SONG_NOT_FOUND' });
      return;
    }

    const artist = store.artists.find((a) => a.id === song.artistId) || null;
    const platforms = enrichPlatformConfigs(store.platforms);

    const latestRankings: Partial<Record<DiceChartPlatformSlug, DiceChartRankingRecord>> = {};
    const latestStats: Partial<Record<DiceChartPlatformSlug, DiceChartStreamingStatRecord>> = {};
    const history: Record<DiceChartPlatformSlug, DiceChartHistoryPoint[]> = {
      youtube: [],
      spotify: [],
    };

    const cutoffMs =
      period === '7d'
        ? Date.now() - 7 * 24 * 3600_000
        : period === '30d'
          ? Date.now() - 30 * 24 * 3600_000
          : period === '90d'
            ? Date.now() - 90 * 24 * 3600_000
            : 0;

    for (const platSlug of VALID_PLATFORMS) {
      const rankRow = store.rankings
        .filter((r) => r.songId === song.id && r.platform === platSlug)
        .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];
      if (rankRow) latestRankings[platSlug] = rankRow;

      const statRow = store.stats
        .filter((st) => st.songId === song.id && st.platform === platSlug)
        .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];
      if (statRow) latestStats[platSlug] = statRow;

      history[platSlug] = store.history
        .filter((h) => h.songId === song.id && h.platform === platSlug)
        .filter((h) => !cutoffMs || new Date(h.recordedAt).getTime() >= cutoffMs)
        .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
    }

    const buildSummary = (platSlug: DiceChartPlatformSlug) => {
      const allHist = store.history
        .filter((h) => h.songId === song.id && h.platform === platSlug)
        .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
      const st = latestStats[platSlug];
      const rk = latestRankings[platSlug];
      const latestVal =
        platSlug === 'youtube'
          ? st?.youtubeViews ?? rk?.metricValue ?? null
          : st?.spotifyPopularity ?? rk?.metricValue ?? null;
      const computed = computePeriodGrowth(allHist, latestVal);
      const ranks = allHist.map((h) => h.rank).filter((r): r is number => typeof r === 'number');
      if (rk?.peakRank) ranks.push(rk.peakRank);
      return {
        dailyGrowth: st?.dailyGrowth ?? computed.dailyGrowth,
        weeklyGrowth: st?.weeklyGrowth ?? computed.weeklyGrowth,
        monthlyGrowth: st?.monthlyGrowth ?? computed.monthlyGrowth,
        peakRank: ranks.length > 0 ? Math.min(...ranks) : null,
        latestValue: latestVal,
        latestRecordedAt: st?.recordedAt || rk?.recordedAt || null,
        entryType: st?.entryType || rk?.entryType || null,
      };
    };

    const payload: DiceChartSongDetailResponse = {
      ok: true,
      song,
      artist,
      platforms,
      latestRankings,
      latestStats,
      history,
      growthSummary: {
        youtube: buildSummary('youtube'),
        spotify: buildSummary('spotify'),
      },
    };

    res.setHeader('Cache-Control', 'public, max-age=15');
    res.json(payload);
  });

  app.get('/api/dice-chart/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`event: ready\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    sseClients.add(res);

    const keepAlive = setInterval(() => {
      try {
        if (!res.writableEnded) res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 25_000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  // ============================================================================
  // ADMIN ROUTES (Protected by AdminAuth RBAC)
  // ============================================================================
  app.get('/api/admin/dice-chart/state', requireAdminRole, async (_req: Request, res: Response) => {
    try {
      const { data: store, storageMode } = await readStore();
      const payload: DiceChartAdminStateResponse = {
        ok: true,
        storageMode,
        lastUpdated: store.lastUpdated,
        platforms: enrichPlatformConfigs(store.platforms),
        artists: store.artists,
        songs: store.songs,
        rankings: store.rankings,
        stats: store.stats.slice(0, 120),
        syncLogs: store.syncLogs.slice(0, 60),
      };
      res.json(payload);
    } catch {
      res.status(500).json({ error: 'ADMIN_DICE_CHART_STATE_FAILED' });
    }
  });

  app.post('/api/admin/dice-chart/songs', requireAdminRole, async (req: Request, res: Response) => {
    try {
      const title = sanitizeText(req.body?.title, 180);
      if (!title) {
        res.status(400).json({ error: 'SONG_TITLE_REQUIRED' });
        return;
      }
      const result = await withFileLock('dice-chart-store', async () => {
        const { data: store, storageMode } = await readStore();
        const artistId = sanitizeText(req.body?.artistId, 80) || store.artists[0]?.id || 'art-dice';
        const artist = store.artists.find((a) => a.id === artistId);
        const rawYt = sanitizeText(req.body?.youtubeUrl || req.body?.youtubeVideoId, 300);
        const rawSp = sanitizeText(req.body?.spotifyUrl || req.body?.spotifyTrackId, 300);
        const youtubeVideoId = extractYouTubeVideoId(rawYt);
        const spotifyTrackId = extractSpotifyTrackId(rawSp);
        const youtubeUrl = sanitizeSafeUrl(req.body?.youtubeUrl) || (youtubeVideoId ? `https://www.youtube.com/watch?v=${youtubeVideoId}` : '');
        const spotifyUrl = sanitizeSafeUrl(req.body?.spotifyUrl) || (spotifyTrackId ? `https://open.spotify.com/track/${spotifyTrackId}` : '');

        let baseSlug = makeSlug(sanitizeText(req.body?.slug, 80) || title);
        if (store.songs.some((s) => s.slug === baseSlug)) {
          baseSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
        }

        const nowIso = new Date().toISOString();
        const song: DiceChartSong = {
          id: `song-${crypto.randomBytes(4).toString('hex')}`,
          slug: baseSlug,
          title,
          subtitle: sanitizeText(req.body?.subtitle, 160),
          artistId,
          artistName: artist?.name || sanitizeText(req.body?.artistName, 100) || 'DICE',
          albumName: sanitizeText(req.body?.albumName, 160),
          releaseDate: sanitizeText(req.body?.releaseDate, 32),
          coverUrl: sanitizeSafeUrl(req.body?.coverUrl),
          description: sanitizeText(req.body?.description, 1000),
          youtubeVideoId,
          youtubeUrl,
          spotifyTrackId,
          spotifyUrl,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        store.songs.unshift(song);
        store.lastUpdated = nowIso;

        if (storageMode === 'supabase') {
          const sb = getSupabaseAdminClient();
          if (sb) {
            await sb.from('songs').insert({
              id: song.id,
              slug: song.slug,
              title: song.title,
              subtitle: song.subtitle || null,
              artist_id: song.artistId,
              artist_name: song.artistName,
              album_name: song.albumName,
              release_date: song.releaseDate,
              cover_url: song.coverUrl || null,
              description: song.description || null,
              created_at: song.createdAt,
              updated_at: song.updatedAt,
            });
            if (song.youtubeVideoId || song.youtubeUrl) {
              await sb.from('song_platform_links').upsert({
                id: `lnk-yt-${song.id}`,
                song_id: song.id,
                platform_slug: 'youtube',
                platform_track_id: song.youtubeVideoId || '',
                external_url: song.youtubeUrl || '',
                is_active: true,
              });
            }
            if (song.spotifyTrackId || song.spotifyUrl) {
              await sb.from('song_platform_links').upsert({
                id: `lnk-sp-${song.id}`,
                song_id: song.id,
                platform_slug: 'spotify',
                platform_track_id: song.spotifyTrackId || '',
                external_url: song.spotifyUrl || '',
                is_active: true,
              });
            }
          }
        }

        await persistStore(store);
        return song;
      });
      res.status(201).json({ ok: true, song: result });
    } catch {
      res.status(500).json({ error: 'CREATE_SONG_FAILED' });
    }
  });

  app.put('/api/admin/dice-chart/songs/:id', requireAdminRole, async (req: Request, res: Response) => {
    try {
      const id = sanitizeText(req.params.id, 100);
      const updated = await withFileLock('dice-chart-store', async () => {
        const { data: store, storageMode } = await readStore();
        const idx = store.songs.findIndex((s) => s.id === id);
        if (idx < 0) return null;

        const existing = store.songs[idx];
        const nextArtistId = sanitizeText(req.body?.artistId, 80) || existing.artistId;
        const artist = store.artists.find((a) => a.id === nextArtistId);
        const rawYt = sanitizeText(req.body?.youtubeVideoId || req.body?.youtubeUrl, 300);
        const rawSp = sanitizeText(req.body?.spotifyTrackId || req.body?.spotifyUrl, 300);
        const youtubeVideoId = req.body?.youtubeVideoId !== undefined || req.body?.youtubeUrl !== undefined
          ? extractYouTubeVideoId(rawYt)
          : existing.youtubeVideoId || '';
        const spotifyTrackId = req.body?.spotifyTrackId !== undefined || req.body?.spotifyUrl !== undefined
          ? extractSpotifyTrackId(rawSp)
          : existing.spotifyTrackId || '';
        const youtubeUrl =
          req.body?.youtubeUrl !== undefined
            ? sanitizeSafeUrl(req.body.youtubeUrl) || (youtubeVideoId ? `https://www.youtube.com/watch?v=${youtubeVideoId}` : '')
            : existing.youtubeUrl || '';
        const spotifyUrl =
          req.body?.spotifyUrl !== undefined
            ? sanitizeSafeUrl(req.body.spotifyUrl) || (spotifyTrackId ? `https://open.spotify.com/track/${spotifyTrackId}` : '')
            : existing.spotifyUrl || '';

        const nextSong: DiceChartSong = {
          ...existing,
          title: sanitizeText(req.body?.title, 180) || existing.title,
          subtitle: req.body?.subtitle !== undefined ? sanitizeText(req.body.subtitle, 160) : existing.subtitle,
          artistId: nextArtistId,
          artistName: artist?.name || sanitizeText(req.body?.artistName, 100) || existing.artistName,
          albumName: req.body?.albumName !== undefined ? sanitizeText(req.body.albumName, 160) : existing.albumName,
          releaseDate: req.body?.releaseDate !== undefined ? sanitizeText(req.body.releaseDate, 32) : existing.releaseDate,
          coverUrl: req.body?.coverUrl !== undefined ? sanitizeSafeUrl(req.body.coverUrl) : existing.coverUrl,
          description: req.body?.description !== undefined ? sanitizeText(req.body.description, 1000) : existing.description,
          youtubeVideoId,
          youtubeUrl,
          spotifyTrackId,
          spotifyUrl,
          updatedAt: new Date().toISOString(),
        };

        store.songs[idx] = nextSong;
        store.lastUpdated = nextSong.updatedAt;

        if (storageMode === 'supabase') {
          const sb = getSupabaseAdminClient();
          if (sb) {
            await sb
              .from('songs')
              .update({
                title: nextSong.title,
                subtitle: nextSong.subtitle || null,
                artist_id: nextSong.artistId,
                artist_name: nextSong.artistName,
                album_name: nextSong.albumName,
                release_date: nextSong.releaseDate,
                cover_url: nextSong.coverUrl || null,
                description: nextSong.description || null,
                updated_at: nextSong.updatedAt,
              })
              .eq('id', nextSong.id);
            await sb.from('song_platform_links').upsert([
              {
                id: `lnk-yt-${nextSong.id}`,
                song_id: nextSong.id,
                platform_slug: 'youtube',
                platform_track_id: nextSong.youtubeVideoId || '',
                external_url: nextSong.youtubeUrl || '',
                is_active: Boolean(nextSong.youtubeVideoId || nextSong.youtubeUrl),
              },
              {
                id: `lnk-sp-${nextSong.id}`,
                song_id: nextSong.id,
                platform_slug: 'spotify',
                platform_track_id: nextSong.spotifyTrackId || '',
                external_url: nextSong.spotifyUrl || '',
                is_active: Boolean(nextSong.spotifyTrackId || nextSong.spotifyUrl),
              },
            ]);
          }
        }

        await persistStore(store);
        return nextSong;
      });
      if (!updated) {
        res.status(404).json({ error: 'SONG_NOT_FOUND' });
        return;
      }
      res.json({ ok: true, song: updated });
    } catch {
      res.status(500).json({ error: 'UPDATE_SONG_FAILED' });
    }
  });

  app.delete('/api/admin/dice-chart/songs/:id', requireAdminRole, async (req: Request, res: Response) => {
    try {
      const id = sanitizeText(req.params.id, 100);
      const removed = await withFileLock('dice-chart-store', async () => {
        const { data: store, storageMode } = await readStore();
        const before = store.songs.length;
        store.songs = store.songs.filter((s) => s.id !== id);
        if (store.songs.length === before) return false;
        store.rankings = store.rankings.filter((r) => r.songId !== id);
        store.stats = store.stats.filter((st) => st.songId !== id);
        store.history = store.history.filter((h) => h.songId !== id);
        store.lastUpdated = new Date().toISOString();

        if (storageMode === 'supabase') {
          const sb = getSupabaseAdminClient();
          await sb?.from('songs').delete().eq('id', id);
        }
        await persistStore(store);
        return true;
      });
      if (!removed) {
        res.status(404).json({ error: 'SONG_NOT_FOUND' });
        return;
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'DELETE_SONG_FAILED' });
    }
  });

  app.post('/api/admin/dice-chart/artists', requireAdminRole, async (req: Request, res: Response) => {
    try {
      const name = sanitizeText(req.body?.name, 120);
      if (!name) {
        res.status(400).json({ error: 'ARTIST_NAME_REQUIRED' });
        return;
      }
      const created = await withFileLock('dice-chart-store', async () => {
        const { data: store, storageMode } = await readStore();
        const artist: DiceChartArtist = {
          id: `art-${crypto.randomBytes(4).toString('hex')}`,
          name,
          unitName: sanitizeText(req.body?.unitName, 160),
          spotifyArtistId: sanitizeText(req.body?.spotifyArtistId, 80),
          youtubeChannelId: sanitizeText(req.body?.youtubeChannelId, 80),
          imageUrl: sanitizeSafeUrl(req.body?.imageUrl),
          isPrimary: Boolean(req.body?.isPrimary),
          createdAt: new Date().toISOString(),
        };
        store.artists.push(artist);
        if (storageMode === 'supabase') {
          const sb = getSupabaseAdminClient();
          await sb?.from('artists').insert({
            id: artist.id,
            name: artist.name,
            unit_name: artist.unitName || null,
            spotify_artist_id: artist.spotifyArtistId || null,
            youtube_channel_id: artist.youtubeChannelId || null,
            image_url: artist.imageUrl || null,
            is_primary: Boolean(artist.isPrimary),
          });
        }
        await persistStore(store);
        return artist;
      });
      res.status(201).json({ ok: true, artist: created });
    } catch {
      res.status(500).json({ error: 'CREATE_ARTIST_FAILED' });
    }
  });

  app.put('/api/admin/dice-chart/artists/:id', requireAdminRole, async (req: Request, res: Response) => {
    try {
      const id = sanitizeText(req.params.id, 100);
      const updated = await withFileLock('dice-chart-store', async () => {
        const { data: store, storageMode } = await readStore();
        const idx = store.artists.findIndex((a) => a.id === id);
        if (idx < 0) return null;
        const cur = store.artists[idx];
        const next: DiceChartArtist = {
          ...cur,
          name: sanitizeText(req.body?.name, 120) || cur.name,
          unitName: req.body?.unitName !== undefined ? sanitizeText(req.body.unitName, 160) : cur.unitName,
          spotifyArtistId:
            req.body?.spotifyArtistId !== undefined
              ? sanitizeText(req.body.spotifyArtistId, 80)
              : cur.spotifyArtistId,
          youtubeChannelId:
            req.body?.youtubeChannelId !== undefined
              ? sanitizeText(req.body.youtubeChannelId, 80)
              : cur.youtubeChannelId,
          imageUrl: req.body?.imageUrl !== undefined ? sanitizeSafeUrl(req.body.imageUrl) : cur.imageUrl,
        };
        store.artists[idx] = next;
        if (storageMode === 'supabase') {
          const sb = getSupabaseAdminClient();
          await sb
            ?.from('artists')
            .update({
              name: next.name,
              unit_name: next.unitName || null,
              spotify_artist_id: next.spotifyArtistId || null,
              youtube_channel_id: next.youtubeChannelId || null,
              image_url: next.imageUrl || null,
            })
            .eq('id', next.id);
        }
        await persistStore(store);
        return next;
      });
      if (!updated) {
        res.status(404).json({ error: 'ARTIST_NOT_FOUND' });
        return;
      }
      res.json({ ok: true, artist: updated });
    } catch {
      res.status(500).json({ error: 'UPDATE_ARTIST_FAILED' });
    }
  });

  app.delete('/api/admin/dice-chart/artists/:id', requireAdminRole, async (req: Request, res: Response) => {
    try {
      const id = sanitizeText(req.params.id, 100);
      const result = await withFileLock('dice-chart-store', async () => {
        const { data: store, storageMode } = await readStore();
        if (store.songs.some((s) => s.artistId === id)) {
          return { error: 'ARTIST_HAS_SONGS' as const };
        }
        const before = store.artists.length;
        store.artists = store.artists.filter((a) => a.id !== id);
        if (store.artists.length === before) return { error: 'NOT_FOUND' as const };
        if (storageMode === 'supabase') {
          const sb = getSupabaseAdminClient();
          await sb?.from('artists').delete().eq('id', id);
        }
        await persistStore(store);
        return { ok: true as const };
      });
      if ('error' in result) {
        res.status(result.error === 'NOT_FOUND' ? 404 : 400).json({ error: result.error });
        return;
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'DELETE_ARTIST_FAILED' });
    }
  });

  app.put('/api/admin/dice-chart/platforms/:slug', requireAdminRole, async (req: Request, res: Response) => {
    const slug = String(req.params.slug || '').toLowerCase() as DiceChartPlatformSlug;
    if (!VALID_PLATFORMS.includes(slug)) {
      res.status(404).json({ error: 'PLATFORM_NOT_FOUND' });
      return;
    }
    try {
      const updated = await withFileLock('dice-chart-store', async () => {
        const { data: store, storageMode } = await readStore();
        const idx = store.platforms.findIndex((p) => p.platform === slug);
        if (idx < 0) return null;
        const cur = store.platforms[idx];
        const nextInterval =
          typeof req.body?.syncIntervalMinutes === 'number'
            ? Math.max(5, Math.min(1440, Math.round(req.body.syncIntervalMinutes)))
            : cur.syncIntervalMinutes;
        const nextEnabled =
          typeof req.body?.enabled === 'boolean' ? req.body.enabled : cur.enabled;
        const nextCountry =
          typeof req.body?.countryScope === 'string' && req.body.countryScope.trim()
            ? sanitizeText(req.body.countryScope, 8).toUpperCase()
            : cur.countryScope;

        store.platforms[idx] = {
          ...cur,
          enabled: nextEnabled,
          syncIntervalMinutes: nextInterval,
          countryScope: nextCountry,
        };

        if (storageMode === 'supabase') {
          const sb = getSupabaseAdminClient();
          await sb
            ?.from('platforms')
            .update({
              enabled: nextEnabled,
              sync_interval_minutes: nextInterval,
              country_scope: nextCountry,
              updated_at: new Date().toISOString(),
            })
            .eq('slug', slug);
        }

        await persistStore(store);
        return enrichPlatformConfigs(store.platforms).find((p) => p.platform === slug)!;
      });
      res.json({ ok: true, platform: updated });
    } catch {
      res.status(500).json({ error: 'UPDATE_PLATFORM_FAILED' });
    }
  });

  app.post('/api/admin/dice-chart/manual-entry', requireAdminRole, async (req: Request, res: Response) => {
    try {
      const songId = sanitizeText(req.body?.songId, 100);
      const platform = String(req.body?.platform || '').toLowerCase() as DiceChartPlatformSlug;
      if (!songId || !VALID_PLATFORMS.includes(platform)) {
        res.status(400).json({ error: 'INVALID_MANUAL_ENTRY_PARAMS' });
        return;
      }

      const rank = Math.max(1, Math.round(Number(req.body?.rank) || 1));
      const previousRank =
        req.body?.previousRank !== undefined && req.body?.previousRank !== '' && req.body?.previousRank !== null
          ? Math.max(1, Math.round(Number(req.body.previousRank)))
          : null;
      const peakRank =
        req.body?.peakRank !== undefined && req.body?.peakRank !== '' && req.body?.peakRank !== null
          ? Math.max(1, Math.min(rank, Math.round(Number(req.body.peakRank))))
          : rank;
      const metricValue =
        req.body?.metricValue !== undefined && req.body?.metricValue !== '' && req.body?.metricValue !== null
          ? Math.max(0, Math.round(Number(req.body.metricValue)))
          : null;
      const metricLabel =
        sanitizeText(req.body?.metricLabel, 80) ||
        (platform === 'youtube' ? 'YouTube Views' : 'Spotify Streams / Popularity');
      const chartCategory = sanitizeText(req.body?.chartCategory, 80) || 'Manual Chart Entry';
      const country = (sanitizeText(req.body?.country, 8) || 'TH').toUpperCase();
      const timeframeRaw = String(req.body?.timeframe || 'daily').toLowerCase();
      const timeframe =
        timeframeRaw === 'weekly' || timeframeRaw === 'monthly' ? timeframeRaw : 'daily';
      const sourceNote = sanitizeText(req.body?.sourceNote, 180) || 'บันทึกโดย Admin (Manual Entry)';
      const isNew = Boolean(req.body?.isNew);
      const admin = getAdminFromReq(req);

      const saved = await withFileLock('dice-chart-store', async () => {
        const { data: store, storageMode } = await readStore();
        if (!store.songs.some((s) => s.id === songId)) {
          return null;
        }
        const nowIso = new Date().toISOString();
        const rankDelta = previousRank !== null ? previousRank - rank : null;
        const rankingId = `rank-man-${platform}-${songId}-${country}-${timeframe}`;
        const existingIdx = store.rankings.findIndex((r) => r.id === rankingId);
        const ranking: DiceChartRankingRecord = {
          id: rankingId,
          songId,
          platform,
          chartCategory,
          country,
          timeframe,
          rank,
          previousRank,
          peakRank,
          rankDelta,
          isNew,
          entryType: 'manual',
          metricLabel,
          metricValue,
          sourceNote: admin ? `${sourceNote} · ${admin.displayName || admin.email}` : sourceNote,
          recordedAt: nowIso,
        };

        if (existingIdx >= 0) {
          store.rankings[existingIdx] = ranking;
        } else {
          store.rankings.push(ranking);
        }

        if (metricValue !== null) {
          const hist = store.history.filter(
            (h) => h.songId === songId && h.platform === platform
          );
          const growth = computePeriodGrowth(hist, metricValue);
          const statRow: DiceChartStreamingStatRecord = {
            id: `stat-man-${songId}-${Date.now()}`,
            songId,
            platform,
            recordedAt: nowIso,
            youtubeViews: platform === 'youtube' ? metricValue : null,
            youtubeLikes: null,
            youtubeComments: null,
            spotifyPopularity: platform === 'spotify' ? Math.min(100, metricValue) : null,
            dailyGrowth: growth.dailyGrowth,
            weeklyGrowth: growth.weeklyGrowth,
            monthlyGrowth: growth.monthlyGrowth,
            entryType: 'manual',
            sourceNote: ranking.sourceNote,
          };
          store.stats.unshift(statRow);
          store.history.push({
            id: `hist-man-${songId}-${Date.now()}`,
            songId,
            platform,
            rank,
            metricValue,
            entryType: 'manual',
            recordedAt: nowIso,
          });
        } else {
          store.history.push({
            id: `hist-man-${songId}-${Date.now()}`,
            songId,
            platform,
            rank,
            metricValue: null,
            entryType: 'manual',
            recordedAt: nowIso,
          });
        }

        store.lastUpdated = nowIso;
        if (storageMode === 'supabase') {
          const sb = getSupabaseAdminClient();
          if (sb) {
            await sb.from('chart_rankings').upsert({
              id: ranking.id,
              song_id: ranking.songId,
              platform_slug: ranking.platform,
              chart_category: ranking.chartCategory,
              country: ranking.country,
              timeframe: ranking.timeframe,
              rank: ranking.rank,
              previous_rank: ranking.previousRank,
              peak_rank: ranking.peakRank,
              rank_delta: ranking.rankDelta,
              is_new: ranking.isNew,
              entry_type: 'manual',
              metric_label: ranking.metricLabel,
              metric_value: ranking.metricValue,
              source_note: ranking.sourceNote,
              recorded_at: ranking.recordedAt,
            });
          }
        }

        await persistStore(store);
        return ranking;
      });

      if (!saved) {
        res.status(404).json({ error: 'SONG_NOT_FOUND' });
        return;
      }
      res.status(201).json({ ok: true, ranking: saved });
    } catch {
      res.status(500).json({ error: 'MANUAL_ENTRY_FAILED' });
    }
  });

  app.delete('/api/admin/dice-chart/manual-entry/:id', requireAdminRole, async (req: Request, res: Response) => {
    try {
      const id = sanitizeText(req.params.id, 140);
      const removed = await withFileLock('dice-chart-store', async () => {
        const { data: store, storageMode } = await readStore();
        const target = store.rankings.find((r) => r.id === id);
        if (!target) return false;
        store.rankings = store.rankings.filter((r) => r.id !== id);
        store.lastUpdated = new Date().toISOString();
        if (storageMode === 'supabase') {
          const sb = getSupabaseAdminClient();
          await sb?.from('chart_rankings').delete().eq('id', id);
        }
        await persistStore(store);
        return true;
      });
      if (!removed) {
        res.status(404).json({ error: 'RANKING_NOT_FOUND' });
        return;
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'DELETE_MANUAL_ENTRY_FAILED' });
    }
  });

  app.post('/api/admin/dice-chart/sync', requireAdminRole, async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`dice-chart-sync:${ip}`, 12, 60_000)) {
      res.status(429).json({ error: 'RATE_LIMITED', message: 'กรุณารอสักครู่ก่อนซิงก์ใหม่อีกครั้ง' });
      return;
    }
    const rawPlat = String(req.body?.platform || 'all').toLowerCase();
    const target: DiceChartPlatformSlug | 'all' =
      rawPlat === 'youtube' || rawPlat === 'spotify' ? rawPlat : 'all';
    const result = await runPlatformSync(target, 'manual');
    res.json(result);
  });
}
