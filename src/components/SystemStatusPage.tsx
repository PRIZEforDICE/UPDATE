import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Database,
  Globe,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { DiceMark, DicePrismStrip } from './DiceMark';
import { PageCustomBlocks, usePageContent } from './PageCustomBlocks';

interface ServiceStatusItem {
  status: 'operational' | 'degraded';
  label: string;
  configured?: boolean;
  fileExists?: boolean;
  starCount?: number;
}

interface SystemStatusPayload {
  status: 'ok' | 'degraded';
  checkedAt: string;
  uptimeSeconds?: number;
  memoryMb?: number;
  services?: {
    webApi?: ServiceStatusItem;
    cmsStore?: ServiceStatusItem;
    supabaseAuth?: ServiceStatusItem;
    supabaseStorage?: ServiceStatusItem;
    littleGalaxy?: ServiceStatusItem;
    searchAndSeo?: ServiceStatusItem;
  };
  metrics?: {
    totalNews: number;
    totalSchedules: number;
    totalWorks: number;
    totalGalleryItems: number;
    totalMembers: number;
    totalFaqs: number;
    totalGalaxyStars: number;
  };
}

interface SystemStatusPageProps {
  onNavigate: (path: string) => void;
}

function formatUptime(seconds?: number, isEn?: boolean): string {
  if (typeof seconds !== 'number' || seconds < 0) return '—';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return isEn ? `${days}d ${hours}h` : `${days} วัน ${hours} ชม.`;
  if (hours > 0) return isEn ? `${hours}h ${mins}m` : `${hours} ชม. ${mins} นาที`;
  return isEn ? `${mins}m` : `${mins} นาที`;
}

export function SystemStatusPage({ onNavigate }: SystemStatusPageProps) {
  const { isEn } = useLanguage();
  const [data, setData] = useState<SystemStatusPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const pageContent = usePageContent('status', {
    eyebrow: 'PRIZE FOR DICE · SYSTEM STATUS',
    heading: isEn ? 'Website Service Status' : 'สถานะการทำงานของเว็บไซต์',
    subtitle: isEn
      ? 'Real-time availability check for web services, content storage, authentication, A Little Galaxy 3D, and search indexing.'
      : 'ตรวจสอบความพร้อมใช้งานของบริการหลัก ระบบสมาชิก คลังข้อมูล A Little Galaxy และระบบค้นหาแบบเรียลไทม์',
  });

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch('/api/status', { cache: 'no-store' });
      if (!res.ok) throw new Error('status_failed');
      const json = (await res.json()) as SystemStatusPayload;
      setData(json);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  if (pageContent.isHidden) return null;

  const isHealthy = !error && data?.status === 'ok';
  const checkedTime = data?.checkedAt
    ? new Date(data.checkedAt).toLocaleString(isEn ? 'en-US' : 'th-TH', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '—';

  const serviceCards = [
    {
      key: 'webApi',
      icon: Server,
      title: isEn ? 'Web Platform & API' : 'ระบบเว็บไซต์และ API หลัก',
      desc: isEn
        ? 'Serves pages, dynamic metadata, and content feeds cleanly.'
        : 'ให้บริการหน้าเว็บไซต์ ระบบแสดงผล และ API หลักทั้งหมด',
      status: data?.services?.webApi?.status ?? (error ? 'degraded' : 'operational'),
    },
    {
      key: 'cmsStore',
      icon: Database,
      title: isEn ? 'CMS & Content Backup' : 'ระบบจัดการข้อมูลและไฟล์สำรอง',
      desc: isEn
        ? 'Stores schedules, news, works, members, and FAQs.'
        : 'จัดเก็บข่าวสาร ตารางงาน ผลงาน สมาชิก และคำถาม FAQ',
      status: data?.services?.cmsStore?.status ?? (error ? 'degraded' : 'operational'),
    },
    {
      key: 'supabaseAuth',
      icon: ShieldCheck,
      title: isEn ? 'Member & Admin Authentication' : 'ระบบสมาชิกและการยืนยันตัวตน',
      desc: isEn
        ? 'Handles account sign-in, security roles, and cloud sync.'
        : 'ระบบเข้าสู่ระบบสมาชิก การตรวจสอบสิทธิ์ และการซิงก์ข้อมูล',
      status: data?.services?.supabaseAuth?.status ?? 'degraded',
    },
    {
      key: 'littleGalaxy',
      icon: Sparkles,
      title: 'A Little Galaxy for DICE',
      desc: isEn
        ? 'Interactive 3D galaxy stars, search, and live star submission.'
        : 'ระบบกาแล็กซี 3 มิติ ส่งข้อความดาว และค้นหาดาวของฉัน',
      status: data?.services?.littleGalaxy?.status ?? 'operational',
    },
    {
      key: 'searchAndSeo',
      icon: Globe,
      title: isEn ? 'Search, Sitemap & Feed' : 'ระบบค้นหาและดัชนีเว็บไซต์',
      desc: isEn
        ? 'Global content search across DICE news, works, gallery, and FAQs.'
        : 'ระบบค้นหาข้อมูลข่าว ตารางงาน ผลงาน คลังภาพ และ Sitemap',
      status: data?.services?.searchAndSeo?.status ?? 'operational',
    },
    {
      key: 'supabaseStorage',
      icon: Activity,
      title: isEn ? 'Cloud Media Mirroring' : 'ระบบสำรองไฟล์สื่อบนคลาวด์',
      desc: isEn
        ? 'Background backup for fan gallery uploads and media assets.'
        : 'สำรองรูปภาพและวิดีโอที่อัปโหลดเพื่อความเสถียรของข้อมูล',
      status: data?.services?.supabaseStorage?.status ?? 'degraded',
    },
  ];

  const metricTiles = [
    { label: isEn ? 'News Articles' : 'ข่าวสาร', value: data?.metrics?.totalNews },
    { label: isEn ? 'Schedule Events' : 'ตารางงาน', value: data?.metrics?.totalSchedules },
    { label: isEn ? 'Works & Singles' : 'ผลงานเพลง', value: data?.metrics?.totalWorks },
    { label: isEn ? 'Gallery Media' : 'คลังภาพ & คลิป', value: data?.metrics?.totalGalleryItems },
    { label: isEn ? 'DICE Members' : 'สมาชิก DICE', value: data?.metrics?.totalMembers },
    { label: isEn ? 'Galaxy Stars' : 'ดวงดาว Galaxy', value: data?.metrics?.totalGalaxyStars },
  ];

  return (
    <section className="pt-20 sm:pt-28 pb-12 sm:pb-16">
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 space-y-6 sm:space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-[#EFEAFF] dark:bg-[#2A214B] hover:bg-[#E2D8FF] text-[#4930A8] dark:text-[#EFEAFF] border border-[#6D4AFF]/25 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isEn ? 'Back to Home' : 'กลับหน้าหลัก'}</span>
          </button>
          <DicePrismStrip size="xs" />
        </div>

        {/* Hero Status Banner */}
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-white/82 dark:bg-[#15131E]/82 backdrop-blur-xl border border-[#E2DCFF] dark:border-[#2C2645] p-5 sm:p-8 space-y-5 shadow-[0_20px_54px_-24px_rgba(109,74,255,0.22)]">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#6D4AFF] via-[#0EA5E9] to-[#F43F5E]"
          />
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <p className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-wider text-[#6D4AFF] dark:text-[#B9A7FF]">
                <DiceMark className="w-4 h-4" pips={6} colorful />
                <span>{pageContent.eyebrow}</span>
              </p>
              <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
                {pageContent.heading}
              </h1>
              <p className="text-xs sm:text-sm text-[#6E6A7C] dark:text-[#A19DB2] max-w-2xl leading-relaxed">
                {pageContent.subtitle}
              </p>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadStatus()}
              className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#EFEAFF] dark:bg-[#2A214B] hover:bg-[#E2D8FF] text-[#4930A8] dark:text-[#EFEAFF] border border-[#6D4AFF]/25 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-55 shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{isEn ? 'Refresh' : 'ตรวจสอบอีกครั้ง'}</span>
            </button>
          </div>

          <div
            className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              isHealthy
                ? 'bg-emerald-50/80 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-200'
                : 'bg-amber-50/80 dark:bg-amber-950/25 border-amber-200 dark:border-amber-900/50 text-amber-900 dark:text-amber-200'
            }`}
          >
            <div className="flex items-center gap-3">
              {isHealthy ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <TriangleAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              )}
              <div>
                <p className="text-sm font-bold">
                  {loading
                    ? isEn
                      ? 'Checking platform services...'
                      : 'กำลังตรวจสอบสถานะระบบ...'
                    : isHealthy
                      ? isEn
                        ? 'All Core Systems Operational'
                        : 'ระบบหลักทั้งหมดพร้อมให้บริการตามปกติ'
                      : isEn
                        ? 'Partial Cloud Sync Notice'
                        : 'ระบบเว็บไซต์ใช้งานได้ปกติ (บางส่วนเชื่อมต่อคลาวด์จำกัด)'}
                </p>
                <p className="text-xs opacity-85 mt-0.5">
                  {isEn ? 'Last checked:' : 'อัปเดตล่าสุด:'} {checkedTime} ·{' '}
                  {isEn ? 'Server uptime:' : 'ระยะเวลาทำงาน:'} {formatUptime(data?.uptimeSeconds, isEn)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Service Health Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {serviceCards.map((svc) => {
            const Icon = svc.icon;
            const ok = svc.status === 'operational';
            return (
              <div
                key={svc.key}
                className="rounded-3xl bg-white/80 dark:bg-[#15131E]/80 backdrop-blur-xl border border-[#E6E3EF] dark:border-[#2C2645] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="w-9 h-9 rounded-2xl bg-[#EFEAFF] dark:bg-[#2A214B] text-[#6D4AFF] dark:text-[#D5C9FF] inline-flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                      ok
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {ok
                      ? isEn
                        ? 'Operational'
                        : 'ปกติ'
                      : isEn
                        ? 'Standby'
                        : 'สำรองในเครื่อง'}
                  </span>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8]">
                    {svc.title}
                  </h2>
                  <p className="text-xs text-[#6E6A7C] dark:text-[#A19DB2] mt-1 leading-relaxed">
                    {svc.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Content Index Counts */}
        <div className="rounded-3xl bg-white/80 dark:bg-[#15131E]/80 backdrop-blur-xl border border-[#E6E3EF] dark:border-[#2C2645] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
              {isEn ? 'Live Platform Index' : 'สรุปข้อมูลที่พร้อมให้บริการบนเว็บไซต์'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/help')}
              className="text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline cursor-pointer"
            >
              {isEn ? 'Open Help & FAQ →' : 'เปิดศูนย์ช่วยเหลือ & FAQ →'}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {metricTiles.map((tile) => (
              <div
                key={tile.label}
                className="rounded-2xl bg-[#FAF9FC] dark:bg-[#191625] border border-[#EAE6F6] dark:border-[#2B2542] p-3.5 text-center"
              >
                <p className="text-xl font-bold text-[#6D4AFF] dark:text-[#C5B6FF] tabular-nums">
                  {typeof tile.value === 'number' ? tile.value.toLocaleString() : '—'}
                </p>
                <p className="text-[11px] text-[#6E6A7C] dark:text-[#A19DB2] mt-1">
                  {tile.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <PageCustomBlocks pageKey="status" onNavigate={onNavigate} />
      </div>
    </section>
  );
}
