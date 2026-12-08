import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  BellRing,
  Calendar as CalendarIcon,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  List,
  MapPin,
  Maximize2,
  Smartphone,
  Sparkles,
  Ticket,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getLanguageOption, useLanguage } from '../context/LanguageContext';
import { normalizeScheduleMode, ScheduleEvent } from '../types/cms';
import { resolveAppAssetUrl, resolveOptimizedImageUrl } from '../utils/assetUrl';
import {
  buildGoogleCalendarUrl,
  downloadScheduleIcs,
  readSavedScheduleReminderIds,
  REMINDER_LEAD_OPTIONS,
  ReminderLeadOption,
  writeSavedScheduleReminderIds,
} from '../utils/calendarReminder';
import { DiceMark } from './DiceMark';
import { EventPosterCard } from './EventPosterCard';
import { ModalPortal } from './ModalPortal';
import { PageCustomBlocks, usePageContent } from './PageCustomBlocks';

interface ScheduleSectionProps {
  events: ScheduleEvent[];
  selectedEvent: ScheduleEvent | null;
  onSelectEvent: (event: ScheduleEvent | null) => void;
  isFullPage?: boolean;
  onOpenFullPage?: () => void;
}

type ScheduleUnitKey = 'DICE' | 'DICERED' | 'DICEBLUE';

function resolveScheduleUnit(ev: ScheduleEvent): ScheduleUnitKey {
  const tokens = (ev.artistTokens || []).map((t) => t.toUpperCase());
  const rel = (ev.relatedArtist || '').toUpperCase();
  const title = (ev.title || '').toUpperCase();
  if (tokens.includes('DICERED') || rel.includes('DICERED') || title.includes('DICERED')) {
    return 'DICERED';
  }
  if (tokens.includes('DICEBLUE') || rel.includes('DICEBLUE') || title.includes('DICEBLUE')) {
    return 'DICEBLUE';
  }
  return 'DICE';
}

const UNIT_STYLE: Record<
  ScheduleUnitKey,
  {
    label: string;
    dotClass: string;
    tileClass: string;
    selectedTileClass: string;
    badgeClass: string;
    textClass: string;
    miniBoxClass: string;
  }
> = {
  DICERED: {
    label: 'DICERED',
    dotClass: 'bg-rose-500',
    tileClass:
      'bg-rose-500/12 dark:bg-rose-500/18 border-rose-400/50 dark:border-rose-500/45 text-rose-900 dark:text-rose-100 hover:border-rose-500',
    selectedTileClass:
      'bg-rose-500/90 border-rose-500 text-white shadow-[0_8px_18px_-6px_rgba(244,63,94,0.6)]',
    badgeClass:
      'bg-rose-500/14 border border-rose-400/45 text-rose-700 dark:text-rose-300',
    textClass: 'text-rose-600 dark:text-rose-400',
    miniBoxClass:
      'bg-rose-500/14 border border-rose-400/40 text-rose-700 dark:text-rose-300',
  },
  DICEBLUE: {
    label: 'DICEBLUE',
    dotClass: 'bg-sky-500',
    tileClass:
      'bg-sky-500/12 dark:bg-sky-500/18 border-sky-400/50 dark:border-sky-500/45 text-sky-950 dark:text-sky-100 hover:border-sky-500',
    selectedTileClass:
      'bg-sky-500/90 border-sky-500 text-white shadow-[0_8px_18px_-6px_rgba(14,165,233,0.6)]',
    badgeClass:
      'bg-sky-500/14 border border-sky-400/45 text-sky-700 dark:text-sky-300',
    textClass: 'text-sky-600 dark:text-sky-400',
    miniBoxClass:
      'bg-sky-500/14 border border-sky-400/40 text-sky-700 dark:text-sky-300',
  },
  DICE: {
    label: 'DICE',
    dotClass: 'bg-[#6D4AFF]',
    tileClass:
      'bg-[#6D4AFF]/12 dark:bg-[#6D4AFF]/20 border-[#6D4AFF]/45 dark:border-[#8B70FF]/45 text-[#3B268F] dark:text-[#EFEAFF] hover:border-[#6D4AFF]',
    selectedTileClass:
      'bg-[#6D4AFF]/90 border-[#6D4AFF] text-white shadow-[0_8px_18px_-6px_rgba(109,74,255,0.65)]',
    badgeClass:
      'bg-[#6D4AFF]/14 border border-[#6D4AFF]/40 text-[#4930A8] dark:text-[#D5C9FF]',
    textClass: 'text-[#6D4AFF] dark:text-[#C5B6FF]',
    miniBoxClass:
      'bg-[#6D4AFF]/14 border border-[#6D4AFF]/35 text-[#4930A8] dark:text-[#D5C9FF]',
  },
};

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const ARTIST_FILTERS = [
  'ALL',
  'ALL MEMBERS',
  'DICERED',
  'DICEBLUE',
  'MIN',
  'ALEX',
  'JAY',
  'APO',
  'JISANG',
  'OBO',
  'CHEESE',
  'MADDOC',
  'OTTO',
  'FRAME',
];

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const EN_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS_TH = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const SHORT_MONTHS_EN = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

const MIN_SCHEDULE_YEAR = 2026;
const MIN_SCHEDULE_MONTH_INDEX = 10; // November 2026 (พฤศจิกายน 2569)

function clampScheduleMonth(year: number, monthIndex: number) {
  const minTotal = MIN_SCHEDULE_YEAR * 12 + MIN_SCHEDULE_MONTH_INDEX;
  const targetTotal = Math.max(minTotal, year * 12 + monthIndex);
  return {
    year: Math.floor(targetTotal / 12),
    monthIndex: targetTotal % 12,
  };
}

function parseYmToYearMonth(ym: string): { year: number; monthIndex: number } | null {
  if (!/^\d{4}-\d{2}$/.test(ym)) return null;
  const [yStr, mStr] = ym.split('-');
  const y = Number(yStr);
  const m = Number(mStr) - 1;
  if (Number.isNaN(y) || Number.isNaN(m)) return null;
  return clampScheduleMonth(y, m);
}

function getMonthMetaByYearMonth(rawYear: number, rawMonthIndex: number, isEn: boolean) {
  const { year, monthIndex } = clampScheduleMonth(rawYear, rawMonthIndex);
  const target = new Date(year, monthIndex, 1);
  const ymKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const startWeekday = target.getDay(); // 0 (SUN) - 6 (SAT)
  const thaiYear = year + 543;
  const label = isEn
    ? `${EN_MONTHS[monthIndex]} ${year}`
    : `${THAI_MONTHS[monthIndex]} ${thaiYear}`;
  const shortLabel = isEn
    ? `${SHORT_MONTHS_EN[monthIndex]} ${year}`
    : `${SHORT_MONTHS_TH[monthIndex]} ${thaiYear}`;

  return {
    year,
    thaiYear,
    monthIndex,
    ymKey,
    daysInMonth,
    startWeekday,
    label,
    shortLabel,
  };
}

function resolveEventYearMonth(ev: ScheduleEvent, fallbackYm: string): string {
  if (typeof ev.date === 'string' && /^\d{4}-\d{2}/.test(ev.date)) {
    return ev.date.slice(0, 7);
  }
  return fallbackYm;
}

function getTodayInfo(locale: string) {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const isoDate = `${yyyy}-${mm}-${dd}`;
  const ymKey = `${yyyy}-${mm}`;
  const label = now.toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return {
    now,
    isoDate,
    ymKey,
    dayOfMonth: now.getDate(),
    label,
  };
}

export function ScheduleSection({
  events,
  selectedEvent,
  onSelectEvent,
  isFullPage = false,
  onOpenFullPage,
}: ScheduleSectionProps) {
  const { lang, isEn } = useLanguage();
  const locale = getLanguageOption(lang).locale;
  const today = useMemo(() => getTodayInfo(locale), [locale]);
  const pageContent = usePageContent('schedule', {
    eyebrow: '#DICESCHEDULE',
    heading: isEn ? "DICE Schedule — P'PRIZE Calendar" : 'ตารางงานของน้องไดซ์',
    subtitle: isFullPage
      ? isEn
        ? 'Hey P’PRIZE! Check all DICE events, shows, and locations right here in one calendar.'
        : 'สวัสดีพี่ไพรซ์ค้าบ น้องเว็บไพรซ์รวบรวมตารางงาน เวลา และสถานที่ของน้องไดซ์มาให้เช็กครบในปฏิทินเดียวเลยค้าบ'
      : isEn
        ? 'Hey P’PRIZE! Here is today’s official DICE schedule. Open the full calendar to check the whole month.'
        : 'สวัสดีพี่ไพรซ์ค้าบ น้องเว็บไพรซ์สรุปตารางงานประจำวันนี้ของน้องไดซ์มาให้แล้ว กดดูปฏิทินเต็มได้เลยนะค้าบ',
  });

  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [artistFilter, setArtistFilter] = useState<string>('ALL');
  const [activeYearMonth, setActiveYearMonth] = useState<{ year: number; monthIndex: number }>(() =>
    clampScheduleMonth(today.now.getFullYear(), today.now.getMonth())
  );
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'Online' | 'Onsite'>('ALL');
  const [overviewPosterUrl, setOverviewPosterUrl] = useState<string | null>(null);

  const activeMonth = useMemo(
    () => getMonthMetaByYearMonth(activeYearMonth.year, activeYearMonth.monthIndex, isEn),
    [activeYearMonth.year, activeYearMonth.monthIndex, isEn]
  );

  const selectableMonths = useMemo(() => {
    const startTotal = MIN_SCHEDULE_YEAR * 12 + MIN_SCHEDULE_MONTH_INDEX;
    const maxEventTotal = events.reduce((acc, ev) => {
      const parsed = ev.date ? parseYmToYearMonth(ev.date.slice(0, 7)) : null;
      if (!parsed) return acc;
      return Math.max(acc, parsed.year * 12 + parsed.monthIndex);
    }, startTotal);
    const activeTotal = activeMonth.year * 12 + activeMonth.monthIndex;
    const defaultMaxTotal = Math.max(today.now.getFullYear() + 2, 2028) * 12 + 11;
    const endTotal = Math.max(defaultMaxTotal, maxEventTotal, activeTotal + 2);
    const list = [];
    for (let total = startTotal; total <= endTotal; total += 1) {
      list.push(getMonthMetaByYearMonth(Math.floor(total / 12), total % 12, isEn));
    }
    return list;
  }, [events, activeMonth.year, activeMonth.monthIndex, today.now, isEn]);

  const isAtMinMonth =
    activeMonth.year === MIN_SCHEDULE_YEAR && activeMonth.monthIndex === MIN_SCHEDULE_MONTH_INDEX;
  const baseYm = today.ymKey >= '2026-11' ? today.ymKey : '2026-11';

  // Events occurring strictly TODAY (Homepage)
  const todayEvents = useMemo(() => {
    return events.filter((ev) => {
      if (ev.date === today.isoDate) return true;
      return resolveEventYearMonth(ev, baseYm) === today.ymKey && ev.dayOfMonth === today.dayOfMonth;
    });
  }, [events, today, baseYm]);

  // Personal Fan Phone Calendar Reminders (stored privately in user's browser/device)
  const [savedReminders, setSavedReminders] = useState<Record<string, ReminderLeadOption>>(() =>
    readSavedScheduleReminderIds()
  );
  const [reminderLeadMinutes, setReminderLeadMinutes] = useState<ReminderLeadOption>(60);
  const [onlyMyAppointments, setOnlyMyAppointments] = useState(false);
  const [reminderToast, setReminderToast] = useState<string | null>(null);

  const savedReminderCount = useMemo(
    () => events.filter((ev) => Boolean(savedReminders[ev.id])).length,
    [events, savedReminders]
  );

  // Filter by artist + Online/Onsite mode + Personal Reminders for /schedule
  const filteredByMemberAndType = useMemo(() => {
    return events.filter((ev) => {
      const matchArtist = artistFilter === 'ALL' || ev.artistTokens.includes(artistFilter);
      const mode = normalizeScheduleMode(ev.eventType);
      const matchType = typeFilter === 'ALL' || mode === typeFilter;
      const matchReminder = !onlyMyAppointments || Boolean(savedReminders[ev.id]);
      return matchArtist && matchType && matchReminder;
    });
  }, [events, artistFilter, typeFilter, onlyMyAppointments, savedReminders]);

  // Events in active month (Nov 2026 onward)
  const monthEvents = useMemo(() => {
    return filteredByMemberAndType
      .filter((ev) => resolveEventYearMonth(ev, baseYm) === activeMonth.ymKey)
      .sort((a, b) => a.dayOfMonth - b.dayOfMonth);
  }, [filteredByMemberAndType, activeMonth.ymKey, baseYm]);

  // Selected Day inside Full Page Calendar — strictly anchored to Today initially
  const [selectedDay, setSelectedDay] = useState<number>(() => today.dayOfMonth);
  const [focusedDetailEvent, setFocusedDetailEvent] = useState<ScheduleEvent | null>(() => {
    const tMatches = events.filter(
      (ev) => ev.date === today.isoDate || (resolveEventYearMonth(ev, baseYm) === today.ymKey && ev.dayOfMonth === today.dayOfMonth)
    );
    return tMatches[0] ?? null;
  });

  const reminderTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (reminderTimerRef.current !== null) {
        window.clearTimeout(reminderTimerRef.current);
      }
    };
  }, []);

  const showReminderBanner = (msg: string) => {
    setReminderToast(msg);
    if (reminderTimerRef.current !== null) {
      window.clearTimeout(reminderTimerRef.current);
    }
    reminderTimerRef.current = window.setTimeout(() => {
      reminderTimerRef.current = null;
      setReminderToast((prev) => (prev === msg ? null : prev));
    }, 5500);
  };

  const persistReminderForEvent = (eventId: string, minutes: ReminderLeadOption) => {
    setSavedReminders((prev) => {
      const next = { ...prev, [eventId]: minutes };
      writeSavedScheduleReminderIds(next);
      return next;
    });
  };

  const handleTogglePersonalReminder = (ev: ScheduleEvent) => {
    const isCurrentlySaved = Boolean(savedReminders[ev.id]);
    setSavedReminders((prev) => {
      const next = { ...prev };
      if (isCurrentlySaved) {
        delete next[ev.id];
      } else {
        next[ev.id] = reminderLeadMinutes;
      }
      writeSavedScheduleReminderIds(next);
      return next;
    });
    showReminderBanner(
      isCurrentlySaved
        ? isEn
          ? `Removed "${ev.title}" from your personal appointment pins.`
          : `นำนัด "${ev.title}" ออกจากรายการนัดส่วนตัวของคุณแล้ว`
        : isEn
          ? `Pinned "${ev.title}" to your personal appointments on this device.`
          : `ปักหมุดนัด "${ev.title}" ไว้ในรายการเตือนความจำส่วนตัวของคุณแล้ว (บันทึกเฉพาะเครื่องของคุณ)`
    );
  };

  const handleDownloadPhoneCalendar = (ev: ScheduleEvent) => {
    downloadScheduleIcs(ev, reminderLeadMinutes, isEn);
    persistReminderForEvent(ev.id, reminderLeadMinutes);
    showReminderBanner(
      isEn
        ? `Calendar reminder (.ics) downloaded for "${ev.title}". Open the file on your phone to add the alert.`
        : `ดาวน์โหลดไฟล์ปฏิทิน (.ics) สำหรับ "${ev.title}" แล้ว เปิดไฟล์บนมือถือเพื่อเพิ่มแจ้งเตือนลงแอปปฏิทินได้เลย`
    );
  };

  const handleGoogleCalendarClick = (ev: ScheduleEvent) => {
    persistReminderForEvent(ev.id, reminderLeadMinutes);
    showReminderBanner(
      isEn
        ? `Pinned "${ev.title}" and opened Google Calendar in a new tab.`
        : `เปิดหน้าตั้งเตือนลง Google Calendar และปักหมุดนัด "${ev.title}" ไว้บนเครื่องของคุณแล้ว`
    );
  };

  const renderCalendarReminderCard = (ev: ScheduleEvent) => {
    const isPinned = Boolean(savedReminders[ev.id]);
    const gcalUrl = buildGoogleCalendarUrl(ev, isEn);

    return (
      <div className="rounded-2xl bg-gradient-to-br from-[#F4F0FF]/95 via-[#FAF8FF]/95 to-[#EEF6FF]/90 dark:from-[#211A3D]/90 dark:via-[#19152B]/90 dark:to-[#152038]/85 border border-[#DFD6FF] dark:border-[#392E63] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4930A8] dark:text-[#D5C9FF]">
              <Smartphone className="w-3.5 h-3.5 text-[#6D4AFF]" />
              <span>
                {isEn
                  ? 'Add Reminder to Your Phone Calendar'
                  : 'ตั้งปฏิทินเตือนความจำในโทรศัพท์'}
              </span>
            </p>
            <p className="text-[11px] text-[#6B677B] dark:text-[#A19DB2] leading-relaxed">
              {isEn
                ? 'Save this DICE date directly to Apple Calendar or Google Calendar on your device so you never miss your appointment.'
                : 'บันทึกวันนัดงานนี้ลงแอปปฏิทินบนมือถือของคุณ (iPhone / Android / Google Calendar) เพื่อแจ้งเตือนส่วนตัวเฉพาะเครื่องของคุณ'}
            </p>
          </div>
          {isPinned && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
              <BellRing className="w-3 h-3" />
              <span>{isEn ? 'Pinned' : 'นัดไว้แล้ว'}</span>
            </span>
          )}
        </div>

        {/* Reminder Lead Time Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-[#777584] dark:text-[#A19DB2] mr-0.5">
            {isEn ? 'Alert:' : 'แจ้งเตือน:'}
          </span>
          {REMINDER_LEAD_OPTIONS.map((opt) => {
            const active = reminderLeadMinutes === opt.minutes;
            return (
              <button
                key={opt.minutes}
                type="button"
                onClick={() => setReminderLeadMinutes(opt.minutes)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#6D4AFF]/90 border-[#6D4AFF] text-white shadow-xs'
                    : 'bg-white/75 dark:bg-[#161224]/75 border-[#DFD6FF]/80 dark:border-[#392E63] text-[#4930A8] dark:text-[#D5C9FF] hover:border-[#6D4AFF]'
                }`}
              >
                {isEn ? opt.labelEn : opt.labelTh}
              </button>
            );
          })}
        </div>

        {/* Phone Calendar Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleDownloadPhoneCalendar(ev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6D4AFF]/90 hover:bg-[#5B35F0] text-white text-xs font-semibold shadow-[0_10px_22px_-10px_rgba(109,74,255,0.65)] transition-colors cursor-pointer"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>
              {isEn ? 'Apple / Phone Calendar (.ics)' : 'เพิ่มลงปฏิทินมือถือ (iPhone / .ics)'}
            </span>
          </button>

          <a
            href={gcalUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => handleGoogleCalendarClick(ev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/85 dark:bg-[#221A3C]/85 border border-[#DFD6FF] dark:border-[#3E326B] hover:border-[#6D4AFF] text-[#4930A8] dark:text-[#EFEAFF] text-xs font-semibold transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#6D4AFF]" />
            <span>Google Calendar</span>
          </a>

          <button
            type="button"
            onClick={() => handleTogglePersonalReminder(ev)}
            aria-pressed={isPinned}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
              isPinned
                ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-700 dark:text-emerald-300'
                : 'bg-[#EFEAFF]/75 dark:bg-[#231C3E]/75 border-[#DFD6FF]/85 dark:border-[#392E63] text-[#4930A8] dark:text-[#D5C9FF] hover:bg-[#E4DBFF]'
            }`}
          >
            {isPinned ? <Check className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
            <span>
              {isPinned
                ? isEn
                  ? 'Saved to My Plan'
                  : 'ปักหมุดนัดแล้ว'
                : isEn
                  ? 'Pin Appointment'
                  : 'ปักหมุดนัดของฉัน'}
            </span>
          </button>
        </div>
      </div>
    );
  };

  // Sync when selectedEvent arrives from Search or Spotlight navigation
  useEffect(() => {
    if (!isFullPage || !selectedEvent) return;
    const evYm = resolveEventYearMonth(selectedEvent, baseYm);
    const parsed = parseYmToYearMonth(evYm);
    if (parsed) {
      setActiveYearMonth((prev) =>
        prev.year === parsed.year && prev.monthIndex === parsed.monthIndex ? prev : parsed
      );
    }
    setSelectedDay((prev) =>
      prev === selectedEvent.dayOfMonth ? prev : selectedEvent.dayOfMonth
    );
    setFocusedDetailEvent((prev) =>
      prev?.id === selectedEvent.id ? prev : selectedEvent
    );
  }, [isFullPage, selectedEvent, baseYm]);

  // Keep focusedDetailEvent aligned strictly with selectedDay without auto-jumping away from Today
  useEffect(() => {
    if (!isFullPage) return;
    const onDay = monthEvents.filter((ev) => ev.dayOfMonth === selectedDay);
    if (onDay.length > 0) {
      if (!focusedDetailEvent || !onDay.some((e) => e.id === focusedDetailEvent.id)) {
        setFocusedDetailEvent(onDay[0]);
      }
    } else if (focusedDetailEvent) {
      setFocusedDetailEvent(null);
    }
  }, [isFullPage, monthEvents, selectedDay, focusedDetailEvent]);

  const calendarDays = useMemo(() => {
    const days: { day: number; events: ScheduleEvent[] }[] = [];
    for (let d = 1; d <= activeMonth.daysInMonth; d += 1) {
      days.push({
        day: d,
        events: monthEvents.filter((ev) => ev.dayOfMonth === d),
      });
    }
    return days;
  }, [activeMonth.daysInMonth, monthEvents]);

  const trailingBlankCount = useMemo(() => {
    const totalUsed = activeMonth.startWeekday + activeMonth.daysInMonth;
    const rem = totalUsed % 7;
    return rem === 0 ? 0 : 7 - rem;
  }, [activeMonth.startWeekday, activeMonth.daysInMonth]);

  const selectedDayEvents = useMemo(
    () => monthEvents.filter((ev) => ev.dayOfMonth === selectedDay),
    [monthEvents, selectedDay]
  );

  const activeRightEvent =
    selectedDayEvents.find((ev) => ev.id === focusedDetailEvent?.id) ??
    selectedDayEvents[0] ??
    null;

  const handleSelectCalendarDay = (day: number, dayEvents: ScheduleEvent[]) => {
    setSelectedDay(day);
    if (dayEvents.length > 0) {
      setFocusedDetailEvent(dayEvents[0]);
    } else {
      setFocusedDetailEvent(null);
    }
  };

  const handleMonthSwitch = (nextYear: number, nextMonthIndex: number) => {
    const clamped = clampScheduleMonth(nextYear, nextMonthIndex);
    setActiveYearMonth(clamped);
    const nextYm = `${clamped.year}-${String(clamped.monthIndex + 1).padStart(2, '0')}`;
    const nextMonthEvs = filteredByMemberAndType
      .filter((ev) => resolveEventYearMonth(ev, baseYm) === nextYm)
      .sort((a, b) => a.dayOfMonth - b.dayOfMonth);
    if (today.ymKey === nextYm) {
      const todayMatch = nextMonthEvs.filter((ev) => ev.dayOfMonth === today.dayOfMonth);
      setSelectedDay(today.dayOfMonth);
      setFocusedDetailEvent(todayMatch[0] ?? null);
      return;
    }
    if (nextMonthEvs.length > 0) {
      setSelectedDay(nextMonthEvs[0].dayOfMonth);
      setFocusedDetailEvent(nextMonthEvs[0]);
    } else {
      setSelectedDay(1);
      setFocusedDetailEvent(null);
    }
  };

  return (
    <section
      id="schedule"
      className={`relative ${
        isFullPage
          ? 'pt-20 sm:pt-28 pb-12 sm:pb-16'
          : 'pfd-cv-section py-8 sm:py-11 border-t border-[#E6E3EF] dark:border-[#282438]'
      } bg-[#F7F7FA]/95 dark:bg-[#110F19]/95`}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.3 }}
        className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-5"
      >
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-2 font-semibold tracking-wider text-rose-600 dark:text-rose-400">
                <DiceMark className="w-4 h-4" pips={3} colorful />
                <span>
                  {isFullPage
                    ? `#DICESCHEDULE · ${activeMonth.label.toUpperCase()}`
                    : isEn
                      ? '#DICESCHEDULE · TODAY'
                      : '#DICESCHEDULE · ตารางงานวันนี้'}
                </span>
              </span>
              <span aria-hidden="true" className="text-[#777584] dark:text-[#A19DB2]">
                ·
              </span>
              <span className="font-semibold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
                {isEn ? `Today: ${today.label}` : `วันปัจจุบัน: ${today.label}`}
              </span>
            </div>
            {isFullPage ? (
              <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
                {pageContent.heading}
              </h1>
            ) : (
              <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
                {pageContent.heading}
              </h2>
            )}
            {pageContent.subtitle &&
              !pageContent.subtitle.includes('เลือกเดือนและคลิกวันที่') && (
                <p className="text-xs sm:text-sm text-[#777584] dark:text-[#A19DB2] leading-relaxed">
                  {pageContent.subtitle}
                </p>
              )}
          </div>

          {isFullPage ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setOnlyMyAppointments((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  onlyMyAppointments
                    ? 'bg-emerald-600/95 border-emerald-500 text-white shadow-[0_10px_24px_-10px_rgba(16,185,129,0.55)]'
                    : 'bg-[#EFEAFF] dark:bg-[#231C3E] border-[#DFD6FF]/85 dark:border-[#392E63] text-[#4930A8] dark:text-[#D5C9FF] hover:bg-[#E4DBFF]'
                }`}
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>
                  {isEn
                    ? `My Appointments (${savedReminderCount})`
                    : `นัดของฉัน (${savedReminderCount})`}
                </span>
              </button>

              {/* Online / Onsite Filter */}
              <div className="flex items-center gap-1 p-1 rounded-full bg-[#EFEAFF] dark:bg-[#1E1833] border border-[#DFD6FF]/80 dark:border-[#342A5B]">
                {(['ALL', 'Online', 'Onsite'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTypeFilter(mode)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      typeFilter === mode
                        ? 'bg-[#6D4AFF]/95 text-white shadow-xs'
                        : 'text-[#4930A8] dark:text-[#D5C9FF] hover:bg-white/60 dark:hover:bg-[#2A2245]'
                    }`}
                  >
                    {mode === 'ALL' ? (isEn ? 'All Types' : 'ทั้งหมด') : mode}
                  </button>
                ))}
              </div>

              {/* Calendar / List Mode */}
              <div className="flex items-center gap-1 p-1 rounded-full bg-[#EFEAFF] dark:bg-[#1E1833] border border-[#DFD6FF]/80 dark:border-[#342A5B]">
                <button
                  type="button"
                  onClick={() => setViewMode('calendar')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === 'calendar'
                      ? 'bg-[#6D4AFF]/95 text-white shadow-xs'
                      : 'text-[#4930A8] dark:text-[#D5C9FF] hover:bg-white/60 dark:hover:bg-[#2A2245]'
                  }`}
                >
                  <CalendarIcon className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Calendar' : 'ปฏิทิน'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === 'list'
                      ? 'bg-[#6D4AFF]/95 text-white shadow-xs'
                      : 'text-[#4930A8] dark:text-[#D5C9FF] hover:bg-white/60 dark:hover:bg-[#2A2245]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>{isEn ? 'List' : 'รายการ'}</span>
                </button>
              </div>
            </div>
          ) : (
            onOpenFullPage && (
              <button
                type="button"
                onClick={onOpenFullPage}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6D4AFF] hover:bg-[#5B35F0] text-white text-xs sm:text-sm font-semibold shadow-[0_12px_28px_-10px_rgba(109,74,255,0.55)] transition-colors cursor-pointer self-start lg:self-end whitespace-nowrap"
              >
                <CalendarIcon className="w-4 h-4" />
                <span>
                  {isEn ? `Open Full Calendar (${events.length} Events)` : `ดูปฏิทินตารางงานเต็ม (${events.length} งาน)`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {/* HOMEPAGE VIEW — COMPACT TODAY ONLY */}
        {!isFullPage ? (
          <div className="rounded-3xl bg-white/95 dark:bg-[#15131E]/95 border border-white/80 dark:border-[#2C2642]/80 shadow-[0_16px_40px_-20px_rgba(73,48,168,0.16)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#E6E3EF]/75 dark:border-[#282438]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#6D4AFF]/90 text-white flex flex-col items-center justify-center shrink-0 shadow-xs">
                  <span className="text-[8px] font-bold uppercase tracking-wider leading-none">
                    TODAY
                  </span>
                  <span className="text-sm font-bold tabular-nums leading-tight">
                    {String(today.dayOfMonth).padStart(2, '0')}
                  </span>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[#6D4AFF] dark:text-[#B9A7FF]">
                    {today.label}
                  </p>
                  <h3 className="text-sm sm:text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
                    {isEn ? "Today's DICE Schedule" : 'ตารางงานวันนี้ (Today)'}
                  </h3>
                </div>
              </div>

              <span className="text-xs font-medium text-[#777584] dark:text-[#A19DB2] tabular-nums">
                {todayEvents.length > 0
                  ? isEn
                    ? `${todayEvents.length} scheduled today`
                    : `มี ${todayEvents.length} งานในวันนี้`
                  : isEn
                    ? '0 events today'
                    : 'ไม่มีตารางงานวันนี้'}
              </span>
            </div>

            {todayEvents.length === 0 ? (
              <div className="py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8]">
                    {isEn ? 'No events scheduled for today' : 'วันนี้ยังไม่มีตารางงาน'}
                  </p>
                  <p className="text-xs text-[#777584] dark:text-[#A19DB2]">
                    {isEn
                      ? 'Open the full monthly calendar to check upcoming schedules for this month and next month.'
                      : 'กดเข้าไปที่หน้าปฏิทินเต็มเพื่อดูตารางงานทั้งหมดของเดือนนี้และเดือนล่วงหน้า 1 เดือน'}
                  </p>
                </div>
                {onOpenFullPage && (
                  <button
                    type="button"
                    onClick={onOpenFullPage}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#EFEAFF]/80 dark:bg-[#261E42]/80 border border-[#DFD6FF]/85 dark:border-[#392E63] hover:bg-[#6D4AFF] text-[#4930A8] dark:text-[#D5C9FF] hover:text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 self-start sm:self-center whitespace-nowrap"
                  >
                    <span>{isEn ? 'Browse Full Calendar' : 'เปิดปฏิทินตารางงานทั้งหมด'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {todayEvents.map((ev) => {
                  const mode = normalizeScheduleMode(ev.eventType);
                  const unitStyle = UNIT_STYLE[resolveScheduleUnit(ev)];
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => onSelectEvent(ev)}
                      className="group text-left p-4 rounded-3xl border border-[#DFD6FF]/75 dark:border-[#342A5B] bg-[#F8F5FF]/75 dark:bg-[#1B172C]/75 hover:border-[#6D4AFF] transition-colors flex items-center gap-4 cursor-pointer"
                    >
                      <div
                        className={`w-13 h-13 rounded-2xl flex flex-col items-center justify-center shrink-0 ${unitStyle.selectedTileClass}`}
                      >
                        <span className="text-[10px] font-semibold text-white/90">TODAY</span>
                        <span className="text-lg font-bold tabular-nums leading-tight">
                          {ev.dayNumber}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className={`text-[11px] font-semibold tabular-nums truncate ${unitStyle.textClass}`}>
                          {ev.timeDisplay} · {mode} · {resolveScheduleUnit(ev)}
                        </p>
                        <h4 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8] group-hover:text-[#6D4AFF] dark:group-hover:text-[#D5C9FF] truncate">
                          {ev.title}
                        </h4>
                        <p className="text-xs text-[#777584] dark:text-[#A19DB2] truncate">
                          {ev.location !== '-' ? `${ev.location} · ` : ''}
                          {ev.relatedArtist}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* FULL CALENDAR PAGE (/schedule) — SPLIT LAYOUT: COMPACT FROSTED CALENDAR LEFT + DETAILS RIGHT */
          <>
            <AnimatePresence>
              {reminderToast && (
                <motion.div
                  key="schedule-reminder-toast"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="rounded-2xl border border-emerald-300/80 dark:border-emerald-800 bg-emerald-50/92 dark:bg-emerald-950/65 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-3"
                >
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{reminderToast}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setReminderToast(null)}
                    className="cursor-pointer hover:opacity-75"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Artist Filter Row */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {ARTIST_FILTERS.map((token) => (
                <button
                  key={token}
                  type="button"
                  onClick={() => setArtistFilter(token)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    artistFilter === token
                      ? 'bg-[#6D4AFF]/90 border-[#6D4AFF] text-white shadow-xs'
                      : 'bg-[#EFEAFF]/75 dark:bg-[#231C3E]/75 border-[#DFD6FF]/80 dark:border-[#392E63] text-[#4930A8] dark:text-[#D5C9FF] hover:bg-[#E4DBFF]'
                  }`}
                >
                  {token === 'ALL'
                    ? isEn
                      ? `All Members (${monthEvents.length})`
                      : `สมาชิกทั้งหมด (${monthEvents.length} งาน)`
                    : token}
                </button>
              ))}
            </div>

            {viewMode === 'calendar' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* LEFT COLUMN: FROSTED TRANSLUCENT CALENDAR WITH ROUNDED-SQUARE DATE TILES & UNIT COLORS */}
                <div className="lg:col-span-5 space-y-3.5">
                  <div className="rounded-3xl bg-white/95 dark:bg-[#15131E]/95 border border-white/80 dark:border-[#2C2642]/80 overflow-hidden shadow-[0_18px_46px_-20px_rgba(109,74,255,0.2)]">
                    {/* Compact Month Header */}
                    <div className="px-4 py-3 border-b border-[#E6E3EF]/75 dark:border-[#282438] flex flex-wrap items-center justify-between gap-2 bg-[#F8F5FF]/55 dark:bg-[#1B172C]/55">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={resolveOptimizedImageUrl('/assets/aistudio/DICEPURPLE_1fa45834.png', 160)}
                          alt="DICE"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            const el = e.currentTarget;
                            const direct = resolveAppAssetUrl('/assets/aistudio/DICEPURPLE_1fa45834.png');
                            if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                              el.dataset.fb = '1';
                              el.src = direct;
                            }
                          }}
                          className="w-7 h-7 rounded-xl object-cover"
                        />
                        <div>
                          <h3 className="text-xs sm:text-sm font-bold text-[#22212A] dark:text-[#F4F3F8] leading-tight">
                            {activeMonth.label}
                          </h3>
                          <p className="text-[10px] text-[#777584] dark:text-[#A19DB2] tabular-nums">
                            {isEn ? `${monthEvents.length} events` : `${monthEvents.length} งาน`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMonthSwitch(activeMonth.year, activeMonth.monthIndex - 1)}
                          disabled={isAtMinMonth}
                          aria-label={isEn ? 'Previous month' : 'เดือนก่อนหน้า'}
                          className={`w-7 h-7 rounded-full border border-[#DFD6FF]/80 dark:border-[#392E63] bg-[#EFEAFF]/75 dark:bg-[#231C3E]/75 inline-flex items-center justify-center transition-colors ${
                            isAtMinMonth
                              ? 'opacity-35 cursor-not-allowed'
                              : 'hover:border-[#6D4AFF] text-[#4930A8] dark:text-[#EFEAFF] cursor-pointer'
                          }`}
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <select
                          aria-label={isEn ? 'Select month' : 'เลือกเดือน'}
                          value={activeMonth.ymKey}
                          onChange={(e) => {
                            const parsed = parseYmToYearMonth(e.target.value);
                            if (parsed) handleMonthSwitch(parsed.year, parsed.monthIndex);
                          }}
                          className="h-7 px-2.5 rounded-full bg-[#EFEAFF]/80 dark:bg-[#231C3E]/80 border border-[#DFD6FF]/80 dark:border-[#392E63] text-[11px] font-semibold text-[#4930A8] dark:text-[#EFEAFF] cursor-pointer"
                        >
                          {selectableMonths.map((m) => (
                            <option key={m.ymKey} value={m.ymKey}>
                              {m.shortLabel}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleMonthSwitch(activeMonth.year, activeMonth.monthIndex + 1)}
                          aria-label={isEn ? 'Next month' : 'เดือนถัดไป'}
                          className="w-7 h-7 rounded-full border border-[#DFD6FF]/80 dark:border-[#392E63] bg-[#EFEAFF]/75 dark:bg-[#231C3E]/75 inline-flex items-center justify-center transition-colors hover:border-[#6D4AFF] text-[#4930A8] dark:text-[#EFEAFF] cursor-pointer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Weekday Headers */}
                    <div className="grid grid-cols-7 border-b border-[#E6E3EF]/70 dark:border-[#282438] bg-[#F8F5FF]/60 dark:bg-[#181429]/60">
                      {WEEKDAYS.map((day) => (
                        <div
                          key={day}
                          className="py-1.5 text-center text-[10px] font-semibold text-[#777584] dark:text-[#A19DB2]"
                        >
                          {day}
                        </div>
                      ))}
                    </div>

                    {/* Rounded-Square 7-Column Date Grid with Unit Colors */}
                    <div className="grid grid-cols-7 p-2.5 gap-1.5">
                      {Array.from({ length: activeMonth.startWeekday }).map((_, i) => (
                        <div
                          key={`lead-${i}`}
                          className="aspect-square min-h-[44px] sm:min-h-[50px] rounded-2xl bg-[#FAF9FC]/60 dark:bg-[#12101B]/45"
                        />
                      ))}

                      {calendarDays.map(({ day, events: dayEvents }) => {
                        const isToday =
                          activeMonth.ymKey === today.ymKey && today.dayOfMonth === day;
                        const isSelected = selectedDay === day;
                        const hasEvents = dayEvents.length > 0;
                        const dayUnits = Array.from(
                          new Set(dayEvents.map((ev) => resolveScheduleUnit(ev)))
                        );
                        const primaryUnit: ScheduleUnitKey = dayUnits[0] || 'DICE';
                        const primaryStyle = UNIT_STYLE[primaryUnit];

                        const dayHasPinnedReminder = dayEvents.some((ev) => Boolean(savedReminders[ev.id]));

                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => handleSelectCalendarDay(day, dayEvents)}
                            className={`relative aspect-square min-h-[44px] sm:min-h-[50px] rounded-2xl p-1.5 flex flex-col items-center justify-between transition-[background-color,border-color,color,box-shadow] cursor-pointer border ${
                              isSelected
                                ? hasEvents
                                  ? primaryStyle.selectedTileClass
                                  : 'bg-[#6D4AFF]/90 border-[#6D4AFF] text-white shadow-[0_8px_18px_-6px_rgba(109,74,255,0.6)]'
                                : isToday
                                  ? 'bg-[#EFEAFF]/90 dark:bg-[#271F45]/90 border-[#6D4AFF] text-[#4930A8] dark:text-white ring-1 ring-[#6D4AFF]/45'
                                  : hasEvents
                                    ? primaryStyle.tileClass
                                    : 'bg-white/75 dark:bg-[#181524]/75 border-[#EFEBF7]/85 dark:border-[#262138] text-[#777584] dark:text-[#A19DB2] hover:border-[#6D4AFF]/45'
                            }`}
                          >
                            {dayHasPinnedReminder && (
                              <span
                                title={isEn ? 'You have a reminder set on this day' : 'คุณมีนัดงานศิลปินในวันนี้'}
                                className={`absolute top-1 right-1 w-2 h-2 rounded-full ${
                                  isSelected ? 'bg-emerald-300' : 'bg-emerald-500'
                                }`}
                              />
                            )}
                            <span className="text-[11px] font-bold tabular-nums leading-none">
                              {day}
                            </span>

                            <div className="flex items-center justify-center gap-0.5">
                              {hasEvents ? (
                                <>
                                  {dayUnits.map((unitKey) => (
                                    <span
                                      key={unitKey}
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        isSelected ? 'bg-white' : UNIT_STYLE[unitKey].dotClass
                                      }`}
                                    />
                                  ))}
                                  {dayEvents.length > 1 && (
                                    <span
                                      className={`text-[8px] font-bold tabular-nums leading-none ml-0.5 ${
                                        isSelected ? 'text-white/95' : primaryStyle.textClass
                                      }`}
                                    >
                                      {dayEvents.length}
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="h-1.5" />
                              )}
                            </div>
                          </button>
                        );
                      })}

                      {Array.from({ length: trailingBlankCount }).map((_, i) => (
                        <div
                          key={`trail-${i}`}
                          className="aspect-square min-h-[44px] sm:min-h-[50px] rounded-2xl bg-[#FAF9FC]/60 dark:bg-[#12101B]/45"
                        />
                      ))}
                    </div>

                    {/* Unit Color Legend */}
                    <div className="px-4 py-2.5 border-t border-[#E6E3EF]/75 dark:border-[#282438] bg-[#FAF9FC]/70 dark:bg-[#12101B]/70 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#777584] dark:text-[#A19DB2]">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <span className="w-2 h-2 rounded-full bg-[#6D4AFF]" />
                          <span>DICE</span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium">
                          <span className="w-2 h-2 rounded-full bg-rose-500" />
                          <span>DICERED</span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium">
                          <span className="w-2 h-2 rounded-full bg-sky-500" />
                          <span>DICEBLUE</span>
                        </span>
                      </div>
                      <span>
                        {isEn ? 'Click date to inspect' : 'คลิกวันที่เพื่อดูงาน'}
                      </span>
                    </div>
                  </div>

                  {/* Quick Jump Mini List for Selected Month */}
                  {monthEvents.length > 0 && (
                    <div className="rounded-3xl bg-white/95 dark:bg-[#15131E]/95 border border-white/80 dark:border-[#2C2642]/80 p-4 space-y-2 shadow-[0_14px_34px_-18px_rgba(109,74,255,0.16)]">
                      <p className="text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8]">
                        {isEn
                          ? `Events in ${activeMonth.label} (${monthEvents.length})`
                          : `รายการงานเดือน ${activeMonth.label} (${monthEvents.length} งาน)`}
                      </p>
                      <div className="max-h-48 overflow-y-auto divide-y divide-[#EFEBF7]/75 dark:divide-[#242034] pr-1">
                        {monthEvents.map((ev) => {
                          const unitKey = resolveScheduleUnit(ev);
                          const unitStyle = UNIT_STYLE[unitKey];
                          const isCurrent = activeRightEvent?.id === ev.id;
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => {
                                setSelectedDay(ev.dayOfMonth);
                                setFocusedDetailEvent(ev);
                              }}
                              className={`w-full text-left py-2 px-2.5 rounded-2xl flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'bg-[#EFEAFF]/90 dark:bg-[#231B3E]/90 text-[#4930A8] dark:text-white'
                                  : 'hover:bg-[#FAF9FC]/80 dark:hover:bg-[#1B172C]/75'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`w-7 h-7 rounded-xl text-[11px] font-bold tabular-nums inline-flex items-center justify-center shrink-0 ${unitStyle.miniBoxClass}`}
                                >
                                  {ev.dayNumber}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold truncate">{ev.title}</p>
                                  <p className="text-[10px] text-[#777584] dark:text-[#A19DB2] truncate tabular-nums">
                                    {ev.timeDisplay} · {ev.relatedArtist}
                                  </p>
                                </div>
                              </div>
                              <span className={`text-[10px] font-bold shrink-0 ${unitStyle.textClass}`}>
                                {unitKey}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Official December 2026 Overview Posters (1/2 & 2/2) */}
                  {activeMonth.ymKey === '2026-12' && (
                    <div className="rounded-3xl bg-white/95 dark:bg-[#15131E]/95 border border-white/80 dark:border-[#2C2642]/80 p-4 space-y-2.5 shadow-[0_14px_34px_-18px_rgba(109,74,255,0.16)]">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8]">
                          {isEn ? 'December Official Schedule Posters' : 'โปสเตอร์ตารางงานรวมเดือนธันวาคม (1/2 · 2/2)'}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {[
                          {
                            src: '/assets/aistudio/X2Twitter.com_HYWINtUawAAW1vk_d2df071a.jpg',
                            label: isEn ? 'Schedule 1/2 (04–06 DEC)' : 'ตารางรวม 1/2 (04–06 ธ.ค.)',
                          },
                          {
                            src: '/assets/aistudio/X2Twitter.com_HYWINtSbUAAnaTW_7ede1c30.jpg',
                            label: isEn ? 'Schedule 2/2 (12, 30–31 DEC)' : 'ตารางรวม 2/2 (12, 30–31 ธ.ค.)',
                          },
                        ].map((poster) => (
                          <button
                            key={poster.src}
                            type="button"
                            onClick={() => setOverviewPosterUrl(poster.src)}
                            className="group flex flex-col rounded-2xl overflow-hidden border border-[#DFD6FF]/80 dark:border-[#342B59] bg-white dark:bg-[#161224] cursor-pointer text-left"
                          >
                            <div className="w-full overflow-hidden bg-[#161224]">
                              <img
                                src={resolveOptimizedImageUrl(poster.src, 800)}
                                alt={poster.label}
                                loading="lazy"
                                decoding="async"
                                onError={(e) => {
                                  const el = e.currentTarget;
                                  const direct = resolveAppAssetUrl(poster.src);
                                  if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                                    el.dataset.fb = '1';
                                    el.src = direct;
                                  }
                                }}
                                className="w-full h-auto block object-contain group-hover:scale-[1.02] transition-transform duration-300"
                              />
                            </div>
                            <span className="w-full px-2.5 py-1.5 bg-[#FAF9FC] dark:bg-[#191529] border-t border-[#E6E3EF] dark:border-[#282438] text-[#4930A8] dark:text-[#D5C9FF] text-[10px] font-semibold inline-flex items-center justify-center gap-1">
                              <Maximize2 className="w-2.5 h-2.5 shrink-0" />
                              <span className="truncate">{poster.label}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* RIGHT COLUMN: EVENT DETAILS PANEL */}
                <div className="lg:col-span-7 lg:sticky lg:top-24">
                  <div className="rounded-3xl bg-white/95 dark:bg-[#15131E]/95 border border-white/80 dark:border-[#2C2642]/80 shadow-[0_20px_50px_-20px_rgba(109,74,255,0.2)] overflow-hidden">
                    {/* Right Panel Top Bar */}
                    <div className="px-5 sm:px-6 py-4 border-b border-[#E6E3EF]/75 dark:border-[#282438] flex flex-wrap items-center justify-between gap-2 bg-[#F8F5FF]/65 dark:bg-[#181429]/65">
                      <span className="text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] tabular-nums">
                        #DICESCHEDULE · {String(selectedDay).padStart(2, '0')} {activeMonth.shortLabel}
                        {activeMonth.ymKey === today.ymKey && selectedDay === today.dayOfMonth
                          ? isEn
                            ? ' (TODAY)'
                            : ' (วันนี้)'
                          : ''}
                      </span>
                      {selectedDayEvents.length > 1 ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EFEAFF] dark:bg-[#261E42] text-[11px] font-bold text-[#6D4AFF] dark:text-[#D5C9FF] tabular-nums">
                          {isEn
                            ? `${selectedDayEvents.length} Events Today`
                            : `มี ${selectedDayEvents.length} งานในวันนี้`}
                        </span>
                      ) : activeRightEvent ? (
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              UNIT_STYLE[resolveScheduleUnit(activeRightEvent)].badgeClass
                            }`}
                          >
                            {resolveScheduleUnit(activeRightEvent)}
                          </span>
                          <span className="text-xs font-semibold text-[#5D596C] dark:text-[#C5C1D6]">
                            {normalizeScheduleMode(activeRightEvent.eventType)}
                          </span>
                        </div>
                      ) : null}
                    </div>

                    {/* Quick Jump Anchor Strip if selected day has >1 event (all items stacked below) */}
                    {selectedDayEvents.length > 1 && (
                      <div className="px-5 sm:px-6 py-3 border-b border-[#E6E3EF]/75 dark:border-[#282438] flex flex-wrap items-center gap-1.5 bg-[#FAF9FC]/70 dark:bg-[#12101B]/60">
                        <span className="text-[11px] font-medium text-[#777584] dark:text-[#A19DB2] mr-1">
                          {isEn
                            ? `${selectedDayEvents.length} events stacked below:`
                            : `เรียงงานวันนี้ลงมาทั้งหมด (${selectedDayEvents.length}):`}
                        </span>
                        {selectedDayEvents.map((ev, idx) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              setFocusedDetailEvent(ev);
                              const el = document.getElementById(`schedule-day-event-${ev.id}`);
                              el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                            }}
                            className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                              activeRightEvent?.id === ev.id
                                ? 'bg-[#6D4AFF] text-white shadow-xs'
                                : 'bg-[#EFEAFF]/75 dark:bg-[#1C1730] border border-[#DFD6FF]/80 dark:border-[#2E2945] text-[#4930A8] dark:text-[#F4F3F8] hover:border-[#6D4AFF]'
                            }`}
                          >
                            {idx + 1}. {ev.timeDisplay}
                          </button>
                        ))}
                      </div>
                    )}

                    {selectedDayEvents.length > 0 ? (
                      <div className="divide-y divide-[#E6E3EF]/85 dark:divide-[#282438]">
                        {selectedDayEvents.map((ev, idx) => {
                          const unitKey = resolveScheduleUnit(ev);
                          const unitStyle = UNIT_STYLE[unitKey];
                          const isHighlighted =
                            selectedDayEvents.length > 1 && activeRightEvent?.id === ev.id;
                          return (
                            <article
                              key={ev.id}
                              id={`schedule-day-event-${ev.id}`}
                              className={`p-5 sm:p-6 space-y-5 transition-colors ${
                                isHighlighted ? 'bg-[#FBF9FF]/70 dark:bg-[#1B162C]/45' : ''
                              }`}
                            >
                              {selectedDayEvents.length > 1 && (
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                                  <div className="inline-flex items-center gap-2">
                                    <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-[#6D4AFF] text-white text-[11px] font-bold tabular-nums">
                                      {isEn ? `Event ${idx + 1}` : `งานที่ ${idx + 1}`}
                                    </span>
                                    <span className="text-xs font-semibold text-[#6D4AFF] dark:text-[#C5B6FF] tabular-nums">
                                      {ev.timeDisplay}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${unitStyle.badgeClass}`}
                                    >
                                      {unitKey}
                                    </span>
                                    <span className="text-xs font-semibold text-[#5D596C] dark:text-[#C5C1D6]">
                                      {normalizeScheduleMode(ev.eventType)}
                                    </span>
                                  </div>
                                </div>
                              )}

                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                                <div className="sm:col-span-5">
                                  <EventPosterCard event={ev} />
                                </div>

                                <div className="sm:col-span-7 space-y-3">
                                  <p className="text-xs font-semibold text-[#4930A8] dark:text-[#D5C9FF]">
                                    {normalizeScheduleMode(ev.eventType)} · {ev.accessType}
                                  </p>
                                  <h3 className="text-xl font-bold text-[#22212A] dark:text-[#F4F3F8] leading-snug">
                                    {ev.title}
                                  </h3>
                                  <p className="text-sm text-[#777584] dark:text-[#A19DB2] leading-relaxed">
                                    {ev.description}
                                  </p>
                                </div>
                              </div>

                              <dl className="space-y-3 p-4 rounded-2xl bg-[#F8F5FF]/80 dark:bg-[#1C172E]/80 border border-[#DFD6FF]/70 dark:border-[#2D2744] text-xs">
                                <div className="flex items-start gap-2.5">
                                  <Clock className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
                                  <div>
                                    <dt className="text-[#777584] dark:text-[#A19DB2]">
                                      {isEn ? 'Date & Time' : 'วันและเวลา'}
                                    </dt>
                                    <dd className="font-semibold text-[#22212A] dark:text-[#F4F3F8] mt-0.5 tabular-nums">
                                      {ev.dayNumber} {ev.monthShort}{' '}
                                      ({ev.weekdayShort}) · {ev.timeDisplay}
                                      {ev.isUpdate ? ' (UPDATE)' : ''}
                                    </dd>
                                  </div>
                                </div>

                                <div className="flex items-start gap-2.5">
                                  <MapPin className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
                                  <div>
                                    <dt className="text-[#777584] dark:text-[#A19DB2]">
                                      {isEn ? 'Venue / Channel' : 'สถานที่ / ช่องทางรับชม'}
                                    </dt>
                                    <dd className="font-semibold text-[#22212A] dark:text-[#F4F3F8] mt-0.5">
                                      {ev.location === '-'
                                        ? isEn
                                          ? 'Online / Broadcast Channel'
                                          : 'ติดตามผ่านช่องทางออนไลน์ / ออกอากาศ'
                                        : ev.location}
                                    </dd>
                                  </div>
                                </div>

                                <div className="flex items-start gap-2.5">
                                  <Users className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
                                  <div>
                                    <dt className="text-[#777584] dark:text-[#A19DB2]">
                                      {isEn ? 'Participating Artist / Members' : 'ศิลปินที่เข้าร่วม'}
                                    </dt>
                                    <dd className="font-semibold text-[#4930A8] dark:text-[#D5C9FF] mt-0.5">
                                      {ev.relatedArtist}
                                    </dd>
                                  </div>
                                </div>
                              </dl>

                              {renderCalendarReminderCard(ev)}

                              {(ev.officialLink || ev.streamingLink) && (
                                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                                  {ev.officialLink && (
                                    <a
                                      href={ev.officialLink}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#6D4AFF]/90 hover:bg-[#5B35F0] text-white text-xs font-semibold shadow-xs transition-colors"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                      <span>{isEn ? 'Official Link' : 'ลิงก์ประกาศทางการ'}</span>
                                    </a>
                                  )}
                                  {ev.streamingLink && (
                                    <a
                                      href={ev.streamingLink}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#EFEAFF]/80 dark:bg-[#261E42]/80 border border-[#DFD6FF]/85 dark:border-[#392E63] text-xs font-semibold text-[#4930A8] dark:text-[#EFEAFF] hover:bg-[#E4DBFF]"
                                    >
                                      <Video className="w-3.5 h-3.5 text-[#6D4AFF]" />
                                      <span>{isEn ? 'Watch Online' : 'ช่องทางรับชมออนไลน์'}</span>
                                    </a>
                                  )}
                                </div>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-8 sm:p-10 text-center space-y-3.5">
                        <CalendarIcon className="w-9 h-9 text-[#6D4AFF]/60 mx-auto" />
                        <div className="space-y-1">
                          <h3 className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
                            {activeMonth.ymKey === today.ymKey && selectedDay === today.dayOfMonth
                              ? isEn
                                ? 'No events scheduled for today'
                                : 'วันนี้ยังไม่มีตารางงาน'
                              : isEn
                                ? `No events on ${String(selectedDay).padStart(2, '0')} ${activeMonth.shortLabel}`
                                : `ไม่มีตารางงานในวันที่ ${selectedDay} ${activeMonth.label}`}
                          </h3>
                          <p className="text-xs text-[#777584] dark:text-[#A19DB2] max-w-sm mx-auto">
                            {onlyMyAppointments
                              ? isEn
                                ? 'You have no pinned appointments on this date. Show all official schedules or pin an event from the calendar.'
                                : 'คุณยังไม่ได้ปักหมุดนัดหมายไว้ในวันนี้ กดดูตารางงานทั้งหมดหรือเลือกวันที่มีงานเพื่อตั้งปฏิทินเตือนความจำ'
                              : isEn
                                ? 'Select a colored date tile on the calendar or switch month to browse upcoming DICE schedules.'
                                : 'เลือกวันที่มีจุดสีบนปฏิทิน หรือเลือกเปลี่ยนเดือนเพื่อดูตารางงานอื่นของ DICE และกดตั้งปฏิทินเตือนบนมือถือได้เลย'}
                          </p>
                        </div>
                        {onlyMyAppointments && (
                          <button
                            type="button"
                            onClick={() => setOnlyMyAppointments(false)}
                            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#EFEAFF]/85 dark:bg-[#261E42]/85 border border-[#DFD6FF]/85 dark:border-[#392E63] hover:bg-[#E4DBFF] text-xs font-semibold text-[#4930A8] dark:text-[#EFEAFF] transition-colors cursor-pointer"
                          >
                            <CalendarIcon className="w-3.5 h-3.5 text-[#6D4AFF]" />
                            <span>{isEn ? 'Show All Official Schedules' : 'แสดงตารางงานทั้งหมด'}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* Clean Readable List View */
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isAtMinMonth}
                      onClick={() => handleMonthSwitch(activeMonth.year, activeMonth.monthIndex - 1)}
                      aria-label={isEn ? 'Previous month' : 'เดือนก่อนหน้า'}
                      className="h-9 w-9 rounded-full bg-[#EFEAFF]/80 dark:bg-[#231C3E]/80 border border-[#DFD6FF]/80 dark:border-[#392E63] text-[#4930A8] dark:text-[#EFEAFF] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <select
                      aria-label={isEn ? 'Select month' : 'เลือกเดือน'}
                      value={activeMonth.ymKey}
                      onChange={(e) => {
                        const parsed = parseYmToYearMonth(e.target.value);
                        if (parsed) handleMonthSwitch(parsed.year, parsed.monthIndex);
                      }}
                      className="h-9 px-4 rounded-full bg-[#EFEAFF]/80 dark:bg-[#231C3E]/80 border border-[#DFD6FF]/80 dark:border-[#392E63] text-xs font-semibold text-[#4930A8] dark:text-[#EFEAFF] cursor-pointer"
                    >
                      {selectableMonths.map((m) => (
                        <option key={m.ymKey} value={m.ymKey}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleMonthSwitch(activeMonth.year, activeMonth.monthIndex + 1)}
                      aria-label={isEn ? 'Next month' : 'เดือนถัดไป'}
                      className="h-9 w-9 rounded-full bg-[#EFEAFF]/80 dark:bg-[#231C3E]/80 border border-[#DFD6FF]/80 dark:border-[#392E63] text-[#4930A8] dark:text-[#EFEAFF] inline-flex items-center justify-center hover:border-[#6D4AFF] cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                  <span className="text-xs text-[#777584] dark:text-[#A19DB2] tabular-nums">
                    {monthEvents.length} {isEn ? 'events' : 'รายการ'}
                  </span>
                </div>

                {monthEvents.length === 0 ? (
                  <div className="rounded-3xl bg-white/95 dark:bg-[#15131E]/95 border border-white/80 dark:border-[#2C2642] p-10 text-center text-sm text-[#777584] dark:text-[#A19DB2] space-y-3">
                    <p>
                      {onlyMyAppointments
                        ? isEn
                          ? `No pinned appointments in ${activeMonth.label}.`
                          : `ยังไม่มีนัดหมายที่คุณปักหมุดไว้ในเดือน ${activeMonth.label}`
                        : isEn
                          ? `No events scheduled in ${activeMonth.label} yet.`
                          : `ยังไม่มีตารางงานในเดือน ${activeMonth.label}`}
                    </p>
                    {onlyMyAppointments && (
                      <button
                        type="button"
                        onClick={() => setOnlyMyAppointments(false)}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#EFEAFF]/85 dark:bg-[#261E42]/85 border border-[#DFD6FF]/85 dark:border-[#392E63] text-xs font-semibold text-[#4930A8] dark:text-[#EFEAFF] hover:bg-[#E4DBFF] cursor-pointer"
                      >
                        <CalendarIcon className="w-3.5 h-3.5 text-[#6D4AFF]" />
                        <span>{isEn ? 'Show All Schedules' : 'แสดงตารางงานทั้งหมด'}</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="rounded-3xl bg-white/95 dark:bg-[#15131E]/95 border border-white/80 dark:border-[#2C2642] divide-y divide-[#E6E3EF]/75 dark:divide-[#282438] overflow-hidden">
                    {monthEvents.map((ev) => {
                      const isToday =
                        activeMonth.ymKey === today.ymKey && today.dayOfMonth === ev.dayOfMonth;
                      const mode = normalizeScheduleMode(ev.eventType);
                      const unitKey = resolveScheduleUnit(ev);
                      const unitStyle = UNIT_STYLE[unitKey];
                      return (
                        <div
                          key={ev.id}
                          onClick={() => onSelectEvent(ev)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectEvent(ev);
                            }
                          }}
                          className={`group p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8F5FF]/70 dark:hover:bg-[#1C172E]/70 transition-colors cursor-pointer ${
                            isToday ? 'bg-[#F1ECFF]/45 dark:bg-[#1E1835]/55' : ''
                          }`}
                        >
                          <div className="flex items-start sm:items-center gap-4 min-w-0">
                            <div
                              className={`w-15 h-15 rounded-2xl flex flex-col items-center justify-center shrink-0 ${
                                isToday ? unitStyle.selectedTileClass : unitStyle.miniBoxClass
                              }`}
                            >
                              <span className="text-[10px] font-semibold">
                                {isToday ? (isEn ? 'TODAY' : 'วันนี้') : ev.weekdayShort}
                              </span>
                              <span className="text-xl font-bold tabular-nums leading-tight">
                                {ev.dayNumber}
                              </span>
                            </div>

                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${unitStyle.badgeClass}`}
                                >
                                  {unitKey}
                                </span>
                                <p className={`text-xs font-medium tabular-nums ${unitStyle.textClass}`}>
                                  {ev.timeDisplay}
                                  {ev.isUpdate ? ' (UPDATE)' : ''} · {mode}
                                </p>
                              </div>
                              <h3 className="text-base font-semibold text-[#22212A] dark:text-[#F4F3F8] group-hover:text-[#6D4AFF] dark:group-hover:text-[#B9A7FF]">
                                {ev.title}
                              </h3>
                              <p className="text-xs text-[#777584] dark:text-[#A19DB2]">
                                {ev.location !== '-' ? `${ev.location} · ` : ''}
                                {ev.relatedArtist}
                              </p>
                            </div>
                          </div>

                          <span className="text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] shrink-0">
                            {isEn ? 'Poster & Details →' : 'ดูโปสเตอร์ & รายละเอียด →'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </motion.div>

      {/* Event Detail + Poster Modal (used by Homepage Today cards & List view) */}
      <ModalPortal isLocked={Boolean(selectedEvent)}>
        <AnimatePresence>
          {selectedEvent && (
            <motion.div
              key="schedule-detail-modal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-[#22212A]/55 dark:bg-black/75 backdrop-blur-xs"
              onClick={() => onSelectEvent(null)}
              role="dialog"
              aria-modal="true"
              aria-label={selectedEvent.title}
            >
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] shadow-2xl"
            >
              <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white/95 dark:bg-[#15131E]/95 border-b border-[#E6E3EF] dark:border-[#282438]">
                <span className="text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF]">
                  #DICESCHEDULE · {selectedEvent.dayNumber} {selectedEvent.monthShort} (
                  {selectedEvent.weekdayShort})
                </span>
                <button
                  type="button"
                  onClick={() => onSelectEvent(null)}
                  aria-label={isEn ? 'Close schedule details' : 'ปิดรายละเอียดตารางงาน'}
                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#777584] hover:text-[#22212A] dark:hover:text-[#F4F3F8] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-5">
                  <EventPosterCard event={selectedEvent} />
                </div>

                <div className="md:col-span-7 space-y-5">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#4930A8] dark:text-[#D5C9FF]">
                      {normalizeScheduleMode(selectedEvent.eventType)} · {selectedEvent.accessType}
                    </p>
                    <h3 className="text-xl sm:text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8]">
                      {selectedEvent.title}
                    </h3>
                    <p className="text-sm text-[#777584] dark:text-[#A19DB2] leading-relaxed">
                      {selectedEvent.description}
                    </p>
                  </div>

                  <dl className="space-y-3 p-4 rounded-xl bg-[#F8F5FF] dark:bg-[#1C172E] border border-[#E6E3EF] dark:border-[#282438] text-xs">
                    <div className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
                      <div>
                        <dt className="text-[#777584] dark:text-[#A19DB2]">
                          {isEn ? 'Date & Time' : 'วันและเวลา'}
                        </dt>
                        <dd className="font-semibold text-[#22212A] dark:text-[#F4F3F8] mt-0.5 tabular-nums">
                          {selectedEvent.dayNumber} {selectedEvent.monthShort}{' '}
                          ({selectedEvent.weekdayShort}) · {selectedEvent.timeDisplay}
                          {selectedEvent.isUpdate ? ' (UPDATE)' : ''}
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
                      <div>
                        <dt className="text-[#777584] dark:text-[#A19DB2]">
                          {isEn ? 'Venue / Broadcast Channel' : 'สถานที่ / ช่องทางรับชม'}
                        </dt>
                        <dd className="font-semibold text-[#22212A] dark:text-[#F4F3F8] mt-0.5">
                          {selectedEvent.location === '-'
                            ? isEn
                              ? 'Online / Broadcast Channel'
                              : 'ติดตามผ่านช่องทางออกอากาศ'
                            : selectedEvent.location}
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Users className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
                      <div>
                        <dt className="text-[#777584] dark:text-[#A19DB2]">
                          {isEn ? 'Participating Artist / Members' : 'ศิลปินที่เข้าร่วม'}
                        </dt>
                        <dd className="font-semibold text-[#4930A8] dark:text-[#D5C9FF] mt-0.5">
                          {selectedEvent.relatedArtist}
                        </dd>
                      </div>
                    </div>
                  </dl>

                  {renderCalendarReminderCard(selectedEvent)}

                  <div className="flex flex-wrap items-center gap-2.5">
                    {selectedEvent.officialLink && (
                      <a
                        href={selectedEvent.officialLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#6D4AFF]/90 hover:bg-[#5B35F0] text-white text-xs font-semibold transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Official Announcement' : 'ลิงก์ประกาศทางการ'}</span>
                      </a>
                    )}
                    {selectedEvent.streamingLink && (
                      <a
                        href={selectedEvent.streamingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#EFEAFF]/80 dark:bg-[#261E42]/80 border border-[#DFD6FF]/85 dark:border-[#392E63] text-xs font-semibold text-[#4930A8] dark:text-[#EFEAFF] hover:bg-[#E4DBFF]"
                      >
                        <Video className="w-3.5 h-3.5 text-[#6D4AFF]" />
                        <span>{isEn ? 'Watch Online' : 'ช่องทางรับชมออนไลน์'}</span>
                      </a>
                    )}
                    {selectedEvent.ticketLink && (
                      <a
                        href={selectedEvent.ticketLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#EFEAFF]/80 dark:bg-[#261E42]/80 border border-[#DFD6FF]/85 dark:border-[#392E63] text-xs font-semibold text-[#4930A8] dark:text-[#EFEAFF] hover:bg-[#E4DBFF]"
                      >
                        <Ticket className="w-3.5 h-3.5 text-[#6D4AFF]" />
                        <span>{isEn ? 'Tickets / Registration' : 'จองบัตร / ลงทะเบียนร่วมงาน'}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
          )}
        </AnimatePresence>
      </ModalPortal>

      {/* December Official Overview Poster Lightbox */}
      <ModalPortal isLocked={Boolean(overviewPosterUrl)}>
        <AnimatePresence>
          {overviewPosterUrl && (
            <motion.div
              key="schedule-overview-poster"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setOverviewPosterUrl(null)}
              role="dialog"
              aria-modal="true"
              aria-label="December Schedule Poster"
              className="fixed inset-0 z-[130] flex items-center justify-center p-4 sm:p-8 bg-black/90 backdrop-blur-sm"
            >
              <button
                type="button"
                onClick={() => setOverviewPosterUrl(null)}
                aria-label={isEn ? 'Close poster' : 'ปิดโปสเตอร์'}
                className="fixed top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <motion.img
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                onClick={(e) => e.stopPropagation()}
                src={resolveOptimizedImageUrl(overviewPosterUrl, 1280)}
                alt="Official DICE December Schedule Poster"
                decoding="async"
                onError={(e) => {
                  const el = e.currentTarget;
                  const direct = resolveAppAssetUrl(overviewPosterUrl);
                  if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                    el.dataset.fb = '1';
                    el.src = direct;
                  }
                }}
                className="max-h-[88vh] max-w-[92vw] w-auto h-auto rounded-2xl object-contain shadow-2xl"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </ModalPortal>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-6">
        <PageCustomBlocks pageKey="schedule" />
      </div>
    </section>
  );
}
