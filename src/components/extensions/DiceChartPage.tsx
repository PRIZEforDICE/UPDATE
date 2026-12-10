import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Clock,
  Disc3,
  ExternalLink,
  Globe,
  Music2,
  Play,
  RefreshCw,
  Search,
  Sparkles,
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
  DiceChartExternalChartFeed,
  DiceChartOverviewResponse,
  DiceChartPlatformResponse,
  DiceChartPlatformSlug,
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
        –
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

function SongCoverThumb({ song, size = 'md' }: { song: DiceChartSong; size?: 'sm' | 'md' | 'lg' }) {
  const src = resolveOptimizedImageUrl(song.coverUrl, size === 'lg' ? 480 : 160);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const dim =
    size === 'lg'
      ? 'w-28 h-28 sm:w-36 sm:h-36 rounded-2xl'
      : size === 'sm'
        ? 'w-10 h-10 rounded-lg'
        : 'w-12 h-12 rounded-xl';

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={song.title}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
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

function getShortFeedTabLabel(feed: DiceChartExternalChartFeed, isEn: boolean): string {
  switch (feed.id) {
    case 'spotify-th-daily':
      return isEn ? 'Spotify TH Daily' : 'Spotify ไทย (รายวัน)';
    case 'spotify-th-weekly':
      return isEn ? 'Spotify TH Weekly' : 'Spotify ไทย (รายสัปดาห์)';
    case 'youtube-th-daily':
      return isEn ? 'YouTube TH Daily' : 'YouTube ไทย (รายวัน)';
    default:
      return feed.title;
  }
}

function LiveExternalChartsPanel({
  feeds,
  isEn,
  onNavigate,
  title,
  subtitle,
}: {
  feeds: DiceChartExternalChartFeed[];
  isEn: boolean;
  onNavigate: (path: string) => void;
  title?: string;
  subtitle?: string;
}) {
  const [selectedFeedId, setSelectedFeedId] = useState<string>(feeds[0]?.id || '');
  const [searchTerm, setSearchTerm] = useState('');
  const [diceOnly, setDiceOnly] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  useEffect(() => {
    if (feeds.length > 0 && !feeds.some((f) => f.id === selectedFeedId)) {
      setSelectedFeedId(feeds[0].id);
      setPage(1);
    }
  }, [feeds, selectedFeedId]);

  const activeFeed = useMemo(
    () => feeds.find((f) => f.id === selectedFeedId) || feeds[0] || null,
    [feeds, selectedFeedId]
  );

  const diceEntries = useMemo(
    () => (activeFeed ? activeFeed.entries.filter((e) => e.isDiceArtist) : []),
    [activeFeed]
  );

  const filteredEntries = useMemo(() => {
    if (!activeFeed) return [];
    const q = searchTerm.trim().toLowerCase();
    return activeFeed.entries.filter((entry) => {
      if (diceOnly && !entry.isDiceArtist) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.artist.toLowerCase().includes(q) ||
        String(entry.rank).includes(q)
      );
    });
  }, [activeFeed, searchTerm, diceOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleEntries = filteredEntries.slice((safePage - 1) * pageSize, safePage * pageSize);

  if (feeds.length === 0 || !activeFeed) {
    return (
      <div className="rounded-2xl border border-dashed border-[#DFDCEB] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#12101A] p-8 text-center space-y-2">
        <div className="w-10 h-10 rounded-xl bg-[#F1ECFF] dark:bg-[#221B3A] text-[#6D4AFF] dark:text-[#C8B9FF] mx-auto inline-flex items-center justify-center">
          <Globe className="w-5 h-5" />
        </div>
        <h3 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8]">
          {isEn ? 'Fetching Live Music Charts...' : 'กำลังซิงก์ชาร์ตเพลงจริงล่าสุด...'}
        </h3>
        <p className="text-xs text-[#777584] dark:text-[#A19DB2]">
          {isEn
            ? 'Click Refresh to pull the latest Spotify Thailand & YouTube Thailand charts.'
            : 'กดปุ่มรีเฟรชข้อมูลเพื่อโหลดชาร์ตเพลงจริงประเทศไทยจาก Spotify และ YouTube'}
        </p>
      </div>
    );
  }

  const hasStreamsCol = activeFeed.entries.some((e) => e.metricValue !== null);
  const hasTotalCol = activeFeed.entries.some((e) => e.totalValue !== null);
  const hasDaysCol = activeFeed.entries.some((e) => e.daysOnChart !== null);

  return (
    <div className="space-y-3.5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#22212A] dark:text-[#F4F3F8] flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#6D4AFF]" />
            <span>
              {title || (isEn ? 'Live Real Music Charts — Thailand' : 'ชาร์ตเพลงจริงประเทศไทยล่าสุด')}
            </span>
          </h2>
          <p className="text-xs text-[#777584] dark:text-[#A19DB2]">
            {subtitle ||
              `${activeFeed.subtitle}${activeFeed.chartDate ? ` · ${isEn ? 'Chart Date:' : 'ข้อมูลชาร์ตวันที่'} ${activeFeed.chartDate}` : ''}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {feeds.map((feed) => {
            const isSelected = feed.id === activeFeed.id;
            return (
              <button
                key={feed.id}
                type="button"
                onClick={() => {
                  setSelectedFeedId(feed.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-[#6D4AFF] text-white'
                    : 'bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] text-[#4C4959] dark:text-[#C5C0D8] hover:border-[#CBBDFB]'
                }`}
              >
                <span>{getShortFeedTabLabel(feed, isEn)}</span>
                {feed.diceHighlightCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-[#EDE8FF] dark:bg-[#2A2049] text-[#5B3DF5] dark:text-[#C8B9FF]'
                    }`}
                  >
                    DICE {feed.diceHighlightCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* DICE Charting Spotlight Strip */}
      {diceEntries.length > 0 && (
        <div className="rounded-2xl border border-[#DFD6FF] dark:border-[#392E63] bg-[#F6F3FF] dark:bg-[#1E1833] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#6D4AFF] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#5B3DF5] dark:text-[#C8B9FF]">
                {isEn ? 'DICE on This Chart' : 'เพลงของ DICE บนชาร์ตจริงนี้'}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {diceEntries.map((de) => (
                  <button
                    key={`${activeFeed.id}-dice-${de.rank}-${de.title}`}
                    type="button"
                    onClick={() => {
                      if (de.matchedDiceSongSlug) {
                        onNavigate(`/extension/dice-chart/song/${de.matchedDiceSongSlug}`);
                      }
                    }}
                    className="text-xs sm:text-sm font-bold text-[#22212A] dark:text-[#F4F3F8] hover:text-[#6D4AFF] dark:hover:text-[#C8B9FF] flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="text-[#6D4AFF] dark:text-[#B9A7FF] tabular-nums">#{de.rank}</span>
                    <span>{de.title}</span>
                    <span className="text-xs font-medium text-[#6E6B7B] dark:text-[#B6B0CA]">
                      ({de.artist})
                    </span>
                    {de.metricValue !== null && (
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        · {de.metricValue.toLocaleString()} {de.metricLabel}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setDiceOnly((v) => !v);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              diceOnly
                ? 'bg-[#6D4AFF] text-white'
                : 'bg-white dark:bg-[#15131E] border border-[#D4C8FF] dark:border-[#493A78] text-[#4930A8] dark:text-[#D5C9FF]'
            }`}
          >
            {diceOnly
              ? isEn
                ? 'Showing DICE Only'
                : 'กำลังแสดงเฉพาะ DICE'
              : isEn
                ? 'Filter DICE Only'
                : 'ดูเฉพาะเพลง DICE'}
          </button>
        </div>
      )}

      {/* Main Live Chart Card */}
      <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#ECE9F4] dark:border-[#262235] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#FAF9FD] dark:bg-[#191625]">
          <div className="text-xs text-[#5E5B6C] dark:text-[#C5C0D8] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-bold text-[#22212A] dark:text-[#F4F3F8]">{activeFeed.title}</span>
            <span>·</span>
            <span>{activeFeed.sourceLabel}</span>
            {activeFeed.chartDate && (
              <>
                <span>·</span>
                <span className="tabular-nums">{activeFeed.chartDate}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-[#8B879B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                placeholder={isEn ? 'Search track or artist...' : 'ค้นหาชื่อเพลง / ศิลปิน...'}
                className="w-full pl-8 pr-2.5 py-1.5 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-white dark:bg-[#15131E] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
              />
            </div>
            {diceEntries.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  setDiceOnly((v) => !v);
                  setPage(1);
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                  diceOnly
                    ? 'bg-[#6D4AFF] text-white border-[#6D4AFF]'
                    : 'bg-white dark:bg-[#15131E] border-[#E6E3EF] dark:border-[#2C2740] text-[#5E5B6C] dark:text-[#C5C0D8]'
                }`}
              >
                DICE Only
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#ECE9F4] dark:border-[#262235] text-[11px] font-semibold uppercase tracking-wider text-[#777584] dark:text-[#9893AB]">
                <th className="py-2.5 pl-4 pr-2 w-14 text-center">{isEn ? 'Pos' : 'อันดับ'}</th>
                <th className="py-2.5 px-2 w-16 text-center">{isEn ? 'Move' : 'ขยับ'}</th>
                <th className="py-2.5 px-2 w-14 text-center hidden sm:table-cell">Peak</th>
                {hasDaysCol && (
                  <th className="py-2.5 px-2 w-14 text-center hidden md:table-cell">
                    {activeFeed.timeframe === 'weekly' ? 'Wks' : 'Days'}
                  </th>
                )}
                <th className="py-2.5 px-3">{isEn ? 'Track & Artist' : 'เพลง / ศิลปิน'}</th>
                {hasStreamsCol && (
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">
                    {activeFeed.entries[0]?.metricLabel || (isEn ? 'Streams' : 'สตรีม / วิว')}
                  </th>
                )}
                {hasTotalCol && (
                  <th className="py-2.5 px-3 text-right hidden lg:table-cell whitespace-nowrap">
                    {isEn ? 'Total' : 'ยอดสะสม'}
                  </th>
                )}
                <th className="py-2.5 pr-4 pl-2 text-right w-16">{isEn ? 'Link' : 'ฟัง'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EEF7] dark:divide-[#231F31] text-xs sm:text-sm">
              {visibleEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-8 px-4 text-center text-xs text-[#777584] dark:text-[#A19DB2]"
                  >
                    {isEn
                      ? 'No tracks matched your filter on this chart.'
                      : 'ไม่พบเพลงที่ตรงกับคำค้นหาในชาร์ตนี้'}
                  </td>
                </tr>
              ) : (
                visibleEntries.map((entry) => (
                  <tr
                    key={`${activeFeed.id}-${entry.rank}-${entry.title}`}
                    className={
                      entry.isDiceArtist
                        ? 'bg-[#F5F1FF] dark:bg-[#221B3A]/90 hover:bg-[#EFE8FF] dark:hover:bg-[#292046] transition-colors'
                        : 'hover:bg-[#FAF8FF] dark:hover:bg-[#1C1829] transition-colors'
                    }
                  >
                    <td className="py-2.5 pl-4 pr-2 text-center font-bold text-sm sm:text-base text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
                      #{entry.rank}
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      {entry.isReEntry ? (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#EDE8FF] dark:bg-[#271F45] text-[10px] font-bold text-[#5B3DF5] dark:text-[#C8B9FF]">
                          RE
                        </span>
                      ) : (
                        <RankDeltaBadge rankDelta={entry.rankDelta} isNew={entry.isNew} />
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-center hidden sm:table-cell text-xs font-medium text-[#777584] dark:text-[#9893AB] tabular-nums">
                      {entry.peakRank ? `#${entry.peakRank}` : '–'}
                    </td>
                    {hasDaysCol && (
                      <td className="py-2.5 px-2 text-center hidden md:table-cell text-xs text-[#777584] dark:text-[#9893AB] tabular-nums">
                        {entry.daysOnChart ?? '–'}
                      </td>
                    )}
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {entry.coverUrl ? (
                          <img
                            src={resolveOptimizedImageUrl(entry.coverUrl, 120)}
                            alt={entry.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-lg object-cover bg-[#F1EEFB] dark:bg-[#221D35] border border-[#E6E3EF] dark:border-[#2C2740] shrink-0"
                          />
                        ) : null}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {entry.matchedDiceSongSlug ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onNavigate(`/extension/dice-chart/song/${entry.matchedDiceSongSlug}`)
                                }
                                className="font-semibold text-[#4930A8] dark:text-[#D5C9FF] hover:underline text-left truncate cursor-pointer"
                              >
                                {entry.title}
                              </button>
                            ) : (
                              <span className="font-semibold text-[#22212A] dark:text-[#F4F3F8] truncate">
                                {entry.title}
                              </span>
                            )}
                            {entry.isDiceArtist && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#6D4AFF] text-white text-[10px] font-bold tracking-wide">
                                DICE
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#777584] dark:text-[#A19DB2] truncate">
                            {entry.artist}
                          </p>
                        </div>
                      </div>
                    </td>
                    {hasStreamsCol && (
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="font-semibold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
                          {entry.metricValue !== null ? entry.metricValue.toLocaleString() : '—'}
                        </div>
                        {entry.metricDelta !== null && entry.metricDelta !== 0 && (
                          <div
                            className={`text-[11px] font-medium tabular-nums ${
                              entry.metricDelta > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {entry.metricDelta > 0
                              ? `+${entry.metricDelta.toLocaleString()}`
                              : entry.metricDelta.toLocaleString()}
                          </div>
                        )}
                      </td>
                    )}
                    {hasTotalCol && (
                      <td className="py-2.5 px-3 text-right hidden lg:table-cell text-xs font-medium text-[#5E5B6C] dark:text-[#C5C0D8] tabular-nums whitespace-nowrap">
                        {entry.totalValue !== null ? entry.totalValue.toLocaleString() : '—'}
                      </td>
                    )}
                    <td className="py-2.5 pr-4 pl-2 text-right whitespace-nowrap">
                      <a
                        href={entry.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center p-1.5 rounded-lg border border-[#E6E3EF] dark:border-[#2E2942] text-[#5E5B6C] dark:text-[#C5C0D8] hover:text-[#6D4AFF] hover:border-[#6D4AFF]/40 transition-colors"
                        aria-label={isEn ? 'Open track' : 'เปิดฟังเพลง'}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {filteredEntries.length > pageSize && (
          <div className="px-4 py-3 border-t border-[#ECE9F4] dark:border-[#262235] flex items-center justify-between text-xs text-[#777584] dark:text-[#A19DB2]">
            <span className="tabular-nums">
              {isEn
                ? `Showing ${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, filteredEntries.length)} of ${filteredEntries.length} ranked entries`
                : `แสดงอันดับ ${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, filteredEntries.length)} จากทั้งหมด ${filteredEntries.length} อันดับ`}
            </span>
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-[#E6E3EF] dark:border-[#282438] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-[#E6E3EF] dark:border-[#282438] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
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

  const loadPlatform = useCallback(async (slug: DiceChartPlatformSlug) => {
    try {
      const data = await fetchDiceChartPlatform(slug, { page: 1, limit: 15 });
      setPlatformData(data);
    } catch {
      setPlatformData(null);
    }
  }, []);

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
            {overviewLoading && !overview ? (
              <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-10 text-center text-xs text-[#777584] dark:text-[#A19DB2]">
                {isEn ? 'Loading DICE CHART...' : 'กำลังโหลดชาร์ตเพลงจริง...'}
              </div>
            ) : (
              <LiveExternalChartsPanel
                feeds={overview?.externalCharts || []}
                isEn={isEn}
                onNavigate={onNavigate}
              />
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onNavigate('/extension/dice-chart/songs')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFD6FF] dark:border-[#392E63] bg-[#F5F2FF] dark:bg-[#221B3A] text-xs font-semibold text-[#4930A8] dark:text-[#D5C9FF] hover:bg-[#EAE3FF] cursor-pointer"
              >
                <span>{isEn ? 'Browse DICE Song Database' : 'ดูฐานข้อมูลเพลง DICE ทั้งหมด'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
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
                <h2 className="text-base sm:text-lg font-bold text-[#22212A] dark:text-[#F4F3F8]">
                  {tab === 'youtube' ? 'YouTube / YouTube Music Chart' : 'Spotify Chart'}
                </h2>
                <p className="text-xs text-[#777584] dark:text-[#A19DB2] tabular-nums">
                  {isEn ? 'Updated:' : 'อัปเดต:'}{' '}
                  {formatDateTime(platformData?.lastUpdated || overview?.lastUpdated, isEn)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('/extension/dice-chart/songs')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFD6FF] dark:border-[#392E63] bg-[#F5F2FF] dark:bg-[#221B3A] text-xs font-semibold text-[#4930A8] dark:text-[#D5C9FF] hover:bg-[#EAE3FF] cursor-pointer self-start md:self-auto whitespace-nowrap"
              >
                <span>{isEn ? 'Song Database' : 'ฐานข้อมูลเพลง DICE'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <LiveExternalChartsPanel
              feeds={
                platformData?.externalCharts ||
                (overview?.externalCharts || []).filter((c) => c.platform === tab)
              }
              isEn={isEn}
              onNavigate={onNavigate}
              title={
                tab === 'spotify'
                  ? isEn
                    ? 'Spotify Thailand Top Charts'
                    : 'ชาร์ตเพลง Spotify ประเทศไทย'
                  : isEn
                    ? 'YouTube Thailand Daily Top Songs'
                    : 'ชาร์ตเพลง YouTube ประเทศไทย'
              }
            />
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
                    const stat = songDetail.latestStats[platSlug];
                    const historyPoints = songDetail.history[platSlug] || [];
                    const recentSnapshots = historyPoints.slice(-15).reverse();
                    const sourceNote = ranking?.sourceNote || stat?.sourceNote;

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
                                  : isEn
                                    ? 'Waiting for next update'
                                    : 'รอข้อมูลรอบถัดไป'}
                              </p>
                            </div>
                            <EntrySourceBadge entryType={summary.entryType} />
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                            <div className="rounded-xl bg-[#FAF9FC] dark:bg-[#1B1826] p-3">
                              <p className="text-[#777584] dark:text-[#9893AB]">
                                {ranking?.metricLabel ||
                                  (platSlug === 'youtube'
                                    ? isEn
                                      ? 'YouTube Views'
                                      : 'ยอดวิวล่าสุด'
                                    : isEn
                                      ? 'Streams / Popularity'
                                      : 'ยอดสตรีม / Popularity')}
                              </p>
                              <p className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums mt-0.5">
                                {formatMetricDisplay(summary.latestValue, platSlug)}
                              </p>
                            </div>

                            <div className="rounded-xl bg-[#FAF9FC] dark:bg-[#1B1826] p-3">
                              <p className="text-[#777584] dark:text-[#9893AB]">
                                {isEn ? 'Rank / Peak' : 'อันดับ / Peak'}
                              </p>
                              <p className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums mt-0.5">
                                {ranking ? `#${ranking.rank}` : '—'}
                                {summary.peakRank ? ` (Peak #${summary.peakRank})` : ''}
                              </p>
                              {ranking?.previousRank ? (
                                <p className="text-[11px] text-[#777584] dark:text-[#9893AB] tabular-nums mt-0.5">
                                  {isEn ? `Prev #${ranking.previousRank}` : `ก่อนหน้า #${ranking.previousRank}`}
                                </p>
                              ) : null}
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

                          {platSlug === 'youtube' &&
                            stat &&
                            (stat.youtubeLikes !== null || stat.youtubeComments !== null) && (
                              <div className="grid grid-cols-2 gap-3 text-xs pt-1 border-t border-[#F0EEF7] dark:border-[#242033]">
                                <div className="flex items-center justify-between text-[#5E5B6C] dark:text-[#C5C0D8]">
                                  <span>{isEn ? 'Likes' : 'ยอดถูกใจ (Likes)'}</span>
                                  <span className="font-semibold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
                                    {stat.youtubeLikes !== null ? stat.youtubeLikes.toLocaleString() : '—'}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between text-[#5E5B6C] dark:text-[#C5C0D8]">
                                  <span>{isEn ? 'Comments' : 'ความคิดเห็น'}</span>
                                  <span className="font-semibold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
                                    {stat.youtubeComments !== null
                                      ? stat.youtubeComments.toLocaleString()
                                      : '—'}
                                  </span>
                                </div>
                              </div>
                            )}

                          {(summary.entryType || sourceNote) && (
                            <p className="text-[11px] text-[#777584] dark:text-[#9893AB] pt-2 border-t border-[#F0EEF7] dark:border-[#242033] leading-relaxed">
                              <span className="font-semibold text-[#5E5B6C] dark:text-[#C5C0D8]">
                                {summary.entryType === 'manual' ? 'Manual Entry' : 'Official API'}
                              </span>
                              {sourceNote ? ` · ${sourceNote}` : ''}
                            </p>
                          )}
                        </div>

                        <DiceChartGrowthChart
                          platform={platSlug}
                          points={historyPoints}
                          isEn={isEn}
                        />

                        {/* Ranking & Snapshot History Table */}
                        <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] overflow-hidden">
                          <div className="px-4 py-3 border-b border-[#ECE9F4] dark:border-[#242033] flex items-center justify-between gap-2">
                            <h5 className="text-xs font-bold text-[#22212A] dark:text-[#F4F3F8]">
                              {isEn ? 'Ranking & Snapshot History' : 'ประวัติอันดับและสถิติย้อนหลัง'}
                            </h5>
                            <span className="text-[11px] text-[#777584] dark:text-[#9893AB] tabular-nums">
                              {recentSnapshots.length > 0
                                ? isEn
                                  ? `Latest ${recentSnapshots.length}`
                                  : `ล่าสุด ${recentSnapshots.length} รายการ`
                                : ''}
                            </span>
                          </div>

                          {recentSnapshots.length === 0 ? (
                            <p className="px-4 py-6 text-center text-xs text-[#777584] dark:text-[#A19DB2]">
                              {isEn
                                ? 'No historical snapshots recorded for this period yet.'
                                : 'ยังไม่มีบันทึกอันดับหรือสถิติย้อนหลังในช่วงเวลานี้'}
                            </p>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                  <tr className="border-b border-[#F0EEF7] dark:border-[#242033] text-[11px] font-semibold text-[#777584] dark:text-[#9893AB] bg-[#FAF9FD] dark:bg-[#191625]">
                                    <th className="py-2.5 px-4">{isEn ? 'Date & Time' : 'วันและเวลา'}</th>
                                    <th className="py-2.5 px-3 text-center">{isEn ? 'Rank' : 'อันดับ'}</th>
                                    <th className="py-2.5 px-3 text-right">
                                      {platSlug === 'youtube'
                                        ? isEn
                                          ? 'Views'
                                          : 'ยอดวิว'
                                        : isEn
                                          ? 'Streams / Pop.'
                                          : 'สตรีม / Pop.'}
                                    </th>
                                    <th className="py-2.5 px-4 text-right">{isEn ? 'Source' : 'แหล่งข้อมูล'}</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#F0EEF7] dark:divide-[#231F31]">
                                  {recentSnapshots.map((pt) => (
                                    <tr key={pt.id} className="hover:bg-[#FAF8FF] dark:hover:bg-[#1C1829]">
                                      <td className="py-2 px-4 text-[#5E5B6C] dark:text-[#C5C0D8] tabular-nums whitespace-nowrap">
                                        {formatDateTime(pt.recordedAt, isEn)}
                                      </td>
                                      <td className="py-2 px-3 text-center font-semibold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
                                        {pt.rank !== null ? `#${pt.rank}` : '–'}
                                      </td>
                                      <td className="py-2 px-3 text-right font-medium text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
                                        {formatMetricDisplay(pt.metricValue, platSlug)}
                                      </td>
                                      <td className="py-2 px-4 text-right whitespace-nowrap">
                                        {pt.entryType === 'manual' ? (
                                          <EntrySourceBadge entryType="manual" />
                                        ) : (
                                          <span className="text-[11px] text-[#777584] dark:text-[#9893AB]">
                                            Official API
                                          </span>
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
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
