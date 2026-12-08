import { ArrowLeft, Clock, FolderSearch, HeartHandshake, Mail, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface FanbasePageProps {
  onNavigate: (path: string) => void;
}

export function FanbasePage({ onNavigate }: FanbasePageProps) {
  const { isEn } = useLanguage();

  const plannedSections = [
    {
      id: 'fanbase-directory',
      icon: Users,
      title: isEn ? 'Main & Member Fanbases' : 'รายชื่อบ้านแฟนเบสหลักและบ้านเดี่ยว',
      description: isEn
        ? 'Curating verified fanbases supporting DICE as a group and individual members.'
        : 'รวบรวมข้อมูลบ้านแฟนเบสที่ดูแลการซัพพอร์ตวง DICE และสมาชิกทั้ง 10 คนอย่างเป็นระบบ',
    },
    {
      id: 'fanbase-channels',
      icon: FolderSearch,
      title: isEn ? 'Verified Social Channels' : 'ช่องทางติดตามและติดต่อประสานงาน',
      description: isEn
        ? 'Checking official X (Twitter), Instagram, TikTok, and contact details directly with each fanbase.'
        : 'ตรวจสอบและยืนยันลิงก์ X (Twitter), Instagram, TikTok และช่องทางติดต่อของแต่ละบ้านให้ถูกต้อง',
    },
    {
      id: 'fanbase-projects',
      icon: HeartHandshake,
      title: isEn ? 'Fan Projects & Support Guides' : 'โปรเจกต์และกิจกรรมซัพพอร์ต',
      description: isEn
        ? 'Collecting archive links for birthday projects, event support, and PRIZE community activities.'
        : 'รวบรวมรายละเอียดโปรเจกต์วันเกิด งานอีเวนต์ และกิจกรรมรวมพลังซัพพอร์ตของพี่ ๆ ไพรซ์',
    },
  ];

  return (
    <div className="w-full bg-white dark:bg-[#0D0C12] text-[#22212A] dark:text-[#F4F3F8]">
      {/* Header Section */}
      <section className="pt-20 sm:pt-28 pb-8 sm:pb-12 bg-gradient-to-b from-[#F5F0FF] via-[#FAF8FF] to-white dark:from-[#161128] dark:via-[#110E1D] dark:to-[#0D0C12] border-b border-[#ECE7F8] dark:border-[#241F36]">
        <div className="max-w-4xl mx-auto px-3.5 sm:px-6">
          <div className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-5 sm:p-9 shadow-[0_12px_32px_-16px_rgba(73,48,168,0.16)] space-y-4 sm:space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
              <p className="text-xs sm:text-sm font-semibold text-[#6D4AFF] dark:text-[#B9A7FF]">
                {isEn ? 'FANBASE DIRECTORY' : 'ข้อมูลแฟนเบส'}
              </p>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFEAFF] dark:bg-[#241C42] border border-[#DFD6FF] dark:border-[#3A2E66] text-[11px] sm:text-xs font-semibold text-[#4930A8] dark:text-[#D5C9FF]">
                <Clock className="w-3.5 h-3.5" />
                <span>{isEn ? 'Collecting Information' : 'อยู่ในระหว่างรวบรวมข้อมูล'}</span>
              </span>
            </div>

            <div className="space-y-2.5 sm:space-y-3">
              <h1 className="text-xl sm:text-3xl md:text-4xl font-bold text-[#22212A] dark:text-[#F4F3F8] leading-snug">
                {isEn ? 'DICE Fanbase Information' : 'ข้อมูลแฟนเบสของพี่ไพรซ์และน้องไดซ์'}
              </h1>

              <p className="text-xs sm:text-base text-[#555168] dark:text-[#C5C0D8] leading-relaxed max-w-2xl">
                {isEn
                  ? 'Hey P’PRIZE! We are currently collecting and verifying fanbase directories, support channels, and contact details for DICE. Updated info will appear here soon!'
                  : 'สวัสดีพี่ไพรซ์ทุกคนค้าบ น้องเว็บไพรซ์กำลังรวบรวมข้อมูลบ้านแฟนเบสและช่องทางซัพพอร์ตน้องไดซ์อย่างเป็นระบบ ตอนนี้อยู่ในระหว่างรวบรวมและตรวจสอบข้อมูลให้ถูกต้องครบถ้วนนะค้าบ!'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Planned Scope & Contact */}
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-8 sm:py-14 space-y-8 sm:space-y-10">
        <section className="space-y-5">
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8]">
              {isEn ? 'What We Are Compiling' : 'ข้อมูลที่กำลังดำเนินการรวบรวม'}
            </h2>
            <p className="text-sm text-[#6B6780] dark:text-[#A8A3BD]">
              {isEn
                ? 'Sections below will appear on this page as soon as verification finishes.'
                : 'รายการข้อมูลด้านล่างจะทยอยอัปเดตให้พี่ไพรซ์เข้าดูได้ทันทีเมื่อรวบรวมเรียบร้อยครับ'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {plannedSections.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.id}
                  className="rounded-2xl bg-[#FAF8FF] dark:bg-[#15131E] border border-[#E6E0F5] dark:border-[#282438] p-5 sm:p-6 space-y-3.5 shadow-[0_8px_24px_-16px_rgba(73,48,168,0.12)]"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#EFEAFF] dark:bg-[#241C42] text-[#4930A8] dark:text-[#D5C9FF] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#555168] dark:text-[#B8B3CC] leading-relaxed">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Submit / Contact & Navigation */}
        <section className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-xs">
          <div className="space-y-1.5">
            <h2 className="text-base sm:text-lg font-bold text-[#22212A] dark:text-[#F4F3F8]">
              {isEn ? 'Are you a DICE fanbase admin?' : 'หากบ้านแฟนเบสต้องการส่งหรืออัปเดตข้อมูล'}
            </h2>
            <p className="text-sm text-[#555168] dark:text-[#C5C0D8] leading-relaxed">
              {isEn
                ? 'You can send fanbase details or social links to our website team for verification.'
                : 'สามารถส่งรายละเอียด ชื่อบ้าน และลิงก์ช่องทางติดต่อให้ทีมงานตรวจสอบเพื่อนำขึ้นหน้านี้ได้เลยครับ'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6D4AFF] hover:bg-[#5734E6] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Mail className="w-4 h-4" />
              <span>{isEn ? 'Contact Team' : 'ติดต่อส่งข้อมูล'}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/prize-guide')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FAF8FF] dark:bg-[#1E1930] border border-[#DFD6FF] dark:border-[#372E5C] text-xs sm:text-sm font-semibold text-[#4930A8] dark:text-[#D5C9FF] hover:border-[#6D4AFF] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{isEn ? "Back to P'PRIZE Guide" : 'กลับไปคู่มือพี่ไพรซ์'}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
