import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Clock,
  Disc3,
  ExternalLink,
  Flame,
  Music2,
  Play,
  RefreshCw,
  Search,
  TrendingUp,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  fetchDiceChartOverview,
  fetchDiceChartPlatform,
  fetchDiceChartSongDetail,
  fetchDiceChartSongs,
  subscribeDiceChartStream,
} from '../../services/diceChartApi';
import type {
  DiceChartEntryType,
  DiceChartOverviewResponse,
  DiceChartPlatformConfig,
  DiceChartPlatformResponse,
  DiceChartPlatformSlug,
  DiceChartResolvedRankingRow,
  DiceChartSong,
  DiceChartSongDetailResponse,
} from '../../types/diceChart';
import { resolveOptimizedImageUrl } from '../../utils/assetUrl';
import { DiceMark } from '../DiceMark';
import { DiceChartGrowthChart } from './DiceChartGrowthChart';
import { ExtensionHeaderBar } from './ExtensionHeaderBar';

interface DiceChartPageProps {
  pathname?: string;
  onNavigate: (path: string) => void;
}

type ChartTabView = 'overview' | 'youtube' | 'spotify' | 'songs' | 'song-detail';

function parseChartRoute(pathname: string): {
  tab: ChartTabView;
  songSlug: string | null;
} {
  const clean = (pathname || '/extension/dice-chart').replace(/\/+$/, '');
  if (clean === '/extension/dice-chart/youtube') {
    return { tab: 'youtube', songSlug: null };
  }
  if (clean === '/extension/dice-chart/spotify') {
    return { tab: 'spotify', songSlug: null };
  }
  if (clean === '/extension/dice-chart/songs') {
    return { tab: 'songs', songSlug: null };
  }
  if (clean.startsWith('/extension/dice-chart/song/')) {
    const seg = clean.slice('/extension/dice-chart/song/'.length).trim();
    if (seg) {
      return { tab: 'song-detail', songSlug: decodeURIComponent(seg) };
    }
  }
  return { tab: 'overview', songSlug: null };
}

function formatDateTime(iso: string | null | undefined, isEn: boolean): string {
  if (!iso) return isEn ? 'Not synced yet' : 'ยังไม่มีการอัปเดต';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(isEn ? 'en-US' : 'th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function formatMetricDisplay(
  value: number | null | undefined,
  platform: DiceChartPlatformSlug
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  if (platform === 'spotify' && value <= 100) {
    return `${value}/100`;
  }
  return value.toLocaleString();
}

function formatGrowthDisplay(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  if (value > 0) return `+${value.toLocaleString()}`;
  return value.toLocaleString();
}

function RankDeltaBadge({
  rankDelta,
  isNew,
}: {
  rankDelta: number | null;
  isNew: boolean;
}) {
  if (isNew) {
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#EDE8FF] dark:bg-[#271F45] text-[10px] font-bold tracking-wide text-[#5B3DF5] dark:text-[#C8B9FF]">
        NEW
      </span>
    );
  }
  if (rankDelta === null || rankDelta === 0) {
    return (
      <span className="text-xs font-medium text-[#8B879B] dark:text-[#8E89A3] tabular-nums">
        —
      </span>
    );
  }
  if (rankDelta > 0) {
    return (
      <span className="inline-flex items-center text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
        ↑{rankDelta}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center text-xs font-bold text-rose-600 dark:text-rose-400 tabular-nums">
      ↓{Math.abs(rankDelta)}
    </span>
  );
}

function EntrySourceBadge({ entryType }: { entryType: DiceChartEntryType | null | undefined }) {
  if (entryType !== 'manual') return null;
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded-md border border-amber-300/80 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-500/10 text-[10px] font-semibold text-amber-800 dark:text-amber-300 whitespace-nowrap">
      Manual Entry
    </span>
  );
}

function PlatformStatusBadge({
  config,
  isEn,
}: {
  config: DiceChartPlatformConfig;
  isEn: boolean;
}) {
  if (!config.enabled) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#777584] dark:text-[#9893AB]">
        <WifiOff className="w-3.5 h-3.5" />
        <span>{isEn ? 'Disabled' : 'ปิดใช้งาน'}</span>
      </span>
    );
  }
  if (config.isConnected) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
        <Wifi className="w-3.5 h-3.5" />
        <span>{isEn ? 'Connected' : 'Connected'}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
      <WifiOff className="w-3.5 h-3.5" />
      <span>{isEn ? 'Not Connected' : 'Not Connected'}</span>
    </span>
  );
}

function SongCoverThumb({ song, size = 'md' }: { song: DiceChartSong; size?: 'sm' | 'md' | 'lg' }) {
  const src = resolveOptimizedImageUrl(song.coverUrl, size === 'lg' ? 480 : 160);
  const dim =
    size === 'lg'
      ? 'w-28 h-28 sm:w-36 sm:h-36 rounded-2xl'
      : size === 'sm'
        ? 'w-10 h-10 rounded-lg'
        : 'w-12 h-12 rounded-xl';

  if (src) {
    return (
      <img
        src={src}
        alt={song.title}
        loading="lazy"
        className={`${dim} object-cover bg-[#F1EEFB] dark:bg-[#221D35] border border-[#E6E3EF] dark:border-[#2C2740] shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${dim} bg-[#F1EEFB] dark:bg-[#221D35] border border-[#E6E3EF] dark:border-[#2C2740] shrink-0 flex items-center justify-center text-[#6D4AFF] dark:text-[#B9A7FF]`}
    >
      <Disc3 className={size === 'lg' ? 'w-10 h-10' : 'w-5 h-5'} />
    </div>
  );
}

export function DiceChartPage({
  pathname = '/extension/dice-chart',
  onNavigate,
}: DiceChartPageProps) {
  const { isEn } = useLanguage();
  const { tab, songSlug } = useMemo(() => parseChartRoute(pathname), [pathname]);

  const [overview, setOverview] = useState<DiceChartOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Platform tab state
  const [platformData, setPlatformData] = useState<DiceChartPlatformResponse | null>(null);
  const [platformLoading, setPlatformLoading] = useState(false);
  const [platformQuery, setPlatformQuery] = useState('');
  const [platformCountry, setPlatformCountry] = useState('ALL');
  const [platformTimeframe, setPlatformTimeframe] = useState('all');
  const [platformPage, setPlatformPage] = useState(1);

  // Songs database tab state
  const [songsData, setSongsData] = useState<{
    items: DiceChartSong[];
    total: number;
    page: number;
    limit: number;
  }>({ items: [], total: 0, page: 1, limit: 12 });
  const [songsLoading, setSongsLoading] = useState(false);
  const [songQuery, setSongQuery] = useState('');
  const [songPlatformFilter, setSongPlatformFilter] = useState<'all' | DiceChartPlatformSlug>('all');
  const [songArtistFilter, setSongArtistFilter] = useState('all');
  const [songPage, setSongPage] = useState(1);

  // Song detail state
  const [songDetail, setSongDetail] = useState<DiceChartSongDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailPeriod, setDetailPeriod] = useState<'7d' | '30d' | '90d' | 'all'>('30d');

  // Quick search on Overview
  const [overviewSearch, setOverviewSearch] = useState('');

  const loadOverview = useCallback(async (fresh = false) => {
    try {
      if (fresh) setRefreshing(true);
      else setOverviewLoading(true);
      setOverviewError(null);
      const data = await fetchDiceChartOverview(fresh);
      setOverview(data);
    } catch (err) {
      setOverviewError(
        err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูล DICE CHART ได้'
      );
    } finally {
      setOverviewLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadPlatform = useCallback(
    async (slug: DiceChartPlatformSlug) => {
      try {
        setPlatformLoading(true);
        const data = await fetchDiceChartPlatform(slug, {
          q: platformQuery.trim() || undefined,
          country: platformCountry !== 'ALL' ? platformCountry : undefined,
          timeframe: platformTimeframe !== 'all' ? platformTimeframe : undefined,
          page: platformPage,
          limit: 15,
        });
        setPlatformData(data);
      } catch {
        setPlatformData(null);
      } finally {
        setPlatformLoading(false);
      }
    },
    [platformQuery, platformCountry, platformTimeframe, platformPage]
  );

  const loadSongs = useCallback(async () => {
    try {
      setSongsLoading(true);
      const data = await fetchDiceChartSongs({
        q: songQuery.trim() || undefined,
        platform: songPlatformFilter,
        artistId: songArtistFilter,
        page: songPage,
        limit: 12,
      });
      setSongsData({
        items: data.items,
        total: data.total,
        page: data.page,
        limit: data.limit,
      });
    } finally {
      setSongsLoading(false);
    }
  }, [songQuery, songPlatformFilter, songArtistFilter, songPage]);

  const loadSongDetail = useCallback(async (slug: string, period: '7d' | '30d' | '90d' | 'all') => {
    try {
      setDetailLoading(true);
      setDetailError(null);
      const res = await fetchDiceChartSongDetail(slug, period);
      setSongDetail(res);
    } catch {
      setSongDetail(null);
      setDetailError(isEn ? 'Song not found in DICE CHART.' : 'ไม่พบข้อมูลเพลงนี้ใน DICE CHART');
    } finally {
      setDetailLoading(false);
    }
  }, [isEn]);

  useEffect(() => {
    void loadOverview(false);
  }, [loadOverview]);

  useEffect(() => {
    if (tab === 'youtube' || tab === 'spotify') {
      void loadPlatform(tab);
    } else if (tab === 'songs') {
      void loadSongs();
    } else if (tab === 'song-detail' && songSlug) {
      void loadSongDetail(songSlug, detailPeriod);
    }
  }, [tab, songSlug, detailPeriod, loadPlatform, loadSongs, loadSongDetail]);

  // Live SSE updates from backend
  useEffect(() => {
    const unsubscribe = subscribeDiceChartStream(() => {
      void loadOverview(true);
      if (tab === 'youtube' || tab === 'spotify') {
        void loadPlatform(tab);
      } else if (tab === 'song-detail' && songSlug) {
        void loadSongDetail(songSlug, detailPeriod);
      }
    });
    return unsubscribe;
  }, [loadOverview, loadPlatform, loadSongDetail, tab, songSlug, detailPeriod]);

  const filteredOverviewSongs = useMemo(() => {
    if (!overview?.songs) return [];
    const q = overviewSearch.trim().toLowerCase();
    if (!q) return [];
    return overview.songs
      .filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.artistName.toLowerCase().includes(q) ||
          s.albumName.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [overview, overviewSearch]);

  const handleManualRefresh = () => {
    void loadOverview(true);
    if (tab === 'youtube' || tab === 'spotify') void loadPlatform(tab);
    if (tab === 'songs') void loadSongs();
    if (tab === 'song-detail' && songSlug) void loadSongDetail(songSlug, detailPeriod);
  };

  const navItems: Array<{ key: ChartTabView; label: string; href: string }> = [
    { key: 'overview', label: isEn ? 'Overview' : 'ภาพรวมชาร์ต', href: '/extension/dice-chart' },
    { key: 'youtube', label: 'YouTube / YT Music', href: '/extension/dice-chart/youtube' },
    { key: 'spotify', label: 'Spotify', href: '/extension/dice-chart/spotify' },
    { key: 'songs', label: isEn ? 'Song Database' : 'ฐานข้อมูลเพลง', href: '/extension/dice-chart/songs' },
  ];

  const renderRankingTable = (
    rows: DiceChartResolvedRankingRow[],
    platformContext?: DiceChartPlatformSlug
  ) => {
    if (rows.length === 0) {
      const targetConfig = platformContext
        ? overview?.platforms.find((p) => p.platform === platformContext)
        : null;
      return (
        <div className="rounded-2xl border border-dashed border-[#DFDCEB] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#12101A] p-8 sm:p-10 text-center space-y-2.5">
          <div className="w-11 h-11 rounded-xl bg-[#F1ECFF] dark:bg-[#221B3A] text-[#6D4AFF] dark:text-[#C8B9FF] mx-auto inline-flex items-center justify-center">
            <BarChart3 className="w-5 h-5" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
            {targetConfig && !targetConfig.isConnected
              ? isEn
                ? `${targetConfig.displayName} API is currently Not Connected`
                : `แพลตฟอร์ม ${targetConfig.displayName} ยังอยู่ในสถานะ Not Connected`
              : isEn
                ? 'No ranking entries recorded yet'
                : 'ยังไม่มีข้อมูลอันดับเพลงในชาร์ตนี้'}
          </h3>
          <p className="text-xs text-[#777584] dark:text-[#A19DB2] max-w-lg mx-auto leading-relaxed">
            {isEn
              ? 'DICE CHART never invents mock rankings. Connect official YouTube/Spotify API keys on the server or record verified entries via Admin Manual Entry.'
              : 'DICE CHART แสดงผลเฉพาะข้อมูลจริงเท่านั้น เมื่อเชื่อมต่อ YouTube Data API v3 / Spotify Web API หรือแอดมินบันทึก Manual Entry แล้ว อันดับและสถิติจะแสดงที่นี่ทันที'}
          </p>
        </div>
      );
    }

    return (
      <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#ECE9F4] dark:border-[#262235] text-[11px] font-semibold uppercase tracking-wider text-[#777584] dark:text-[#9893AB] bg-[#FAF9FD] dark:bg-[#191625]">
                <th className="py-3 pl-4 pr-2 w-14 text-center">{isEn ? 'Rank' : 'อันดับ'}</th>
                <th className="py-3 px-2 w-16 text-center">{isEn ? 'Trend' : 'ขยับ'}</th>
                <th className="py-3 px-3">{isEn ? 'Song & Artist' : 'เพลง / ศิลปิน'}</th>
                {!platformContext && (
                  <th className="py-3 px-3 hidden sm:table-cell">{isEn ? 'Platform' : 'แพลตฟอร์ม'}</th>
                )}
                <th className="py-3 px-3 text-right whitespace-nowrap">{isEn ? 'Metric' : 'สถิติล่าสุด'}</th>
                <th className="py-3 px-3 text-center hidden md:table-cell">Peak</th>
                <th className="py-3 pr-4 pl-2 text-right">{isEn ? 'Listen' : 'ฟังเพลง'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EEF7] dark:divide-[#231F31] text-xs sm:text-sm">
              {rows.map((row) => {
                const externalUrl =
                  row.platform === 'youtube' ? row.song.youtubeUrl : row.song.spotifyUrl;
                return (
                  <tr
                    key={row.id}
                    className="hover:bg-[#FAF8FF] dark:hover:bg-[#1C1829] transition-colors"
                  >
                    <td className="py-3 pl-4 pr-2 text-center font-bold text-base text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
                      #{row.rank}
                    </td>
                    <td className="py-3 px-2 text-center">
                      <RankDeltaBadge rankDelta={row.rankDelta} isNew={row.isNew} />
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/extension/dice-chart/song/${row.song.slug}`)}
                        className="flex items-center gap-3 text-left group cursor-pointer"
                      >
                        <SongCoverThumb song={row.song} size="sm" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[#22212A] dark:text-[#F4F3F8] group-hover:text-[#6D4AFF] dark:group-hover:text-[#B9A7FF] transition-colors truncate">
                              {row.song.title}
                            </span>
                            <EntrySourceBadge entryType={row.entryType} />
                          </div>
                          <p className="text-xs text-[#777584] dark:text-[#A19DB2] truncate">
                            {row.song.artistName} · {row.country} · {row.timeframe}
                          </p>
                        </div>
                      </button>
                    </td>
                    {!platformContext && (
                      <td className="py-3 px-3 hidden sm:table-cell text-xs font-medium text-[#5E5B6C] dark:text-[#C5C0D8] whitespace-nowrap">
                        {row.platform === 'youtube' ? 'YouTube / YT Music' : 'Spotify'}
                      </td>
                    )}
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="font-semibold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
                        {formatMetricDisplay(row.metricValue, row.platform)}
                      </div>
                      <div className="text-[11px] text-[#777584] dark:text-[#9893AB]">
                        {row.metricLabel}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center hidden md:table-cell font-medium text-[#5E5B6C] dark:text-[#C5C0D8] tabular-nums">
                      #{row.peakRank}
                    </td>
                    <td className="py-3 pr-4 pl-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/extension/dice-chart/song/${row.song.slug}`)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E6E3EF] dark:border-[#2E2942] text-xs font-medium text-[#4930A8] dark:text-[#C8B9FF] hover:bg-[#F3EEFF] dark:hover:bg-[#241E38] cursor-pointer"
                        >
                          {isEn ? 'Stats' : 'สถิติ'}
                        </button>
                        {externalUrl && (
                          <a
                            href={externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg border border-[#E6E3EF] dark:border-[#2E2942] text-[#5E5B6C] dark:text-[#C5C0D8] hover:text-[#6D4AFF] hover:border-[#6D4AFF]/40 transition-colors"
                            aria-label={isEn ? 'Open platform link' : 'เปิดลิงก์แพลตฟอร์ม'}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <section className="pt-20 sm:pt-28 pb-14 sm:pb-20">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-6 sm:space-y-7">
        <ExtensionHeaderBar activeSlug="dice-chart" onNavigate={onNavigate} />

        {/* Consistent DICE CHART Branding Header */}
        <header className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 sm:p-7 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#6D4AFF] dark:text-[#B9A7FF]">
                <DiceMark className="w-4 h-4" pips={1} colorful />
                <span>PRIZE FOR DICE · MUSIC ANALYTICS</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8] flex items-center gap-2.5">
                <BarChart3 className="w-6 h-6 sm:w-7 sm:h-7 text-[#6D4AFF]" />
                <span>DICE CHART</span>
              </h1>
              <p className="text-xs sm:text-sm text-[#6E6B7B] dark:text-[#A19DB2]">
                DICE Music Ranking &amp; Streaming Tracker ·{' '}
                {isEn
                  ? 'YouTube / YouTube Music & Spotify'
                  : 'ติดตามอันดับเพลงและสถิติ YouTube / YouTube Music และ Spotify'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs text-[#6E6B7B] dark:text-[#A19DB2] px-3 py-2 rounded-xl bg-[#F7F6FA] dark:bg-[#1B1826] border border-[#ECE9F4] dark:border-[#2A253B] tabular-nums">
                <Clock className="w-3.5 h-3.5 text-[#6D4AFF]" />
                <span>
                  {isEn ? 'Last Updated:' : 'อัปเดตล่าสุด:'}{' '}
                  {formatDateTime(overview?.lastUpdated, isEn)}
                </span>
              </div>
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6D4AFF] hover:bg-[#5B3DF5] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>{isEn ? 'Refresh' : 'รีเฟรชข้อมูล'}</span>
              </button>
            </div>
          </div>

          {/* Sub-navigation Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F0EEF7] dark:border-[#242033]">
            <nav className="flex items-center gap-1.5 overflow-x-auto pb-0.5" aria-label="DICE CHART Sections">
              {navItems.map((item) => {
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onNavigate(item.href)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#6D4AFF] text-white'
                        : 'bg-[#F7F6FA] dark:bg-[#1C1928] text-[#4C4959] dark:text-[#C5C0D8] hover:bg-[#EFEAFF] dark:hover:bg-[#26203B]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Quick song jump search on Overview */}
            {tab === 'overview' && (
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#8B879B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={overviewSearch}
                  onChange={(e) => setOverviewSearch(e.target.value)}
                  placeholder={isEn ? 'Search DICE songs...' : 'ค้นหาเพลง DICE...'}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-xs text-[#22212A] dark:text-[#F4F3F8] placeholder:text-[#8B879B] focus:outline-none focus:border-[#6D4AFF]"
                />
                {filteredOverviewSongs.length > 0 && (
                  <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-white dark:bg-[#191624] shadow-lg overflow-hidden">
                    {filteredOverviewSongs.map((song) => (
                      <button
                        key={song.id}
                        type="button"
                        onClick={() => {
                          setOverviewSearch('');
                          onNavigate(`/extension/dice-chart/song/${song.slug}`);
                        }}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-[#F4F1FF] dark:hover:bg-[#231E36] flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="font-semibold text-[#22212A] dark:text-[#F4F3F8] truncate">
                          {song.title}
                        </span>
                        <span className="text-[11px] text-[#777584] dark:text-[#9893AB] shrink-0">
                          {song.artistName}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {overviewError && (
          <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/25 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
            {overviewError}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 1: OVERVIEW                                                  */}
        {/* ================================================================ */}
        {tab === 'overview' && (
          <div className="space-y-6">
            {/* Summary Metrics (Strict 4 KPIs, tabular-nums, zero fake numbers) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-4 space-y-1">
                <p className="text-xs font-medium text-[#777584] dark:text-[#A19DB2]">
                  {isEn ? 'Tracked Songs' : 'เพลงที่ติดตาม'}
                </p>
                <p className="text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
                  {overviewLoading ? '—' : overview?.summary.totalSongs ?? 0}
                </p>
                <p className="text-[11px] text-[#8B879B]">
                  {isEn ? 'Official DICE Discography' : 'ซิงเกิลและเพลงในระบบ'}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-4 space-y-1">
                <p className="text-xs font-medium text-[#777584] dark:text-[#A19DB2]">
                  {isEn ? 'Artists & Units' : 'ศิลปินและยูนิต'}
                </p>
                <p className="text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
                  {overviewLoading ? '—' : overview?.summary.totalArtists ?? 0}
                </p>
                <p className="text-[11px] text-[#8B879B]">DICE · DICEBLUE · DICERED</p>
              </div>

              <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-4 space-y-1">
                <p className="text-xs font-medium text-[#777584] dark:text-[#A19DB2]">
                  {isEn ? 'API Platforms' : 'การเชื่อมต่อ API'}
                </p>
                <p className="text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
                  {overviewLoading
                    ? '—'
                    : `${overview?.summary.connectedPlatforms ?? 0}/${overview?.summary.totalPlatforms ?? 2}`}
                </p>
                <p className="text-[11px] text-[#8B879B]">YouTube &amp; Spotify</p>
              </div>

              <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-4 space-y-1">
                <p className="text-xs font-medium text-[#777584] dark:text-[#A19DB2]">
                  {isEn ? 'Chart Entries' : 'รายการอันดับชาร์ต'}
                </p>
                <p className="text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
                  {overviewLoading ? '—' : overview?.summary.rankedEntries ?? 0}
                </p>
                <p className="text-[11px] text-[#8B879B]">
                  {isEn ? 'API Sync & Manual Entries' : 'ข้อมูล API และ Manual Entry'}
                </p>
              </div>
            </div>

            {/* Platform Connection Status Cards (YouTube & Spotify Only) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(overview?.platforms || []).map((plat) => (
                <div
                  key={plat.platform}
                  className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
                        {plat.displayName}
                      </h2>
                      <PlatformStatusBadge config={plat} isEn={isEn} />
                    </div>
                    <p className="text-xs text-[#777584] dark:text-[#A19DB2]">{plat.subtitle}</p>
                    <p className="text-xs text-[#5E5B6C] dark:text-[#C5C0D8] leading-relaxed">
                      {plat.connectionNote}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#F0EEF7] dark:border-[#242033] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#777584] dark:text-[#9893AB] tabular-nums">
                      {isEn ? 'Interval:' : 'รอบซิงก์:'} {plat.syncIntervalMinutes}m · {plat.countryScope}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/extension/dice-chart/${plat.platform}`)}
                      className="inline-flex items-center gap-1 font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline cursor-pointer"
                    >
                      <span>{isEn ? 'View Chart' : 'ดูชาร์ตแพลตฟอร์มนี้'}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Overall Rankings */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#22212A] dark:text-[#F4F3F8]">
                    {isEn ? 'Overall DICE CHART Rankings' : 'สรุปอันดับเพลง DICE CHART'}
                  </h2>
                  <p className="text-xs text-[#777584] dark:text-[#A19DB2]">
                    {isEn
                      ? 'Separated cleanly by official platform metrics (YouTube Views vs. Spotify Popularity).'
                      : 'แสดงอันดับแยกตามแพลตฟอร์มจริง (ไม่นำยอดวิว YouTube มารวมกับ Spotify Popularity)'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/extension/dice-chart/songs')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFD6FF] dark:border-[#392E63] bg-[#F5F2FF] dark:bg-[#221B3A] text-xs font-semibold text-[#4930A8] dark:text-[#D5C9FF] hover:bg-[#EAE3FF] cursor-pointer"
                >
                  <span>{isEn ? 'Browse All Songs' : 'ดูฐานข้อมูลเพลงทั้งหมด'}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {renderRankingTable(overview?.topRankings || [])}
            </div>

            {/* Trending & Fastest Growing */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Trending */}
              <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm sm:text-base font-bold text-[#22212A] dark:text-[#F4F3F8] flex items-center gap-2">
                    <Flame className="w-4 h-4 text-[#6D4AFF]" />
                    <span>{isEn ? 'Trending Movers' : 'เพลงอันดับขยับขึ้น / มาใหม่'}</span>
                  </h3>
                </div>

                {(overview?.trendingSongs?.length || 0) === 0 ? (
                  <p className="text-xs text-[#777584] dark:text-[#A19DB2] py-4">
                    {isEn
                      ? 'No rank movers recorded yet.'
                      : 'ยังไม่มีข้อมูลเพลงที่อันดับขยับขึ้นหรือเพลงเข้าชาร์ตใหม่'}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {overview!.trendingSongs.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onNavigate(`/extension/dice-chart/song/${item.song.slug}`)}
                        className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border border-[#F0EEF7] dark:border-[#242033] hover:bg-[#FAF8FF] dark:hover:bg-[#1C1829] text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8] w-7 tabular-nums">
                            #{item.rank}
                          </span>
                          <SongCoverThumb song={item.song} size="sm" />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8] truncate">
                              {item.song.title}
                            </p>
                            <p className="text-[11px] text-[#777584] dark:text-[#A19DB2]">
                              {item.platform === 'youtube' ? 'YouTube' : 'Spotify'} · {item.song.artistName}
                            </p>
                          </div>
                        </div>
                        <RankDeltaBadge rankDelta={item.rankDelta} isNew={item.isNew} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Fastest Growing */}
              <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm sm:text-base font-bold text-[#22212A] dark:text-[#F4F3F8] flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#6D4AFF]" />
                    <span>{isEn ? 'Fastest Growing' : 'เพลงที่เติบโตเด่นชัด'}</span>
                  </h3>
                </div>

                {(overview?.fastestGrowing?.length || 0) === 0 ? (
                  <p className="text-xs text-[#777584] dark:text-[#A19DB2] py-4">
                    {isEn
                      ? 'Streaming growth metrics appear once API syncs or stats snapshots exist.'
                      : 'สถิติการเติบโตจะคำนวณเมื่อมีประวัติยอดวิวหรือสถิติจากแพลตฟอร์ม'}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {overview!.fastestGrowing.map((item) => (
                      <button
                        key={`${item.song.id}-${item.platform}`}
                        type="button"
                        onClick={() => onNavigate(`/extension/dice-chart/song/${item.song.slug}`)}
                        className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border border-[#F0EEF7] dark:border-[#242033] hover:bg-[#FAF8FF] dark:hover:bg-[#1C1829] text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SongCoverThumb song={item.song} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs sm:text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8] truncate">
                                {item.song.title}
                              </p>
                              <EntrySourceBadge entryType={item.entryType} />
                            </div>
                            <p className="text-[11px] text-[#777584] dark:text-[#A19DB2]">
                              {item.metricLabel} · {formatMetricDisplay(item.latestValue, item.platform)}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                          {item.dailyGrowth !== null
                            ? `${formatGrowthDisplay(item.dailyGrowth)} / 24h`
                            : item.weeklyGrowth !== null
                              ? `${formatGrowthDisplay(item.weeklyGrowth)} / 7d`
                              : 'Snapshot'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2 & 3: PLATFORM CHARTS (YOUTUBE OR SPOTIFY)                  */}
        {/* ================================================================ */}
        {(tab === 'youtube' || tab === 'spotify') && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base sm:text-lg font-bold text-[#22212A] dark:text-[#F4F3F8]">
                    {tab === 'youtube' ? 'YouTube / YouTube Music Chart' : 'Spotify Chart'}
                  </h2>
                  {platformData?.platform && (
                    <PlatformStatusBadge config={platformData.platform} isEn={isEn} />
                  )}
                </div>
                <p className="text-xs text-[#777584] dark:text-[#A19DB2] tabular-nums">
                  {isEn ? 'Updated:' : 'อัปเดต:'}{' '}
                  {formatDateTime(platformData?.lastUpdated, isEn)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#8B879B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={platformQuery}
                    onChange={(e) => {
                      setPlatformQuery(e.target.value);
                      setPlatformPage(1);
                    }}
                    placeholder={isEn ? 'Filter song...' : 'ค้นหาในชาร์ต...'}
                    className="pl-8 pr-3 py-1.5 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
                  />
                </div>

                <select
                  value={platformCountry}
                  onChange={(e) => {
                    setPlatformCountry(e.target.value);
                    setPlatformPage(1);
                  }}
                  aria-label="Country Filter"
                  className="px-3 py-1.5 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                >
                  <option value="ALL">{isEn ? 'All Countries' : 'ทุกประเทศ'}</option>
                  <option value="TH">Thailand (TH)</option>
                  <option value="GLOBAL">Global</option>
                </select>

                <select
                  value={platformTimeframe}
                  onChange={(e) => {
                    setPlatformTimeframe(e.target.value);
                    setPlatformPage(1);
                  }}
                  aria-label="Timeframe Filter"
                  className="px-3 py-1.5 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                >
                  <option value="all">{isEn ? 'All Timeframes' : 'ทุกช่วงเวลา'}</option>
                  <option value="daily">{isEn ? 'Daily' : 'รายวัน (Daily)'}</option>
                  <option value="weekly">{isEn ? 'Weekly' : 'รายสัปดาห์ (Weekly)'}</option>
                  <option value="monthly">{isEn ? 'Monthly' : 'รายเดือน (Monthly)'}</option>
                </select>
              </div>
            </div>

            {platformLoading ? (
              <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-10 text-center text-xs text-[#777584]">
                {isEn ? 'Loading platform chart...' : 'กำลังโหลดข้อมูลชาร์ต...'}
              </div>
            ) : (
              renderRankingTable(platformData?.rankings || [], tab)
            )}

            {platformData && platformData.total > platformData.limit && (
              <div className="flex items-center justify-between text-xs text-[#777584] dark:text-[#A19DB2]">
                <span className="tabular-nums">
                  {isEn
                    ? `Page ${platformData.page} of ${Math.ceil(platformData.total / platformData.limit)}`
                    : `หน้า ${platformData.page} จาก ${Math.ceil(platformData.total / platformData.limit)}`}
                </span>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={platformPage <= 1}
                    onClick={() => setPlatformPage((p) => Math.max(1, p - 1))}
                    className="p-2 rounded-xl border border-[#E6E3EF] dark:border-[#282438] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={platformPage * platformData.limit >= platformData.total}
                    onClick={() => setPlatformPage((p) => p + 1)}
                    className="p-2 rounded-xl border border-[#E6E3EF] dark:border-[#282438] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 4: SONG DATABASE                                             */}
        {/* ================================================================ */}
        {tab === 'songs' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#8B879B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={songQuery}
                  onChange={(e) => {
                    setSongQuery(e.target.value);
                    setSongPage(1);
                  }}
                  placeholder={isEn ? 'Search title, artist, album...' : 'ค้นหาชื่อเพลง อัลบั้ม หรือศิลปิน...'}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-xs sm:text-sm text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={songPlatformFilter}
                  onChange={(e) => {
                    setSongPlatformFilter(e.target.value as 'all' | DiceChartPlatformSlug);
                    setSongPage(1);
                  }}
                  aria-label="Filter by platform"
                  className="px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                >
                  <option value="all">{isEn ? 'All Platforms' : 'ทุกแพลตฟอร์ม'}</option>
                  <option value="youtube">YouTube / YT Music</option>
                  <option value="spotify">Spotify</option>
                </select>

                <select
                  value={songArtistFilter}
                  onChange={(e) => {
                    setSongArtistFilter(e.target.value);
                    setSongPage(1);
                  }}
                  aria-label="Filter by artist"
                  className="px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                >
                  <option value="all">{isEn ? 'All Artists / Units' : 'ทุกศิลปิน / ยูนิต'}</option>
                  {(overview?.artists || []).map((art) => (
                    <option key={art.id} value={art.id}>
                      {art.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {songsLoading ? (
              <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-10 text-center text-xs text-[#777584]">
                {isEn ? 'Loading DICE discography...' : 'กำลังโหลดฐานข้อมูลเพลง...'}
              </div>
            ) : songsData.items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-10 text-center text-xs text-[#777584]">
                {isEn ? 'No songs match your filters.' : 'ไม่พบเพลงที่ตรงกับเงื่อนไขการค้นหา'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {songsData.items.map((song) => (
                  <article
                    key={song.id}
                    className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-4 flex flex-col justify-between gap-4 hover:border-[#CBBDFB] dark:hover:border-[#493A78] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(`/extension/dice-chart/song/${song.slug}`)}
                      className="flex items-start gap-3.5 text-left cursor-pointer group"
                    >
                      <SongCoverThumb song={song} size="md" />
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8] group-hover:text-[#6D4AFF] dark:group-hover:text-[#B9A7FF] transition-colors line-clamp-2">
                          {song.title}
                        </h3>
                        <p className="text-xs font-medium text-[#5E5B6C] dark:text-[#C5C0D8]">
                          {song.artistName}
                        </p>
                        <p className="text-[11px] text-[#777584] dark:text-[#9893AB] truncate tabular-nums">
                          {song.albumName || 'Single'} · {song.releaseDate || '—'}
                        </p>
                      </div>
                    </button>

                    <div className="pt-3 border-t border-[#F0EEF7] dark:border-[#242033] flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/extension/dice-chart/song/${song.slug}`)}
                        className="font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline cursor-pointer"
                      >
                        {isEn ? 'View Details & Graph' : 'ดูสถิติ & กราฟ'}
                      </button>

                      <div className="flex items-center gap-1.5">
                        {song.youtubeUrl && (
                          <a
                            href={song.youtubeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 font-medium hover:bg-rose-100 dark:hover:bg-rose-500/20"
                          >
                            <Play className="w-3 h-3" />
                            <span>YouTube</span>
                          </a>
                        )}
                        {song.spotifyUrl && (
                          <a
                            href={song.spotifyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium hover:bg-emerald-100 dark:hover:bg-emerald-500/20"
                          >
                            <Music2 className="w-3 h-3" />
                            <span>Spotify</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {songsData.total > songsData.limit && (
              <div className="flex items-center justify-between text-xs text-[#777584] dark:text-[#A19DB2]">
                <span className="tabular-nums">
                  {isEn
                    ? `Showing ${(songsData.page - 1) * songsData.limit + 1}–${Math.min(songsData.page * songsData.limit, songsData.total)} of ${songsData.total} songs`
                    : `แสดง ${(songsData.page - 1) * songsData.limit + 1}–${Math.min(songsData.page * songsData.limit, songsData.total)} จาก ${songsData.total} เพลง`}
                </span>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={songPage <= 1}
                    onClick={() => setSongPage((p) => Math.max(1, p - 1))}
                    className="p-2 rounded-xl border border-[#E6E3EF] dark:border-[#282438] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={songPage * songsData.limit >= songsData.total}
                    onClick={() => setSongPage((p) => p + 1)}
                    className="p-2 rounded-xl border border-[#E6E3EF] dark:border-[#282438] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 5: SONG DETAIL VIEW                                          */}
        {/* ================================================================ */}
        {tab === 'song-detail' && (
          <div className="space-y-6">
            <div>
              <button
                type="button"
                onClick={() => onNavigate('/extension/dice-chart/songs')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{isEn ? 'Back to Song Database' : 'กลับไปฐานข้อมูลเพลง'}</span>
              </button>
            </div>

            {detailLoading ? (
              <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-12 text-center text-xs text-[#777584]">
                {isEn ? 'Loading song analytics...' : 'กำลังโหลดข้อมูลและกราฟสถิติของเพลง...'}
              </div>
            ) : detailError || !songDetail ? (
              <div className="rounded-2xl border border-rose-200 dark:border-rose-900/40 bg-white dark:bg-[#15131E] p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">
                  {detailError || 'Song not found'}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/extension/dice-chart')}
                  className="px-4 py-2 rounded-xl bg-[#6D4AFF] text-white text-xs font-semibold cursor-pointer"
                >
                  {isEn ? 'Back to DICE CHART' : 'กลับหน้าหลัก DICE CHART'}
                </button>
              </div>
            ) : (
              <>
                {/* Song Profile Header */}
                <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 sm:p-6 flex flex-col sm:flex-row gap-5">
                  <SongCoverThumb song={songDetail.song} size="lg" />
                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF]">
                        {songDetail.song.artistName}
                        {songDetail.artist?.unitName ? ` · ${songDetail.artist.unitName}` : ''}
                      </p>
                      <h2 className="text-xl sm:text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8]">
                        {songDetail.song.title}
                      </h2>
                      <p className="text-xs text-[#777584] dark:text-[#A19DB2] tabular-nums">
                        {songDetail.song.albumName || 'Digital Single'} ·{' '}
                        {isEn ? 'Released:' : 'วันปล่อยเพลง:'} {songDetail.song.releaseDate || '—'}
                      </p>
                    </div>

                    {songDetail.song.description && (
                      <p className="text-xs sm:text-sm text-[#5E5B6C] dark:text-[#C5C0D8] leading-relaxed">
                        {songDetail.song.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      {songDetail.song.youtubeUrl && (
                        <a
                          href={songDetail.song.youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Watch on YouTube' : 'รับชมบน YouTube'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {songDetail.song.spotifyUrl && (
                        <a
                          href={songDetail.song.spotifyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                        >
                          <Music2 className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Listen on Spotify' : 'ฟังบน Spotify'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Period Selector + Separated Platform Summaries */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
                    {isEn ? 'Platform Metrics & Growth' : 'สถิติแยกตามแพลตฟอร์มและการเติบโต'}
                  </h3>
                  <div className="inline-flex rounded-xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-1 text-xs font-medium">
                    {(['7d', '30d', '90d', 'all'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setDetailPeriod(p)}
                        className={`px-3 py-1.5 rounded-lg uppercase cursor-pointer transition-colors ${
                          detailPeriod === p
                            ? 'bg-[#6D4AFF] text-white font-semibold'
                            : 'text-[#6E6B7B] dark:text-[#A19DB2]'
                        }`}
                      >
                        {p === 'all' ? (isEn ? 'All' : 'ทั้งหมด') : p}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Side-by-side YouTube & Spotify cards (never combined into fake total) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {(['youtube', 'spotify'] as const).map((platSlug) => {
                    const summary = songDetail.growthSummary[platSlug];
                    const ranking = songDetail.latestRankings[platSlug];
                    const platCfg = songDetail.platforms.find((p) => p.platform === platSlug);
                    return (
                      <div key={platSlug} className="space-y-4">
                        <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 space-y-4">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <h4 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8]">
                                {platSlug === 'youtube' ? 'YouTube / YouTube Music' : 'Spotify'}
                              </h4>
                              <p className="text-[11px] text-[#777584] dark:text-[#9893AB] tabular-nums">
                                {summary.latestRecordedAt
                                  ? `${isEn ? 'Updated:' : 'อัปเดต:'} ${formatDateTime(summary.latestRecordedAt, isEn)}`
                                  : platCfg?.isConnected
                                    ? isEn
                                      ? 'Connected · Waiting for next sync'
                                      : 'Connected · รอรอบซิงก์ข้อมูล'
                                    : 'Not Connected'}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <EntrySourceBadge entryType={summary.entryType} />
                              {platCfg && <PlatformStatusBadge config={platCfg} isEn={isEn} />}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                            <div className="rounded-xl bg-[#FAF9FC] dark:bg-[#1B1826] p-3">
                              <p className="text-[#777584] dark:text-[#9893AB]">
                                {platSlug === 'youtube'
                                  ? isEn
                                    ? 'YouTube Views'
                                    : 'ยอดวิวล่าสุด'
                                  : isEn
                                    ? 'Popularity'
                                    : 'Spotify Popularity'}
                              </p>
                              <p className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums mt-0.5">
                                {formatMetricDisplay(summary.latestValue, platSlug)}
                              </p>
                            </div>

                            <div className="rounded-xl bg-[#FAF9FC] dark:bg-[#1B1826] p-3">
                              <p className="text-[#777584] dark:text-[#9893AB]">
                                {isEn ? 'Current / Peak Rank' : 'อันดับ / Peak'}
                              </p>
                              <p className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums mt-0.5">
                                {ranking ? `#${ranking.rank}` : '—'}
                                {summary.peakRank ? ` (Peak #${summary.peakRank})` : ''}
                              </p>
                            </div>

                            <div className="rounded-xl bg-[#FAF9FC] dark:bg-[#1B1826] p-3 col-span-2 sm:col-span-1">
                              <p className="text-[#777584] dark:text-[#9893AB]">
                                {isEn ? 'Daily / Weekly' : 'เติบโต 24ชม. / 7วัน'}
                              </p>
                              <p className="text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8] tabular-nums mt-1">
                                {formatGrowthDisplay(summary.dailyGrowth)} / {formatGrowthDisplay(summary.weeklyGrowth)}
                              </p>
                            </div>
                          </div>
                        </div>

                        <DiceChartGrowthChart
                          platform={platSlug}
                          points={songDetail.history[platSlug] || []}
                          isEn={isEn}
                        />
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
