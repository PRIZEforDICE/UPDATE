import {
  Activity,
  Archive,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  Dices,
  ExternalLink,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Inbox,
  Languages,
  Layers,
  LayoutDashboard,
  LayoutList,
  LogOut,
  Mail,
  Menu,
  Moon,
  Newspaper,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Users,
  Video,
  X,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { getLanguageOption, LANGUAGE_OPTIONS, useLanguage } from '../../context/LanguageContext';
import { cmsStore } from '../../services/cmsStore';
import { fetchGalaxyMessages } from '../../services/galaxyApi';
import { resolveAppAssetUrl } from '../../utils/assetUrl';
import {
  AdminArtistsManager,
  AdminDiceStageManager,
  AdminFaqsManager,
  AdminGalleryManager,
  AdminHeroBannersManager,
  AdminHomepageSectionsManager,
  AdminMenusManager,
  AdminNewsManager,
  AdminPageBlocksManager,
  AdminScheduleManager,
  AdminSiteSettingsManager,
  AdminSpotlightsManager,
  AdminTodayUpdateManager,
  AdminWorksManager,
} from './AdminBlockManagers';
import {
  AdminDirtyProvider,
  AdminUnsavedLeaveDialog,
  useAdminDirtyStatus,
} from './AdminSaveControls';
import { AdminTranslationsManager } from './AdminTranslationsManager';

const AdminInstallTutorialStudio = lazy(() =>
  import('./AdminInstallTutorialStudio').then((m) => ({
    default: m.AdminInstallTutorialStudio,
  }))
);
const AdminGalaxyManager = lazy(() =>
  import('./AdminGalaxyManager').then((m) => ({
    default: m.AdminGalaxyManager,
  }))
);
const AdminContactInbox = lazy(() =>
  import('./AdminContactInbox').then((m) => ({
    default: m.AdminContactInbox,
  }))
);
const AdminUsersManager = lazy(() =>
  import('./AdminUsersManager').then((m) => ({
    default: m.AdminUsersManager,
  }))
);
const AdminStatusCenterManager = lazy(() =>
  import('./AdminStatusAuditManager').then((m) => ({
    default: m.AdminStatusCenterManager,
  }))
);
const AdminAuditBackupManager = lazy(() =>
  import('./AdminStatusAuditManager').then((m) => ({
    default: m.AdminAuditBackupManager,
  }))
);
const AdminNotificationManager = lazy(() =>
  import('./AdminNotificationManager').then((m) => ({
    default: m.AdminNotificationManager,
  }))
);
const AdminDiceChartConsole = lazy(() =>
  import('./AdminDiceChartConsole').then((m) => ({
    default: m.AdminDiceChartConsole,
  }))
);
const AdminMvCounterManager = lazy(() =>
  import('./AdminMvCounterManager').then((m) => ({
    default: m.AdminMvCounterManager,
  }))
);

interface AdminDashboardPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigateHome: () => void;
}

type AdminSectionId =
  | 'overview'
  | 'sections'
  | 'banners'
  | 'today-update'
  | 'notifications'
  | 'dice-stage'
  | 'news'
  | 'schedule'
  | 'works'
  | 'gallery'
  | 'artists'
  | 'faqs'
  | 'little-galaxy'
  | 'contact-inbox'
  | 'letter-to-sonray'
  | 'page-blocks'
  | 'ext-chart'
  | 'ext-live'
  | 'menus'
  | 'spotlights'
  | 'translations'
  | 'install-tutorial'
  | 'status-center'
  | 'audit-backup'
  | 'admin-users'
  | 'settings';

interface SidebarItem {
  id: AdminSectionId;
  label: string;
  hint: string;
  icon: typeof Layers;
}

interface SidebarGroup {
  groupLabel: string;
  items: SidebarItem[];
}

const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    groupLabel: 'ภาพรวม',
    items: [
      {
        id: 'overview',
        label: 'ภาพรวมแอดมิน',
        hint: 'สรุปสถานะเว็บไซต์ทั้งหมดและทางลัดเข้าสู่เมนูจัดการแต่ละส่วน',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    groupLabel: 'หน้าแรกเว็บไซต์',
    items: [
      {
        id: 'sections',
        label: 'ลำดับบล็อกหน้าแรก',
        hint: 'ลากสลับลำดับและเปิด/ปิดส่วนแสดงผลบนหน้าแรกของเว็บไซต์',
        icon: LayoutList,
      },
      {
        id: 'banners',
        label: 'แบนเนอร์หลัก (Hero)',
        hint: 'เพิ่ม แก้ไข และจัดลำดับภาพแบนเนอร์เด่นบนสุดของหน้าแรก',
        icon: Layers,
      },
      {
        id: 'today-update',
        label: 'Today Update',
        hint: 'อัปเดตข่าวด่วนหรือรายการอัปเดตวันนี้บนหน้าแรก',
        icon: Sparkles,
      },
      {
        id: 'notifications',
        label: 'การแจ้งเตือน & อัปเดตล่าสุด',
        hint: 'จัดการข้อความกระดิ่งแจ้งเตือน ฟีดอัตโนมัติ และวันที่อัปเดตล่าสุดของเว็บไซต์',
        icon: Bell,
      },
      {
        id: 'dice-stage',
        label: 'ลูกเต๋าหน้าแรก (Dice Stage)',
        hint: 'ตั้งค่าข้อความสุ่มและภาพลูกเต๋าแนะนำบนหน้าแรก',
        icon: Dices,
      },
    ],
  },
  {
    groupLabel: 'เนื้อหา & ตารางงาน',
    items: [
      {
        id: 'schedule',
        label: 'ตารางงาน (#DICESCHEDULE)',
        hint: 'จัดการปฏิทินงาน เวลา สถานที่ สมาชิกที่เข้าร่วม ลิงก์ และโปสเตอร์งาน',
        icon: Calendar,
      },
      {
        id: 'news',
        label: 'ข่าวสาร & ประกาศ',
        hint: 'เขียนข่าวใหม่ แก้ไขประกาศ และปักหมุดข่าวสำคัญ',
        icon: Newspaper,
      },
      {
        id: 'works',
        label: 'ผลงานของ DICE',
        hint: 'เพิ่มและอัปเดตรายการเพลง อัลบั้ม MV และช่องทางฟังเพลง',
        icon: Video,
      },
      {
        id: 'gallery',
        label: 'คลังภาพ (Gallery)',
        hint: 'อัปโหลดรูปภาพและคลิปโมเมนต์ พร้อมตั้งค่าหมวดหมู่',
        icon: ImageIcon,
      },
      {
        id: 'artists',
        label: 'ข้อมูลศิลปิน & เมมเบอร์',
        hint: 'แก้ไขโปรไฟล์สมาชิก DICE ทั้ง 10 คนและข้อมูลน่ารู้',
        icon: Users,
      },
      {
        id: 'faqs',
        label: 'คำถามที่พบบ่อย (FAQ)',
        hint: 'จัดการคำถาม-คำตอบช่วยเหลือแฟนคลับในหน้า /help และผลลัพธ์การค้นหา',
        icon: HelpCircle,
      },
    ],
  },
  {
    groupLabel: 'ชุมชน & หน้าพิเศษ',
    items: [
      {
        id: 'contact-inbox',
        label: 'ข้อความติดต่อ (Inbox)',
        hint: 'อ่าน ตอบกลับ และอัปเดตสถานะข้อความที่พี่ไพรซ์ส่งมาจากหน้าติดต่อ',
        icon: Inbox,
      },
      {
        id: 'little-galaxy',
        label: 'A Little Galaxy for DICE',
        hint: 'ตรวจสอบและดูแลข้อความดวงดาวที่แฟนคลับส่งเข้ามาในกาแล็กซี 3 มิติ',
        icon: Star,
      },
      {
        id: 'letter-to-sonray',
        label: 'จดหมายถึงซันเรย์',
        hint: 'ปรับหัวข้อ คำอธิบาย และบล็อกเนื้อหาของหน้าจดหมายถึงซันเรย์',
        icon: Mail,
      },
    ],
  },
  {
    groupLabel: 'เครื่องมือ & ตั้งค่าระบบ',
    items: [
      {
        id: 'ext-chart',
        label: 'DICE Chart',
        hint: 'อัปเดตอันดับเพลงและคะแนนบนชาร์ตต่าง ๆ',
        icon: BarChart3,
      },
      {
        id: 'ext-live',
        label: 'DICE Live Count',
        hint: 'เพิ่ม/แก้ไข MV เป้าหมายยอดวิว และติดตามกราฟสถิติจาก YouTube API',
        icon: Activity,
      },
      {
        id: 'page-blocks',
        label: 'หัวข้อ & บล็อกทุกหน้า',
        hint: 'ปรับชื่อหัวข้อ คำโปรย และบล็อกเสริมของแต่ละหน้าในเว็บไซต์',
        icon: LayoutList,
      },
      {
        id: 'menus',
        label: 'เมนู & ลำดับเมนู',
        hint: 'จัดการลิงก์และชื่อเมนูนำทางหลักของเว็บไซต์',
        icon: SlidersHorizontal,
      },
      {
        id: 'spotlights',
        label: 'ไฮไลท์เมนู (Spotlights)',
        hint: 'ตั้งค่าการ์ดแนะนำพิเศษในเมนูนำทาง',
        icon: Sparkles,
      },
      {
        id: 'translations',
        label: 'จัดการทุกภาษา (8 ภาษา)',
        hint: 'แก้ไขหรือสั่งแปลคำข้อความเว็บไซต์เป็นภาษาต่างประเทศอัตโนมัติ',
        icon: Languages,
      },
      {
        id: 'install-tutorial',
        label: 'ภาพสอนติดตั้งแอป',
        hint: 'อัปโหลดภาพประกอบวิธีการติดตั้ง PWA บนมือถือและคอมพิวเตอร์',
        icon: Smartphone,
      },
      {
        id: 'status-center',
        label: 'ประกาศสถานะ & Changelog',
        hint: 'อัปเดตศูนย์ประกาศ แจ้งเหตุขัดข้อง ปิดปรับปรุง และบันทึกเวอร์ชันในหน้า /status',
        icon: Bell,
      },
      {
        id: 'audit-backup',
        label: 'ประวัติแก้ไข & สำรองข้อมูล',
        hint: 'ตรวจสอบ Audit Log ย้อนหลัง Error ที่พบในเบราว์เซอร์ และส่งออก/กู้คืน Backup JSON',
        icon: Archive,
      },
      {
        id: 'admin-users',
        label: 'จัดการผู้ใช้ & สิทธิ์ (RBAC)',
        hint: 'ตรวจสอบรายชื่อบัญชีใน Supabase และกำหนดสิทธิ์ Member / Admin / Super Admin',
        icon: Shield,
      },
      {
        id: 'settings',
        label: 'ข้อมูลเว็บ & ช่องทางติดต่อ',
        hint: 'แก้ไขชื่อเว็บไซต์ โลโก้ และข้อมูลช่องทางติดต่อทางการ',
        icon: Settings,
      },
    ],
  },
];

const ALL_SIDEBAR_ITEMS = SIDEBAR_GROUPS.flatMap((g) => g.items);

export function AdminDashboardPage(props: AdminDashboardPageProps) {
  return (
    <AdminDirtyProvider>
      <AdminDashboardShell {...props} />
    </AdminDirtyProvider>
  );
}

function AdminDashboardShell({
  isDark,
  onToggleTheme,
  onNavigateHome,
}: AdminDashboardPageProps) {
  const { adminUser, accessToken, signOut } = useAdminAuth();
  const { lang, setLang } = useLanguage();
  const { isDirty, setDirty } = useAdminDirtyStatus();
  const [activeSection, setActiveSection] = useState<AdminSectionId>(() => {
    if (typeof window !== 'undefined') {
      const requested = new URLSearchParams(window.location.search).get('section');
      if (requested && ALL_SIDEBAR_ITEMS.some((item) => item.id === requested)) {
        return requested as AdminSectionId;
      }
    }
    return 'overview';
  });
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [pendingLeave, setPendingLeave] = useState<
    { type: 'section'; id: AdminSectionId } | { type: 'home' } | null
  >(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [syncWarning, setSyncWarning] = useState(false);
  const saveTimerRef = useRef<number | null>(null);
  const [contactStats, setContactStats] = useState<{ total: number; newCount: number } | null>(null);
  const [galaxyStarCount, setGalaxyStarCount] = useState<number | null>(null);
  const [overviewStats, setOverviewStats] = useState<{
    totalNews: number;
    publishedNews: number;
    draftNews: number;
    upcomingEvents: number;
    pastEvents: number;
    totalWorks: number;
    totalGalleryImages: number;
    totalMembers: number;
    totalFaqs: number;
    totalGalaxyStars: number;
    openGalaxyReports: number;
    totalContactMessages: number;
    unreadContactMessages: number;
    totalPageviews: number;
    todayPageviews: number;
    totalEngagementViews: number;
    totalEngagementLikes: number;
  } | null>(null);

  const fetchOverviewStats = useCallback(async () => {
    if (accessToken) {
      try {
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        });
        if (res.ok) {
          const json = (await res.json()) as {
            stats?: {
              totalNews?: number;
              publishedNews?: number;
              draftNews?: number;
              upcomingEvents?: number;
              pastEvents?: number;
              totalWorks?: number;
              totalGalleryImages?: number;
              totalMembers?: number;
              totalFaqs?: number;
              totalGalaxyStars?: number;
              openGalaxyReports?: number;
              totalContactMessages?: number;
              unreadContactMessages?: number;
              totalPageviews?: number;
              todayPageviews?: number;
              totalEngagementViews?: number;
              totalEngagementLikes?: number;
            };
          };
          if (json.stats) {
            const s = json.stats;
            setOverviewStats({
              totalNews: s.totalNews ?? 0,
              publishedNews: s.publishedNews ?? 0,
              draftNews: s.draftNews ?? 0,
              upcomingEvents: s.upcomingEvents ?? 0,
              pastEvents: s.pastEvents ?? 0,
              totalWorks: s.totalWorks ?? 0,
              totalGalleryImages: s.totalGalleryImages ?? 0,
              totalMembers: s.totalMembers ?? 0,
              totalFaqs: s.totalFaqs ?? 0,
              totalGalaxyStars: s.totalGalaxyStars ?? 0,
              openGalaxyReports: s.openGalaxyReports ?? 0,
              totalContactMessages: s.totalContactMessages ?? 0,
              unreadContactMessages: s.unreadContactMessages ?? 0,
              totalPageviews: s.totalPageviews ?? 0,
              todayPageviews: s.todayPageviews ?? 0,
              totalEngagementViews: s.totalEngagementViews ?? 0,
              totalEngagementLikes: s.totalEngagementLikes ?? 0,
            });
            setContactStats({
              total: s.totalContactMessages ?? 0,
              newCount: s.unreadContactMessages ?? 0,
            });
            if (typeof s.totalGalaxyStars === 'number') {
              setGalaxyStarCount(s.totalGalaxyStars);
            }
          }
        }
      } catch {
        // Ignore transient network errors
      }
    }
    try {
      const galaxy = await fetchGalaxyMessages({ limit: 1, offset: 0 });
      setGalaxyStarCount(galaxy.totalCount);
    } catch {
      // Ignore transient network errors
    }
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken) return;
    void fetchOverviewStats();
  }, [accessToken, fetchOverviewStats]);

  useEffect(() => {
    if (activeSection === 'overview' || activeSection === 'contact-inbox') {
      void fetchOverviewStats();
    }
  }, [activeSection, fetchOverviewStats]);

  useEffect(() => {
    if (!langMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [langMenuOpen]);

  const requestSectionChange = (nextId: AdminSectionId, closeMobile?: boolean) => {
    if (nextId === activeSection) {
      if (closeMobile) setMobileSidebarOpen(false);
      return;
    }
    if (isDirty) {
      setPendingLeave({ type: 'section', id: nextId });
      if (closeMobile) setMobileSidebarOpen(false);
      return;
    }
    setActiveSection(nextId);
    if (closeMobile) setMobileSidebarOpen(false);
  };

  const requestNavigateHome = () => {
    if (isDirty) {
      setPendingLeave({ type: 'home' });
      return;
    }
    onNavigateHome();
  };

  useEffect(() => {
    const onCmsUpdated = () => {
      setJustSaved(true);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => setJustSaved(false), 2400);
    };
    const onSyncError = () => {
      setJustSaved(false);
      setSyncWarning(true);
    };
    const onSyncOk = () => {
      setSyncWarning(false);
    };
    window.addEventListener('pfd-cms-updated', onCmsUpdated);
    window.addEventListener('pfd-cms-sync-error', onSyncError);
    window.addEventListener('pfd-cms-sync-ok', onSyncOk);
    return () => {
      window.removeEventListener('pfd-cms-updated', onCmsUpdated);
      window.removeEventListener('pfd-cms-sync-error', onSyncError);
      window.removeEventListener('pfd-cms-sync-ok', onSyncOk);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const filteredSidebarGroups = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    if (!q) return SIDEBAR_GROUPS;
    return SIDEBAR_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.hint.toLowerCase().includes(q) ||
          group.groupLabel.toLowerCase().includes(q)
      ),
    })).filter((group) => group.items.length > 0);
  }, [sidebarQuery]);

  const activeItem = ALL_SIDEBAR_ITEMS.find((item) => item.id === activeSection);
  const activeLabel = activeItem?.label ?? 'DevMODE';
  const activeGroup =
    SIDEBAR_GROUPS.find((g) => g.items.some((i) => i.id === activeSection))?.groupLabel ??
    'DevMODE';

  const cmsCounts = useMemo(() => {
    const sections = cmsStore.getHomepageSections();
    const visibleSections = sections.filter((s) => s.visible).length;
    return {
      sectionsTotal: sections.length,
      visibleSections,
      banners: cmsStore.getHeroBanners().length,
      todayUpdates: cmsStore.getTodayUpdates().length,
      customNotifications: cmsStore.getNotificationCenterConfig().customItems.length,
      schedules: cmsStore.getSchedules().length,
      news: cmsStore.getNews().length,
      works: cmsStore.getWorks().length,
      gallery: cmsStore.getGalleryItems().length,
      members: cmsStore.getArtists().length,
      faqs: cmsStore.getFaqs().length,
    };
  }, [activeSection, justSaved]);

  const renderSidebarNav = (closeMobile?: boolean) => (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 pt-3 pb-2 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#8E89A3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={sidebarQuery}
            onChange={(e) => setSidebarQuery(e.target.value)}
            placeholder="ค้นหาเมนูแอดมิน..."
            aria-label="ค้นหาเมนูแอดมิน"
            className="w-full h-9 pl-8 pr-3 rounded-xl bg-[#FAF9FC] dark:bg-[#0F0E15] border border-[#E8E5F1] dark:border-[#242033] text-xs text-[#22212A] dark:text-[#F4F3F8] placeholder:text-[#9C97AF] focus:outline-none focus:border-[#6D4AFF]"
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-5" aria-label="เมนู DevMODE">
        {filteredSidebarGroups.length === 0 ? (
          <p className="px-3 py-4 text-xs text-[#8E88A6] text-center">ไม่พบเมนูที่ค้นหา</p>
        ) : (
          filteredSidebarGroups.map((group) => (
            <div key={group.groupLabel} className="space-y-1">
              <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8D88A0] dark:text-[#7F7998]">
                {group.groupLabel}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  const unreadCount =
                    item.id === 'contact-inbox' && contactStats && contactStats.newCount > 0
                      ? contactStats.newCount
                      : 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => requestSectionChange(item.id, closeMobile)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#F1ECFF] dark:bg-[#241D3D] text-[#4930A8] dark:text-[#DFD5FF] font-semibold'
                          : 'text-[#5C586C] dark:text-[#AEA8C2] font-normal hover:bg-[#F5F3FA] dark:hover:bg-[#1B1729] hover:text-[#22212A] dark:hover:text-[#F4F3F8]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[#6D4AFF] dark:text-[#B9A7FF]' : ''
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-md bg-[#6D4AFF] text-white text-[10px] font-semibold tabular-nums shrink-0">
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </nav>
    </div>
  );

  const renderOverview = () => (
    <div className="space-y-6">
      {/* KPI Summary Grid (100% Real Server & CMS Data) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white dark:bg-[#14121C] border border-[#E6E3EF] dark:border-[#282438] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#777584] dark:text-[#A19DB2]">
            <span>ตารางงาน (#DICESCHEDULE)</span>
            <Calendar className="w-4 h-4 text-[#6D4AFF]" />
          </div>
          <p className="text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
            {overviewStats ? overviewStats.upcomingEvents : cmsCounts.schedules}
            <span className="text-xs font-normal text-[#8E88A6] ml-1.5">
              {overviewStats
                ? `กำลังจะถึง · ย้อนหลัง ${overviewStats.pastEvents}`
                : 'รายการ'}
            </span>
          </p>
          <button
            type="button"
            onClick={() => requestSectionChange('schedule')}
            className="text-[11px] font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>จัดการตารางงาน</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#14121C] border border-[#E6E3EF] dark:border-[#282438] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#777584] dark:text-[#A19DB2]">
            <span>ข่าวสาร & ผลงาน</span>
            <Newspaper className="w-4 h-4 text-[#6D4AFF]" />
          </div>
          <p className="text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
            {overviewStats ? overviewStats.publishedNews : cmsCounts.news}{' '}
            <span className="text-xs font-normal text-[#8E88A6]">ข่าว</span> /{' '}
            {overviewStats ? overviewStats.totalWorks : cmsCounts.works}{' '}
            <span className="text-xs font-normal text-[#8E88A6]">ผลงาน</span>
          </p>
          <p className="text-[11px] text-[#8E88A6] tabular-nums">
            {overviewStats && overviewStats.draftNews > 0
              ? `ฉบับร่าง ${overviewStats.draftNews} ข่าว · แกลเลอรี ${overviewStats.totalGalleryImages} รายการ`
              : `แกลเลอรี ${overviewStats ? overviewStats.totalGalleryImages : cmsCounts.gallery} รายการ`}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#14121C] border border-[#E6E3EF] dark:border-[#282438] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#777584] dark:text-[#A19DB2]">
            <span>ผู้เข้าชม & การมีส่วนร่วม</span>
            <Activity className="w-4 h-4 text-[#6D4AFF]" />
          </div>
          <p className="text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
            {overviewStats ? overviewStats.totalPageviews.toLocaleString() : '—'}
            <span className="text-xs font-normal text-[#8E88A6] ml-1.5">
              {overviewStats ? `(วันนี้ +${overviewStats.todayPageviews.toLocaleString()})` : 'Pageviews'}
            </span>
          </p>
          <p className="text-[11px] text-[#8E88A6] tabular-nums">
            {overviewStats
              ? `ยอดอ่าน ${overviewStats.totalEngagementViews.toLocaleString()} · ถูกใจ ${overviewStats.totalEngagementLikes.toLocaleString()}`
              : 'กำลังโหลดสถิติ...'}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#14121C] border border-[#E6E3EF] dark:border-[#282438] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#777584] dark:text-[#A19DB2]">
            <span>A Little Galaxy & ข้อความ</span>
            <Star className="w-4 h-4 text-[#6D4AFF]" />
          </div>
          <p className="text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
            {galaxyStarCount !== null ? galaxyStarCount.toLocaleString() : '—'}
            <span className="text-xs font-normal text-[#8E88A6] ml-1.5">
              ดวงดาว · {contactStats ? `${contactStats.newCount} ติดต่อใหม่` : ''}
            </span>
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => requestSectionChange('little-galaxy')}
              className="text-[11px] font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>จัดการดาว</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => requestSectionChange('contact-inbox')}
              className="text-[11px] font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>กล่องข้อความ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Organized Task Directory */}
      <div className="rounded-2xl bg-white dark:bg-[#14121C] border border-[#E6E3EF] dark:border-[#282438] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ECE9F4] dark:border-[#262236] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#22212A] dark:text-[#F4F3F8]">
              เลือกส่วนที่ต้องการแก้ไขได้ทันที
            </h2>
            <p className="text-xs text-[#777584] dark:text-[#A19DB2] mt-0.5">
              จัดหมวดหมู่ตามงานที่ใช้งานบ่อย เพื่อให้แอดมินเข้าถึงง่ายและไม่สับสน
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#ECE9F4] dark:divide-[#262236]">
          {SIDEBAR_GROUPS.filter((g) => g.groupLabel !== 'ภาพรวม').map((group) => (
            <div key={group.groupLabel} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#6D4AFF] dark:text-[#B9A7FF]">
                  {group.groupLabel}
                </h3>
                <span className="text-[11px] text-[#8E88A6] tabular-nums">
                  {group.items.length} เมนู
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  let metaText: string | null = null;
                  if (item.id === 'sections') {
                    metaText = `แสดง ${cmsCounts.visibleSections}/${cmsCounts.sectionsTotal} บล็อก`;
                  } else if (item.id === 'banners') {
                    metaText = `${cmsCounts.banners} แบนเนอร์`;
                  } else if (item.id === 'today-update') {
                    metaText = `${cmsCounts.todayUpdates} รายการ`;
                  } else if (item.id === 'notifications') {
                    metaText =
                      cmsCounts.customNotifications > 0
                        ? `${cmsCounts.customNotifications} แจ้งเตือนกำหนดเอง`
                        : 'ฟีดอัตโนมัติ & ท้ายเว็บ';
                  } else if (item.id === 'schedule') {
                    metaText = `${cmsCounts.schedules} งาน`;
                  } else if (item.id === 'news') {
                    metaText = `${cmsCounts.news} ข่าว`;
                  } else if (item.id === 'works') {
                    metaText = `${cmsCounts.works} ผลงาน`;
                  } else if (item.id === 'gallery') {
                    metaText = `${cmsCounts.gallery} รายการ`;
                  } else if (item.id === 'artists') {
                    metaText = `${cmsCounts.members} เมมเบอร์`;
                  } else if (item.id === 'faqs') {
                    metaText = `${cmsCounts.faqs} คำถาม`;
                  } else if (item.id === 'contact-inbox' && contactStats) {
                    metaText = `${contactStats.newCount} ข้อความใหม่`;
                  } else if (item.id === 'little-galaxy' && galaxyStarCount !== null) {
                    metaText = `${galaxyStarCount} ดวงดาว`;
                  } else if (item.id === 'admin-users') {
                    metaText = adminUser?.role === 'Super Admin' ? 'Super Admin Only' : 'จำกัดสิทธิ์';
                  }

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => requestSectionChange(item.id)}
                      className="text-left rounded-xl bg-[#FAF9FC] dark:bg-[#191625] hover:bg-[#F3EFFF] dark:hover:bg-[#231C3A] p-3.5 flex items-start gap-3 transition-colors cursor-pointer group"
                    >
                      <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#14121C] border border-[#E8E5F1] dark:border-[#2C2640] flex items-center justify-center shrink-0 text-[#6D4AFF] dark:text-[#B9A7FF]">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8] truncate group-hover:text-[#4930A8] dark:group-hover:text-[#DFD5FF]">
                            {item.label}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#9A95AC] group-hover:text-[#6D4AFF] group-hover:translate-x-0.5 transition-all shrink-0" />
                        </div>
                        <p className="text-[11px] text-[#777584] dark:text-[#A19DB2] mt-0.5 line-clamp-2 leading-relaxed">
                          {item.hint}
                        </p>
                        {metaText && (
                          <p className="text-[10px] font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] mt-1.5 tabular-nums">
                            {metaText}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F5FA] dark:bg-[#0D0C12] text-[#22212A] dark:text-[#F4F3F8] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col border-r border-[#E8E5F1] dark:border-[#242033] bg-white dark:bg-[#14121C] shrink-0 sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-[#E8E5F1] dark:border-[#242033] shrink-0">
          <img
            src={resolveAppAssetUrl('/assets/aistudio/DevPurple_42de2637.png')}
            alt="DevMODE"
            className="w-8 h-8 rounded-xl object-cover shrink-0 shadow-xs"
          />
          <div className="min-w-0">
            <span className="block font-semibold text-sm tracking-tight leading-none">
              DevMODE
            </span>
            <span className="block text-[10px] font-light text-[#8B869E] dark:text-[#8E88A6] mt-1 truncate">
              PRIZE FOR DICE Studio
            </span>
          </div>
        </div>

        {renderSidebarNav(false)}

        <div className="p-4 border-t border-[#E8E5F1] dark:border-[#242033] space-y-3 shrink-0">
          <div className="px-1">
            <p className="text-xs font-medium truncate">{adminUser?.displayName}</p>
            <p className="text-[11px] font-light text-[#6D4AFF] dark:text-[#B9A7FF] mt-0.5 truncate">
              {adminUser?.role} · {adminUser?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full h-9 rounded-xl border border-[#E8E5F1] dark:border-[#2A253B] text-xs font-normal text-[#6A6778] dark:text-[#A5A0B8] inline-flex items-center justify-center gap-1.5 hover:border-red-400/70 hover:text-red-500 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/45 backdrop-blur-xs"
          onClick={() => setMobileSidebarOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-76 max-w-[88vw] h-full bg-white dark:bg-[#14121C] border-r border-[#E8E5F1] dark:border-[#242033] flex flex-col"
          >
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#E8E5F1] dark:border-[#242033] shrink-0">
              <div className="flex items-center gap-2.5">
                <img
                  src={resolveAppAssetUrl('/assets/aistudio/DevPurple_42de2637.png')}
                  alt="DevMODE"
                  className="w-7 h-7 rounded-lg object-cover shrink-0"
                />
                <span className="font-semibold text-sm tracking-tight">DevMODE</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="ปิดเมนู"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#777584]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarNav(true)}
            <div className="p-4 border-t border-[#E8E5F1] dark:border-[#242033] space-y-3 shrink-0">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-[#948FA5] dark:text-[#736D8A] mb-1.5">
                  ภาษาหน้าแอดมิน (8 ภาษา)
                </p>
                <div className="grid grid-cols-4 gap-1" data-no-translate>
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => setLang(opt.code)}
                      className={`h-7 rounded-lg text-[10px] font-mono font-semibold border transition-colors cursor-pointer ${
                        lang === opt.code
                          ? 'bg-[#6D4AFF] border-[#6D4AFF] text-white'
                          : 'border-[#E8E5F1] dark:border-[#2A253B] text-[#6A6778] dark:text-[#A5A0B8]'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                className="w-full h-9 rounded-xl border border-[#E8E5F1] dark:border-[#2A253B] text-xs font-normal text-[#6A6778] dark:text-[#A5A0B8] inline-flex items-center justify-center gap-1.5 hover:text-red-500 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-8 border-b border-[#E8E5F1] dark:border-[#242033] bg-white/90 dark:bg-[#14121C]/90 backdrop-blur-md flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="เปิดเมนูผู้ดูแล"
              className="lg:hidden w-9 h-9 rounded-xl border border-[#E8E5F1] dark:border-[#242033] inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm truncate">
              <button
                type="button"
                onClick={() => requestSectionChange('overview')}
                className="text-[#8B869E] dark:text-[#8E88A6] hover:text-[#6D4AFF] font-normal cursor-pointer"
              >
                DevMODE
              </button>
              <span className="text-[#C6C1D8] dark:text-[#3A3450]">/</span>
              <span className="hidden sm:inline text-[#8B869E] dark:text-[#8E88A6] font-light">
                {activeGroup}
              </span>
              <span className="hidden sm:inline text-[#C6C1D8] dark:text-[#3A3450]">/</span>
              <span className="font-semibold text-[#22212A] dark:text-[#F4F3F8] truncate">
                {activeLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {justSaved && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>บันทึกแล้ว</span>
              </span>
            )}
            <div className="relative" ref={langMenuRef}>
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                aria-label="เลือกภาษา (8 ภาษา)"
                aria-expanded={langMenuOpen}
                className="h-9 px-2.5 rounded-xl border border-[#E8E5F1] dark:border-[#242033] inline-flex items-center gap-1.5 text-xs font-medium text-[#4930A8] dark:text-[#DFD5FF] hover:border-[#6D4AFF] transition-colors cursor-pointer"
                data-no-translate
              >
                <Globe className="w-4 h-4 text-[#6D4AFF]" />
                <span className="font-mono">{getLanguageOption(lang).shortLabel}</span>
              </button>
              {langMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-48 rounded-2xl bg-white dark:bg-[#161322] border border-[#E6E3EF] dark:border-[#2C2640] shadow-xl p-1.5 z-50"
                  data-no-translate
                >
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const active = lang === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => {
                          setLang(opt.code);
                          setLangMenuOpen(false);
                        }}
                        className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#F1ECFF] dark:bg-[#241D3D] text-[#4930A8] dark:text-[#DFD5FF] font-semibold'
                            : 'text-[#4C485C] dark:text-[#CEC9DE] hover:bg-[#F5F3FA] dark:hover:bg-[#1E1A2E]'
                        }`}
                      >
                        <span>
                          <span className="font-mono font-semibold mr-2 text-[#6D4AFF] dark:text-[#B9A7FF]">
                            {opt.shortLabel}
                          </span>
                          {opt.label}
                        </span>
                        {active && <Check className="w-3.5 h-3.5 text-[#6D4AFF]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
              className="w-9 h-9 rounded-xl border border-[#E8E5F1] dark:border-[#242033] inline-flex items-center justify-center text-[#777584] dark:text-[#A19DB2] hover:text-[#22212A] dark:hover:text-[#F4F3F8] transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={requestNavigateHome}
              className="h-9 px-3.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5635E0] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>ดูผลบนหน้าเว็บ</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {syncWarning && (
          <div className="mx-5 sm:mx-8 lg:mx-10 mt-4 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3">
            <span>
              ยังซิงก์ข้อมูลไปยังเซิร์ฟเวอร์ไม่สำเร็จ (ข้อมูลยังอยู่ในเครื่องนี้) — กรุณากด “กดเซฟยืนยันบันทึกลงเว็บไซต์” อีกครั้ง หรือเข้าสู่ระบบแอดมินใหม่
            </span>
            <button
              type="button"
              onClick={() => setSyncWarning(false)}
              className="shrink-0 font-semibold hover:underline cursor-pointer"
            >
              ปิด
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 lg:p-10 max-w-5xl w-full mx-auto space-y-5">
          {/* Active Section Context Strip */}
          {activeSection !== 'overview' && activeItem && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F2EEFF] dark:bg-[#1B162D] border border-[#E2DAFF] dark:border-[#2F274F] px-4 py-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#4930A8] dark:text-[#DFD5FF]">
                  {activeItem.label}
                </p>
                <p className="text-[11px] text-[#665F80] dark:text-[#B5AED0] mt-0.5">
                  {activeItem.hint}
                </p>
              </div>
              <button
                type="button"
                onClick={() => requestSectionChange('overview')}
                className="h-8 px-3 rounded-xl bg-white dark:bg-[#14121C] border border-[#DDD5F5] dark:border-[#342C54] text-[11px] font-semibold text-[#4930A8] dark:text-[#D5C9FF] inline-flex items-center gap-1.5 hover:border-[#6D4AFF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>กลับหน้าภาพรวม</span>
              </button>
            </div>
          )}

          {activeSection === 'overview' && renderOverview()}
          {activeSection === 'sections' && <AdminHomepageSectionsManager />}
          {activeSection === 'banners' && <AdminHeroBannersManager />}
          {activeSection === 'today-update' && <AdminTodayUpdateManager />}
          {activeSection === 'notifications' && (
            <Suspense
              fallback={
                <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-8 text-center text-xs text-[#777584]">
                  กำลังโหลดระบบจัดการการแจ้งเตือนและอัปเดตล่าสุด...
                </div>
              }
            >
              <AdminNotificationManager onJumpSection={(id) => requestSectionChange(id)} />
            </Suspense>
          )}
          {activeSection === 'dice-stage' && <AdminDiceStageManager />}
          {activeSection === 'news' && <AdminNewsManager />}
          {activeSection === 'schedule' && <AdminScheduleManager />}
          {activeSection === 'works' && <AdminWorksManager />}
          {activeSection === 'gallery' && <AdminGalleryManager />}
          {activeSection === 'artists' && <AdminArtistsManager />}
          {activeSection === 'faqs' && <AdminFaqsManager />}
          {activeSection === 'little-galaxy' && (
            <Suspense
              fallback={
                <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-8 text-center text-xs text-[#777584]">
                  กำลังโหลดสตูดิโอจัดการ A Little Galaxy for DICE...
                </div>
              }
            >
              <AdminGalaxyManager />
            </Suspense>
          )}
          {activeSection === 'contact-inbox' && (
            <Suspense
              fallback={
                <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-8 text-center text-xs text-[#777584]">
                  กำลังโหลดกล่องข้อความติดต่อ...
                </div>
              }
            >
              <AdminContactInbox />
            </Suspense>
          )}
          {activeSection === 'letter-to-sonray' && (
            <AdminPageBlocksManager fixedPageKey="letter-to-sonray" />
          )}
          {activeSection === 'page-blocks' && <AdminPageBlocksManager />}
          {activeSection === 'ext-chart' && (
            <Suspense
              fallback={
                <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-8 text-center text-xs text-[#777584]">
                  กำลังโหลดคอนโซลจัดการ DICE CHART...
                </div>
              }
            >
              <AdminDiceChartConsole />
            </Suspense>
          )}
          {activeSection === 'ext-live' && (
            <Suspense
              fallback={
                <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-8 text-center text-xs text-[#777584]">
                  กำลังโหลดระบบจัดการ DICE LIVE COUNT...
                </div>
              }
            >
              <AdminMvCounterManager />
            </Suspense>
          )}
          {activeSection === 'menus' && <AdminMenusManager />}
          {activeSection === 'spotlights' && <AdminSpotlightsManager />}
          {activeSection === 'translations' && <AdminTranslationsManager />}
          {activeSection === 'install-tutorial' && (
            <Suspense
              fallback={
                <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-8 text-center text-xs text-[#777584]">
                  กำลังโหลดสตูดิโอภาพคู่มือติดตั้งแอป...
                </div>
              }
            >
              <AdminInstallTutorialStudio />
            </Suspense>
          )}
          {activeSection === 'status-center' && (
            <Suspense
              fallback={
                <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-8 text-center text-xs text-[#777584]">
                  กำลังโหลดระบบจัดการประกาศและ Changelog...
                </div>
              }
            >
              <AdminStatusCenterManager />
            </Suspense>
          )}
          {activeSection === 'audit-backup' && (
            <Suspense
              fallback={
                <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-8 text-center text-xs text-[#777584]">
                  กำลังโหลดประวัติการแก้ไขและระบบสำรองข้อมูล...
                </div>
              }
            >
              <AdminAuditBackupManager />
            </Suspense>
          )}
          {activeSection === 'admin-users' && (
            <Suspense
              fallback={
                <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-8 text-center text-xs text-[#777584]">
                  กำลังโหลดระบบจัดการบัญชีผู้ใช้...
                </div>
              }
            >
              <AdminUsersManager />
            </Suspense>
          )}
          {activeSection === 'settings' && <AdminSiteSettingsManager />}
        </main>
      </div>

      <AdminUnsavedLeaveDialog
        open={pendingLeave !== null}
        onStay={() => setPendingLeave(null)}
        onDiscardAndSwitch={() => {
          const target = pendingLeave;
          setPendingLeave(null);
          if (!target) return;
          setDirty(false);
          if (target.type === 'home') {
            onNavigateHome();
          } else {
            setActiveSection(target.id);
          }
        }}
      />
    </div>
  );
}
