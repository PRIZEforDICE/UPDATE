import {
  ArrowDown,
  ArrowUp,
  Bell,
  BellOff,
  CalendarClock,
  ExternalLink,
  Eye,
  EyeOff,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { defaultNotificationCenterConfig } from '../../data/siteSettings';
import { cmsStore } from '../../services/cmsStore';
import { CustomNotificationItem, NotificationCenterConfig } from '../../types/cms';
import {
  buildNotificationFeed,
  formatFooterLastUpdated,
  getBangkokTodayIso,
} from '../../utils/notifications';
import { AdminSaveBar, useAdminDirtySync, useAdminDraft } from './AdminSaveControls';

interface AdminNotificationManagerProps {
  onJumpSection?: (sectionId: 'today-update' | 'status-center' | 'news' | 'schedule') => void;
}

const QUICK_ROUTE_OPTIONS = [
  { label: 'หน้าแรก', value: '/' },
  { label: 'ตารางงาน (#DICESCHEDULE)', value: '/schedule' },
  { label: 'ข่าวสาร', value: '/news' },
  { label: 'ผลงานของ DICE', value: '/works' },
  { label: 'แกลเลอรี่', value: '/gallery' },
  { label: 'A Little Galaxy for DICE', value: '/little-galaxy' },
  { label: 'คู่มือพี่ไพรซ์', value: '/prize-guide' },
  { label: 'บ้านแฟนเบส', value: '/fanbase' },
  { label: 'สถานะระบบ & ประกาศ', value: '/status' },
];

const QUICK_BADGE_PRESETS = [
  { badge: 'ประกาศสำคัญ', badgeEn: 'Announcement' },
  { badge: 'อัปเดตล่าสุด', badgeEn: 'Latest Update' },
  { badge: 'แจ้งเตือนงาน', badgeEn: 'Reminder' },
  { badge: 'เปิดโหวต / สตรีม', badgeEn: 'Vote & Stream' },
  { badge: 'แก้ไขข้อมูลแล้ว', badgeEn: 'Fixed' },
];

export function AdminNotificationManager({ onJumpSection }: AdminNotificationManagerProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [previewLang, setPreviewLang] = useState<'th' | 'en'>('th');

  const readCommitted = useCallback(
    () => cmsStore.getNotificationCenterConfig(),
    []
  );

  const { draft, setDraft, markSaved, discard, isDirty } =
    useAdminDraft<NotificationCenterConfig>(readCommitted);
  useAdminDirtySync(isDirty);

  const todayUpdates = useMemo(() => cmsStore.getTodayUpdates(), []);
  const schedules = useMemo(() => cmsStore.getSchedules(), []);
  const news = useMemo(() => cmsStore.getNews(), []);
  const systemNotices = useMemo(() => cmsStore.getSystemNotices(), []);

  const previewFeed = useMemo(
    () =>
      buildNotificationFeed({
        config: draft,
        todayUpdates,
        schedules,
        news,
        systemNotices,
        isEn: previewLang === 'en',
        includeExcluded: true,
      }),
    [draft, todayUpdates, schedules, news, systemNotices, previewLang]
  );

  const activeLiveCount = useMemo(
    () => previewFeed.filter((item) => !item.isExcluded).length,
    [previewFeed]
  );

  const autoTimestampFallback = cmsStore.getLastUpdatedTimestamp() || Date.now();
  const effectiveFooterPreview = useMemo(
    () =>
      formatFooterLastUpdated({
        override: draft.lastUpdatedOverride,
        fallbackTs: autoTimestampFallback,
        locale: previewLang === 'en' ? 'en-US' : 'th-TH',
      }),
    [draft.lastUpdatedOverride, autoTimestampFallback, previewLang]
  );

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const cleaned: NotificationCenterConfig = {
        ...draft,
        headerTitle: draft.headerTitle.trim() || defaultNotificationCenterConfig.headerTitle,
        headerTitleEn:
          draft.headerTitleEn?.trim() || defaultNotificationCenterConfig.headerTitleEn,
        lastUpdatedOverride: (draft.lastUpdatedOverride || '').trim(),
        customItems: draft.customItems.map((item) => ({
          ...item,
          badge: item.badge.trim() || 'ประกาศ',
          badgeEn: item.badgeEn?.trim() || '',
          title: item.title.trim(),
          titleEn: item.titleEn?.trim() || '',
          meta: item.meta.trim(),
          metaEn: item.metaEn?.trim() || '',
          href: item.href.trim() || '/',
        })),
      };
      cmsStore.saveNotificationCenterConfig(cleaned);
      await cmsStore.flushServerSync();
      markSaved(cleaned);
      setLastSavedAt(Date.now());
    } finally {
      setIsSaving(false);
    }
  };

  const addCustomNotification = () => {
    const todayIso = getBangkokTodayIso();
    const nextItem: CustomNotificationItem = {
      id: `notif-${Date.now()}`,
      badge: 'ประกาศสำคัญ',
      badgeEn: 'Announcement',
      title: 'แจ้งเตือนอัปเดตใหม่สำหรับพี่ไพรซ์',
      titleEn: 'New update for P’PRIZE',
      meta: todayIso,
      metaEn: todayIso,
      href: '/',
      isPinned: false,
      isVisible: true,
      createdAt: todayIso,
    };
    setDraft((prev) => ({
      ...prev,
      customItems: [nextItem, ...prev.customItems],
    }));
  };

  const updateCustomNotification = (id: string, patch: Partial<CustomNotificationItem>) => {
    setDraft((prev) => ({
      ...prev,
      customItems: prev.customItems.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const moveCustomNotification = (index: number, direction: -1 | 1) => {
    setDraft((prev) => {
      const targetIdx = index + direction;
      if (targetIdx < 0 || targetIdx >= prev.customItems.length) return prev;
      const copy = [...prev.customItems];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIdx, 0, moved);
      return { ...prev, customItems: copy };
    });
  };

  const deleteCustomNotification = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      customItems: prev.customItems.filter((item) => item.id !== id),
    }));
  };

  const toggleExcludedAutoId = (autoId: string) => {
    setDraft((prev) => {
      const exists = prev.excludedAutoIds.includes(autoId);
      return {
        ...prev,
        excludedAutoIds: exists
          ? prev.excludedAutoIds.filter((id) => id !== autoId)
          : [...prev.excludedAutoIds, autoId],
      };
    });
  };

  const isIsoDateOverride = /^\d{4}-\d{2}-\d{2}$/.test(
    (draft.lastUpdatedOverride || '').trim()
  );

  return (
    <div className="space-y-6">
      {/* Section 1: Global Bell Settings & Footer Last Updated Override */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#14121C] border border-[#E6E3EF] dark:border-[#282438] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#EFEAFF] dark:bg-[#241D3D] text-[#6D4AFF] dark:text-[#B9A7FF] flex items-center justify-center shrink-0">
                {draft.enabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8]">
                  การตั้งค่ากระดิ่งแจ้งเตือนบนเมนูหลัก
                </h2>
                <p className="text-[11px] text-[#777584] dark:text-[#A19DB2] mt-0.5">
                  เปิด/ปิดไอคอนกระดิ่ง และปรับหัวข้อป๊อปอัปแจ้งเตือนทั้งภาษาไทยและอังกฤษ
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDraft((prev) => ({ ...prev, enabled: !prev.enabled }))}
              className={`h-8 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                draft.enabled
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700/50'
                  : 'bg-[#F3F1F8] dark:bg-[#211C30] text-[#777584] dark:text-[#A19DB2] border border-[#E6E3EF] dark:border-[#322B4A]'
              }`}
            >
              {draft.enabled ? 'เปิดใช้งานอยู่' : 'ปิดการแสดงกระดิ่ง'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-[#5C586C] dark:text-[#B5AED0]">
                หัวข้อกระดิ่งแจ้งเตือน (ภาษาไทย)
              </span>
              <input
                type="text"
                value={draft.headerTitle}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, headerTitle: e.target.value }))
                }
                placeholder="แจ้งเตือนและอัปเดตล่าสุด"
                className="w-full h-9 px-3 rounded-xl bg-[#FAF9FC] dark:bg-[#0F0E15] border border-[#E6E3EF] dark:border-[#2C2640] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-[#5C586C] dark:text-[#B5AED0]">
                หัวข้อกระดิ่งแจ้งเตือน (English)
              </span>
              <input
                type="text"
                value={draft.headerTitleEn || ''}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, headerTitleEn: e.target.value }))
                }
                placeholder="Updates & Reminders"
                className="w-full h-9 px-3 rounded-xl bg-[#FAF9FC] dark:bg-[#0F0E15] border border-[#E6E3EF] dark:border-[#2C2640] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
              />
            </label>
          </div>
        </div>

        {/* Footer Last Updated Override */}
        <div className="rounded-2xl bg-white dark:bg-[#14121C] border border-[#E6E3EF] dark:border-[#282438] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#EFEAFF] dark:bg-[#241D3D] text-[#6D4AFF] dark:text-[#B9A7FF] flex items-center justify-center shrink-0">
                <CalendarClock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8]">
                  วันที่ “อัปเดตเว็บไซต์ล่าสุด” (ท้ายเว็บ Footer)
                </h2>
                <p className="text-[11px] text-[#777584] dark:text-[#A19DB2] mt-0.5">
                  ค่าเริ่มต้นจะใช้วันที่บันทึก CMS ล่าสุดอัตโนมัติ หรือกำหนดวันที่/ข้อความเองได้
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="block text-[11px] font-medium text-[#5C586C] dark:text-[#B5AED0]">
                  เลือกจากปฏิทิน (จัดรูปแบบตามภาษาให้อัตโนมัติ)
                </span>
                <input
                  type="date"
                  value={isIsoDateOverride ? (draft.lastUpdatedOverride || '').trim() : ''}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, lastUpdatedOverride: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF9FC] dark:bg-[#0F0E15] border border-[#E6E3EF] dark:border-[#2C2640] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
                />
              </label>

              <label className="space-y-1">
                <span className="block text-[11px] font-medium text-[#5C586C] dark:text-[#B5AED0]">
                  หรือพิมพ์ข้อความกำหนดเอง (เว้นว่าง = อัตโนมัติ)
                </span>
                <input
                  type="text"
                  value={draft.lastUpdatedOverride || ''}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, lastUpdatedOverride: e.target.value }))
                  }
                  placeholder="เช่น 2026-12-10 หรือ 10 ธ.ค. 2569 (อัปเดตใหญ่)"
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF9FC] dark:bg-[#0F0E15] border border-[#E6E3EF] dark:border-[#2C2640] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-[11px] text-[#665F80] dark:text-[#B5AED0]">
                ผลลัพธ์บน Footer:{' '}
                <strong className="text-[#4930A8] dark:text-[#DFD5FF]">
                  {previewLang === 'en'
                    ? `Last updated: ${effectiveFooterPreview}`
                    : `อัปเดตเว็บไซต์ล่าสุด: ${effectiveFooterPreview}`}
                </strong>
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      lastUpdatedOverride: getBangkokTodayIso(),
                    }))
                  }
                  className="h-7 px-2.5 rounded-lg bg-[#EFEAFF] dark:bg-[#241D3D] text-[11px] font-semibold text-[#4930A8] dark:text-[#D5C9FF] hover:bg-[#E2D8FF] cursor-pointer"
                >
                  ตั้งเป็นวันนี้
                </button>
                {(draft.lastUpdatedOverride || '').trim() !== '' && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, lastUpdatedOverride: '' }))
                    }
                    className="h-7 px-2.5 rounded-lg border border-[#E6E3EF] dark:border-[#2C2640] text-[11px] text-[#777584] dark:text-[#A19DB2] hover:text-[#22212A] dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>ใช้อัตโนมัติ</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Custom Notifications Builder */}
      <div className="rounded-2xl bg-white dark:bg-[#14121C] border border-[#E6E3EF] dark:border-[#282438] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8]">
              รายการแจ้งเตือนที่กำหนดเอง ({draft.customItems.length} รายการ)
            </h2>
            <p className="text-[11px] text-[#777584] dark:text-[#A19DB2] mt-0.5">
              สร้างข้อความแจ้งเตือนด่วน ปักหมุดให้อยู่บนสุด เลือกป้ายกำกับ และกำหนดลิงก์ปลายทางได้อิสระ
            </p>
          </div>
          <button
            type="button"
            onClick={addCustomNotification}
            className="h-9 px-3.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5734E6] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>เพิ่มแจ้งเตือนใหม่</span>
          </button>
        </div>

        {draft.customItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#DDD6F3] dark:border-[#2F2849] bg-[#FAF9FC] dark:bg-[#0F0E15] p-6 text-center space-y-2">
            <p className="text-xs font-medium text-[#5C586C] dark:text-[#AEA8C2]">
              ยังไม่มีรายการแจ้งเตือนที่สร้างเอง (ระบบกำลังดึงฟีดอัตโนมัติตามการตั้งค่าด้านล่าง)
            </p>
            <button
              type="button"
              onClick={addCustomNotification}
              className="h-8 px-3 rounded-lg bg-[#EFEAFF] dark:bg-[#241D3D] text-xs font-semibold text-[#4930A8] dark:text-[#D5C9FF] hover:bg-[#E2D8FF] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>สร้างข้อความแจ้งเตือนรายการแรก</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {draft.customItems.map((item, idx) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                  item.isVisible
                    ? 'bg-[#FAF9FC] dark:bg-[#110F18] border-[#E6E3EF] dark:border-[#2B2540]'
                    : 'bg-[#F5F4F8]/60 dark:bg-[#0D0C12]/60 border-[#E6E3EF]/60 dark:border-[#242033]/60 opacity-75'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#EFEAFF] dark:bg-[#241D3D] text-[10px] font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] tabular-nums">
                      #{idx + 1}
                    </span>
                    {item.isPinned && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        ปักหมุดบนสุด
                      </span>
                    )}
                    {!item.isVisible && (
                      <span className="px-2 py-0.5 rounded-md bg-neutral-200 dark:bg-neutral-800 text-[10px] font-medium text-neutral-600 dark:text-neutral-300">
                        ซ่อนอยู่
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveCustomNotification(idx, -1)}
                      aria-label="เลื่อนขึ้น"
                      className="w-7 h-7 rounded-lg border border-[#E6E3EF] dark:border-[#2C2640] bg-white dark:bg-[#15131E] inline-flex items-center justify-center text-[#5C586C] dark:text-[#AEA8C2] disabled:opacity-35 hover:border-[#6D4AFF] cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draft.customItems.length - 1}
                      onClick={() => moveCustomNotification(idx, 1)}
                      aria-label="เลื่อนลง"
                      className="w-7 h-7 rounded-lg border border-[#E6E3EF] dark:border-[#2C2640] bg-white dark:bg-[#15131E] inline-flex items-center justify-center text-[#5C586C] dark:text-[#AEA8C2] disabled:opacity-35 hover:border-[#6D4AFF] cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateCustomNotification(item.id, { isPinned: !item.isPinned })
                      }
                      className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                        item.isPinned
                          ? 'border-amber-300 dark:border-amber-600/60 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'border-[#E6E3EF] dark:border-[#2C2640] bg-white dark:bg-[#15131E] text-[#5C586C] dark:text-[#AEA8C2]'
                      }`}
                    >
                      {item.isPinned ? (
                        <PinOff className="w-3 h-3" />
                      ) : (
                        <Pin className="w-3 h-3" />
                      )}
                      <span>{item.isPinned ? 'ถอนหมุด' : 'ปักหมุด'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateCustomNotification(item.id, { isVisible: !item.isVisible })
                      }
                      className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                        item.isVisible
                          ? 'border-emerald-200 dark:border-emerald-700/50 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-[#E6E3EF] dark:border-[#2C2640] bg-white dark:bg-[#15131E] text-[#777584]'
                      }`}
                    >
                      {item.isVisible ? (
                        <Eye className="w-3 h-3" />
                      ) : (
                        <EyeOff className="w-3 h-3" />
                      )}
                      <span>{item.isVisible ? 'แสดงอยู่' : 'ซ่อนอยู่'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCustomNotification(item.id)}
                      aria-label="ลบการแจ้งเตือน"
                      className="w-7 h-7 rounded-lg border border-red-200 dark:border-red-900/50 bg-white dark:bg-[#15131E] text-red-600 dark:text-red-400 inline-flex items-center justify-center hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-medium text-[#777584] dark:text-[#A19DB2]">
                    ป้ายกำกับด่วน:
                  </span>
                  {QUICK_BADGE_PRESETS.map((preset) => (
                    <button
                      key={preset.badge}
                      type="button"
                      onClick={() =>
                        updateCustomNotification(item.id, {
                          badge: preset.badge,
                          badgeEn: preset.badgeEn,
                        })
                      }
                      className="px-2 py-0.5 rounded-md bg-white dark:bg-[#171422] border border-[#E6E3EF] dark:border-[#2D2742] text-[10px] text-[#4930A8] dark:text-[#CFC3FF] hover:border-[#6D4AFF] cursor-pointer"
                    >
                      {preset.badge}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="block text-[11px] font-medium text-[#5C586C] dark:text-[#B5AED0]">
                      หัวข้อแจ้งเตือน (TH) *
                    </span>
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) =>
                        updateCustomNotification(item.id, { title: e.target.value })
                      }
                      placeholder="ข้อความแจ้งเตือนภาษาไทย"
                      className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#161321] border border-[#E6E3EF] dark:border-[#2C2640] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[11px] font-medium text-[#5C586C] dark:text-[#B5AED0]">
                      หัวข้อแจ้งเตือน (EN)
                    </span>
                    <input
                      type="text"
                      value={item.titleEn || ''}
                      onChange={(e) =>
                        updateCustomNotification(item.id, { titleEn: e.target.value })
                      }
                      placeholder="Notification title in English"
                      className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#161321] border border-[#E6E3EF] dark:border-[#2C2640] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="block text-[11px] font-medium text-[#5C586C] dark:text-[#B5AED0]">
                        ป้ายหมวด (TH)
                      </span>
                      <input
                        type="text"
                        value={item.badge}
                        onChange={(e) =>
                          updateCustomNotification(item.id, { badge: e.target.value })
                        }
                        placeholder="ประกาศสำคัญ"
                        className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#161321] border border-[#E6E3EF] dark:border-[#2C2640] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="block text-[11px] font-medium text-[#5C586C] dark:text-[#B5AED0]">
                        ป้ายหมวด (EN)
                      </span>
                      <input
                        type="text"
                        value={item.badgeEn || ''}
                        onChange={(e) =>
                          updateCustomNotification(item.id, { badgeEn: e.target.value })
                        }
                        placeholder="Announcement"
                        className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#161321] border border-[#E6E3EF] dark:border-[#2C2640] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="block text-[11px] font-medium text-[#5C586C] dark:text-[#B5AED0]">
                        วันที่ / ข้อความกำกับ (TH)
                      </span>
                      <input
                        type="text"
                        value={item.meta}
                        onChange={(e) =>
                          updateCustomNotification(item.id, { meta: e.target.value })
                        }
                        placeholder="เช่น 10 ธ.ค. 2569 · 20:00 น."
                        className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#161321] border border-[#E6E3EF] dark:border-[#2C2640] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="block text-[11px] font-medium text-[#5C586C] dark:text-[#B5AED0]">
                        วันที่ / ข้อความกำกับ (EN)
                      </span>
                      <input
                        type="text"
                        value={item.metaEn || ''}
                        onChange={(e) =>
                          updateCustomNotification(item.id, { metaEn: e.target.value })
                        }
                        placeholder="e.g. Dec 10, 2026"
                        className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#161321] border border-[#E6E3EF] dark:border-[#2C2640] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
                      />
                    </label>
                  </div>

                  <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="block text-[11px] font-medium text-[#5C586C] dark:text-[#B5AED0]">
                        ลิงก์ปลายทางเมื่อกดแจ้งเตือน (URL หรือ Path)
                      </span>
                      <input
                        type="text"
                        value={item.href}
                        onChange={(e) =>
                          updateCustomNotification(item.id, { href: e.target.value })
                        }
                        placeholder="/schedule หรือ https://..."
                        className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#161321] border border-[#E6E3EF] dark:border-[#2C2640] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="block text-[11px] font-medium text-[#5C586C] dark:text-[#B5AED0]">
                        เลือกหน้าในเว็บอย่างรวดเร็ว
                      </span>
                      <select
                        value={
                          QUICK_ROUTE_OPTIONS.some((opt) => opt.value === item.href)
                            ? item.href
                            : ''
                        }
                        onChange={(e) => {
                          if (e.target.value) {
                            updateCustomNotification(item.id, { href: e.target.value });
                          }
                        }}
                        className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#161321] border border-[#E6E3EF] dark:border-[#2C2640] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
                      >
                        <option value="">-- กำหนดลิงก์เอง --</option>
                        {QUICK_ROUTE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label} ({opt.value})
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 3: Auto Feed Sources & Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Auto Sources Controls */}
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#14121C] border border-[#E6E3EF] dark:border-[#282438] p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8]">
              แหล่งข้อมูลอัตโนมัติ & จำนวนสูงสุดในกระดิ่ง
            </h2>
            <p className="text-[11px] text-[#777584] dark:text-[#A19DB2] mt-0.5">
              เปิด/ปิด และกำหนดจำนวนรายการที่ดึงเข้ามากระดิ่งอัตโนมัติ (0–5 รายการต่อหมวด)
            </p>
          </div>

          <div className="space-y-2.5">
            {[
              {
                key: 'system' as const,
                title: 'ประกาศระบบ & สถานะ (/status)',
                subtitle: `มีประกาศที่เปิดแสดง ${systemNotices.filter((n) => n.isVisible !== false).length} รายการ`,
                enabled: draft.showSystemNotices,
                max: draft.maxSystemNotices,
                onToggle: () =>
                  setDraft((p) => ({ ...p, showSystemNotices: !p.showSystemNotices })),
                onChangeMax: (val: number) =>
                  setDraft((p) => ({ ...p, maxSystemNotices: val })),
                jumpTo: 'status-center' as const,
                jumpLabel: 'จัดการประกาศระบบ',
              },
              {
                key: 'today' as const,
                title: 'TODAY UPDATE หน้าแรก',
                subtitle: `มีอัปเดตวันนี้ ${todayUpdates.length} รายการ`,
                enabled: draft.showTodayUpdates,
                max: draft.maxTodayUpdates,
                onToggle: () =>
                  setDraft((p) => ({ ...p, showTodayUpdates: !p.showTodayUpdates })),
                onChangeMax: (val: number) =>
                  setDraft((p) => ({ ...p, maxTodayUpdates: val })),
                jumpTo: 'today-update' as const,
                jumpLabel: 'แก้ไข Today Update',
              },
              {
                key: 'schedule' as const,
                title: 'ตารางงานที่กำลังจะมาถึง (#DICESCHEDULE)',
                subtitle: `มีงานทั้งหมด ${schedules.length} รายการ`,
                enabled: draft.showSchedules,
                max: draft.maxSchedules,
                onToggle: () =>
                  setDraft((p) => ({ ...p, showSchedules: !p.showSchedules })),
                onChangeMax: (val: number) => setDraft((p) => ({ ...p, maxSchedules: val })),
                jumpTo: 'schedule' as const,
                jumpLabel: 'จัดการตารางงาน',
              },
              {
                key: 'news' as const,
                title: 'ข่าวสารล่าสุด (Published News)',
                subtitle: `มีข่าวเผยแพร่ ${news.filter((n) => n.status === 'published').length} ข่าว`,
                enabled: draft.showNews,
                max: draft.maxNews,
                onToggle: () => setDraft((p) => ({ ...p, showNews: !p.showNews })),
                onChangeMax: (val: number) => setDraft((p) => ({ ...p, maxNews: val })),
                jumpTo: 'news' as const,
                jumpLabel: 'จัดการข่าวสาร',
              },
            ].map((row) => (
              <div
                key={row.key}
                className="rounded-xl bg-[#FAF9FC] dark:bg-[#100E18] border border-[#E6E3EF] dark:border-[#282438] p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8]">
                      {row.title}
                    </span>
                    {onJumpSection && (
                      <button
                        type="button"
                        onClick={() => onJumpSection(row.jumpTo)}
                        className="text-[10px] font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>{row.jumpLabel}</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#777584] dark:text-[#A19DB2] mt-0.5">
                    {row.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label={`จำนวนสูงสุดของ ${row.title}`}
                    disabled={!row.enabled}
                    value={row.max}
                    onChange={(e) => row.onChangeMax(Number(e.target.value))}
                    className="h-8 px-2 rounded-lg bg-white dark:bg-[#171422] border border-[#E6E3EF] dark:border-[#2C2640] text-xs font-medium text-[#22212A] dark:text-[#F4F3F8] disabled:opacity-45"
                  >
                    {[0, 1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        สูงสุด {n} รายการ
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={row.onToggle}
                    className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                      row.enabled
                        ? 'bg-[#EFEAFF] dark:bg-[#241D3D] text-[#4930A8] dark:text-[#D5C9FF]'
                        : 'bg-[#ECE9F4] dark:bg-[#242033] text-[#777584]'
                    }`}
                  >
                    {row.enabled ? 'เปิดอยู่' : 'ปิด'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Preview & Per-Item Auto Hide */}
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#14121C] border border-[#E6E3EF] dark:border-[#282438] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#6D4AFF] dark:text-[#B9A7FF]" />
                <h2 className="text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8]">
                  ตัวอย่างกระดิ่งแจ้งเตือนจริง ({activeLiveCount} รายการที่แสดง)
                </h2>
              </div>
              <p className="text-[11px] text-[#777584] dark:text-[#A19DB2] mt-0.5">
                สามารถกดซ่อนหรือเปิดแสดงเฉพาะรายการอัตโนมัติที่ไม่ต้องการให้โชว์ในกระดิ่งได้ทันที
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-[#E6E3EF] dark:border-[#2C2640] p-0.5 bg-[#FAF9FC] dark:bg-[#0F0E15]">
              <button
                type="button"
                onClick={() => setPreviewLang('th')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  previewLang === 'th'
                    ? 'bg-[#6D4AFF] text-white'
                    : 'text-[#665F80] dark:text-[#A19DB2]'
                }`}
              >
                TH
              </button>
              <button
                type="button"
                onClick={() => setPreviewLang('en')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  previewLang === 'en'
                    ? 'bg-[#6D4AFF] text-white'
                    : 'text-[#665F80] dark:text-[#A19DB2]'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2DCFF] dark:border-[#322B4A] bg-[#FAF9FC] dark:bg-[#0F0E15] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#EFEBF7] dark:border-[#282438] bg-white dark:bg-[#191529] flex items-center justify-between">
              <span className="text-xs font-bold text-[#22212A] dark:text-[#F4F3F8]">
                {previewLang === 'en'
                  ? draft.headerTitleEn || 'Updates & Reminders'
                  : draft.headerTitle || 'แจ้งเตือนและอัปเดตล่าสุด'}
              </span>
              <span className="text-[10px] font-semibold text-[#6D4AFF] dark:text-[#B9A7FF]">
                {draft.enabled ? 'กระดิ่งเปิดใช้งาน' : 'ปิดกระดิ่งอยู่'}
              </span>
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-[#EFEBF7] dark:divide-[#262138]">
              {previewFeed.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#777584] dark:text-[#A19DB2]">
                  ยังไม่มีรายการแจ้งเตือนที่จะแสดงผล
                </div>
              ) : (
                previewFeed.map((item) => {
                  const isAuto = item.kind !== 'custom';
                  return (
                    <div
                      key={item.id}
                      className={`px-4 py-3 flex items-start justify-between gap-3 ${
                        item.isExcluded ? 'opacity-45 bg-neutral-100/60 dark:bg-neutral-900/40' : ''
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-semibold text-[#6D4AFF] dark:text-[#B9A7FF]">
                            {item.badge}
                          </span>
                          {item.isPinned && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 font-semibold">
                              ปักหมุด
                            </span>
                          )}
                          {item.meta && (
                            <span className="text-[10px] text-[#8E89A3] tabular-nums truncate">
                              {item.meta}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8] line-clamp-2 mt-0.5">
                          {item.title}
                        </p>
                      </div>

                      {isAuto ? (
                        <button
                          type="button"
                          onClick={() => toggleExcludedAutoId(item.id)}
                          className={`h-7 px-2.5 rounded-lg text-[10px] font-semibold shrink-0 cursor-pointer border ${
                            item.isExcluded
                              ? 'border-[#6D4AFF] bg-[#EFEAFF] dark:bg-[#241D3D] text-[#4930A8] dark:text-[#D5C9FF]'
                              : 'border-[#E6E3EF] dark:border-[#2C2640] bg-white dark:bg-[#171422] text-[#777584] hover:text-red-600'
                          }`}
                        >
                          {item.isExcluded ? 'แสดงอีกครั้ง' : 'ซ่อนจากกระดิ่ง'}
                        </button>
                      ) : (
                        <span className="text-[10px] font-medium text-[#8E88A6] shrink-0 pt-0.5">
                          กำหนดเอง
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {draft.excludedAutoIds.length > 0 && (
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#777584] dark:text-[#A19DB2]">
              <span>ซ่อนรายการอัตโนมัติไว้ {draft.excludedAutoIds.length} รายการ</span>
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, excludedAutoIds: [] }))}
                className="font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline cursor-pointer"
              >
                คืนค่าแสดงทั้งหมด
              </button>
            </div>
          )}
        </div>
      </div>

      <AdminSaveBar
        isDirty={isDirty}
        isSaving={isSaving}
        lastSavedAt={lastSavedAt}
        onSave={handleSave}
        onDiscard={discard}
        summaryText="บันทึกการตั้งค่ากระดิ่งแจ้งเตือน รายการประกาศ และวันที่อัปเดตล่าสุดลงเว็บไซต์"
      />
    </div>
  );
}
