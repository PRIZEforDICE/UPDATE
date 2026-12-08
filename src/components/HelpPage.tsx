import {
  Activity,
  ArrowLeft,
  Calendar,
  ChevronDown,
  Compass,
  Download,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Info,
  Mail,
  MessageCircleQuestion,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { usePWAContext } from '../context/PWAInstallContext';
import { SiteSettings } from '../types/cms';
import { DiceMark, DicePrismStrip } from './DiceMark';
import { PageCustomBlocks, usePageContent } from './PageCustomBlocks';

interface HelpPageProps {
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

export function HelpPage({ settings, onNavigate }: HelpPageProps) {
  const { isEn } = useLanguage();
  const { isStandalone, openGuide } = usePWAContext();
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-account');
  const pageContent = usePageContent('help', {
    eyebrow: 'PRIZE FOR DICE · HELP CENTER',
    heading: isEn ? "Nong Web-PRIZE's Help Center" : 'มีข้อสงสัยตรงไหน น้องเว็บไพรซ์ช่วยดูให้ค้าบ',
    subtitle: isEn
      ? "Whether it's signing in, installing our app on your phone, sharing moments in Gallery, reading #DICESCHEDULE, or reaching our team — find easy step-by-step answers here!"
      : 'สวัสดีพี่ไพรซ์ทุกคนค้าบ! ไม่ว่าจะเป็นการเข้าสู่ระบบ เชื่อมบัญชี X/Google ติดตั้งแอปลงมือถือ แชร์รูปใน Gallery อ่านปฏิทินตารางงาน หรือติดต่อทีมงาน น้องเว็บไพรซ์รวมวิธีใช้งานไว้ให้ครบเลยค้าบ',
  });
  if (pageContent.isHidden) return null;

  const quickGuides = [
    {
      id: 'guide-pwa',
      icon: Smartphone,
      title: isEn ? 'Install App (iPhone / Android)' : 'ติดตั้งแอป PRIZE FOR DICE',
      desc: isEn
        ? 'Add PRIZE FOR DICE to your Home Screen on iOS Safari, Android Chrome, or Desktop without an app store.'
        : 'เพิ่มเว็บไซต์เป็นแอปบนหน้าจอโฮมทั้ง iPhone (Safari), Android (Chrome) และคอมพิวเตอร์ พร้อมดูตำแหน่งกดแบบละเอียด',
      cta: isStandalone
        ? isEn
          ? 'Installed on This Device'
          : 'ติดตั้งบนเครื่องนี้แล้ว'
        : isEn
        ? 'View Step-by-Step Guide'
        : 'ดูวิธีติดตั้งทีละขั้น',
      action: () => openGuide(),
      disabled: isStandalone,
    },
    {
      id: 'guide-account',
      icon: UserCheck,
      title: isEn ? 'PRIZE Account & Linking' : 'บัญชีสมาชิก พี่ไพรซ์',
      desc: isEn
        ? 'Sign in with Email, Google, or X, set your display name, and keep your Recovery Key safe.'
        : 'สมัครหรือเข้าสู่ระบบด้วยอีเมล, Google หรือ X เชื่อมสองบัญชีเข้าด้วยกัน และจัดการข้อมูลส่วนตัวในแดชบอร์ดของฉัน',
      cta: isEn ? 'Open Account / Sign In' : 'ไปหน้าบัญชีสมาชิก',
      action: () => onNavigate('/dashboard'),
    },
    {
      id: 'guide-gallery',
      icon: ImageIcon,
      title: isEn ? 'Gallery & Fan Sharing Rules' : 'คลังสื่อ Gallery & กติกาการลงภาพ',
      desc: isEn
        ? 'Upload photos or short clips with proper credits, save high-res media, and keep community uploads respectful.'
        : 'แชร์รูปภาพและคลิป (PNG, JPG, WEBP, MP4, WEBM) พร้อมระบุเครดิตที่ชัดเจน ผ่านระบบคัดกรองความปลอดภัยอัตโนมัติ',
      cta: isEn ? 'Open Gallery' : 'เปิดคลังสื่อ Gallery',
      action: () => onNavigate('/gallery'),
    },
    {
      id: 'guide-schedule-ext',
      icon: Activity,
      title: isEn ? 'Schedule & Fan Extensions' : 'ตารางงาน & เครื่องมือติดตาม',
      desc: isEn
        ? 'Save DICE events to Google Calendar / .ics and track DICE Chart, Live Count, and X Trends.'
        : 'บันทึก #DICESCHEDULE ลงปฏิทินมือถือ ดูสีประจำยูนิต และใช้งาน DICE Chart, Live Count และ Trends X',
      cta: isEn ? 'Open Schedule / Tools' : 'ดูตารางงาน / Extension',
      action: () => onNavigate('/schedule'),
    },
  ];

  const faqs = [
    {
      id: 'faq-account',
      icon: UserCheck,
      q: isEn
        ? 'How do I sign in and link X with Google?'
        : 'วิธีเข้าสู่ระบบและการเชื่อมต่อบัญชี X เข้ากับ Google ทำอย่างไร?',
      a: isEn
        ? 'Click the profile icon in the top-right corner, choose Sign In, and log in via Email, Google, or X. If you originally signed in with X, open My Dashboard and click "Link Google Account" so you can log in with either Google or X on the same profile.'
        : 'กดที่ไอคอนรูปโปรไฟล์มุมขวาบนแล้วเลือก "เข้าสู่ระบบ" จากนั้นเข้าสู่ระบบด้วยอีเมล, Google หรือ X ได้เลย หากคุณเข้าสู่ระบบด้วย X อยู่แล้ว สามารถเปิดหน้า "แดชบอร์ดของฉัน" แล้วกดปุ่มเชื่อมต่อบัญชี Google เพื่อใช้ทั้ง X และ Google เข้าสู่ระบบบัญชีเดียวกันได้ทันที (หากเปิดลิงก์จากแอป LINE หรือ IG แนะนำให้กดเปิดใน Safari หรือ Chrome ก่อนเพื่อป้องกันป๊อปอัปล็อกอินถูกบล็อก)',
    },
    {
      id: 'faq-pwa',
      icon: Download,
      q: isEn
        ? 'How do I install PRIZE FOR DICE as an app on iPhone, Android, or PC?'
        : 'วิธีติดตั้งเว็บไซต์ PRIZE FOR DICE เป็นแอปบน iPhone, Android และคอมพิวเตอร์',
      a: isEn
        ? 'Tap "Install PRIZE FOR DICE App" in the profile menu, mobile menu, or footer. On iPhone/iPad, open the site in Safari, tap the middle Share button at the bottom bar, scroll down and choose "Add to Home Screen", then tap Add. On Android Chrome, tap the install prompt or open the top-right ⋮ menu and select "Install app" / "Add to Home screen".'
        : 'กดปุ่ม "ติดตั้งแอป PRIZE FOR DICE" ในเมนูโปรไฟล์ เมนู ☰ หรือท้ายเว็บ เพื่อเปิดหน้าต่างชี้ตำแหน่งกดแบบละเอียด สำหรับ iPhone/iPad ต้องเปิดผ่าน Safari แล้วกดปุ่มแชร์ตรงกลางด้านล่าง -> เลื่อนหา "เพิ่มลงในหน้าจอโฮม" -> กด "เพิ่ม" ส่วน Android (Chrome) สามารถกดติดตั้งจากหน้าต่างป๊อปอัป หรือกดจุด 3 จุดมุมขวาบน (⋮) แล้วเลือก "ติดตั้งแอป / เพิ่มลงในหน้าจอหลัก" ได้ทันที',
    },
    {
      id: 'faq-gallery',
      icon: ImageIcon,
      q: isEn
        ? 'How do I upload, search, and save photos/videos in Gallery — and what are the rules?'
        : 'วิธีอัปโหลด ค้นหา บันทึกสื่อ และกติกาการลงรูป/คลิปในหน้า Gallery',
      a: isEn
        ? 'Inside Gallery, browse Home, switch to Search, or click "Upload Media" (supported formats: PNG, JPG, WEBP, MP4, WEBM). Always include an accurate title, member tags, and source credit. Do not upload private/unreleased/inappropriate content or spam — all uploads pass automated moderation, and you can manage or delete your own posts anytime under My Dashboard.'
        : 'ในหน้า Gallery คุณสามารถเลือกดูหน้าแรก (รีเฟรชการจัดเรียงใหม่ทุกครั้งที่เข้ามา), ค้นหาตามชื่อเมมเบอร์หรือแฮชแท็ก, กด "บันทึกลงอุปกรณ์" มุมขวาบนของรูป/คลิป หรือกด "เพิ่มรูปภาพ / วิดีโอ" (รองรับ PNG, JPG, WEBP, MP4, WEBM) โดยกรุณาใส่ชื่อเรื่อง แท็ก และเครดิตเจ้าของภาพให้ครบถ้วน ห้ามอัปโหลดภาพละเมิดความเป็นส่วนตัว เนื้อหาไม่เหมาะสม หรือสแปม ทุกโพสต์จะผ่านการตรวจสอบอัตโนมัติ และสามารถลบ/จัดการโพสต์ของตนเองได้ในหน้า "แดชบอร์ดของฉัน"',
    },
    {
      id: 'faq-schedule',
      icon: Calendar,
      q: isEn
        ? 'What do the colors on the DICE Schedule Calendar mean, and how do I set reminders on my phone?'
        : 'สีในปฏิทินตารางงาน DICE หมายถึงอะไร และตั้งแจ้งเตือนลงปฏิทินมือถือได้อย่างไร?',
      a: isEn
        ? 'Calendar date tiles and badges are color-coded by unit: Purple represents DICE / All Members, Red represents DICERED, and Blue represents DICEBLUE. Open any event to save it directly to Google Calendar or download a calendar file (.ics) for iPhone and Android reminders.'
        : 'สีในปฏิทินแบ่งตามยูนิตของวง ได้แก่ สีม่วง (DICE / รวมสมาชิก), สีแดง (DICERED) และสีฟ้า (DICEBLUE) โดยคุณสามารถกดที่งานที่สนใจเพื่อบันทึกลง Google Calendar, ดาวน์โหลดไฟล์ .ics เข้าปฏิทินในมือถือ (iOS/Android) หรือกดบันทึกนัดหมายเตือนความจำไว้บนหน้าเว็บได้ทันที',
    },
    {
      id: 'faq-language-theme',
      icon: Globe,
      q: isEn
        ? 'How do I switch between the 8 supported languages and Dark/Light mode?'
        : 'วิธีเปลี่ยนภาษา (รองรับ 8 ภาษา) และสลับโหมดมืด / สว่าง (Theme)',
      a: isEn
        ? 'Click the profile icon or top-right menu (☰ on mobile), then select your preferred language (Thai, English, Chinese, Japanese, Korean, Indonesian, Vietnamese, or Malay) or toggle between Light and Dark mode. Your preference is saved automatically for future visits.'
        : 'กดที่ไอคอนโปรไฟล์มุมขวาบน (หรือเมนู ☰ บนมือถือ) แล้วเลือก "เลือกภาษา" ได้ 8 ภาษา (ไทย, EN, 中文, 日本語, 한국어, ID, VI, MS) รวมถึงสลับ "ธีมสว่าง / ธีมมืด" ได้ทันที โดยระบบจะจดจำการตั้งค่าของคุณไว้สำหรับการเข้าใช้งานครั้งถัดไป',
    },
    {
      id: 'faq-extensions',
      icon: Sparkles,
      q: isEn
        ? 'What tools are included in Extensions (/extension)?'
        : 'เครื่องมือ Extension สำหรับ PRIZE มีอะไรบ้าง และใช้งานอย่างไร?',
      a: isEn
        ? 'Open "All Pages -> Extension" to access DICE Chart (music chart rankings & streaming links), DICE Live Count (real-time view/milestone tracker), and DICE Trends X (trending hashtags & schedules for boosting). You can also explore RoadMap and Letter to SONRAY from the menu or footer.'
        : 'เปิดเมนู "หน้าทั้งหมด -> Extension" เพื่อเข้าใช้งาน DICE Chart (ติดตามอันดับชาร์ตเพลงและลิงก์สตรีมมิง), DICE Live Count (เช็กยอดวิว/สถิติแบบเรียลไทม์) และ DICE Trends X (รวมแฮชแท็กและตารางเทรนด์บน X) นอกจากนี้ยังมีหน้า RoadMap และ Letter to SONRAY ให้ใช้งานจากเมนูหรือส่วนท้ายเว็บ',
    },
    {
      id: 'faq-password',
      icon: ShieldCheck,
      q: isEn
        ? 'What should I do if I forget my password?'
        : 'หากลืมรหัสผ่านของบัญชี พี่ไพรซ์ ต้องทำอย่างไร?',
      a: isEn
        ? 'On the Sign In page, click "Forgot password?" right next to the password input. Enter your registered email to receive a 6-digit OTP (or use your 8-character Recovery Key) to verify ownership and set a new password.'
        : 'ในหน้าเข้าสู่ระบบ ให้กดลิงก์ "ลืมรหัสผ่าน?" ข้างช่องกรอกรหัสผ่าน จากนั้นส่วนที่ 1 กรอกอีเมลที่เคยสมัครไว้เพื่อรับรหัส OTP 6 หลัก (หรือใช้ Recovery Key 8 หลักที่คุณบันทึกไว้ตอนสมัคร) แล้วนำมากรอกตั้งรหัสผ่านใหม่ในส่วนที่ 2',
    },
    {
      id: 'faq-report-disclaimer',
      icon: Info,
      q: isEn
        ? 'How do I report incorrect info or request content removal, and is this an official SONRAY site?'
        : 'ต้องการแจ้งแก้ไขข้อมูล แจ้งลบภาพ หรือสอบถามสิทธิ์ความเป็นส่วนตัวต้องทำอย่างไร? เว็บไซต์นี้เกี่ยวข้องกับสังกัดหรือไม่?',
      a: isEn
        ? 'PRIZEFORDICE.COM is an independent fan-made information website supporting DICE and is not officially affiliated with SONRAY MUSIC or TADA Entertainment. If you are a copyright/photo owner or spot outdated schedule, news, or member details, please contact us via the Contact page or email contact@prizefordice.com for prompt review.'
        : 'PRIZEFORDICE.COM เป็นเว็บไซต์แฟนคลับอิสระที่จัดทำขึ้นเพื่อสนับสนุนและรวบรวมข้อมูลวง DICE โดยไม่ได้เกี่ยวข้องอย่างเป็นทางการกับศิลปินหรือสังกัด SONRAY MUSIC / TADA Entertainment หากพบข้อมูลตารางงาน ข่าวสาร หรือเครดิตไม่ถูกต้อง หรือเป็นเจ้าของลิขสิทธิ์ภาพที่ต้องการแจ้งแก้ไข/นำออก สามารถแจ้งผ่านหน้า "ติดต่อ" หรืออีเมล contact@prizefordice.com ได้ตลอดเวลา',
    },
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

        {/* Hero Banner Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-white/78 dark:bg-[#15131E]/78 backdrop-blur-xl border border-[#E2DCFF] dark:border-[#2C2645] p-5 sm:p-9 space-y-3 sm:space-y-4 shadow-[0_20px_54px_-24px_rgba(109,74,255,0.22)]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#6D4AFF] via-[#0EA5E9] to-[#F43F5E]"
          />
          <p className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-wider text-[#6D4AFF] dark:text-[#B9A7FF]">
            <DiceMark className="w-4 h-4" pips={5} colorful />
            <span>{pageContent.eyebrow}</span>
          </p>
          <h1 className="text-xl sm:text-4xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
            {pageContent.heading}
          </h1>
          <p className="text-xs sm:text-base text-[#6E6A7C] dark:text-[#A19DB2] max-w-2xl leading-relaxed">
            {pageContent.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/prize-guide')}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#6D4AFF] hover:bg-[#5B3DF5] text-white text-xs font-semibold border border-white/25 shadow-sm transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              <span>{isEn ? "Open P'PRIZE Guide" : 'เปิดคู่มือพี่ไพรซ์'}</span>
            </button>
            <button
              type="button"
              onClick={() => openGuide()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#EFEAFF] dark:bg-[#2A214B] hover:bg-[#E2D8FF] text-[#4930A8] dark:text-[#EFEAFF] border border-[#6D4AFF]/25 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isEn ? 'App Install Guide' : 'วิธีติดตั้งแอปบนมือถือ'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#EFEAFF] dark:bg-[#2A214B] hover:bg-[#E2D8FF] text-[#4930A8] dark:text-[#EFEAFF] border border-[#6D4AFF]/25 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Mail className="w-4 h-4" />
              <span>{isEn ? 'Contact Us' : 'แจ้งปัญหา / ติดต่อทีมงาน'}</span>
            </button>
          </div>
        </motion.div>

        {/* Essential Quick Guides Grid */}
        <div className="space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-[#22212A] dark:text-[#F4F3F8] flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#6D4AFF]" />
            <span>{isEn ? 'Essential Quick Guides' : 'คู่มือสำคัญที่ควรรู้'}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {quickGuides.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="rounded-3xl bg-white/78 dark:bg-[#15131E]/78 backdrop-blur-xl border border-[#E6E3EF] dark:border-[#2C2645] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-2xl bg-[#EFEAFF]/85 dark:bg-[#2A214B]/80 text-[#6D4AFF] dark:text-[#D5C9FF] inline-flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <h3 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8]">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#6E6A7C] dark:text-[#B4AFC8] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={item.action}
                      disabled={item.disabled}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EFEAFF] dark:bg-[#241C42] hover:bg-[#E2D8FF] text-[#4930A8] dark:text-[#D5C9FF] border border-[#6D4AFF]/25 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-default"
                    >
                      <span>{item.cta}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Interactive FAQ Accordion */}
        <div className="space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-[#22212A] dark:text-[#F4F3F8] flex items-center gap-2">
            <MessageCircleQuestion className="w-5 h-5 text-[#6D4AFF]" />
            <span>{isEn ? 'Frequently Asked Questions' : 'คำถามที่พบบ่อย (FAQ)'}</span>
          </h2>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const Icon = faq.icon;
              const isOpen = openFaqId === faq.id;
              return (
                <motion.div
                  key={faq.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: idx * 0.03 }}
                  className="rounded-3xl bg-white/78 dark:bg-[#15131E]/78 backdrop-blur-xl border border-[#E6E3EF] dark:border-[#2C2645] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    aria-expanded={isOpen}
                    className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#EFEAFF]/40 dark:hover:bg-[#231C3E]/40 transition-colors"
                  >
                    <span className="inline-flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-[#EFEAFF]/85 dark:bg-[#2A214B]/80 text-[#6D4AFF] dark:text-[#D5C9FF] inline-flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8]">
                        {faq.q}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#6D4AFF] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key={`faq-content-${faq.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 sm:px-6 pb-5 pt-1 pl-[68px] text-xs sm:text-sm text-[#6E6A7C] dark:text-[#B4AFC8] leading-relaxed">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Essential Usage Tips & Browser Notes */}
        <div className="rounded-3xl bg-white/78 dark:bg-[#15131E]/78 backdrop-blur-xl border border-[#E6E3EF] dark:border-[#2C2645] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-[#6D4AFF]" />
            <h2 className="text-sm sm:text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
              {isEn ? 'Essential Usage Tips' : 'คำแนะนำสำคัญในการใช้งาน'}
            </h2>
          </div>

          <ul className="space-y-2.5 text-xs sm:text-sm text-[#6E6A7C] dark:text-[#B4AFC8] leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#6D4AFF] shrink-0" />
              <span>
                {isEn
                  ? 'Recommended browsers: Use Safari on iPhone/iPad and Google Chrome on Android for the smoothest sign-in, media saving, and PWA app installation. If you opened a link inside LINE, Instagram, X, or Facebook, choose "Open in Safari / Chrome" first.'
                  : 'เบราว์เซอร์ที่แนะนำ: บน iPhone/iPad แนะนำให้เปิดผ่าน Safari และบน Android แนะนำ Google Chrome เพื่อให้การเข้าสู่ระบบ ดาวน์โหลดสื่อ และติดตั้งแอปทำงานได้สมบูรณ์ที่สุด (หากเปิดลิงก์จากในแอป LINE, IG, X หรือ Facebook ให้กดเลือก "เปิดใน Safari / Chrome" ก่อน)'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#0EA5E9] shrink-0" />
              <span>
                {isEn
                  ? 'Shortcut: On desktop, press Ctrl + K (or Cmd + K on Mac) anywhere on the site to open quick search across news, schedules, works, and members.'
                  : 'คีย์ลัดค้นหาด่วน: บนคอมพิวเตอร์สามารถกด Ctrl + K (หรือ Cmd + K บน Mac) เพื่อเปิดหน้าต่างค้นหาข่าว ตารางงาน ผลงาน และสมาชิกได้ทันที'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#F43F5E] shrink-0" />
              <span>
                {isEn
                  ? 'Offline & live updates: Static app screens stay ready even on unstable connections, while news, #DICESCHEDULE, and Gallery always fetch fresh updates directly from the server when online.'
                  : 'การทำงานเมื่อเน็ตช้าหรือออฟไลน์: หากสัญญาณขาดหาย ระบบจะแสดงหน้าแจ้งสถานะออฟไลน์ที่ปลอดภัย และเมื่อกลับมาออนไลน์ ข้อมูลข่าวสาร ตารางงาน และคลังภาพจะอัปเดตข้อมูลล่าสุดให้อัตโนมัติ'}
              </span>
            </li>
          </ul>

          <div className="pt-2 border-t border-[#E6E3EF]/80 dark:border-[#282438] flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/about')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F7F7FA] dark:bg-[#1E1A2E] border border-[#E6E3EF] dark:border-[#322B4A] hover:border-[#6D4AFF] text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8] cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#6D4AFF]" />
              <span>{isEn ? 'About PRIZE FOR DICE' : 'เกี่ยวกับเว็บไซต์'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/terms')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F7F7FA] dark:bg-[#1E1A2E] border border-[#E6E3EF] dark:border-[#322B4A] hover:border-[#6D4AFF] text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8] cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#6D4AFF]" />
              <span>{isEn ? 'Terms of Service' : 'ข้อกำหนดการใช้งาน'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/privacy')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F7F7FA] dark:bg-[#1E1A2E] border border-[#E6E3EF] dark:border-[#322B4A] hover:border-[#6D4AFF] text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8] cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#6D4AFF]" />
              <span>{isEn ? 'Privacy Policy' : 'นโยบายความเป็นส่วนตัว'}</span>
            </button>
          </div>
        </div>

        {/* Official PRIZE FOR DICE Social Channels */}
        <div className="rounded-3xl bg-white/78 dark:bg-[#15131E]/78 backdrop-blur-xl border border-[#E6E3EF] dark:border-[#2C2645] p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
              {isEn ? 'Official PRIZE FOR DICE Channels' : 'ช่องทางติดต่อและติดตาม PRIZE FOR DICE'}
            </h2>
            <p className="text-xs text-[#777584] dark:text-[#A19DB2]">
              {isEn
                ? 'Follow updates or send direct feedback through our social channels and support email.'
                : 'ติดตามอัปเดตข่าวสารเว็บไซต์ หรือติดต่อสอบถามเพิ่มเติมผ่านช่องทางหลักของเรา'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {settings.socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#EFEAFF] dark:bg-[#2A214B] hover:bg-[#E2D8FF] dark:hover:bg-[#372B63] text-[#4930A8] dark:text-[#EFEAFF] border border-[#6D4AFF]/25 dark:border-[#9E87FF]/30 text-xs font-semibold transition-colors"
              >
                <span>
                  {social.label}: {social.handle}
                </span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ))}
            <a
              href={`mailto:${settings.contactEmail || 'contact@prizefordice.com'}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#EFEAFF] dark:bg-[#2A214B] hover:bg-[#E2D8FF] text-[#4930A8] dark:text-[#EFEAFF] border border-[#6D4AFF]/25 text-xs font-semibold transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{settings.contactEmail || 'contact@prizefordice.com'}</span>
            </a>
          </div>
        </div>

        <PageCustomBlocks pageKey="help" onNavigate={onNavigate} />
      </div>
    </section>
  );
}
