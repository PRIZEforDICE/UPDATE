import { defaultNotificationCenterConfig } from '../data/siteSettings';
import {
  NewsItem,
  NotificationCenterConfig,
  ScheduleEvent,
  SystemNoticeItem,
  TodayUpdateItem,
} from '../types/cms';

export interface ResolvedNotificationItem {
  id: string;
  kind: 'custom' | 'system' | 'today' | 'schedule' | 'news';
  badge: string;
  title: string;
  meta: string;
  href: string;
  targetId?: string;
  isPinned?: boolean;
  isExcluded?: boolean;
}

export function getBangkokTodayIso(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function formatIsoDateForLocale(isoDate: string, locale: string): string {
  const trimmed = (isoDate || '').trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return trimmed;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dateObj = new Date(year, month - 1, day, 12, 0, 0);
  if (Number.isNaN(dateObj.getTime())) return trimmed;
  try {
    return dateObj.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return trimmed;
  }
}

export function formatFooterLastUpdated(params: {
  override?: string;
  fallbackTs: number;
  locale: string;
}): string {
  const rawOverride = (params.override || '').trim();
  if (rawOverride) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(rawOverride)) {
      return formatIsoDateForLocale(rawOverride, params.locale);
    }
    return rawOverride;
  }
  return new Date(params.fallbackTs).toLocaleDateString(params.locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function buildNotificationFeed(params: {
  config?: NotificationCenterConfig;
  todayUpdates?: TodayUpdateItem[];
  schedules?: ScheduleEvent[];
  news?: NewsItem[];
  systemNotices?: SystemNoticeItem[];
  isEn: boolean;
  includeExcluded?: boolean;
}): ResolvedNotificationItem[] {
  const cfg = params.config ?? defaultNotificationCenterConfig;
  const isEn = params.isEn;
  const includeExcluded = Boolean(params.includeExcluded);
  const excludedSet = new Set(cfg.excludedAutoIds || []);
  const items: ResolvedNotificationItem[] = [];

  // 1. Admin custom notifications (pinned first, keeping order within each group)
  const visibleCustom = (cfg.customItems || []).filter((item) => item && item.isVisible !== false);
  const orderedCustom = [
    ...visibleCustom.filter((item) => Boolean(item.isPinned)),
    ...visibleCustom.filter((item) => !item.isPinned),
  ];

  for (const custom of orderedCustom) {
    const title = isEn && custom.titleEn?.trim() ? custom.titleEn.trim() : custom.title.trim();
    if (!title) continue;
    const badge =
      isEn && custom.badgeEn?.trim()
        ? custom.badgeEn.trim()
        : custom.badge?.trim() || (isEn ? 'Notice' : 'ประกาศ');
    const meta =
      isEn && custom.metaEn?.trim() ? custom.metaEn.trim() : custom.meta?.trim() || '';
    items.push({
      id: `custom:${custom.id}`,
      kind: 'custom',
      badge,
      title,
      meta,
      href: custom.href?.trim() || '/',
      isPinned: Boolean(custom.isPinned),
    });
  }

  // 2. System status notices
  if (cfg.showSystemNotices && cfg.maxSystemNotices > 0) {
    const activeNotices = [...(params.systemNotices || [])]
      .filter((n) => n?.id && n.isVisible !== false && (n.title || n.titleEn))
      .sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
          return a.isPinned ? -1 : 1;
        }
        return (b.date || '').localeCompare(a.date || '');
      })
      .slice(0, cfg.maxSystemNotices);

    for (const notice of activeNotices) {
      const id = `sys:${notice.id}`;
      const isExcluded = excludedSet.has(id);
      if (isExcluded && !includeExcluded) continue;
      items.push({
        id,
        kind: 'system',
        badge: isEn ? 'System Notice' : 'ประกาศระบบ',
        title: isEn && notice.titleEn?.trim() ? notice.titleEn.trim() : notice.title,
        meta: notice.date || '',
        href: '/status',
        isPinned: Boolean(notice.isPinned),
        isExcluded,
      });
    }
  }

  // 3. Today Updates
  if (cfg.showTodayUpdates && cfg.maxTodayUpdates > 0) {
    const updates = (params.todayUpdates || [])
      .filter((u) => u?.id && u?.title)
      .slice(0, cfg.maxTodayUpdates);
    for (const upd of updates) {
      const id = `today:${upd.id}`;
      const isExcluded = excludedSet.has(id);
      if (isExcluded && !includeExcluded) continue;
      items.push({
        id,
        kind: 'today',
        badge: 'TODAY UPDATE',
        title: upd.title,
        meta: upd.publishedDate || '',
        href: upd.linkUrl || '/',
        isExcluded,
      });
    }
  }

  // 4. Upcoming Schedules
  if (cfg.showSchedules && cfg.maxSchedules > 0) {
    const todayIso = getBangkokTodayIso();
    const upcomingSchedules = [...(params.schedules || [])]
      .filter((ev) => ev?.id && (ev.date || '') >= todayIso)
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
      .slice(0, cfg.maxSchedules);

    for (const ev of upcomingSchedules) {
      const id = `sch:${ev.id}`;
      const isExcluded = excludedSet.has(id);
      if (isExcluded && !includeExcluded) continue;
      items.push({
        id,
        kind: 'schedule',
        badge: isEn ? 'Schedule' : 'ตารางงาน',
        title: ev.title,
        meta: `${ev.dayNumber} ${ev.monthShort} · ${ev.timeDisplay || 'TBA'}`,
        href: '/schedule',
        targetId: ev.id,
        isExcluded,
      });
    }
  }

  // 5. Published News
  if (cfg.showNews && cfg.maxNews > 0) {
    const latestNews = [...(params.news || [])]
      .filter((n) => n?.id && n.status === 'published')
      .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''))
      .slice(0, cfg.maxNews);

    for (const art of latestNews) {
      const id = `news:${art.id}`;
      const isExcluded = excludedSet.has(id);
      if (isExcluded && !includeExcluded) continue;
      items.push({
        id,
        kind: 'news',
        badge: isEn ? 'News' : 'ข่าวใหม่',
        title: art.title,
        meta: art.displayDate || art.publishedAt || '',
        href: '/news',
        targetId: art.id,
        isExcluded,
      });
    }
  }

  return items;
}
