import { MegaMenuColumn, MegaMenuSpotlight, NavMenuItem } from '../types/cms';

export const navMenuItems: NavMenuItem[] = [
  { id: 'nav-home', label: 'หน้าหลัก', href: '/', order: 1, isVisible: true, hasMegaMenu: false },
  { id: 'nav-news', label: 'ข่าวสาร', href: '/news', order: 2, isVisible: true, hasMegaMenu: false },
  { id: 'nav-schedule', label: 'ตารางงาน', href: '/schedule', order: 3, isVisible: true, hasMegaMenu: false },
  { id: 'nav-prize-guide', label: 'คู่มือพี่ไพรซ์', href: '/prize-guide', order: 4, isVisible: true, hasMegaMenu: false },
  { id: 'nav-works', label: 'ผลงาน', href: '/works', order: 5, isVisible: true, hasMegaMenu: false },
  { id: 'nav-dice', label: 'DICE', href: '/dice', order: 6, isVisible: true, hasMegaMenu: false },
  { id: 'nav-gallery', label: 'Gallery', href: '/gallery', order: 7, isVisible: true, hasMegaMenu: false },
  { id: 'nav-little-galaxy', label: 'Little Galaxy', href: '/little-galaxy', order: 8, isVisible: true, hasMegaMenu: false },
];

export const megaMenuColumns: MegaMenuColumn[] = [
  {
    id: 'col-all-pages',
    heading: 'หน้าทั้งหมด',
    englishHeading: 'All Pages',
    href: '/',
    hasSubLinks: true,
    links: [
      { id: 'mm-all-home', label: 'หน้าหลัก', href: '/', isVisible: true },
      { id: 'mm-all-search', label: 'ค้นหา', href: '/search', isVisible: true },
      { id: 'mm-all-news', label: 'ข่าวสาร', href: '/news', isVisible: true },
      { id: 'mm-all-schedule', label: 'ตารางงาน', href: '/schedule', isVisible: true },
      { id: 'mm-all-prize-guide', label: 'คู่มือพี่ไพรซ์', href: '/prize-guide', isVisible: true },
      { id: 'mm-all-works', label: 'ผลงาน', href: '/works', isVisible: true },
      { id: 'mm-all-little-galaxy', label: 'A Little Galaxy for DICE', href: '/little-galaxy', isVisible: true },
      { id: 'mm-all-dicetube', label: 'DICETUBE', href: 'https://dicetube.prizefordice.com', isVisible: true },
      { id: 'mm-all-documentary', label: 'สารคดีน้องไดซ์', href: 'https://documentary.prizefordice.com', isVisible: true },
      { id: 'mm-all-dice', label: 'DICE', href: '/dice', isVisible: true },
      { id: 'mm-all-fanbase', label: 'ข้อมูลแฟนเบส', href: '/fanbase', isVisible: true },
      { id: 'mm-all-roadmap', label: 'ROADMAP', href: '/roadmap', isVisible: true },
      { id: 'mm-all-about', label: 'เกี่ยวกับ', href: '/about', isVisible: true },
      { id: 'mm-all-contact', label: 'ติดต่อ', href: '/contact', isVisible: true },
    ],
  },
  {
    id: 'col-works',
    heading: 'ผลงาน',
    englishHeading: 'Music & DICETUBE',
    href: '/works',
    hasSubLinks: true,
    links: [
      { id: 'mm-w-music', label: 'All Song', href: '/works/music', isVisible: true },
      { id: 'mm-w-albums', label: 'Album', href: '/works/albums', isVisible: true },
      { id: 'mm-w-dicetube', label: 'DICETUBE', href: 'https://dicetube.prizefordice.com', isVisible: true },
    ],
  },
  {
    id: 'col-dice',
    heading: 'DICE',
    englishHeading: 'Artist & Community',
    href: '/dice',
    hasSubLinks: true,
    links: [
      { id: 'mm-d-members', label: 'Members', href: '/dice/members', isVisible: true },
      { id: 'mm-d-about', label: 'About DICE', href: '/dice/about', isVisible: true },
      { id: 'mm-d-info', label: 'Information', href: '/dice/information', isVisible: true },
      { id: 'mm-d-fanbase', label: 'ข้อมูลแฟนเบส', href: '/fanbase', isVisible: true },
      { id: 'mm-d-gallery', label: 'Gallery', href: '/gallery', isVisible: true },
    ],
  },
  {
    id: 'col-extension',
    heading: 'Extension',
    englishHeading: 'DICE Tools',
    href: '/extension',
    hasSubLinks: false,
    links: [
      { id: 'mm-ext-chart', label: 'DICE CHART', href: '/extension/dice-chart', isVisible: true },
      { id: 'mm-ext-live', label: 'DICE LIVE COUNT', href: '/extension/dice-live-count', isVisible: true },
      { id: 'mm-ext-trends', label: 'TrendsXDICE', href: '/extension/dice-trends-x', isVisible: true },
    ],
  },
];

export const megaMenuSpotlights: MegaMenuSpotlight[] = [
  {
    id: 'spot-1',
    category: 'Schedule · 31 DEC',
    date: '31 ธ.ค. 2569',
    title: 'Amazing Thailand Countdown 2027 ณ River Park, ICONSIAM',
    thumbnail: '/assets/aistudio/X2Twitter.com_HYWINtUasAAIUAH_3d924e7e.jpg',
    targetSection: '/schedule',
    targetId: 'sch-2026-12-31',
  },
  {
    id: 'spot-2',
    category: 'Official News',
    date: '25 พ.ย. 2569',
    title: 'DICEBLUE ALL MEMBERS ร่วมงาน ELLE MEN Style Awards',
    thumbnail: '/src/assets/images/news_lead_showcase_1795877650029.jpg',
    targetSection: '/news',
    targetId: 'news-1',
  },
  {
    id: 'spot-3',
    category: 'อัลบั้ม & เพลง',
    date: 'SONRAY MUSIC',
    title: 'สำรวจเพลงฮิต Mona Lisa, Trap U และอัลบั้ม Possibilities',
    thumbnail: '/src/assets/images/work_album_vinyl_1795877649867.jpg',
    targetSection: '/works/albums',
    targetId: 'work-album-possibilities',
  },
];
