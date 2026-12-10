import { motion } from 'motion/react';
import { ArrowRight, Calendar, Dices } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { SiteSettings } from '../types/cms';
import { resolveAppAssetUrl, resolveOptimizedImageUrl } from '../utils/assetUrl';
import { DicePrismStrip } from './DiceMark';
import { PageCustomBlocks, usePageContent } from './PageCustomBlocks';

interface AboutWebsitePageProps {
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

export function AboutWebsitePage({ settings, onNavigate }: AboutWebsitePageProps) {
  const { isEn } = useLanguage();
  const about = settings.aboutWebsite;

  const pageContent = usePageContent('about', {
    eyebrow: 'PRIZEFORDICE.COM',
    heading: isEn ? "Hello P'PRIZE! About Our Website" : 'สวัสดีพี่ไพรซ์! รู้จักเว็บไซต์ PRIZE FOR DICE ของเรากันค้าบ',
    subtitle: isEn
      ? "Nong Web-PRIZE and our fan team built PRIZEFORDICE.COM to gather DICE news, schedules, and works so P'PRIZE and newcomers can cheer together easily."
      : about?.lead ||
        'น้องเว็บไพรซ์และทีมแฟนคลับจัดทำ PRIZEFORDICE.COM ขึ้นมาเพื่อรวบรวมข่าวสาร ตารางงาน และผลงานของน้องไดซ์ ให้พี่ไพรซ์และคนที่สนใจได้ติดตามกันอย่างสะดวกและอบอุ่นค้าบ',
  });
  if (pageContent.isHidden) return null;

  const heading = pageContent.heading;
  const lead = pageContent.subtitle;
  const story = isEn
    ? 'This fan platform was built with dedication to invite both longtime PRIZE and anyone curious about T-POP to discover DICE.'
    : about?.story ||
      'เว็บไซต์แฟนคลับแห่งนี้สร้างขึ้นด้วยความตั้งใจเพื่อเปิดโอกาสให้กับแฟนคลับและผู้ที่สนใจได้รู้จัก DICE มากขึ้น';

  return (
    <section className="pt-20 sm:pt-28 pb-14 sm:pb-20">
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-gradient-to-br from-[#F8F5FF] via-white to-[#EFF7FF] dark:from-[#1B1530] dark:via-[#15131E] dark:to-[#131C2E] border border-[#E6E3EF] dark:border-[#342C54] p-5 sm:p-12 shadow-[0_24px_60px_-20px_rgba(109,74,255,0.2)] space-y-5 sm:space-y-7"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-1.5 bg-[linear-gradient(to_right,#6D4AFF,#0EA5E9,#F43F5E,#10B981)]"
          />
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-3">
              {settings.websiteLogo.includes('PRIZEFORDICEBKnoBG') || settings.websiteLogo.includes('PRIZEFORDICEWTnoBG') ? (
                <div className="relative h-10 w-[104px] overflow-hidden flex items-center justify-center">
                  <img
                    src={resolveOptimizedImageUrl('/assets/aistudio/PRIZEFORDICEBKnoBG_f582355f.png', 480)}
                    alt={settings.websiteName}
                    decoding="async"
                    onError={(e) => {
                      const el = e.currentTarget;
                      const direct = resolveAppAssetUrl('/assets/aistudio/PRIZEFORDICEBKnoBG_f582355f.png');
                      if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                        el.dataset.fb = '1';
                        el.src = direct;
                      }
                    }}
                    className="block dark:hidden w-[136px] aspect-square max-w-none object-contain"
                  />
                  <img
                    src={resolveOptimizedImageUrl('/assets/aistudio/PRIZEFORDICEWTnoBG_29681887.png', 480)}
                    alt={settings.websiteName}
                    decoding="async"
                    onError={(e) => {
                      const el = e.currentTarget;
                      const direct = resolveAppAssetUrl('/assets/aistudio/PRIZEFORDICEWTnoBG_29681887.png');
                      if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                        el.dataset.fb = '1';
                        el.src = direct;
                      }
                    }}
                    className="hidden dark:block w-[136px] aspect-square max-w-none object-contain"
                  />
                </div>
              ) : (
                <img
                  src={resolveOptimizedImageUrl(settings.websiteLogo, 480)}
                  alt={settings.websiteName}
                  decoding="async"
                  onError={(e) => {
                    const el = e.currentTarget;
                    const direct = resolveAppAssetUrl(settings.websiteLogo);
                    if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                      el.dataset.fb = '1';
                      el.src = direct;
                    }
                  }}
                  className="h-10 w-auto object-contain dark:invert"
                />
              )}
              <span className="text-[#E6E3EF] dark:text-[#342C54]">|</span>
              <img
                src={resolveOptimizedImageUrl(settings.artistLogo, 160)}
                alt={settings.artistGroupName}
                decoding="async"
                onError={(e) => {
                  const el = e.currentTarget;
                  const direct = resolveAppAssetUrl(settings.artistLogo);
                  if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                    el.dataset.fb = '1';
                    el.src = direct;
                  }
                }}
                className="w-10 h-10 rounded-xl object-cover border border-[#E6E3EF] dark:border-[#342C54]"
              />
            </div>
            <div className="flex items-center gap-3">
              <DicePrismStrip size="xs" />
              <span className="text-xs font-semibold tracking-widest uppercase text-[#6D4AFF] dark:text-[#B9A7FF]">
                PRIZEFORDICE.COM
              </span>
            </div>
          </div>

          <div className="space-y-3 sm:space-y-4">
            <h1 className="text-xl sm:text-4xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
              {heading}
            </h1>
            <p className="text-sm sm:text-lg font-medium text-[#4930A8] dark:text-[#D5C9FF] leading-relaxed">
              {lead}
            </p>
            <p className="text-xs sm:text-base text-[#777584] dark:text-[#A19DB2] leading-relaxed">
              {story}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E6E3EF]/80 dark:border-[#282438]">
            <button
              type="button"
              onClick={() => onNavigate('/dice/members')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6D4AFF]/90 hover:bg-[#5B3DF5] backdrop-blur-md border border-[#8E73FF]/50 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Dices className="w-4 h-4" />
              <span>{isEn ? 'Meet DICE Members' : 'รู้จักสมาชิก DICE'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/schedule')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#EFEAFF]/80 dark:bg-[#251D40]/80 backdrop-blur-md border border-[#DFD6FF]/85 dark:border-[#392E63] text-xs sm:text-sm font-semibold text-[#4930A8] dark:text-[#EFEAFF] hover:bg-[#E4DBFF]/90 dark:hover:bg-[#2E2450]/90 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Calendar className="w-4 h-4 text-[#6D4AFF] dark:text-[#C5B6FF]" />
              <span>{isEn ? 'View #DICESCHEDULE' : 'ดูปฏิทินตารางงาน'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#EFEAFF]/80 dark:bg-[#251D40]/80 backdrop-blur-md border border-[#DFD6FF]/85 dark:border-[#392E63] text-xs sm:text-sm font-semibold text-[#4930A8] dark:text-[#EFEAFF] hover:bg-[#E4DBFF]/90 dark:hover:bg-[#2E2450]/90 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{isEn ? 'Contact' : 'ติดต่อสอบถาม'}</span>
            </button>
          </div>

          <div className="pt-4 border-t border-[#E6E3EF]/80 dark:border-[#282438] space-y-2 text-xs text-[#777584] dark:text-[#A19DB2]">
            <p className="leading-relaxed">
              {isEn
                ? 'PRIZEFORDICE.COM is an independent fan-made website and is not affiliated with, endorsed by, or officially associated with DICE or their management. All rights to third-party content belong to their respective owners.'
                : 'PRIZEFORDICE.COM เป็นเว็บไซต์แฟนคลับอิสระที่จัดทำขึ้นเพื่อสนับสนุนและเผยแพร่ข้อมูลเกี่ยวกับ DICE โดยไม่ได้มีความเกี่ยวข้องอย่างเป็นทางการกับศิลปิน ค่ายเพลง หรือต้นสังกัดแต่อย่างใด ลิขสิทธิ์ของเนื้อหาและผลงานที่เป็นของบุคคลที่สามเป็นของเจ้าของสิทธิ์นั้น ๆ'}
            </p>
            <div className="flex flex-wrap items-center gap-4 font-medium">
              <button
                type="button"
                onClick={() => onNavigate('/terms')}
                className="text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline cursor-pointer"
              >
                {isEn ? 'Terms of Service' : 'ข้อกำหนดการใช้งาน (Terms of Service)'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('/privacy')}
                className="text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline cursor-pointer"
              >
                {isEn ? 'Privacy Policy' : 'นโยบายความเป็นส่วนตัว (Privacy Policy)'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('/disclaimer')}
                className="text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline cursor-pointer"
              >
                {isEn ? 'Disclaimer' : 'ข้อจำกัดความรับผิดชอบ (Disclaimer)'}
              </button>
            </div>
          </div>
        </motion.div>

        <div className="mt-6">
          <PageCustomBlocks pageKey="about" onNavigate={onNavigate} />
        </div>
      </div>
    </section>
  );
}
