import { ArrowRight, Compass, Dices, MessageSquareHeart, Sparkles, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { fetchGalaxyMessages } from '../services/galaxyApi';
import type { GalaxyMessageStar } from '../types/galaxy';

interface LittleGalaxyShowcaseProps {
  onEnterGalaxy: () => void;
}

export function LittleGalaxyShowcase({ onEnterGalaxy }: LittleGalaxyShowcaseProps) {
  const { isEn } = useLanguage();
  const [recentStars, setRecentStars] = useState<GalaxyMessageStar[]>([]);
  const [totalCount, setTotalCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetchGalaxyMessages({ limit: 4, offset: 0 })
      .then((res) => {
        if (!active) return;
        setRecentStars(res.stars.slice(0, 3));
        setTotalCount(res.totalCount);
      })
      .catch(() => {
        // Keep graceful fallback UI if galaxy messages fail to load
      });
    return () => {
      active = false;
    };
  }, []);

  const preloadGalaxy = () => {
    void import('./galaxy/LittleGalaxyPage');
  };

  return (
    <section
      aria-label="A Little Galaxy for DICE"
      className="py-6 sm:py-10 px-3.5 sm:px-6"
    >
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          onMouseEnter={preloadGalaxy}
          onFocusCapture={preloadGalaxy}
          className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#0B061D] via-[#150E34] to-[#1E1448] border border-[#433185] text-white p-5 sm:p-9 lg:p-11 shadow-[0_26px_72px_-20px_rgba(37,20,96,0.62)]"
        >
          {/* Ambient radial glow & subtle orbital pattern */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-24 w-[420px] h-[420px] rounded-full opacity-60"
            style={{
              background:
                'radial-gradient(circle, rgba(139,92,246,0.38) 0%, rgba(109,74,255,0.14) 45%, transparent 72%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 -left-24 w-[380px] h-[380px] rounded-full opacity-50"
            style={{
              background:
                'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(109,74,255,0.12) 48%, transparent 72%)',
            }}
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
            {/* Left Content & Primary CTA */}
            <div className="lg:col-span-7 space-y-4 sm:space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-semibold text-[#C9BAFF]">
                <Compass className="w-4 h-4 text-[#A78BFA] shrink-0" />
                <span>A Little Galaxy for DICE</span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-300">
                  {isEn ? 'Interactive 3D Message Space' : 'พื้นที่ส่งดาว 3 มิติให้น้องไดซ์'}
                </span>
              </div>

              <h2 className="text-xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-snug [text-wrap:balance]">
                {isEn
                  ? 'Send Your Star Message to DICE in Our 3D Galaxy'
                  : 'มาส่งดวงดาวและข้อความกำลังใจให้น้องไดซ์ในกาแล็กซีของเรา กันค้าบ'}
              </h2>

              <p className="text-xs sm:text-base text-[#DDD6FE]/90 leading-relaxed max-w-2xl">
                {isEn
                  ? "Orbit through glowing messages shared by P'PRIZE everywhere, leave your own star note for DICE, and explore our interactive 3D constellation."
                  : 'หมุนชมดวงดาวข้อความจากพี่ไพรซ์ทุกคน เขียนข้อความส่งความรักขึ้นสู่ท้องฟ้าจำลอง หรือกดตามดูลูกเต๋าและดาวแต่ละดวงในมุมมอง 3 มิติแบบเต็มจอได้เลยค้าบ'}
              </p>

              {/* Live real star count & feature line */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-0.5 text-xs text-[#C7BDF2]">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300 shrink-0" />
                  <span>
                    {totalCount !== null
                      ? isEn
                        ? `${totalCount.toLocaleString()} Stars Shining`
                        : `มีดาวส่งถึงน้องไดซ์แล้ว ${totalCount.toLocaleString()} ดวง`
                      : isEn
                        ? 'Real-time 3D Orbit'
                        : 'วงโคจร 3 มิติแบบเรียลไทม์'}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Dices className="w-3.5 h-3.5 text-[#B9A7FF] shrink-0" />
                  <span>
                    {isEn
                      ? 'Follow Stars & Orbit Cam'
                      : 'กดส่งดาว + หมุนดูรอบวงโคจรได้ทุกอุปกรณ์'}
                  </span>
                </span>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onEnterGalaxy}
                  className="inline-flex items-center gap-2.5 px-6 py-3 sm:px-7 sm:py-3.5 rounded-full bg-gradient-to-r from-[#7C5CFF] via-[#6D4AFF] to-[#5B35F0] hover:from-[#8C70FF] hover:to-[#6D4AFF] text-white text-xs sm:text-sm font-bold shadow-[0_14px_34px_-10px_rgba(124,92,255,0.75)] ring-1 ring-white/25 transition-all hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    {isEn
                      ? 'Enter A Little Galaxy for DICE'
                      : 'เข้าสู่ A Little Galaxy for DICE'}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>

            {/* Right Interactive Preview Visual + Real Fan Stars Preview */}
            <div className="lg:col-span-5">
              <button
                type="button"
                onClick={onEnterGalaxy}
                className="w-full text-left group relative rounded-2xl border border-white/15 bg-[#120B2B]/85 hover:border-[#A78BFA]/70 p-4 sm:p-5 space-y-3.5 transition-all cursor-pointer overflow-hidden"
              >
                {/* Stylized Mini Orbital Header */}
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#8B6FFF] to-[#4E2AD4] flex items-center justify-center shadow-sm">
                      <Dices className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">
                        {isEn ? 'Live Star Orbit Preview' : 'ตัวอย่างดวงดาวล่าสุดในกาแล็กซี'}
                      </p>
                      <p className="text-[11px] text-[#BEB2F0]">
                        {isEn ? 'Tap anywhere here to launch 3D view' : 'แตะตรงนี้เพื่อเปิดมุมมอง 3 มิติเต็มจอ'}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#B9A7FF] group-hover:translate-x-1 transition-transform shrink-0" />
                </div>

                {/* Real Star Messages or Warm First-Star Invitation */}
                {recentStars.length > 0 ? (
                  <div className="space-y-2">
                    {recentStars.map((star) => (
                      <div
                        key={star.id}
                        className="rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2.5 space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#C9BAFF]">
                          <span className="font-semibold truncate">{star.senderName}</span>
                          <Star className="w-3 h-3 text-amber-300 fill-amber-300 shrink-0" />
                        </div>
                        <p className="text-xs text-white/90 line-clamp-1">{star.message}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl bg-white/[0.05] border border-white/10 p-4 text-center space-y-1.5">
                    <MessageSquareHeart className="w-6 h-6 text-[#C4B5FD] mx-auto" />
                    <p className="text-xs font-semibold text-white">
                      {isEn
                        ? 'Write the next star in the DICE sky'
                        : 'มาฝากข้อความดวงดาวดวงแรกให้น้องไดซ์กันค้าบ'}
                    </p>
                    <p className="text-[11px] text-[#BFB4EA]">
                      {isEn
                        ? 'Open the 3D galaxy to explore & launch your message'
                        : 'กดเข้าไปหมุนดูลูกเต๋า 3 มิติและส่งดาวได้ทันที'}
                    </p>
                  </div>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
