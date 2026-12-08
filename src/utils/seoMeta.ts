export interface RouteSeoMeta {
  title: string;
  description: string;
  h1: string;
  lead: string;
  pageType: string;
  canonicalPath: string;
  breadcrumbLabel: string;
  parentPath?: string;
  noIndex?: boolean;
}

export interface PrimarySitelinkItem {
  path: string;
  navLabel: string;
  schemaName: string;
  description: string;
}

export const HOME_DEFAULT_TITLE =
  'PRIZE FOR DICE - เว็บไซต์ที่จัดทำขึ้นเพื่อประชาสัมพันธ์ข่าวสาร ตารางงาน และผลงานของวง DICE เพื่อให้แฟนคลับและผู้ที่สนใจรู้จัก DICE มากขึ้น';

export const HOME_DEFAULT_DESCRIPTION =
  'PRIZE FOR DICE - เว็บไซต์ที่จัดทำขึ้นเพื่อประชาสัมพันธ์ข่าวสาร ตารางงาน และผลงานของวง DICE เพื่อให้แฟนคลับและผู้ที่สนใจรู้จัก DICE มากขึ้น';

export const PRIMARY_SITELINK_ITEMS: PrimarySitelinkItem[] = [
  {
    path: '/schedule',
    navLabel: 'Schedule | ตารางงาน DICE',
    schemaName: 'Schedule | ตารางงาน DICE (#DICESCHEDULE)',
    description: 'รวมตารางงาน อีเวนต์ งานเปิด งานปิด และรายการออกอากาศของวง DICE',
  },
  {
    path: '/prize-guide',
    navLabel: "P'PRIZE Guide | คู่มือแฟนคลับ",
    schemaName: "P'PRIZE Guide | คู่มือแฟนคลับ DICE",
    description: 'คู่มือพี่ไพรซ์สำหรับผู้เริ่มต้นติดตามวง DICE และช่องทาง Official',
  },
  {
    path: '/dice/members',
    navLabel: 'DICE Members | สมาชิก 10 คน',
    schemaName: 'DICE Members | สมาชิกทั้ง 10 คน',
    description: 'ประวัติ ข้อมูล และช่องทางติดตามสมาชิกวง DICE ทั้ง 10 คน (SONRAY MUSIC)',
  },
  {
    path: '/works',
    navLabel: 'Works | ผลงานเพลงและอัลบั้ม',
    schemaName: 'Works & Discography | ผลงานเพลง DICE',
    description: 'รวมผลงานเพลง อัลบั้ม POSSIBILITIES และซิงเกิลยูนิต DICEBLUE / DICERED',
  },
  {
    path: '/news',
    navLabel: 'News | ข่าวสาร DICE',
    schemaName: 'News & Updates | ข่าวสาร DICE',
    description: 'อัปเดตข่าวสาร ประกาศสำคัญ อีเวนต์ และความเคลื่อนไหวล่าสุดของวง DICE',
  },
  {
    path: '/gallery',
    navLabel: 'Gallery | คลังภาพ DICE',
    schemaName: 'Gallery | คลังภาพและวิดีโอ DICE',
    description: 'คลังภาพถ่ายและวิดีโอโมเมนต์สเตจของวง DICE และแฟนคลับ PRIZE',
  },
  {
    path: '/little-galaxy',
    navLabel: 'Little Galaxy | กาแล็กซีแห่งความทรงจำ',
    schemaName: 'A Little Galaxy for DICE — PRIZE FOR DICE',
    description: 'กาแล็กซีเล็ก ๆ ที่แฟนคลับสามารถฝากข้อความ ความรู้สึก และความทรงจำดี ๆ ถึงน้องไดซ์ทั้ง 10 คน',
  },
  {
    path: '/about',
    navLabel: 'About Website | เกี่ยวกับเว็บ',
    schemaName: 'About Website | เกี่ยวกับ PRIZE FOR DICE',
    description: 'ข้อมูลความเป็นมาและวัตถุประสงค์ของเว็บไซต์แฟนคลับ PRIZE FOR DICE',
  },
  {
    path: '/contact',
    navLabel: 'Contact | ติดต่อทีมงาน',
    schemaName: 'Contact | ติดต่อ PRIZE FOR DICE',
    description: 'ช่องทางติดต่อผู้ดูแลเว็บไซต์ PRIZE FOR DICE',
  },
];

export function normalizeSeoPath(rawPath: string): string {
  const clean = (rawPath || '/').split('?')[0].trim() || '/';
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.slice(0, -1);
  }
  return clean;
}

export function getRouteSeoMeta(rawPath: string, isNotFound = false): RouteSeoMeta {
  const pathname = normalizeSeoPath(rawPath);

  if (isNotFound) {
    return {
      title: '404 Page Not Found — PRIZE FOR DICE',
      description: 'ไม่พบหน้าที่คุณต้องการบนเว็บไซต์ PRIZE FOR DICE (prizefordice.com)',
      h1: '404 — ไม่พบหน้าที่ต้องการ (Page Not Found)',
      lead: 'ลิงก์หรือเส้นทางที่คุณเปิดไม่มีอยู่ในระบบ กรุณากลับสู่หน้าหลักหรือเลือกหมวดหมู่ที่ต้องการ',
      pageType: 'WebPage',
      canonicalPath: pathname,
      breadcrumbLabel: '404 Not Found',
      noIndex: true,
    };
  }

  if (
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/forgot-password' ||
    pathname === '/dashboard' ||
    pathname === '/account'
  ) {
    const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
    return {
      title: isAdmin ? 'Admin Console — PRIZE FOR DICE' : 'Member Account — PRIZE FOR DICE',
      description: 'พื้นที่จัดการบัญชีและระบบหลังบ้านสำหรับสมาชิกและผู้ดูแล PRIZE FOR DICE',
      h1: isAdmin ? 'ระบบจัดการเว็บไซต์ PRIZE FOR DICE' : 'บัญชีสมาชิก PRIZE FOR DICE',
      lead: 'พื้นที่สำหรับเข้าสู่ระบบและจัดการข้อมูลบัญชีบน prizefordice.com',
      pageType: 'WebPage',
      canonicalPath: pathname,
      breadcrumbLabel: isAdmin ? 'Admin' : 'Account',
      noIndex: true,
    };
  }

  switch (pathname) {
    case '/about':
      return {
        title: 'About Website | เกี่ยวกับ PRIZE FOR DICE',
        description:
          'เกี่ยวกับเว็บไซต์ PRIZE FOR DICE แพลตฟอร์มแฟนคลับอิสระสำหรับข่าวสาร ตารางงาน ผลงาน และข้อมูลสมาชิกวง DICE (SONRAY MUSIC)',
        h1: 'เกี่ยวกับเว็บไซต์ PRIZE FOR DICE (About Website)',
        lead: 'แพลตฟอร์มแฟนคลับอิสระที่รวบรวมข่าวสาร ตารางงาน #DICESCHEDULE ผลงานเพลง คลังภาพ และประวัติสมาชิกวง DICE ทั้ง 10 คน',
        pageType: 'AboutPage',
        canonicalPath: '/about',
        breadcrumbLabel: 'About Website',
      };
    case '/contact':
      return {
        title: 'Contact | ติดต่อ PRIZE FOR DICE',
        description:
          'ช่องทางติดต่อผู้ดูแลเว็บไซต์ PRIZE FOR DICE สำหรับแจ้งปัญหา สอบถามข้อมูล หรือส่งข้อเสนอแนะบน prizefordice.com',
        h1: 'ติดต่อทีมงาน PRIZE FOR DICE (Contact)',
        lead: 'สอบถาม แจ้งปัญหาการใช้งานเว็บไซต์ หรือส่งข้อเสนอแนะได้ทางอีเมลและช่องทางโซเชียลอย่างเป็นทางการของเรา',
        pageType: 'ContactPage',
        canonicalPath: '/contact',
        breadcrumbLabel: 'Contact',
      };
    case '/terms':
    case '/terms-of-service':
      return {
        title: 'Terms of Service — PRIZE FOR DICE',
        description:
          'ข้อกำหนดการใช้งานเว็บไซต์ PRIZE FOR DICE (prizefordice.com) สำหรับผู้เข้าชมและสมาชิกแฟนคลับ',
        h1: 'ข้อกำหนดการใช้งาน (Terms of Service)',
        lead: 'เงื่อนไขและข้อกำหนดการใช้งานแพลตฟอร์มแฟนคลับอิสระ prizefordice.com รวมถึงแนวทางการอัปโหลดภาพในคลังแกลเลอรี่',
        pageType: 'WebPage',
        canonicalPath: '/terms',
        breadcrumbLabel: 'Terms of Service',
      };
    case '/privacy':
    case '/privacy-policy':
      return {
        title: 'Privacy Policy — PRIZE FOR DICE',
        description:
          'นโยบายความเป็นส่วนตัวและการคุ้มครองข้อมูลส่วนบุคคลของเว็บไซต์ PRIZE FOR DICE (prizefordice.com)',
        h1: 'นโยบายความเป็นส่วนตัว (Privacy Policy)',
        lead: 'รายละเอียดการเก็บรวบรวม ใช้ และคุ้มครองข้อมูลของสมาชิกบนเว็บไซต์ prizefordice.com',
        pageType: 'WebPage',
        canonicalPath: '/privacy',
        breadcrumbLabel: 'Privacy Policy',
      };
    case '/help':
      return {
        title: 'Help & FAQ | ศูนย์ช่วยเหลือ — PRIZE FOR DICE',
        description:
          'ศูนย์ช่วยเหลือ คำถามที่พบบ่อย และวิธีใช้งานปฏิทินตารางงาน คลังภาพ และการค้นหาข้อมูลบน PRIZE FOR DICE',
        h1: 'ศูนย์ช่วยเหลือและคำถามที่พบบ่อย (Help & FAQ)',
        lead: 'คู่มือการใช้งานปฏิทินตารางงาน คลังภาพแกลเลอรี่ ระบบสมาชิก และการค้นหาข้อมูลบน PRIZE FOR DICE',
        pageType: 'FAQPage',
        canonicalPath: '/help',
        breadcrumbLabel: 'Help & FAQ',
      };
    case '/schedule':
      return {
        title: 'Schedule | ตารางงาน DICE — PRIZE FOR DICE',
        description:
          'รวมตารางงาน อีเวนต์ งานเปิด งานปิด รายการทีวี และ #DICESCHEDULE ปัจจุบันทั้งหมดของศิลปิน T-POP วง DICE (SONRAY MUSIC)',
        h1: 'ตารางงานวง DICE (#DICESCHEDULE)',
        lead: 'ติดตามกำหนดการอีเวนต์ งานเปิด งานปิด รายการทีวี และไลฟ์สตรีมของวง DICE ครบในปฏิทินเดียว',
        pageType: 'CollectionPage',
        canonicalPath: '/schedule',
        breadcrumbLabel: 'Schedule | ตารางงาน',
      };
    case '/news':
      return {
        title: 'News & Updates | ข่าวสาร DICE — PRIZE FOR DICE',
        description:
          'ข่าวสาร ประกาศสำคัญ อัปเดตผลงาน อีเวนต์ และความเคลื่อนไหวล่าสุดของวง DICE (SONRAY MUSIC)',
        h1: 'ข่าวสารและประกาศล่าสุดของ DICE',
        lead: 'อัปเดตข่าวสาร ประกาศอีเวนต์ แฟนคอนเสิร์ต และกิจกรรมของสมาชิก DICE ทั้ง 10 คน',
        pageType: 'CollectionPage',
        canonicalPath: '/news',
        breadcrumbLabel: 'News & Updates',
      };
    case '/works':
      return {
        title: 'Works & Discography | ผลงานเพลง DICE — PRIZE FOR DICE',
        description:
          'รวมผลงานเพลงและอัลบั้มทั้งหมดของ DICE (POSSIBILITIES, DICE 1st Single Album 2, DICEBLUE, DICERED) พร้อมลิงก์ฟังเพลงอย่างเป็นทางการ',
        h1: 'ผลงานเพลงและอัลบั้มของ DICE (Works & Discography)',
        lead: 'สตูดิโออัลบั้ม POSSIBILITIES (9 เพลง), DICE 1st Single Album 2 และซิงเกิลจากยูนิต DICEBLUE / DICERED',
        pageType: 'CollectionPage',
        canonicalPath: '/works',
        breadcrumbLabel: 'Works & Discography',
      };
    case '/works/music':
      return {
        title: 'All Songs | เพลงและซิงเกิล DICE — PRIZE FOR DICE',
        description:
          'รวมซิงเกิลและเพลงทั้งหมดของวง DICE และยูนิต DICEBLUE / DICERED พร้อมลิงก์ฟังเพลงและรับชมมิวสิกวิดีโออย่างเป็นทางการ',
        h1: 'ผลงานเพลงทั้งหมดของ DICE (All Songs)',
        lead: 'รวมเพลงทุกซิงเกิลและเพลงในอัลบั้มของวง DICE ค่าย SONRAY MUSIC พร้อมลิงก์สตรีมมิง Official',
        pageType: 'CollectionPage',
        canonicalPath: '/works/music',
        breadcrumbLabel: 'All Songs',
        parentPath: '/works',
      };
    case '/works/albums':
      return {
        title: 'Albums & Units | อัลบั้มและยูนิต DICE — PRIZE FOR DICE',
        description:
          'รวมอัลบั้ม POSSIBILITIES, DICE 1st Single Album 2 และโปรเจกต์ยูนิตพิเศษ DICEBLUE และ DICERED ของวง DICE',
        h1: 'อัลบั้มและยูนิตของ DICE (Albums & Units)',
        lead: 'รายละเอียดอัลบั้มเต็ม ซิงเกิลอัลบั้ม และโปรเจกต์ยูนิต DICEBLUE / DICERED ของวง DICE',
        pageType: 'CollectionPage',
        canonicalPath: '/works/albums',
        breadcrumbLabel: 'Albums & Units',
        parentPath: '/works',
      };
    case '/dice/members':
      return {
        title: 'DICE Members | สมาชิกทั้ง 10 คน — PRIZE FOR DICE',
        description:
          'ประวัติ ข้อมูลส่วนตัว ตำแหน่ง และช่องทางติดตามสมาชิกวง DICE ทั้ง 10 คน (MIN, ALEX, JAY, APO, JISANG, OBO, CHEESE, MADDOC, OTTO, FRAME)',
        h1: 'สมาชิกวง DICE ทั้ง 10 คน (SONRAY MUSIC)',
        lead: 'ทำความรู้จักสมาชิกทั้ง 10 คนของวง DICE ยูนิต DICEBLUE & DICERED พร้อมโปรไฟล์และช่องทาง Official',
        pageType: 'ProfilePage',
        canonicalPath: '/dice/members',
        breadcrumbLabel: 'DICE Members',
        parentPath: '/dice',
      };
    case '/dice':
    case '/dice/about':
    case '/dice/information':
    case '/dice/history':
    case '/dice/meaning':
    case '/information':
      return {
        title: 'About DICE | ข้อมูลวง DICE — PRIZE FOR DICE',
        description:
          'ข้อมูลวง DICE ค่าย SONRAY MUSIC ประวัติสมาชิกทั้ง 10 คน เส้นทางเดบิวต์ 19 มีนาคม 2567 ความหมายชื่อวง และช่องทางติดตาม',
        h1: 'ทำความรู้จักวง DICE (SONRAY MUSIC)',
        lead: 'ข้อมูลสมาชิกทั้ง 10 คน ยูนิต DICEBLUE & DICERED เส้นทางเดบิวต์ 19 มีนาคม 2567 และความหมายของแฟนคลับ PRIZE',
        pageType: 'ProfilePage',
        canonicalPath:
          pathname === '/dice/history'
            ? '/dice/information'
            : pathname === '/dice/meaning'
            ? '/dice/about'
            : pathname,
        breadcrumbLabel: pathname === '/dice' ? 'DICE Info' : 'About DICE',
        parentPath: pathname === '/dice' ? undefined : '/dice',
      };
    case '/gallery':
    case '/dice/gallery':
    case '/gallery/upload':
      return {
        title: 'Gallery | คลังภาพและวิดีโอ DICE — PRIZE FOR DICE',
        description:
          'คลังภาพถ่ายและวิดีโอสเตจของวง DICE และชุมชนแฟนคลับ PRIZE แบ่งปันโมเมนต์ความประทับใจบน prizefordice.com',
        h1: 'คลังภาพและวิดีโอ DICE & PRIZE Gallery',
        lead: 'พื้นที่รวบรวมภาพถ่าย วิดีโอโมเมนต์ และบันทึกความทรงจำร่วมกันของชาว PRIZE และวง DICE',
        pageType: 'ImageGallery',
        canonicalPath: pathname === '/dice/gallery' ? '/gallery' : pathname,
        breadcrumbLabel: pathname === '/gallery/upload' ? 'Upload Gallery' : 'Gallery',
        parentPath: pathname === '/gallery/upload' ? '/gallery' : undefined,
      };
    case '/prize-guide':
      return {
        title: "P'PRIZE Guide | คู่มือแฟนคลับ DICE — PRIZE FOR DICE",
        description:
          'คู่มือพี่ไพรซ์สำหรับแฟนคลับใหม่ของวง DICE รวมประวัติสมาชิก ผลงานเพลง ตารางงาน และช่องทางติดตาม Official ทั้งหมด',
        h1: "คู่มือพี่ไพรซ์ (P'PRIZE Guide)",
        lead: 'เริ่มต้นติดตามวง DICE อย่างครบถ้วน ทั้งประวัติสมาชิก ผลงานเพลง ตารางงาน และช่องทาง Official',
        pageType: 'WebPage',
        canonicalPath: '/prize-guide',
        breadcrumbLabel: "P'PRIZE Guide",
      };
    case '/fanbase':
    case '/fanbases':
      return {
        title: 'Fanbase Info | ข้อมูลแฟนเบส — PRIZE FOR DICE',
        description:
          'หน้าข้อมูลแฟนเบสของวง DICE และชาว PRIZE (อยู่ในระหว่างรวบรวมข้อมูล)',
        h1: 'ข้อมูลแฟนเบส PRIZE FOR DICE',
        lead: 'พื้นที่รวบรวมข้อมูลบ้านแฟนเบสและช่องทางซัพพอร์ตวง DICE (อยู่ในระหว่างรวบรวมข้อมูล)',
        pageType: 'WebPage',
        canonicalPath: '/fanbase',
        breadcrumbLabel: 'ข้อมูลแฟนเบส',
      };
    case '/roadmap':
      return {
        title: 'Roadmap | แผนพัฒนาเว็บไซต์ — PRIZE FOR DICE',
        description:
          'แผนพัฒนาฟีเจอร์และอัปเดตเวอร์ชันต่าง ๆ ของเว็บไซต์ PRIZE FOR DICE (prizefordice.com)',
        h1: 'แผนพัฒนาเว็บไซต์ PRIZE FOR DICE (Roadmap)',
        lead: 'ติดตามการอัปเดตฟีเจอร์และเส้นทางการพัฒนาเว็บไซต์ PRIZE FOR DICE สำหรับชาว PRIZE',
        pageType: 'WebPage',
        canonicalPath: '/roadmap',
        breadcrumbLabel: 'Roadmap',
      };
    case '/search':
      return {
        title: 'Search | ค้นหาข้อมูล DICE — PRIZE FOR DICE',
        description:
          'ค้นหาข่าวสาร ตารางงาน #DICESCHEDULE ผลงานเพลง สมาชิก และภาพในคลังแกลเลอรี่บน PRIZE FOR DICE',
        h1: 'ค้นหาข้อมูลใน PRIZE FOR DICE',
        lead: 'ค้นหาข่าวสาร ตารางงาน เพลง อัลบั้ม และข้อมูลสมาชิกวง DICE ทั้งหมดในเว็บไซต์',
        pageType: 'SearchResultsPage',
        canonicalPath: '/search',
        breadcrumbLabel: 'Search',
      };
    case '/extension':
    case '/extension/dice-chart':
    case '/extension/dice-live-count':
    case '/extension/dice-trends-x':
    case '/trendsxdice':
      return {
        title: 'Extensions & Charts | เครื่องมือติดตาม DICE — PRIZE FOR DICE',
        description:
          'ส่วนเสริมติดตามชาร์ตเพลง สถิติยอดสตรีม และเทรนด์ X (#DICE_SONRAY) แบบเรียลไทม์บน PRIZE FOR DICE',
        h1: 'ส่วนเสริมและเครื่องมือติดตามสถิติ DICE',
        lead: 'รวม DICE Chart, DICE Live Count และ Trends on X สำหรับติดตามกระแสผลงานวง DICE',
        pageType: 'WebPage',
        canonicalPath: pathname === '/trendsxdice' ? '/extension/dice-trends-x' : pathname,
        breadcrumbLabel: 'Extensions',
      };
    case '/letter-to-sonray':
      return {
        title: 'Letter to SONRAY — PRIZE FOR DICE',
        description:
          'ข้อความและกำลังใจจากแฟนคลับ PRIZE ถึงศิลปินวง DICE และค่าย SONRAY MUSIC บน prizefordice.com',
        h1: 'Letter to SONRAY',
        lead: 'พื้นที่ส่งต่อข้อความและกำลังใจจากแฟนคลับถึงวง DICE และทีมงาน SONRAY MUSIC',
        pageType: 'WebPage',
        canonicalPath: '/letter-to-sonray',
        breadcrumbLabel: 'Letter to SONRAY',
      };
    case '/documentary':
      return {
        title: 'DOCUMENTARY OF DICE — PRIZE FOR DICE',
        description: 'DOCUMENTARY OF DICE — เรื่องราวและเส้นทางของสมาชิกวง DICE ค่าย SONRAY MUSIC',
        h1: 'DOCUMENTARY OF DICE',
        lead: 'เรื่องราว เส้นทางความฝัน และการเดินทางของสมาชิกวง DICE ค่าย SONRAY MUSIC',
        pageType: 'WebPage',
        canonicalPath: '/documentary',
        breadcrumbLabel: 'DOCUMENTARY OF DICE',
      };
    case '/little-galaxy':
      return {
        title: 'A Little Galaxy for DICE — PRIZE FOR DICE',
        description:
          'ในจักรวาลที่กว้างใหญ่ขนาดนี้ ดีใจจังที่เราได้มาเจอกัน — กาแล็กซีแห่งความทรงจำและข้อความจากแฟนคลับถึง DICE ทั้ง 10 คน',
        h1: 'A Little Galaxy for DICE',
        lead: 'กาแล็กซีเล็ก ๆ ที่เต็มไปด้วยดวงดาว ลูกเต๋า และข้อความดี ๆ ที่ชาว PRIZE อยากส่งถึงน้องไดซ์',
        pageType: 'CollectionPage',
        canonicalPath: '/little-galaxy',
        breadcrumbLabel: 'A Little Galaxy for DICE',
      };
    default:
      if (pathname.startsWith('/gallery/uploader/')) {
        return {
          title: 'Contributor Gallery | แกลเลอรี่สมาชิก — PRIZE FOR DICE',
          description: 'รวมภาพถ่ายและวิดีโอวง DICE จากผู้ร่วมแบ่งปันบน PRIZE FOR DICE Gallery',
          h1: 'ผลงานภาพถ่ายและวิดีโอในคลังแกลเลอรี่',
          lead: 'รวมภาพถ่ายและวิดีโอวง DICE ที่แบ่งปันโดยสมาชิกชาว PRIZE',
          pageType: 'ImageGallery',
          canonicalPath: pathname,
          breadcrumbLabel: 'Contributor',
          parentPath: '/gallery',
        };
      }
      return {
        title: HOME_DEFAULT_TITLE,
        description: HOME_DEFAULT_DESCRIPTION,
        h1: HOME_DEFAULT_TITLE,
        lead: 'เว็บไซต์ที่จัดทำขึ้นเพื่อประชาสัมพันธ์ข่าวสาร ตารางงาน #DICESCHEDULE ผลงานเพลง อัลบั้ม คลังภาพ และข้อมูลสมาชิกทั้ง 10 คนของวง DICE ค่าย SONRAY MUSIC เพื่อให้แฟนคลับและผู้ที่สนใจรู้จัก DICE มากขึ้น',
        pageType: 'WebPage',
        canonicalPath: '/',
        breadcrumbLabel: 'Home',
      };
  }
}
