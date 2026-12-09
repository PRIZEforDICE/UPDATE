import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronDown,
  Copy,
  Dices,
  FileText,
  Film,
  Headphones,
  Home,
  Image as ImageIcon,
  Mail,
  Menu,
  MessageCircleQuestion,
  Newspaper,
  PlayCircle,
  Search,
  ShieldCheck,
  Users,
  Youtube,
} from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

interface PrizeGuidePageProps {
  onNavigate: (path: string) => void;
}

interface MenuGuideItem {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: typeof Newspaper;
}

interface StepGuideItem {
  stepNumber: number;
  title: string;
  description: string;
  icon: typeof Menu;
}

interface FaqItem {
  id: string;
  badgeLabel?: string;
  question: string;
  answer: string;
}

const DICE_HOT_FAQS: FaqItem[] = [
  {
    id: 'faq-dice-members',
    badgeLabel: 'คำถามยอดฮิต 01',
    question: 'สมาชิกวง DICE (น้องไดซ์) มีกี่คน และมีใครบ้าง?',
    answer:
      'วง DICE จากค่าย SONRAY MUSIC มีสมาชิกทั้งหมด 10 คน เดบิวต์เมื่อวันที่ 19 มีนาคม 2567 ด้วยซิงเกิลแรก “Mona Lisa” ได้แก่ มิน (MIN), อเล็กซ์ (ALEX), เจย์ (JAY), อาโป (APO), จีซัง (JISANG), โอโบ (OBO), ชีส (CHEESE), แมดดอค (MADDOC), อ๊อตโต้ (OTTO) และ เฟรม (FRAME) ค้าบ',
  },
  {
    id: 'faq-dice-unit-what',
    badgeLabel: 'คำถามยอดฮิต 02',
    question: 'ยูนิต (Unit) คืออะไร และวง DICE มีกี่ยูนิต?',
    answer:
      'ยูนิตคือการแบ่งกลุ่มย่อยของสมาชิกภายในวงเพื่อทำผลงานเพลงและคอนเซปต์เฉพาะทางที่หลากหลายขึ้น โดย DICE แบ่งออกเป็น 2 ยูนิต ยูนิตละ 5 คน ได้แก่ DICEBLUE และ DICERED ค้าบ',
  },
  {
    id: 'faq-dice-red-blue',
    badgeLabel: 'คำถามยอดฮิต 03',
    question: 'DICEBLUE กับ DICERED คืออะไร และต่างกันอย่างไร?',
    answer:
      'DICEBLUE (อเล็กซ์, เจย์, จีซัง, โอโบ, ชีส) มาในคอนเซปต์ “เปลวไฟสีน้ำเงิน (Blue Flame)” ที่สุขุม นุ่มลึก น่าค้นหา และโดดเด่นด้านพลังเสียงร้อง ส่วน DICERED (มิน, อาโป, แมดดอค, อ๊อตโต้, เฟรม) มาในคอนเซปต์ “เส้นชีพจร (Heartbeat Pulse)” ที่เต็มไปด้วยความมั่นใจ ความสนุก และพลังเพอร์ฟอร์แมนซ์สุดร้อนแรงบนเวทีค้าบ',
  },
  {
    id: 'faq-dice-why-split',
    badgeLabel: 'คำถามยอดฮิต 04',
    question: 'ทำไมถึงต้องแยกยูนิตเป็น DICEBLUE และ DICERED?',
    answer:
      'การแยกเป็น 2 ยูนิตช่วยเปิดพื้นที่ให้น้อง ๆ แต่ละคนได้โชว์ความถนัด คาแรกเตอร์ และสไตล์ดนตรีเฉพาะตัวได้ชัดเจนยิ่งขึ้น ทั้งฝั่งละมุนนุ่มลึกและฝั่งพลังดุดัน โดยที่ทั้ง 10 คนยังคงรวมตัวทำงานและขึ้นแสดงร่วมกันในนามวง DICE เหมือนเดิม ให้พี่ไพรซ์ได้ติดตามผลงานที่หลากหลายครบรสมากขึ้นค้าบ',
  },
  {
    id: 'faq-dice-prize-meaning',
    badgeLabel: 'คำถามยอดฮิต 05',
    question: 'ชื่อวง DICE และชื่อแฟนคลับ PRIZE มีความหมายว่าอะไร?',
    answer:
      'DICE (ลูกเต๋า) สื่อถึงการก้าวไปข้างหน้าและโอกาสใหม่ ๆ ที่หมุนเปลี่ยนอย่างน่าตื่นเต้นทุกครั้งที่ถูกทอย ส่วน PRIZE (ไพรซ์) คือชื่อแฟนคลับอย่างเป็นทางการ ที่มีความหมายว่า “รางวัล” อันล้ำค่าของน้องไดซ์ทั้ง 10 คนค้าบ',
  },
];

const WEBSITE_FAQS: FaqItem[] = [
  {
    id: 'faq-what-is',
    question: 'PRIZE FOR DICE คือเว็บไซต์อะไร?',
    answer:
      'PRIZE FOR DICE เป็นเว็บไซต์แฟนคลับที่น้องเว็บไพรซ์ช่วยรวบรวมข่าวสาร ตารางงาน รูปภาพ คลังวิดีโอ และเรื่องราวต่าง ๆ ของน้องไดซ์ไว้ให้พี่ ๆ ในพื้นที่เดียวเลยค้าบ',
  },
  {
    id: 'faq-membership',
    question: 'ต้องสมัครสมาชิกก่อนใช้งานไหม?',
    answer:
      'พี่ไพรซ์สามารถเข้าชมเนื้อหาที่เปิดให้ทุกคนดูได้ทันทีแบบไม่ต้องสมัครสมาชิกเลยค้าบ ส่วนฟังก์ชันไหนที่ต้องเข้าสู่ระบบ เว็บไซต์จะแจ้งให้พี่ ๆ ทราบก่อนใช้งานแน่นอน',
  },
  {
    id: 'faq-gallery-upload',
    question: 'อยากลงรูปภาพใน Gallery ต้องทำอย่างไร?',
    answer:
      'เข้าไปที่เมนู Gallery แล้วเลือกฟังก์ชันสร้างโพสต์ จากนั้นทำตามขั้นตอนที่เว็บไซต์แสดงไว้ได้เลยค้าบ',
  },
  {
    id: 'faq-error-report',
    question: 'ถ้าพบข้อมูลผิดพลาดต้องทำอย่างไร?',
    answer:
      'สามารถแจ้งทีมงานผ่านหน้าติดต่อทีมงานที่เว็บไซต์ระบุ พร้อมแนบลิงก์หรือรายละเอียดของข้อมูลที่ต้องการแจ้งได้เลยค้าบ',
  },
  {
    id: 'faq-official',
    question: 'เว็บไซต์นี้เป็นเว็บไซต์ทางการของ DICE หรือไม่?',
    answer:
      'PRIZE FOR DICE เป็นเว็บไซต์แฟนคลับที่จัดทำขึ้นด้วยใจเพื่อรวบรวมและแบ่งปันข้อมูลเกี่ยวกับน้องไดซ์ ไม่ใช่เว็บไซต์ทางการของศิลปินหรือค่ายเพลงนะค้าบ',
  },
];

const MAIN_MENUS: MenuGuideItem[] = [
  {
    id: 'menu-news',
    title: 'News & Updates — ข่าวสาร',
    description: 'ติดตามข่าวสารและอัปเดตเรื่องราวต่าง ๆ ของ DICE ได้ที่นี่',
    href: '/news',
    icon: Newspaper,
  },
  {
    id: 'menu-schedule',
    title: 'Schedule — ตารางงาน',
    description: 'เช็กวัน เวลา และสถานที่ทำงานของน้องไดซ์ เพื่อเตรียมตัวไปเจอกัน',
    href: '/schedule',
    icon: Calendar,
  },
  {
    id: 'menu-gallery',
    title: 'Gallery — แกลเลอรี',
    description: 'แบ่งปันรูปภาพและคลิปโมเมนต์ที่ชอบของน้องไดซ์กับพี่ ๆ ไพรซ์คนอื่น ๆ',
    href: '/gallery',
    icon: ImageIcon,
  },
  {
    id: 'menu-documentary',
    title: 'Documentary — สารคดีน้องไดซ์',
    description: 'ย้อนชมเรื่องราวและเส้นทางของน้องไดซ์ผ่านสารคดี',
    href: '/documentary',
    icon: Film,
  },
  {
    id: 'menu-dicetube',
    title: 'DICETUBE — คลังวิดีโอน้องไดซ์',
    description: 'รับชมมิวสิกวิดีโอ Vlog เบื้องหลัง และคลิปโมเมนต์ต่าง ๆ ของ DICE ได้ที่นี่',
    href: 'https://dicetube.prizefordice.com',
    icon: PlayCircle,
  },
  {
    id: 'menu-fanbase',
    title: 'Fanbase — ข้อมูลแฟนเบส',
    description: 'รวมข้อมูลบ้านแฟนเบสและช่องทางซัพพอร์ตของชาว PRIZE (อยู่ในระหว่างรวบรวมข้อมูล)',
    href: '/fanbase',
    icon: Users,
  },
];

const USAGE_STEPS: StepGuideItem[] = [
  {
    stepNumber: 1,
    title: 'ขั้นตอนที่ 1 — เลือกเมนูที่สนใจ',
    description:
      'พี่ไพรซ์สามารถเลือกเมนูจากแถบนำทางของเว็บไซต์ หรือเลือกจากหน้าหลักได้เลยค้าบ',
    icon: Menu,
  },
  {
    stepNumber: 2,
    title: 'ขั้นตอนที่ 2 — ค้นหาข้อมูล',
    description:
      'ลองใช้ช่องค้นหาหรือหมวดหมู่ต่าง ๆ เพื่อหาข่าวสาร รูปภาพ หรือข้อมูลที่พี่ ๆ กำลังสนใจ',
    icon: Search,
  },
  {
    stepNumber: 3,
    title: 'ขั้นตอนที่ 3 — ร่วมแบ่งปันความทรงจำ',
    description:
      'หากอยากแบ่งปันรูปภาพหรือร่วมกิจกรรม สามารถเข้าไปยังเมนูที่เกี่ยวข้อง แล้วทำตามขั้นตอนที่เว็บไซต์แสดงไว้ได้เลย',
    icon: ImageIcon,
  },
];

interface OfficialLinkItem {
  label: string;
  subtitle: string;
  url: string;
}

interface SonrayEmailItem {
  department: string;
  email: string;
}

const YOUTUBE_CHANNELS: OfficialLinkItem[] = [
  {
    label: 'TADA Labels',
    subtitle: 'youtube.com/@TADALabels',
    url: 'https://www.youtube.com/@TADALabels',
  },
  {
    label: 'DICE.SONRAY',
    subtitle: 'youtube.com/@DICE.SONRAY',
    url: 'https://www.youtube.com/@DICE.SONRAY',
  },
];

const STREAMING_PLATFORMS: OfficialLinkItem[] = [
  {
    label: 'Spotify',
    subtitle: 'ฟังเพลงและอัลบั้มของ DICE',
    url: 'https://open.spotify.com/artist/4TowSWXul9J5jxTyntRJEv?si=xH0sY0chSISGHZcQTrGCoA',
  },
  {
    label: 'Apple Music',
    subtitle: 'DICE on Apple Music',
    url: 'https://music.apple.com/th/artist/dice/1735958668',
  },
  {
    label: 'YouTube Music',
    subtitle: 'music.youtube.com/@DICE.SONRAY',
    url: 'https://music.youtube.com/@DICE.SONRAY',
  },
  {
    label: 'JOOX',
    subtitle: 'ฟังเพลง DICE บน JOOX',
    url: 'https://www.joox.com/th/artist/IDHRq1lQ+7rDUPVk7dUaRA==',
  },
];

const SONRAY_EMAILS: SonrayEmailItem[] = [
  {
    department: 'Fan Project & Support',
    email: 'fan.project@sonraymusic.co',
  },
  {
    department: 'Artist Information',
    email: 'artist.information@sonraymusic.co',
  },
  {
    department: 'Marketing & Business',
    email: 'marketing@sonraymusic.co',
  },
];

export function PrizeGuidePage({ onNavigate }: PrizeGuidePageProps) {
  const { isEn } = useLanguage();
  const [openDiceFaqIds, setOpenDiceFaqIds] = useState<string[]>([
    'faq-dice-members',
    'faq-dice-red-blue',
  ]);
  const [openWebFaqId, setOpenWebFaqId] = useState<string | null>(WEBSITE_FAQS[0].id);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  const handleCopyEmail = (email: string) => {
    const fallbackCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = email;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        // Ignore fallback failure
      }
    };
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        void navigator.clipboard.writeText(email).catch(() => {
          fallbackCopy();
        });
      } else {
        fallbackCopy();
      }
    } catch {
      fallbackCopy();
    }
    setCopiedEmail(email);
    window.setTimeout(() => {
      setCopiedEmail((curr) => (curr === email ? null : curr));
    }, 1800);
  };

  const toggleDiceFaq = (id: string) => {
    setOpenDiceFaqIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allDiceExpanded = openDiceFaqIds.length === DICE_HOT_FAQS.length;
  const toggleAllDiceFaqs = () => {
    setOpenDiceFaqIds(allDiceExpanded ? [] : DICE_HOT_FAQS.map((item) => item.id));
  };

  const scrollToSection = (id: string) => {
    if (typeof document === 'undefined') return;
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="w-full bg-white dark:bg-[#0D0C12] text-[#22212A] dark:text-[#F4F3F8]">
      {/* 1. ส่วนหัวของหน้าคู่มือ */}
      <section className="pt-20 sm:pt-28 pb-9 sm:pb-14 bg-gradient-to-b from-[#F5F0FF] via-[#FAF8FF] to-white dark:from-[#161128] dark:via-[#110E1D] dark:to-[#0D0C12] border-b border-[#ECE7F8] dark:border-[#241F36]">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6">
          <div className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-5 sm:p-9 shadow-[0_12px_32px_-16px_rgba(73,48,168,0.16)]">
            <div className="space-y-3.5 sm:space-y-4 text-center md:text-left">
              <p className="text-xs sm:text-sm font-semibold text-[#6D4AFF] dark:text-[#B9A7FF]">
                คู่มือพี่ไพรซ์
              </p>

              <h1 className="text-xl sm:text-3xl md:text-4xl font-bold text-[#22212A] dark:text-[#F4F3F8] leading-snug [text-wrap:balance]">
                ยินดีต้อนรับสู่คู่มือ PRIZE FOR DICE
              </h1>

              <p className="text-xs sm:text-base text-[#555168] dark:text-[#C5C0D8] leading-relaxed max-w-2xl mx-auto md:mx-0">
                สวัสดีพี่ไพรซ์ทุกคนค้าบ น้องเว็บไพรซ์จะพาพี่ ๆ มาทำความรู้จักกับเว็บไซต์ของเราเอง
                ไม่ว่าจะเป็นการดูข่าวสาร ตารางงาน หรือแบ่งปันรูปภาพ ถ้าพร้อมแล้ว มาเริ่มกันเลยค้าบ!
              </p>

              <div className="pt-1 flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                <button
                  type="button"
                  onClick={() => scrollToSection('guide-dice-faq')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 rounded-full bg-[#6D4AFF] hover:bg-[#5734E6] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors duration-150 cursor-pointer whitespace-nowrap"
                >
                  <MessageCircleQuestion className="w-4 h-4" />
                  <span>คำถามฮิตเรื่องน้องไดซ์</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('guide-menus')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 rounded-full bg-[#F5F0FF] dark:bg-[#221A3C] border border-[#DFD6FF] dark:border-[#392E63] text-[#4930A8] dark:text-[#D5C9FF] hover:bg-[#EAE1FF] text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap"
                >
                  <span>ดูแนะนำเมนูเว็บไซต์</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('guide-official-channels')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 rounded-full bg-white dark:bg-[#1E1930] border border-[#E2DAF5] dark:border-[#342C54] text-[#4930A8] dark:text-[#D5C9FF] hover:border-[#6D4AFF] text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap"
                >
                  <Headphones className="w-4 h-4" />
                  <span>ติดตาม DICE & ค่าย SONRAY</span>
                </button>
              </div>

              {isEn && (
                <p className="text-xs text-[#777584] dark:text-[#A19DB2]">
                  Official User Guide presented in Thai by Nong Web-PRIZE.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-8 sm:py-14 space-y-10 sm:space-y-16">
        {/* 2. ส่วนเด่นพิเศษ: คำถามยอดฮิตเกี่ยวกับน้องไดซ์ (คนถามบ่อยที่สุด) */}
        <section
          id="guide-dice-faq"
          className="scroll-mt-24 rounded-2xl sm:rounded-3xl bg-[#F7F3FF] dark:bg-[#17122B] border-2 border-[#C7B4FF] dark:border-[#4B3A8A] p-5 sm:p-8 shadow-[0_18px_46px_-22px_rgba(109,74,255,0.34)] space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#DFD4FA] dark:border-[#2E2552]">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#6D4AFF] dark:text-[#C5B6FF]">
                <Dices className="w-4 h-4 shrink-0" />
                <span>คำถามยอดฮิตที่มีคนถามบ่อยที่สุด</span>
              </div>
              <h2 className="text-xl sm:text-3xl font-bold text-[#22212A] dark:text-[#F4F3F8] [text-wrap:balance]">
                รู้จักน้องไดซ์ (DICE) แบบเข้าใจง่ายใน 1 นาที
              </h2>
              <p className="text-xs sm:text-sm text-[#555168] dark:text-[#C5C0D8] max-w-2xl leading-relaxed">
                น้องเว็บไพรซ์รวมคำตอบของคำถามที่พี่ไพรซ์มือใหม่ถามเข้ามามากที่สุด ทั้งเรื่องจำนวนสมาชิก
                ความหมายของยูนิต และความแตกต่างระหว่าง DICEBLUE กับ DICERED ไว้ให้ตรงนี้เลยค้าบ
              </p>
            </div>

            <button
              type="button"
              onClick={toggleAllDiceFaqs}
              className="self-start sm:self-auto px-4 py-2 rounded-full bg-white dark:bg-[#211A3D] border border-[#D4C5FC] dark:border-[#3F3270] text-xs font-semibold text-[#4930A8] dark:text-[#E2D9FF] hover:border-[#6D4AFF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {allDiceExpanded ? 'พับคำตอบทั้งหมด' : 'เปิดอ่านครบทั้ง 5 ข้อ'}
            </button>
          </div>

          {/* สรุปยูนิตแบบเห็นภาพชัดเจน: DICEBLUE vs DICERED */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            <div className="rounded-2xl bg-white dark:bg-[#131020] border border-[#D8E7FA] dark:border-[#263C59] p-4 sm:p-5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs text-sky-700 dark:text-sky-300 font-bold">
                <span>DICEBLUE · เปลวไฟสีน้ำเงิน</span>
                <span className="tabular-nums">5 คน</span>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8]">
                อเล็กซ์ · เจย์ · จีซัง · โอโบ · ชีส
              </p>
              <p className="text-xs text-[#5E5B6E] dark:text-[#A9A3BF] leading-relaxed">
                สายสุขุม นุ่มลึก น่าค้นหา และโดดเด่นด้านพลังเสียงร้อง
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#131020] border border-[#FADCE4] dark:border-[#592638] p-4 sm:p-5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300 font-bold">
                <span>DICERED · เส้นชีพจร</span>
                <span className="tabular-nums">5 คน</span>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8]">
                มิน · อาโป · แมดดอค · อ๊อตโต้ · เฟรม
              </p>
              <p className="text-xs text-[#5E5B6E] dark:text-[#A9A3BF] leading-relaxed">
                สายมั่นใจ สนุกสนาน และเต็มไปด้วยพลังเพอร์ฟอร์แมนซ์บนเวที
              </p>
            </div>
          </div>

          {/* รายการคำถามเด่น 5 ข้อ */}
          <div className="space-y-3">
            {DICE_HOT_FAQS.map((faq, idx) => {
              const isOpen = openDiceFaqIds.includes(faq.id);
              const numLabel = String(idx + 1).padStart(2, '0');
              return (
                <div
                  key={faq.id}
                  className={`rounded-2xl bg-white dark:bg-[#131020] border transition-colors ${
                    isOpen
                      ? 'border-[#6D4AFF] dark:border-[#7E61FF] shadow-xs'
                      : 'border-[#E2DAF8] dark:border-[#2C244A]'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleDiceFaq(faq.id)}
                    className="w-full px-4 sm:px-5 py-3.5 sm:py-4 text-left flex items-center justify-between gap-3 sm:gap-4 hover:bg-[#FAF7FF] dark:hover:bg-[#191430] rounded-2xl transition-colors cursor-pointer"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <span className="font-mono text-xs font-bold text-[#6D4AFF] dark:text-[#B9A7FF] tabular-nums shrink-0 mt-0.5 sm:mt-0">
                        {numLabel}
                      </span>
                      <span className="text-sm sm:text-base font-bold text-[#22212A] dark:text-[#F4F3F8] leading-snug">
                        {faq.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-[#6D4AFF] dark:text-[#B9A7FF] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : 'rotate-0'
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-[#F0EBFA] dark:border-[#241E3D]">
                      <p className="text-xs sm:text-sm text-[#4B475C] dark:text-[#CFCADF] leading-relaxed pl-0 sm:pl-7">
                        {faq.answer}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-xs text-[#5E5B6E] dark:text-[#A9A3BF]">
              อยากรู้จักประวัติและช่องทางติดตามของน้องไดซ์แต่ละคนเพิ่มเติมไหมค้าบ?
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('/dice/members')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6D4AFF] hover:bg-[#5734E6] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Users className="w-3.5 h-3.5" />
                <span>ดูสมาชิกทั้ง 10 คน</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/dice/about')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-[#211A3D] border border-[#D4C5FC] dark:border-[#3F3270] text-[#4930A8] dark:text-[#E2D9FF] hover:border-[#6D4AFF] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>อ่านเรื่องราวและยูนิตเพิ่มเติม</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* 3. แนะนำเมนูต่าง ๆ */}
        <section id="guide-menus" className="scroll-mt-24 space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8]">
              แนะนำเมนูต่าง ๆ
            </h2>
            <p className="text-sm text-[#6B6780] dark:text-[#A8A3BD]">
              น้องเว็บไพรซ์สรุปเมนูหลักของเว็บไซต์มาให้พี่ไพรซ์เลือกเข้าชมได้สะดวกเลยค้าบ
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {MAIN_MENUS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.id}
                  className="rounded-2xl bg-[#FAF8FF] dark:bg-[#15131E] border border-[#E6E0F5] dark:border-[#282438] p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-[0_8px_24px_-16px_rgba(73,48,168,0.14)] hover:border-[#C4B5FD] dark:hover:border-[#5D42CC] transition-colors duration-150"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-[#EFEAFF] dark:bg-[#241C42] text-[#4930A8] dark:text-[#D5C9FF] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <h3 className="text-base sm:text-lg font-bold text-[#22212A] dark:text-[#F4F3F8]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#555168] dark:text-[#B8B3CC] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => onNavigate(item.href)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-[#1E1930] border border-[#DFD6FF] dark:border-[#372E5C] text-xs sm:text-sm font-semibold text-[#4930A8] dark:text-[#D5C9FF] hover:bg-[#6D4AFF] hover:text-white hover:border-[#6D4AFF] transition-colors duration-150 cursor-pointer whitespace-nowrap"
                    >
                      <span>ไปยังเมนู</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 4. วิธีใช้งานเว็บไซต์ */}
        <section className="space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8]">
              วิธีใช้งานเว็บไซต์
            </h2>
            <p className="text-sm text-[#6B6780] dark:text-[#A8A3BD]">
              3 ขั้นตอนง่าย ๆ ที่จะช่วยให้พี่ไพรซ์เริ่มต้นใช้งานเว็บไซต์ได้อย่างคล่องตัวค้าบ
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {USAGE_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <article
                  key={step.stepNumber}
                  className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_-16px_rgba(34,33,42,0.1)]"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F2ECFF] dark:bg-[#231B3F] text-[#4930A8] dark:text-[#D5C9FF] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
                      {step.title}
                    </h3>
                    <p className="text-sm text-[#555168] dark:text-[#B8B3CC] leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 5. คำถามเพิ่มเติมเกี่ยวกับการใช้งานเว็บไซต์ */}
        <section className="space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8]">
              คำถามเกี่ยวกับการใช้งานเว็บไซต์
            </h2>
            <p className="text-sm text-[#6B6780] dark:text-[#A8A3BD]">
              คำแนะนำเพิ่มเติมสำหรับพี่ไพรซ์ในการใช้งานและส่งข้อมูลบนเว็บไซต์ PRIZE FOR DICE ค้าบ
            </p>
          </div>

          <div className="space-y-3">
            {WEBSITE_FAQS.map((faq) => {
              const isOpen = openWebFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] overflow-hidden shadow-xs"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenWebFaqId((prev) => (prev === faq.id ? null : faq.id))}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#FAF8FF] dark:hover:bg-[#1B172B] transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-semibold text-[#22212A] dark:text-[#F4F3F8]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#6D4AFF] dark:text-[#B9A7FF] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : 'rotate-0'
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-4 pt-1 border-t border-[#F0ECF9] dark:border-[#252036]">
                      <p className="text-sm text-[#555168] dark:text-[#C5C0D8] leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. ช่องทางติดตาม DICE & ติดต่อ SONRAY MUSIC */}
        <section id="guide-official-channels" className="scroll-mt-24 space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8]">
              ช่องทางติดตาม DICE & ติดต่อ SONRAY MUSIC
            </h2>
            <p className="text-sm text-[#6B6780] dark:text-[#A8A3BD]">
              รวมช่องทาง YouTube, แพลตฟอร์มสตรีมมิ่งหลักของน้องไดซ์ และอีเมลติดต่อค่าย SONRAY MUSIC
              อย่างเป็นทางการค้าบ
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            {/* YouTube Channels */}
            <div className="rounded-2xl bg-[#FAF8FF] dark:bg-[#15131E] border border-[#E6E0F5] dark:border-[#282438] p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Youtube className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
                    YouTube Channels
                  </h3>
                  <p className="text-xs text-[#6B6780] dark:text-[#A8A3BD]">
                    ช่อง YouTube ทางการสำหรับติดตาม MV และคอนเทนต์ของ DICE
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {YOUTUBE_CHANNELS.map((ch) => (
                  <a
                    key={ch.label}
                    href={ch.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between gap-3 rounded-xl bg-white dark:bg-[#100E18] border border-[#E6E3EF] dark:border-[#282438] px-4 py-3 hover:border-[#6D4AFF] dark:hover:border-[#8B6EFF] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8] group-hover:text-[#6D4AFF] dark:group-hover:text-[#B9A7FF] transition-colors">
                        {ch.label}
                      </p>
                      <p className="text-xs text-[#777584] dark:text-[#A19DB2] truncate">
                        {ch.subtitle}
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#777584] group-hover:text-[#6D4AFF] dark:group-hover:text-[#B9A7FF] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                ))}
              </div>
            </div>

            {/* Streaming Platforms */}
            <div className="rounded-2xl bg-[#FAF8FF] dark:bg-[#15131E] border border-[#E6E0F5] dark:border-[#282438] p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EFEAFF] dark:bg-[#241C42] text-[#6D4AFF] dark:text-[#B9A7FF] flex items-center justify-center shrink-0">
                  <Headphones className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
                    Streaming Platforms
                  </h3>
                  <p className="text-xs text-[#6B6780] dark:text-[#A8A3BD]">
                    ฟังเพลงและสนับสนุนยอดสตรีมของน้องไดซ์ได้ทุกแพลตฟอร์ม
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {STREAMING_PLATFORMS.map((platform) => (
                  <a
                    key={platform.label}
                    href={platform.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between gap-2.5 rounded-xl bg-white dark:bg-[#100E18] border border-[#E6E3EF] dark:border-[#282438] px-3.5 py-3 hover:border-[#6D4AFF] dark:hover:border-[#8B6EFF] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8] group-hover:text-[#6D4AFF] dark:group-hover:text-[#B9A7FF] transition-colors">
                        {platform.label}
                      </p>
                      <p className="text-[11px] text-[#777584] dark:text-[#A19DB2] truncate">
                        {platform.subtitle}
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#777584] group-hover:text-[#6D4AFF] dark:group-hover:text-[#B9A7FF] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* SONRAY MUSIC Emails */}
          <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F2ECFF] dark:bg-[#231B3F] text-[#4930A8] dark:text-[#D5C9FF] flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
                  SONRAY MUSIC Emails
                </h3>
                <p className="text-xs text-[#6B6780] dark:text-[#A8A3BD]">
                  อีเมลสำหรับติดต่อโปรเจกต์แฟนคลับ ข้อมูลศิลปิน และงานธุรกิจกับค่าย SONRAY MUSIC
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {SONRAY_EMAILS.map((item) => {
                const isCopied = copiedEmail === item.email;
                return (
                  <div
                    key={item.email}
                    className="rounded-xl bg-[#FAF8FF] dark:bg-[#100E18] border border-[#E6E0F5] dark:border-[#282438] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs font-bold text-[#4930A8] dark:text-[#C5B6FF]">
                        {item.department}
                      </p>
                      <a
                        href={`mailto:${item.email}`}
                        className="block font-mono text-xs text-[#22212A] dark:text-[#F4F3F8] hover:text-[#6D4AFF] dark:hover:text-[#B9A7FF] break-all underline decoration-[#DFD6FF] dark:decoration-[#3A305E] underline-offset-4"
                      >
                        {item.email}
                      </a>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <a
                        href={`mailto:${item.email}`}
                        className="text-[11px] font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline whitespace-nowrap"
                      >
                        ส่งอีเมล
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyEmail(item.email)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#1A1628] border border-[#E2DAF5] dark:border-[#342C54] text-[11px] font-medium text-[#4930A8] dark:text-[#D5C9FF] hover:border-[#6D4AFF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            <span>คัดลอกแล้ว</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>คัดลอก</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. ข้อกำหนดและการติดต่อ */}
        <section className="rounded-2xl bg-[#FAF8FF] dark:bg-[#15131E] border border-[#E6E0F5] dark:border-[#282438] p-6 sm:p-7 space-y-5">
          <div className="space-y-1.5">
            <h2 className="text-lg sm:text-xl font-bold text-[#22212A] dark:text-[#F4F3F8]">
              ข้อกำหนดและการติดต่อ
            </h2>
            <p className="text-sm text-[#555168] dark:text-[#C5C0D8] leading-relaxed">
              หากพี่ไพรซ์มีข้อสงสัยหรือพบปัญหาในการใช้งาน สามารถติดต่อทีมงานได้เลยนะค้าบ
              น้องเว็บไพรซ์ยินดีช่วยเหลือเสมอ
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/terms')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white dark:bg-[#1E1930] border border-[#E2DAF5] dark:border-[#342C54] text-xs sm:text-sm font-medium text-[#4930A8] dark:text-[#D5C9FF] hover:border-[#6D4AFF] transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              <span>ข้อกำหนดการใช้งาน (Terms of Service)</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/privacy')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white dark:bg-[#1E1930] border border-[#E2DAF5] dark:border-[#342C54] text-xs sm:text-sm font-medium text-[#4930A8] dark:text-[#D5C9FF] hover:border-[#6D4AFF] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>นโยบายความเป็นส่วนตัว (Privacy Policy)</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white dark:bg-[#1E1930] border border-[#E2DAF5] dark:border-[#342C54] text-xs sm:text-sm font-medium text-[#4930A8] dark:text-[#D5C9FF] hover:border-[#6D4AFF] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Mail className="w-4 h-4" />
              <span>ติดต่อทีมงาน (Contact)</span>
            </button>
          </div>
        </section>

        {/* 7. ส่วนปิดท้าย */}
        <section className="rounded-3xl bg-[#4930A8] dark:bg-[#2B1C66] text-white p-7 sm:p-10 text-center space-y-5 shadow-[0_16px_40px_-18px_rgba(73,48,168,0.45)]">
          <p className="text-sm sm:text-base md:text-lg leading-relaxed max-w-2xl mx-auto text-[#F8F5FF]">
            ขอบคุณพี่ไพรซ์ที่แวะมาอ่านคู่มือของน้องเว็บไพรซ์นะค้าบ หวังว่าพี่ ๆ จะสนุกกับการใช้งานเว็บไซต์
            PRIZE FOR DICE และได้เจอเรื่องราวดี ๆ ของน้องไดซ์กันเยอะ ๆ เลย 💜
          </p>

          <div>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white text-[#4930A8] hover:bg-[#F3EEFF] text-sm font-semibold shadow-xs transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4" />
              <span>กลับสู่หน้าหลัก</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
