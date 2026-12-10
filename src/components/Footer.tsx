import { Check, Globe } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { getLanguageOption, LANGUAGE_OPTIONS, useLanguage } from '../context/LanguageContext';
import { cmsStore } from '../services/cmsStore';
import { LOCKED_COPYRIGHT, MegaMenuColumn, SiteSettings } from '../types/cms';
import { resolveOptimizedImageUrl } from '../utils/assetUrl';
import { formatFooterLastUpdated } from '../utils/notifications';
import { DiceMark, DicePrismStrip } from './DiceMark';
import { PWAInstallButton } from './PWAInstallControls';

interface FooterProps {
  settings: SiteSettings;
  columns: MegaMenuColumn[];
  lastUpdatedOverride?: string;
  onNavigate: (href: string) => void;
  onOpenAdmin: () => void;
}

const DEFAULT_LAST_UPDATED_TS = new Date(2026, 10, 30, 12, 0, 0).getTime();

export function Footer({
  settings,
  columns,
  lastUpdatedOverride,
  onNavigate,
  onOpenAdmin,
}: FooterProps) {
  const { lang, setLang, isEn } = useLanguage();
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: PointerEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setIsLangMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsLangMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const latestTs = cmsStore.getLastUpdatedTimestamp() || DEFAULT_LAST_UPDATED_TS;
  const resolvedOverride =
    lastUpdatedOverride ?? cmsStore.getNotificationCenterConfig().lastUpdatedOverride;
  const formattedUpdatedAt = formatFooterLastUpdated({
    override: resolvedOverride,
    fallbackTs: latestTs,
    locale: getLanguageOption(lang).locale,
  });

  return (
    <footer
      id="footer"
      className="pfd-cv-section relative bg-[#F7F7FA] dark:bg-[#0B0A10] border-t border-[#E6E3EF] dark:border-[#282438] pt-12 sm:pt-16 pb-[max(3rem,calc(3rem+env(safe-area-inset-bottom)))] sm:pb-[max(4rem,calc(4rem+env(safe-area-inset-bottom)))]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[3px] bg-[linear-gradient(to_right,#6D4AFF,#0EA5E9,#F43F5E,#F59E0B,#10B981)]"
      />

      {/* Translucent Black Two-Dice (6 and 5) Watermark Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0 text-[#111018] dark:text-[#F4F3F8]"
      >
        <div className="absolute -bottom-8 -right-4 sm:right-12 flex items-end gap-5 opacity-[0.065] dark:opacity-[0.08]">
          <div className="-rotate-12 transform">
            <DiceMark className="w-36 h-36 sm:w-44 sm:h-44" pips={6} colorful={false} mono />
          </div>
          <div className="rotate-12 -translate-y-4 transform">
            <DiceMark className="w-32 h-32 sm:w-40 sm:h-40" pips={5} colorful={false} mono />
          </div>
        </div>
        <div className="hidden lg:flex absolute -top-10 left-6 items-center gap-3 opacity-[0.04] dark:opacity-[0.055] rotate-6">
          <DiceMark className="w-24 h-24" pips={6} colorful={false} mono />
          <DiceMark className="w-24 h-24" pips={5} colorful={false} mono />
        </div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Responsive Brand & Artist Logos + Black Dice Strip */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3.5">
              {settings.websiteLogo.includes('PRIZEFORDICEBKnoBG') || settings.websiteLogo.includes('PRIZEFORDICEWTnoBG') ? (
                <div className="relative h-9 sm:h-10 w-[94px] sm:w-[106px] overflow-hidden flex items-center justify-center">
                  <img
                    src={resolveOptimizedImageUrl('/assets/aistudio/PRIZEFORDICEBKnoBG_f582355f.png', 480)}
                    alt={settings.websiteName}
                    loading="lazy"
                    decoding="async"
                    className="block dark:hidden w-[124px] sm:w-[138px] aspect-square max-w-none object-contain"
                  />
                  <img
                    src={resolveOptimizedImageUrl('/assets/aistudio/PRIZEFORDICEWTnoBG_29681887.png', 480)}
                    alt={settings.websiteName}
                    loading="lazy"
                    decoding="async"
                    className="hidden dark:block w-[124px] sm:w-[138px] aspect-square max-w-none object-contain"
                  />
                </div>
              ) : (
                <img
                  src={resolveOptimizedImageUrl(settings.websiteLogo, 480)}
                  alt={settings.websiteName}
                  loading="lazy"
                  decoding="async"
                  className="h-9 sm:h-10 w-auto max-w-[152px] object-contain dark:invert"
                />
              )}
              <span className="text-[#E6E3EF] dark:text-[#282438] text-lg font-light">|</span>
              <img
                src={resolveOptimizedImageUrl(settings.artistLogo, 160)}
                alt={settings.artistGroupName}
                loading="lazy"
                decoding="async"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover"
              />
            </div>
            <DicePrismStrip
              size="sm"
              mono
              className="text-[#111018] dark:text-[#F4F3F8]"
            />
            <p className="text-sm font-medium bg-gradient-to-r from-[#6D4AFF] via-[#D946EF] to-[#0EA5E9] bg-clip-text text-transparent">
              {settings.tagline}
            </p>
            <p className="text-xs sm:text-sm leading-relaxed text-[#777584] dark:text-[#A19DB2]">
              {settings.description}
            </p>
            <p className="text-xs text-[#5E5B6B] dark:text-[#B4AFC8]">
              {isEn ? 'Contact:' : 'ติดต่อเว็บไซต์:'}{' '}
              <a
                href={`mailto:${settings.contactEmail || 'contact@prizefordice.com'}`}
                className="font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline"
              >
                {settings.contactEmail || 'contact@prizefordice.com'}
              </a>
            </p>
            <div className="pt-1">
              <PWAInstallButton variant="footer" />
            </div>
          </div>

          {/* Sitemap Columns */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
            {columns.map((col) => {
              return (
                <div
                  key={col.id}
                  className="space-y-3 min-w-0"
                >
                  {col.href.startsWith('http') ? (
                    <a
                      href={col.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-xs font-bold text-[#22212A] dark:text-[#F4F3F8] hover:text-[#6D4AFF] dark:hover:text-[#B9A7FF] transition-colors text-left"
                    >
                      {col.heading}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate(col.href)}
                      className="text-xs font-bold text-[#22212A] dark:text-[#F4F3F8] hover:text-[#6D4AFF] dark:hover:text-[#B9A7FF] transition-colors cursor-pointer text-left"
                    >
                      {col.heading}
                    </button>
                  )}
                  <ul className="space-y-2">
                      {col.links
                        .filter((l) => l.isVisible && l.id !== 'mm-all-correspondence')
                        .map((link) => {
                          const isExternal = link.href.startsWith('http');
                          return (
                            <li key={link.id} className="min-w-0">
                              <a
                                href={link.href}
                                target={isExternal ? '_blank' : undefined}
                                rel={isExternal ? 'noreferrer' : undefined}
                                onClick={(e) => {
                                  if (!isExternal) {
                                    e.preventDefault();
                                    onNavigate(link.href);
                                  }
                                }}
                                className="block truncate text-xs text-[#777584] dark:text-[#A19DB2] hover:text-[#6D4AFF] dark:hover:text-[#B9A7FF] transition-colors"
                              >
                                {link.label}
                              </a>
                            </li>
                          );
                        })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>

        {/* Locked Copyright, Legal Links, Cookie Settings, Official Socials & Language Dropdown Matching Top Menu */}
        <div className="pt-6 border-t border-[#E6E3EF] dark:border-[#282438] space-y-4 text-xs text-[#777584] dark:text-[#A19DB2]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="font-medium">{LOCKED_COPYRIGHT}</p>
              <span aria-hidden="true" className="hidden sm:inline text-[#D6D1E6] dark:text-[#342C54]">
                |
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="/about"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/about');
                  }}
                  className="hover:text-[#6D4AFF] dark:hover:text-[#B9A7FF] hover:underline transition-colors whitespace-nowrap shrink-0"
                >
                  {isEn ? 'About' : 'เกี่ยวกับเว็บ'}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/contact');
                  }}
                  className="hover:text-[#6D4AFF] dark:hover:text-[#B9A7FF] hover:underline transition-colors whitespace-nowrap shrink-0"
                >
                  {isEn ? 'Contact' : 'ติดต่อเรา'}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="/terms"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/terms');
                  }}
                  className="hover:text-[#6D4AFF] dark:hover:text-[#B9A7FF] hover:underline transition-colors whitespace-nowrap shrink-0"
                >
                  {isEn ? 'Terms of Service' : 'ข้อกำหนดการใช้งาน'}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="/privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/privacy');
                  }}
                  className="hover:text-[#6D4AFF] dark:hover:text-[#B9A7FF] hover:underline transition-colors whitespace-nowrap shrink-0"
                >
                  {isEn ? 'Privacy Policy' : 'นโยบายความเป็นส่วนตัว'}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="/disclaimer"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/disclaimer');
                  }}
                  className="hover:text-[#6D4AFF] dark:hover:text-[#B9A7FF] hover:underline transition-colors whitespace-nowrap shrink-0"
                >
                  {isEn ? 'Disclaimer' : 'ข้อจำกัดความรับผิดชอบ'}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="/copyright"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/copyright');
                  }}
                  className="hover:text-[#6D4AFF] dark:hover:text-[#B9A7FF] hover:underline transition-colors whitespace-nowrap shrink-0"
                >
                  {isEn ? 'Copyright Policy' : 'นโยบายลิขสิทธิ์'}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="/help"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/help');
                  }}
                  className="hover:text-[#6D4AFF] dark:hover:text-[#B9A7FF] hover:underline transition-colors whitespace-nowrap shrink-0"
                >
                  {isEn ? 'Help' : 'ช่วยเหลือ'}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="/status"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/status');
                  }}
                  className="hover:text-[#6D4AFF] dark:hover:text-[#B9A7FF] hover:underline transition-colors whitespace-nowrap shrink-0"
                >
                  {isEn ? 'System Status' : 'สถานะเว็บ'}
                </a>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event('pfd-open-cookie-settings'))}
                  className="hover:text-[#6D4AFF] dark:hover:text-[#B9A7FF] hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isEn ? 'Cookie Settings' : 'จัดการคุกกี้'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {settings.socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 rounded-full bg-[#EFEAFF] dark:bg-[#241C42] border border-[#6D4AFF]/20 text-[#4930A8] dark:text-[#D5C9FF] hover:bg-[#E2D8FF] dark:hover:bg-[#312659] transition-colors"
                >
                  {social.label}: <span className="font-semibold">{social.handle}</span>
                </a>
              ))}

              {/* Language Switcher Matching Top Menu Dropdown */}
              <div ref={langMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsLangMenuOpen((prev) => !prev)}
                  aria-expanded={isLangMenuOpen}
                  aria-label={isEn ? `Change language (${lang.toUpperCase()})` : `เปลี่ยนภาษา (${lang.toUpperCase()})`}
                  title={isEn ? 'Switch language' : 'สลับภาษาเว็บไซต์'}
                  className={`inline-flex items-center justify-center w-9 h-9 rounded-full border transition-colors cursor-pointer ${
                    isLangMenuOpen
                      ? 'border-[#6D4AFF] bg-[#6D4AFF] text-white shadow-xs'
                      : 'border-[#6D4AFF]/25 dark:border-[#9E87FF]/30 bg-[#EFEAFF] dark:bg-[#2A214B] hover:bg-[#E2D8FF] dark:hover:bg-[#372B63] text-[#4930A8] dark:text-[#EFEAFF]'
                  }`}
                >
                  <Globe className="w-[18px] h-[18px] shrink-0" />
                </button>

                <AnimatePresence>
                  {isLangMenuOpen && (
                    <motion.div
                      key="footer-lang-menu"
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.96 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 bottom-full mb-2 w-52 max-h-80 overflow-y-auto rounded-2xl bg-white/92 dark:bg-[#191529]/95 backdrop-blur-xl border border-[#E2DCFF] dark:border-[#322B4A] shadow-2xl p-1.5 z-50"
                    >
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#8E89A3] dark:text-[#8E88A8]">
                        {isEn ? 'Language' : 'เลือกภาษา'}
                      </p>
                      {LANGUAGE_OPTIONS.map((opt) => (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => {
                            setLang(opt.code);
                            setIsLangMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors mt-0.5 first:mt-0 ${
                            lang === opt.code
                              ? 'bg-[#6D4AFF]/88 text-white'
                              : 'text-[#22212A] dark:text-[#F4F3F8] hover:bg-[#EFEAFF]/70 dark:hover:bg-[#2A214B]/70'
                          }`}
                        >
                          <span className="truncate">
                            {opt.nativeLabel} ({opt.shortLabel})
                          </span>
                          {lang === opt.code && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <p className="text-[11px] leading-relaxed text-[#777584] dark:text-[#9691A8] max-w-4xl">
              {isEn
                ? 'PRIZEFORDICE.COM is an independent fan-made website and is not affiliated with, endorsed by, or officially associated with DICE or their management. All rights to third-party content belong to their respective owners.'
                : 'PRIZEFORDICE.COM เป็นเว็บไซต์แฟนคลับอิสระที่จัดทำขึ้นเพื่อสนับสนุนและเผยแพร่ข้อมูลเกี่ยวกับ DICE โดยไม่ได้มีความเกี่ยวข้องอย่างเป็นทางการกับศิลปิน ค่ายเพลง หรือต้นสังกัดแต่อย่างใด ลิขสิทธิ์ของเนื้อหาและผลงานที่เป็นของบุคคลที่สามเป็นของเจ้าของสิทธิ์นั้น ๆ'}
            </p>
            <div className="flex items-center gap-2 whitespace-nowrap shrink-0 sm:justify-end">
              <p className="text-[11px] text-[#777584] dark:text-[#9691A8] tabular-nums">
                {isEn
                  ? `Last updated: ${formattedUpdatedAt}`
                  : `อัปเดตเว็บไซต์ล่าสุด: ${formattedUpdatedAt}`}
              </p>
              <a
                href="/letter-to-sonray"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/letter-to-sonray');
                }}
                className="text-[10px] font-normal text-[#777584]/45 dark:text-[#9691A8]/40 hover:text-[#777584]/85 dark:hover:text-[#9691A8]/80 transition-colors"
              >
                · จดหมายถึงซันเรย์
              </a>
              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label="Admin Portal"
                className="text-[10px] font-normal text-[#777584]/40 dark:text-[#9691A8]/35 hover:text-[#777584]/80 dark:hover:text-[#9691A8]/75 cursor-pointer transition-colors"
              >
                · Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
