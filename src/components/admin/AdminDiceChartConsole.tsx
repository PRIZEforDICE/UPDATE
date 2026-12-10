import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Disc3,
  ExternalLink,
  Music2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import {
  createDiceChartArtist,
  createDiceChartSong,
  createManualRankingEntry,
  deleteDiceChartArtist,
  deleteDiceChartSong,
  deleteManualRankingEntry,
  fetchAdminDiceChartState,
  triggerDiceChartAutoDiscover,
  triggerDiceChartSync,
  updateDiceChartArtist,
  updateDiceChartPlatform,
  updateDiceChartSong,
} from '../../services/diceChartApi';
import type {
  DiceChartAdminStateResponse,
  DiceChartArtist,
  DiceChartPlatformSlug,
  DiceChartRankingRecord,
  DiceChartSong,
} from '../../types/diceChart';

type AdminConsoleTab = 'songs' | 'artists' | 'manual' | 'sync';

function formatLogTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' });
}

export function AdminDiceChartConsole() {
  const { accessToken, adminUser } = useAdminAuth();

  const [activeTab, setActiveTab] = useState<AdminConsoleTab>('songs');
  const [state, setState] = useState<DiceChartAdminStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Song form state
  const [songSearch, setSongSearch] = useState('');
  const [editingSongId, setEditingSongId] = useState<string | null>(null);
  const [songForm, setSongForm] = useState({
    title: '',
    subtitle: '',
    artistId: 'art-dice',
    albumName: '',
    releaseDate: '',
    coverUrl: '',
    description: '',
    youtubeUrl: '',
    spotifyUrl: '',
  });
  const [confirmDeleteSongId, setConfirmDeleteSongId] = useState<string | null>(null);

  // Artist form state
  const [editingArtistId, setEditingArtistId] = useState<string | null>(null);
  const [artistForm, setArtistForm] = useState({
    name: '',
    unitName: '',
    youtubeChannelId: '',
    spotifyArtistId: '',
    imageUrl: '',
  });
  const [confirmDeleteArtistId, setConfirmDeleteArtistId] = useState<string | null>(null);

  // Manual Entry form state
  const [manualForm, setManualForm] = useState({
    songId: '',
    platform: 'youtube' as DiceChartPlatformSlug,
    rank: '1',
    previousRank: '',
    peakRank: '1',
    metricValue: '',
    metricLabel: '',
    chartCategory: 'Manual Chart Entry',
    country: 'TH',
    timeframe: 'daily' as 'daily' | 'weekly' | 'monthly',
    sourceNote: '',
    isNew: false,
  });

  // Platform settings drafts
  const [platformDrafts, setPlatformDrafts] = useState<
    Record<
      DiceChartPlatformSlug,
      { enabled: boolean; syncIntervalMinutes: number; countryScope: string }
    >
  >({
    youtube: { enabled: true, syncIntervalMinutes: 60, countryScope: 'TH' },
    spotify: { enabled: true, syncIntervalMinutes: 60, countryScope: 'TH' },
  });

  const loadState = useCallback(async () => {
    if (!accessToken) return;
    try {
      setLoading(true);
      const data = await fetchAdminDiceChartState(accessToken);
      setState(data);
      const nextDrafts = { ...platformDrafts };
      for (const plat of data.platforms) {
        nextDrafts[plat.platform] = {
          enabled: plat.enabled,
          syncIntervalMinutes: plat.syncIntervalMinutes,
          countryScope: plat.countryScope,
        };
      }
      setPlatformDrafts(nextDrafts);
      if (data.songs.length > 0 && !manualForm.songId) {
        setManualForm((prev) => ({ ...prev, songId: data.songs[0].id }));
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูล DICE CHART Admin ได้',
      });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  const filteredSongs = useMemo(() => {
    const list = state?.songs || [];
    const q = songSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.artistName.toLowerCase().includes(q) ||
        s.albumName.toLowerCase().includes(q)
    );
  }, [state?.songs, songSearch]);

  const songMap = useMemo(
    () => new Map((state?.songs || []).map((s) => [s.id, s])),
    [state?.songs]
  );

  const resetSongForm = () => {
    setEditingSongId(null);
    setSongForm({
      title: '',
      subtitle: '',
      artistId: state?.artists[0]?.id || 'art-dice',
      albumName: '',
      releaseDate: '',
      coverUrl: '',
      description: '',
      youtubeUrl: '',
      spotifyUrl: '',
    });
  };

  const handleEditSong = (song: DiceChartSong) => {
    setEditingSongId(song.id);
    setSongForm({
      title: song.title,
      subtitle: song.subtitle || '',
      artistId: song.artistId,
      albumName: song.albumName || '',
      releaseDate: song.releaseDate || '',
      coverUrl: song.coverUrl || '',
      description: song.description || '',
      youtubeUrl: song.youtubeUrl || song.youtubeVideoId || '',
      spotifyUrl: song.spotifyUrl || song.spotifyTrackId || '',
    });
  };

  const handleSubmitSong = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    try {
      setBusyAction('save-song');
      setFeedback(null);
      if (editingSongId) {
        await updateDiceChartSong(accessToken, editingSongId, songForm);
        setFeedback({ type: 'success', text: 'อัปเดตข้อมูลเพลงและลิงก์แพลตฟอร์มเรียบร้อยแล้ว' });
      } else {
        await createDiceChartSong(accessToken, songForm);
        setFeedback({ type: 'success', text: 'เพิ่มเพลงใหม่เข้าสู่ DICE CHART เรียบร้อยแล้ว' });
      }
      resetSongForm();
      await loadState();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'บันทึกข้อมูลเพลงไม่สำเร็จ',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteSong = async (id: string) => {
    if (!accessToken) return;
    try {
      setBusyAction(`del-song-${id}`);
      await deleteDiceChartSong(accessToken, id);
      setConfirmDeleteSongId(null);
      if (editingSongId === id) resetSongForm();
      setFeedback({ type: 'success', text: 'ลบเพลงและสถิติที่เกี่ยวข้องเรียบร้อยแล้ว' });
      await loadState();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'ลบเพลงไม่สำเร็จ',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const resetArtistForm = () => {
    setEditingArtistId(null);
    setArtistForm({
      name: '',
      unitName: '',
      youtubeChannelId: '',
      spotifyArtistId: '',
      imageUrl: '',
    });
  };

  const handleEditArtist = (artist: DiceChartArtist) => {
    setEditingArtistId(artist.id);
    setArtistForm({
      name: artist.name,
      unitName: artist.unitName || '',
      youtubeChannelId: artist.youtubeChannelId || '',
      spotifyArtistId: artist.spotifyArtistId || '',
      imageUrl: artist.imageUrl || '',
    });
  };

  const handleSubmitArtist = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    try {
      setBusyAction('save-artist');
      setFeedback(null);
      if (editingArtistId) {
        await updateDiceChartArtist(accessToken, editingArtistId, artistForm);
        setFeedback({ type: 'success', text: 'อัปเดตข้อมูลศิลปินเรียบร้อยแล้ว' });
      } else {
        await createDiceChartArtist(accessToken, artistForm);
        setFeedback({ type: 'success', text: 'เพิ่มศิลปิน/ยูนิตใหม่เรียบร้อยแล้ว' });
      }
      resetArtistForm();
      await loadState();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'บันทึกข้อมูลศิลปินไม่สำเร็จ',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteArtist = async (id: string) => {
    if (!accessToken) return;
    try {
      setBusyAction(`del-art-${id}`);
      await deleteDiceChartArtist(accessToken, id);
      setConfirmDeleteArtistId(null);
      setFeedback({ type: 'success', text: 'ลบศิลปินเรียบร้อยแล้ว' });
      await loadState();
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message === 'ARTIST_HAS_SONGS'
              ? 'ไม่สามารถลบศิลปินที่ยังมีเพลงผูกอยู่ได้'
              : err.message
            : 'ลบศิลปินไม่สำเร็จ',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmitManualEntry = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken || !manualForm.songId) return;
    try {
      setBusyAction('save-manual');
      setFeedback(null);
      await createManualRankingEntry(accessToken, {
        songId: manualForm.songId,
        platform: manualForm.platform,
        rank: Number(manualForm.rank) || 1,
        previousRank: manualForm.previousRank.trim() ? Number(manualForm.previousRank) : null,
        peakRank: manualForm.peakRank.trim() ? Number(manualForm.peakRank) : null,
        metricValue: manualForm.metricValue.trim() ? Number(manualForm.metricValue) : null,
        metricLabel: manualForm.metricLabel.trim() || undefined,
        chartCategory: manualForm.chartCategory.trim() || 'Manual Chart Entry',
        country: manualForm.country.trim().toUpperCase() || 'TH',
        timeframe: manualForm.timeframe,
        sourceNote: manualForm.sourceNote.trim() || undefined,
        isNew: manualForm.isNew,
      });
      setFeedback({
        type: 'success',
        text: 'บันทึกอันดับ Manual Entry เรียบร้อยแล้ว (แสดงป้าย Manual Entry บนหน้าชาร์ต)',
      });
      await loadState();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'บันทึก Manual Entry ไม่สำเร็จ',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteRanking = async (id: string) => {
    if (!accessToken) return;
    try {
      setBusyAction(`del-rank-${id}`);
      await deleteManualRankingEntry(accessToken, id);
      setFeedback({ type: 'success', text: 'ลบรายการอันดับเรียบร้อยแล้ว' });
      await loadState();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'ลบรายการอันดับไม่สำเร็จ',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleLoadRankingToForm = (rk: DiceChartRankingRecord) => {
    setManualForm({
      songId: rk.songId,
      platform: rk.platform,
      rank: String(rk.rank),
      previousRank: rk.previousRank !== null ? String(rk.previousRank) : '',
      peakRank: String(rk.peakRank),
      metricValue: rk.metricValue !== null ? String(rk.metricValue) : '',
      metricLabel: rk.metricLabel || '',
      chartCategory: rk.chartCategory || 'Manual Chart Entry',
      country: rk.country || 'TH',
      timeframe: rk.timeframe || 'daily',
      sourceNote: (rk.sourceNote || '').split(' · ')[0] || '',
      isNew: Boolean(rk.isNew),
    });
    setFeedback({
      type: 'success',
      text: 'โหลดข้อมูลอันดับลงในแบบฟอร์มแล้ว แก้ไขแล้วกดบันทึกเพื่ออัปเดต',
    });
  };

  const handleSavePlatformConfig = async (slug: DiceChartPlatformSlug) => {
    if (!accessToken) return;
    try {
      setBusyAction(`plat-${slug}`);
      setFeedback(null);
      await updateDiceChartPlatform(accessToken, slug, platformDrafts[slug]);
      setFeedback({ type: 'success', text: `บันทึกการตั้งค่า ${slug.toUpperCase()} เรียบร้อยแล้ว` });
      await loadState();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'บันทึกการตั้งค่าแพลตฟอร์มไม่สำเร็จ',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRunSync = async (target: DiceChartPlatformSlug | 'all') => {
    if (!accessToken) return;
    try {
      setBusyAction(`sync-${target}`);
      setFeedback(null);
      const res = await triggerDiceChartSync(accessToken, target);
      const list = Array.isArray(res.results)
        ? res.results
        : Object.entries((res.results || {}) as Record<string, { status?: string }>).map(
            ([platform, info]) => ({
              platform,
              status: info?.status || 'unknown',
            })
          );
      const summary =
        list.length > 0
          ? list.map((r) => `${r.platform.toUpperCase()}: ${r.status}`).join(' · ')
          : 'เสร็จสิ้น';
      setFeedback({
        type: res.ok ? 'success' : 'error',
        text: `ผลการซิงก์ (${summary}) — ตรวจสอบรายละเอียดใน Sync Logs ด้านล่าง`,
      });
      await loadState();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'ซิงก์ข้อมูลไม่สำเร็จ',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleAutoDiscover = async () => {
    if (!accessToken) return;
    try {
      setBusyAction('auto-discover');
      setFeedback(null);
      const res = await triggerDiceChartAutoDiscover(accessToken, {
        platform: 'all',
        overwrite: false,
      });
      setFeedback({
        type: res.ok ? 'success' : 'error',
        text: `ค้นหาเพลงทางการอัตโนมัติสำเร็จ (YouTube +${res.youtubeLinked}, Spotify +${res.spotifyLinked}) และซิงก์ข้อมูลชาร์ตแล้ว`,
      });
      await loadState();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'ค้นหาและผูกเพลงอัตโนมัติไม่สำเร็จ',
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF]">
              <BarChart3 className="w-4 h-4" />
              <span>DICE CHART ADMIN CONSOLE</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                {adminUser?.role === 'Super Admin' ? 'Super Admin' : 'Admin'}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#22212A] dark:text-[#F4F3F8]">
              จัดการระบบ DICE CHART (YouTube / YT Music &amp; Spotify)
            </h2>
            <p className="text-xs text-[#777584] dark:text-[#A19DB2]">
              โหมดจัดเก็บ: {state?.storageMode === 'supabase' ? 'Supabase PostgreSQL' : 'Local Store + Cloud Sync'} ·
              อัปเดตล่าสุด: {formatLogTime(state?.lastUpdated)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/extension/dice-chart"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] text-xs font-semibold text-[#4930A8] dark:text-[#C8B9FF] hover:bg-[#F5F2FF] dark:hover:bg-[#221B3A]"
            >
              <span>เปิดหน้า DICE CHART</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => void handleAutoDiscover()}
              disabled={busyAction === 'auto-discover'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFD6FF] dark:border-[#392E63] bg-[#F5F2FF] dark:bg-[#221B3A] text-xs font-semibold text-[#4930A8] dark:text-[#D5C9FF] hover:bg-[#EAE3FF] cursor-pointer disabled:opacity-60"
            >
              <Search className="w-3.5 h-3.5" />
              <span>
                {busyAction === 'auto-discover' ? 'กำลังค้นหาเพลงจาก API...' : 'ค้นหา & ผูก ID อัตโนมัติ'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => void handleRunSync('all')}
              disabled={busyAction === 'sync-all'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6D4AFF] hover:bg-[#5B3DF5] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'sync-all' ? 'animate-spin' : ''}`} />
              <span>ซิงก์ข้อมูลทั้งหมดตอนนี้</span>
            </button>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex flex-wrap gap-1.5 pt-3 border-t border-[#F0EEF7] dark:border-[#242033]">
          {(
            [
              { id: 'songs', label: `เพลง & ลิงก์สตรีมมิง (${state?.songs.length ?? 0})` },
              { id: 'artists', label: `ศิลปิน / ยูนิต (${state?.artists.length ?? 0})` },
              { id: 'manual', label: `Manual Entry (${state?.rankings.length ?? 0})` },
              { id: 'sync', label: 'แพลตฟอร์ม & Sync Logs' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === t.id
                  ? 'bg-[#6D4AFF] text-white'
                  : 'bg-[#F7F6FA] dark:bg-[#1C1928] text-[#4C4959] dark:text-[#C5C0D8] hover:bg-[#EFEAFF] dark:hover:bg-[#26203B]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
              : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading && !state ? (
        <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-10 text-center text-xs text-[#777584]">
          กำลังโหลดคอนโซลจัดการ DICE CHART...
        </div>
      ) : (
        <>
          {/* ============================================================== */}
          {/* TAB 1: SONGS & LINKS                                           */}
          {/* ============================================================== */}
          {activeTab === 'songs' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              {/* Form */}
              <form
                onSubmit={handleSubmitSong}
                className="xl:col-span-5 rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 space-y-4 h-fit"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8] flex items-center gap-1.5">
                    <Disc3 className="w-4 h-4 text-[#6D4AFF]" />
                    <span>{editingSongId ? 'แก้ไขข้อมูลเพลง' : 'เพิ่มเพลงใหม่เข้า DICE CHART'}</span>
                  </h3>
                  {editingSongId && (
                    <button
                      type="button"
                      onClick={resetSongForm}
                      className="text-xs text-[#777584] hover:text-[#22212A] dark:hover:text-white cursor-pointer"
                    >
                      ยกเลิกการแก้ไข
                    </button>
                  )}
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold mb-1 text-[#4C4959] dark:text-[#C5C0D8]">
                      ชื่อเพลง *
                    </label>
                    <input
                      required
                      value={songForm.title}
                      onChange={(e) => setSongForm({ ...songForm, title: e.target.value })}
                      placeholder="เช่น Mona Lisa หรือ ยิ่งคบยิ่งไม่รัก (Why?)"
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-[#22212A] dark:text-[#F4F3F8]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1 text-[#4C4959] dark:text-[#C5C0D8]">
                        ศิลปิน / ยูนิต
                      </label>
                      <select
                        value={songForm.artistId}
                        onChange={(e) => setSongForm({ ...songForm, artistId: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-[#22212A] dark:text-[#F4F3F8]"
                      >
                        {(state?.artists || []).map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#4C4959] dark:text-[#C5C0D8]">
                        วันปล่อยเพลง
                      </label>
                      <input
                        type="date"
                        value={songForm.releaseDate}
                        onChange={(e) => setSongForm({ ...songForm, releaseDate: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-[#22212A] dark:text-[#F4F3F8]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1 text-[#4C4959] dark:text-[#C5C0D8]">
                        ชื่ออัลบั้ม / โปรเจกต์
                      </label>
                      <input
                        value={songForm.albumName}
                        onChange={(e) => setSongForm({ ...songForm, albumName: e.target.value })}
                        placeholder="POSSIBILITIES"
                        className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-[#22212A] dark:text-[#F4F3F8]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#4C4959] dark:text-[#C5C0D8]">
                        คำโปรย / ซิงเกิลที่
                      </label>
                      <input
                        value={songForm.subtitle}
                        onChange={(e) => setSongForm({ ...songForm, subtitle: e.target.value })}
                        placeholder="DICE 1st Single"
                        className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-[#22212A] dark:text-[#F4F3F8]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-[#4C4959] dark:text-[#C5C0D8]">
                      URL ภาพหน้าปก (https:// หรือ /src/assets/...)
                    </label>
                    <input
                      value={songForm.coverUrl}
                      onChange={(e) => setSongForm({ ...songForm, coverUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-[#22212A] dark:text-[#F4F3F8]"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-[#4C4959] dark:text-[#C5C0D8]">
                      YouTube URL หรือ Video ID (ใช้ดึงยอดวิวผ่าน YouTube API)
                    </label>
                    <input
                      value={songForm.youtubeUrl}
                      onChange={(e) => setSongForm({ ...songForm, youtubeUrl: e.target.value })}
                      placeholder="https://www.youtube.com/watch?v=... หรือ Video ID 11 หลัก"
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-[#22212A] dark:text-[#F4F3F8]"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-[#4C4959] dark:text-[#C5C0D8]">
                      Spotify Track URL หรือ Track ID (ใช้ดึงข้อมูลจาก Spotify API)
                    </label>
                    <input
                      value={songForm.spotifyUrl}
                      onChange={(e) => setSongForm({ ...songForm, spotifyUrl: e.target.value })}
                      placeholder="https://open.spotify.com/track/... หรือ ID 22 หลัก"
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-[#22212A] dark:text-[#F4F3F8]"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-[#4C4959] dark:text-[#C5C0D8]">
                      รายละเอียดเพิ่มเติม
                    </label>
                    <textarea
                      rows={2}
                      value={songForm.description}
                      onChange={(e) => setSongForm({ ...songForm, description: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-[#22212A] dark:text-[#F4F3F8]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busyAction === 'save-song'}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5B3DF5] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingSongId ? 'บันทึกการแก้ไขเพลง' : 'เพิ่มเพลงเข้า DICE CHART'}</span>
                </button>
              </form>

              {/* Songs List */}
              <div className="xl:col-span-7 rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8]">
                    รายชื่อเพลงทั้งหมด ({filteredSongs.length})
                  </h3>
                  <div className="relative sm:w-64">
                    <Search className="w-3.5 h-3.5 text-[#8B879B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={songSearch}
                      onChange={(e) => setSongSearch(e.target.value)}
                      placeholder="ค้นหาเพลงในระบบ..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] text-xs"
                    />
                  </div>
                </div>

                <div className="divide-y divide-[#F0EEF7] dark:divide-[#242033] max-h-[620px] overflow-y-auto pr-1">
                  {filteredSongs.map((song) => (
                    <div
                      key={song.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs sm:text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8] truncate">
                          {song.title}
                        </p>
                        <p className="text-[11px] text-[#777584] dark:text-[#A19DB2]">
                          {song.artistName} · {song.albumName || 'Single'} · {song.releaseDate || '—'}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] pt-0.5">
                          <span
                            className={
                              song.youtubeVideoId
                                ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                : 'text-[#8B879B]'
                            }
                          >
                            YouTube ID: {song.youtubeVideoId || 'ยังไม่ผูก ID'}
                          </span>
                          <span>·</span>
                          <span
                            className={
                              song.spotifyTrackId
                                ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                : 'text-[#8B879B]'
                            }
                          >
                            Spotify ID: {song.spotifyTrackId || 'ยังไม่ผูก ID'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditSong(song)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6E3EF] dark:border-[#2C2740] text-xs font-medium text-[#4C4959] dark:text-[#C5C0D8] hover:bg-[#F5F2FF] dark:hover:bg-[#221B3A] cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>แก้ไข</span>
                        </button>
                        {confirmDeleteSongId === song.id ? (
                          <button
                            type="button"
                            onClick={() => void handleDeleteSong(song.id)}
                            disabled={busyAction === `del-song-${song.id}`}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            ยืนยันลบ
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSongId(song.id)}
                            className="p-1.5 rounded-lg border border-[#E6E3EF] dark:border-[#2C2740] text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                            aria-label="ลบเพลง"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: ARTISTS & UNITS                                         */}
          {/* ============================================================== */}
          {activeTab === 'artists' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <form
                onSubmit={handleSubmitArtist}
                className="lg:col-span-5 rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 space-y-3 text-xs h-fit"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8] flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#6D4AFF]" />
                    <span>{editingArtistId ? 'แก้ไขศิลปิน / ยูนิต' : 'เพิ่มศิลปิน / ยูนิตใหม่'}</span>
                  </h3>
                  {editingArtistId && (
                    <button
                      type="button"
                      onClick={resetArtistForm}
                      className="text-xs text-[#777584] hover:text-[#22212A] cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                  )}
                </div>

                <div>
                  <label className="block font-semibold mb-1">ชื่อศิลปิน / ยูนิต *</label>
                  <input
                    required
                    value={artistForm.name}
                    onChange={(e) => setArtistForm({ ...artistForm, name: e.target.value })}
                    placeholder="เช่น DICE, DICEBLUE, DICERED"
                    className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">คำอธิบายยูนิต / สมาชิก</label>
                  <input
                    value={artistForm.unitName}
                    onChange={(e) => setArtistForm({ ...artistForm, unitName: e.target.value })}
                    placeholder="เช่น ALL 10 MEMBERS · SONRAY MUSIC"
                    className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">YouTube Channel Handle / ID</label>
                  <input
                    value={artistForm.youtubeChannelId}
                    onChange={(e) =>
                      setArtistForm({ ...artistForm, youtubeChannelId: e.target.value })
                    }
                    placeholder="@DICE.SONRAY"
                    className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Spotify Artist ID</label>
                  <input
                    value={artistForm.spotifyArtistId}
                    onChange={(e) =>
                      setArtistForm({ ...artistForm, spotifyArtistId: e.target.value })
                    }
                    placeholder="Spotify Artist ID 22 หลัก"
                    className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busyAction === 'save-artist'}
                  className="w-full py-2.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5B3DF5] text-white font-semibold cursor-pointer disabled:opacity-60"
                >
                  {editingArtistId ? 'บันทึกการแก้ไขศิลปิน' : 'เพิ่มศิลปิน'}
                </button>
              </form>

              <div className="lg:col-span-7 rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 space-y-3">
                <h3 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8]">
                  รายชื่อศิลปินและยูนิต ({state?.artists.length ?? 0})
                </h3>
                <div className="divide-y divide-[#F0EEF7] dark:divide-[#242033]">
                  {(state?.artists || []).map((art) => (
                    <div key={art.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8]">
                          {art.name}
                        </p>
                        <p className="text-xs text-[#777584] dark:text-[#A19DB2]">
                          {art.unitName || '—'} · YT: {art.youtubeChannelId || '—'} · Spotify:{' '}
                          {art.spotifyArtistId || '—'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditArtist(art)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E6E3EF] dark:border-[#2C2740] text-xs font-medium cursor-pointer"
                        >
                          แก้ไข
                        </button>
                        {confirmDeleteArtistId === art.id ? (
                          <button
                            type="button"
                            onClick={() => void handleDeleteArtist(art.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            ยืนยัน
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteArtistId(art.id)}
                            className="p-1.5 rounded-lg border border-[#E6E3EF] dark:border-[#2C2740] text-rose-600 cursor-pointer"
                            aria-label="ลบศิลปิน"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: MANUAL ENTRY                                            */}
          {/* ============================================================== */}
          {activeTab === 'manual' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              <form
                onSubmit={handleSubmitManualEntry}
                className="xl:col-span-5 rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 space-y-3 text-xs h-fit"
              >
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8] flex items-center gap-1.5">
                    <Music2 className="w-4 h-4 text-[#6D4AFF]" />
                    <span>บันทึกอันดับและสถิติด้วยตนเอง (Manual Entry)</span>
                  </h3>
                  <p className="text-[11px] text-[#777584] dark:text-[#A19DB2]">
                    ข้อมูลที่บันทึกจากส่วนนี้จะติดป้าย Manual Entry อย่างโปร่งใสบนหน้าชาร์ตสาธารณะ
                  </p>
                </div>

                <div>
                  <label className="block font-semibold mb-1">เลือกเพลง *</label>
                  <select
                    required
                    value={manualForm.songId}
                    onChange={(e) => setManualForm({ ...manualForm, songId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726]"
                  >
                    {(state?.songs || []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.artistName})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">แพลตฟอร์ม *</label>
                    <select
                      value={manualForm.platform}
                      onChange={(e) =>
                        setManualForm({
                          ...manualForm,
                          platform: e.target.value as DiceChartPlatformSlug,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726]"
                    >
                      <option value="youtube">YouTube / YT Music</option>
                      <option value="spotify">Spotify</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">ประเทศ / โซน</label>
                    <input
                      value={manualForm.country}
                      onChange={(e) => setManualForm({ ...manualForm, country: e.target.value })}
                      placeholder="TH หรือ GLOBAL"
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-semibold mb-1">อันดับปัจจุบัน *</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={manualForm.rank}
                      onChange={(e) => setManualForm({ ...manualForm, rank: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">อันดับก่อนหน้า</label>
                    <input
                      type="number"
                      min={1}
                      value={manualForm.previousRank}
                      onChange={(e) =>
                        setManualForm({ ...manualForm, previousRank: e.target.value })
                      }
                      placeholder="ว่างได้"
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Peak Rank</label>
                    <input
                      type="number"
                      min={1}
                      value={manualForm.peakRank}
                      onChange={(e) => setManualForm({ ...manualForm, peakRank: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">ช่วงเวลา</label>
                    <select
                      value={manualForm.timeframe}
                      onChange={(e) =>
                        setManualForm({
                          ...manualForm,
                          timeframe: e.target.value as 'daily' | 'weekly' | 'monthly',
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726]"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">ตัวเลขสถิติ (ยอดวิว / ดัชนี)</label>
                    <input
                      type="number"
                      min={0}
                      value={manualForm.metricValue}
                      onChange={(e) =>
                        setManualForm({ ...manualForm, metricValue: e.target.value })
                      }
                      placeholder="เช่น 1250000"
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">แหล่งอ้างอิง / หมายเหตุ</label>
                  <input
                    value={manualForm.sourceNote}
                    onChange={(e) => setManualForm({ ...manualForm, sourceNote: e.target.value })}
                    placeholder="เช่น YouTube Music Thailand Top Songs"
                    className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726]"
                  />
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={manualForm.isNew}
                    onChange={(e) => setManualForm({ ...manualForm, isNew: e.target.checked })}
                    className="rounded border-[#DFDCEB]"
                  />
                  <span>ติดป้ายเข้าชาร์ตใหม่ (NEW)</span>
                </label>

                <button
                  type="submit"
                  disabled={busyAction === 'save-manual'}
                  className="w-full py-2.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5B3DF5] text-white font-semibold cursor-pointer disabled:opacity-60"
                >
                  บันทึกข้อมูลอันดับชาร์ต
                </button>
              </form>

              <div className="xl:col-span-7 rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 space-y-3">
                <h3 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8]">
                  รายการอันดับชาร์ตปัจจุบัน ({state?.rankings.length ?? 0})
                </h3>
                {(state?.rankings.length || 0) === 0 ? (
                  <p className="text-xs text-[#777584] py-8 text-center">
                    ยังไม่มีรายการอันดับชาร์ตในระบบ (ระบบจะไม่สร้างข้อมูลจำลอง)
                  </p>
                ) : (
                  <div className="divide-y divide-[#F0EEF7] dark:divide-[#242033] max-h-[560px] overflow-y-auto">
                    {(state?.rankings || []).map((rk) => {
                      const song = songMap.get(rk.songId);
                      return (
                        <div key={rk.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8] truncate">
                              #{rk.rank} · {song?.title || rk.songId}
                            </p>
                            <p className="text-[11px] text-[#777584] dark:text-[#A19DB2] tabular-nums">
                              {rk.platform === 'youtube' ? 'YouTube' : 'Spotify'} · {rk.country} ·{' '}
                              {rk.timeframe} · {rk.entryType === 'manual' ? 'Manual Entry' : 'API Sync'}
                              {rk.metricValue !== null ? ` · ${rk.metricValue.toLocaleString()}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleLoadRankingToForm(rk)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6E3EF] dark:border-[#2C2740] text-xs font-medium text-[#4C4959] dark:text-[#C5C0D8] hover:bg-[#F5F2FF] dark:hover:bg-[#221B3A] cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>แก้ไข</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteRanking(rk.id)}
                              disabled={busyAction === `del-rank-${rk.id}`}
                              className="p-1.5 rounded-lg border border-[#E6E3EF] dark:border-[#2C2740] text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer shrink-0"
                              aria-label="ลบรายการอันดับ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 4: PLATFORMS & SYNC LOGS                                   */}
          {/* ============================================================== */}
          {activeTab === 'sync' && (
            <div className="space-y-5">
              {/* Env Key Security Guidance (NO raw secret inputs on frontend) */}
              <div className="rounded-2xl border border-[#DFD6FF] dark:border-[#392E63] bg-[#F7F4FF] dark:bg-[#1E1930] p-4 text-xs text-[#4930A8] dark:text-[#D5C9FF] space-y-1">
                <p className="font-bold">ความปลอดภัยของการเชื่อมต่อ API Key</p>
                <p className="leading-relaxed opacity-90">
                  เพื่อความปลอดภัย ระบบจัดเก็บ API Key และ Secret ไว้บนฝั่งเซิร์ฟเวอร์ผ่าน Environment Variables
                  (YouTube: YOUTUBE_API_KEY และ Spotify: SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET)
                  โดยไม่เปิดช่องกรอกหรือจัดเก็บคีย์ลับในเบราว์เซอร์
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(state?.platforms || []).map((plat) => {
                  const draft = platformDrafts[plat.platform];
                  const conn = (state?.apiConnections || []).find(
                    (c) => c.platform === plat.platform
                  );
                  return (
                    <div
                      key={plat.platform}
                      className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 space-y-4 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8]">
                            {plat.displayName}
                          </h3>
                          <p className="text-[11px] text-[#777584] dark:text-[#A19DB2]">
                            {plat.connectionNote}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            plat.isConnected
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {plat.isConnected ? (
                            <Wifi className="w-3.5 h-3.5" />
                          ) : (
                            <WifiOff className="w-3.5 h-3.5" />
                          )}
                          <span>{plat.isConnected ? 'Connected' : 'Not Connected'}</span>
                        </span>
                      </div>

                      {conn && (
                        <div className="rounded-xl bg-[#FAF9FC] dark:bg-[#1A1726] border border-[#ECE9F4] dark:border-[#282438] px-3 py-2.5 space-y-1 text-[11px] text-[#5E5B6C] dark:text-[#C5C0D8] tabular-nums">
                          <div className="flex items-center justify-between gap-2">
                            <span>ผู้ให้บริการ: {conn.providerName}</span>
                            <span className="font-semibold text-[#4930A8] dark:text-[#C8B9FF]">
                              {conn.isConfigured ? 'Env Secret Active' : 'Secret Missing'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[#777584] dark:text-[#9893AB]">
                            <span>ตัวแปร: {conn.envVarHint}</span>
                            {conn.quotaDailyLimit !== null && (
                              <span>โควตา: {conn.quotaDailyLimit.toLocaleString()}/วัน</span>
                            )}
                            {conn.rateLimitRpm !== null && (
                              <span>จำกัด: {conn.rateLimitRpm} req/นาที</span>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold mb-1">รอบเวลาซิงก์ (นาที)</label>
                          <input
                            type="number"
                            min={5}
                            max={1440}
                            value={draft.syncIntervalMinutes}
                            onChange={(e) =>
                              setPlatformDrafts({
                                ...platformDrafts,
                                [plat.platform]: {
                                  ...draft,
                                  syncIntervalMinutes: Number(e.target.value) || 60,
                                },
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">รหัสประเทศ (Country)</label>
                          <input
                            value={draft.countryScope}
                            onChange={(e) =>
                              setPlatformDrafts({
                                ...platformDrafts,
                                [plat.platform]: {
                                  ...draft,
                                  countryScope: e.target.value.toUpperCase(),
                                },
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E6E3EF] dark:border-[#2C2740] bg-[#FAF9FC] dark:bg-[#1A1726]"
                          />
                        </div>
                      </div>

                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draft.enabled}
                          onChange={(e) =>
                            setPlatformDrafts({
                              ...platformDrafts,
                              [plat.platform]: { ...draft, enabled: e.target.checked },
                            })
                          }
                        />
                        <span>เปิดใช้งานแพลตฟอร์มนี้ใน DICE CHART</span>
                      </label>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => void handleSavePlatformConfig(plat.platform)}
                          disabled={busyAction === `plat-${plat.platform}`}
                          className="flex-1 py-2 rounded-xl border border-[#DFD6FF] dark:border-[#392E63] bg-[#F5F2FF] dark:bg-[#221B3A] text-[#4930A8] dark:text-[#D5C9FF] font-semibold cursor-pointer"
                        >
                          บันทึกการตั้งค่า
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRunSync(plat.platform)}
                          disabled={busyAction === `sync-${plat.platform}`}
                          className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#6D4AFF] text-white font-semibold cursor-pointer"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${
                              busyAction === `sync-${plat.platform}` ? 'animate-spin' : ''
                            }`}
                          />
                          <span>ซิงก์ทันที</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sync Logs */}
              <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-5 space-y-3">
                <h3 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#6D4AFF]" />
                  <span>ประวัติการซิงก์ข้อมูล (Sync Logs)</span>
                </h3>
                {(state?.syncLogs.length || 0) === 0 ? (
                  <p className="text-xs text-[#777584] py-6 text-center">
                    ยังไม่มีบันทึกการซิงก์ข้อมูล กด &quot;ซิงก์ข้อมูลทั้งหมดตอนนี้&quot; เพื่อทดสอบการทำงาน
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-[#ECE9F4] dark:border-[#262235] text-[#777584] dark:text-[#9893AB]">
                          <th className="py-2 pr-3">เวลา</th>
                          <th className="py-2 px-3">แพลตฟอร์ม</th>
                          <th className="py-2 px-3">สถานะ</th>
                          <th className="py-2 px-3">โหมด</th>
                          <th className="py-2 px-3 text-right">อัปเดต</th>
                          <th className="py-2 pl-3">รายละเอียด</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0EEF7] dark:divide-[#231F31]">
                        {(state?.syncLogs || []).map((log) => (
                          <tr key={log.id}>
                            <td className="py-2.5 pr-3 whitespace-nowrap tabular-nums text-[#5E5B6C] dark:text-[#C5C0D8]">
                              {formatLogTime(log.createdAt)}
                            </td>
                            <td className="py-2.5 px-3 font-semibold uppercase">{log.platform}</td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`font-semibold ${
                                  log.status === 'success'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : log.status === 'error'
                                      ? 'text-rose-600 dark:text-rose-400'
                                      : 'text-amber-700 dark:text-amber-300'
                                }`}
                              >
                                {log.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-3">{log.triggerType}</td>
                            <td className="py-2.5 px-3 text-right tabular-nums">
                              {log.recordsUpdated}/{log.songsProcessed}
                            </td>
                            <td className="py-2.5 pl-3 text-[#5E5B6C] dark:text-[#C5C0D8]">
                              {log.message}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
