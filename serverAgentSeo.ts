import type { Request } from 'express';
import { artistMembers, OFFICIAL_DICE_SOCIAL_LINKS } from './src/data/artists.ts';
import { newsItems as defaultNewsItems } from './src/data/news.ts';
import { scheduleEvents as defaultSchedules } from './src/data/schedules.ts';
import { siteSettings as defaultSiteSettings } from './src/data/siteSettings.ts';
import { workItems as defaultWorkItems } from './src/data/works.ts';
import { getRouteSeoMeta, PRIMARY_SITELINK_ITEMS, type RouteSeoMeta } from './src/utils/seoMeta.ts';

export const CANONICAL_PROD_ORIGIN = 'https://prizefordice.com';
export const DEFAULT_CONTACT_EMAIL = 'contact@prizefordice.com';

const STATIC_KNOWN_PATHS = new Set<string>([
  '/',
  '/about',
  '/contact',
  '/terms',
  '/terms-of-service',
  '/privacy',
  '/privacy-policy',
  '/help',
  '/schedule',
  '/news',
  '/works',
  '/works/music',
  '/works/albums',
  '/dice',
  '/dice/members',
  '/dice/about',
  '/dice/information',
  '/dice/history',
  '/dice/meaning',
  '/dice/gallery',
  '/information',
  '/gallery',
  '/gallery/upload',
  '/prize-guide',
  '/fanbase',
  '/fanbases',
  '/roadmap',
  '/search',
  '/extension',
  '/extension/dice-chart',
  '/extension/dice-live-count',
  '/extension/dice-trends-x',
  '/trendsxdice',
  '/letter-to-sonray',
  '/documentary',
  '/dicetube',
  '/little-galaxy',
  '/login',
  '/signup',
  '/forgot-password',
  '/dashboard',
  '/account',
  '/admin',
  '/admin/login',
]);

const SITEMAP_PATHS: { path: string; changefreq: string; priority: string }[] = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/about', changefreq: 'monthly', priority: '0.8' },
  { path: '/contact', changefreq: 'monthly', priority: '0.8' },
  { path: '/terms', changefreq: 'yearly', priority: '0.5' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.5' },
  { path: '/help', changefreq: 'monthly', priority: '0.6' },
  { path: '/schedule', changefreq: 'daily', priority: '0.9' },
  { path: '/news', changefreq: 'daily', priority: '0.9' },
  { path: '/works', changefreq: 'weekly', priority: '0.9' },
  { path: '/works/music', changefreq: 'weekly', priority: '0.8' },
  { path: '/works/albums', changefreq: 'monthly', priority: '0.8' },
  { path: '/dice', changefreq: 'weekly', priority: '0.9' },
  { path: '/dice/members', changefreq: 'monthly', priority: '0.9' },
  { path: '/dice/about', changefreq: 'monthly', priority: '0.8' },
  { path: '/dice/information', changefreq: 'monthly', priority: '0.8' },
  { path: '/gallery', changefreq: 'daily', priority: '0.8' },
  { path: '/prize-guide', changefreq: 'weekly', priority: '0.8' },
  { path: '/fanbase', changefreq: 'weekly', priority: '0.7' },
  { path: '/roadmap', changefreq: 'monthly', priority: '0.6' },
  { path: '/search', changefreq: 'weekly', priority: '0.6' },
  { path: '/extension', changefreq: 'weekly', priority: '0.7' },
  { path: '/extension/dice-chart', changefreq: 'weekly', priority: '0.6' },
  { path: '/extension/dice-live-count', changefreq: 'weekly', priority: '0.6' },
  { path: '/extension/dice-trends-x', changefreq: 'weekly', priority: '0.6' },
  { path: '/letter-to-sonray', changefreq: 'monthly', priority: '0.5' },
  { path: '/little-galaxy', changefreq: 'daily', priority: '0.9' },
];

export function normalizeRoutePath(rawPath: string): string {
  const clean = (rawPath || '/').split('?')[0].trim() || '/';
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.slice(0, -1);
  }
  return clean;
}

export function isKnownSpaRoute(rawPath: string): boolean {
  const pathname = normalizeRoutePath(rawPath);
  if (STATIC_KNOWN_PATHS.has(pathname)) return true;
  if (pathname.startsWith('/gallery/uploader/') && pathname.length > '/gallery/uploader/'.length) {
    return true;
  }
  if (pathname.startsWith('/little-galaxy/') && pathname.length > '/little-galaxy/'.length) {
    return true;
  }
  if (pathname.startsWith('/admin/') && pathname.length > '/admin/'.length) {
    return true;
  }
  return false;
}

export function isStaticFileLikePath(rawPath: string): boolean {
  const pathname = normalizeRoutePath(rawPath);
  if (
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/uploads/') ||
    pathname.startsWith('/src/') ||
    pathname.startsWith('/@') ||
    pathname.startsWith('/__') ||
    pathname.startsWith('/node_modules/')
  ) {
    return true;
  }
  const lastSeg = pathname.split('/').pop() || '';
  return /\.[a-z0-9]{1,15}$/i.test(lastSeg);
}

export function resolveSiteOrigin(req?: Request): string {
  const envOrigin = (process.env.APP_URL || process.env.PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
  if (req) {
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const hostLower = rawHost.toLowerCase();
    if (hostLower.includes('prizefordice.com')) {
      return CANONICAL_PROD_ORIGIN;
    }
    if (rawHost) {
      const protoHeader = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
      const proto = protoHeader || req.protocol || 'http';
      return `${proto}://${rawHost}`;
    }
  }
  if (envOrigin && /^https?:\/\//i.test(envOrigin)) {
    return envOrigin;
  }
  return CANONICAL_PROD_ORIGIN;
}

export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeJsonLdStringify(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export function acceptsMarkdown(req: Request): boolean {
  const accept = String(req.headers['accept'] || '').toLowerCase();
  if (!accept || !accept.includes('text/markdown')) return false;
  if (!accept.includes('text/html')) return true;

  let mdQ = 0;
  let htmlQ = 0;
  for (const rawPart of accept.split(',')) {
    const part = rawPart.trim();
    const [mediaType, ...params] = part.split(';').map((s) => s.trim());
    let q = 1.0;
    for (const param of params) {
      const m = param.match(/^q=([0-9.]+)$/);
      if (m) {
        const parsed = Number(m[1]);
        if (!Number.isNaN(parsed)) q = parsed;
      }
    }
    if (mediaType === 'text/markdown') mdQ = Math.max(mdQ, q);
    if (mediaType === 'text/html' || mediaType === 'application/xhtml+xml') htmlQ = Math.max(htmlQ, q);
  }
  return mdQ > 0 && mdQ >= htmlQ;
}

interface CmsContentSnapshot {
  websiteName: string;
  description: string;
  contactEmail: string;
  socialUrls: string[];
  members: { stageName: string; fullName: string; position: string; unit?: string }[];
  news: { id: string; title: string; displayDate: string; description: string }[];
  schedules: { id: string; title: string; date: string; timeDisplay: string; location: string }[];
  works: { id: string; title: string; subtitle: string; categorySlug: string; externalUrl: string }[];
}

export function extractCmsSnapshot(cmsState?: Record<string, unknown>): CmsContentSnapshot {
  const rawSettings =
    cmsState?.siteSettings && typeof cmsState.siteSettings === 'object' && !Array.isArray(cmsState.siteSettings)
      ? (cmsState.siteSettings as Record<string, unknown>)
      : {};

  const websiteName =
    typeof rawSettings.websiteName === 'string' && rawSettings.websiteName.trim()
      ? rawSettings.websiteName.trim()
      : defaultSiteSettings.websiteName;

  const description =
    typeof rawSettings.description === 'string' && rawSettings.description.trim()
      ? rawSettings.description.trim()
      : defaultSiteSettings.description;

  const contactEmail =
    typeof rawSettings.contactEmail === 'string' && rawSettings.contactEmail.trim()
      ? rawSettings.contactEmail.trim()
      : DEFAULT_CONTACT_EMAIL;

  const siteSocials = Array.isArray(rawSettings.socialLinks)
    ? (rawSettings.socialLinks as Array<Record<string, unknown>>)
        .map((s) => (typeof s?.url === 'string' ? s.url.trim() : ''))
        .filter((u) => /^https?:\/\//i.test(u))
    : defaultSiteSettings.socialLinks.map((s) => s.url);

  const diceOfficialSocials = OFFICIAL_DICE_SOCIAL_LINKS.map((s) => s.url);
  const socialUrls = Array.from(
    new Set([
      ...siteSocials,
      ...diceOfficialSocials,
      'https://www.youtube.com/@DICE.SONRAY',
      'https://www.youtube.com/@TADALabels',
    ])
  );

  const rawMembers = Array.isArray(cmsState?.artistMembers)
    ? (cmsState?.artistMembers as Array<Record<string, unknown>>)
    : artistMembers;
  const members = rawMembers
    .filter((m) => m && typeof m === 'object' && typeof m.stageName === 'string')
    .slice(0, 12)
    .map((m) => ({
      stageName: String(m.stageName),
      fullName: typeof m.fullName === 'string' ? m.fullName : '',
      position: typeof m.position === 'string' ? m.position : 'Member',
      unit: typeof m.unit === 'string' ? m.unit : undefined,
    }));

  const rawNews = Array.isArray(cmsState?.news)
    ? (cmsState?.news as Array<Record<string, unknown>>)
    : defaultNewsItems;
  const news = rawNews
    .filter((n) => n && typeof n === 'object' && n.status !== 'draft' && typeof n.title === 'string')
    .slice(0, 6)
    .map((n) => ({
      id: String(n.id || ''),
      title: String(n.title),
      displayDate: typeof n.displayDate === 'string' ? n.displayDate : '',
      description: typeof n.description === 'string' ? n.description : '',
    }));

  const rawSchedules = Array.isArray(cmsState?.schedules)
    ? (cmsState?.schedules as Array<Record<string, unknown>>)
    : defaultSchedules;
  const schedules = rawSchedules
    .filter((s) => s && typeof s === 'object' && typeof s.title === 'string')
    .slice(0, 6)
    .map((s) => ({
      id: String(s.id || ''),
      title: String(s.title),
      date: typeof s.date === 'string' ? s.date : '',
      timeDisplay: typeof s.timeDisplay === 'string' ? s.timeDisplay : '',
      location: typeof s.location === 'string' ? s.location : '',
    }));

  const rawWorks = Array.isArray(cmsState?.works)
    ? (cmsState?.works as Array<Record<string, unknown>>)
    : defaultWorkItems;
  const works = rawWorks
    .filter((w) => w && typeof w === 'object' && typeof w.title === 'string')
    .slice(0, 10)
    .map((w) => ({
      id: String(w.id || ''),
      title: String(w.title),
      subtitle: typeof w.subtitle === 'string' ? w.subtitle : '',
      categorySlug: typeof w.categorySlug === 'string' ? w.categorySlug : 'music',
      externalUrl: typeof w.externalUrl === 'string' ? w.externalUrl : '',
    }));

  return {
    websiteName,
    description,
    contactEmail,
    socialUrls,
    members: members.length > 0 ? members : artistMembers,
    news,
    schedules,
    works,
  };
}

export function getRouteMeta(pathname: string, isNotFound = false): RouteSeoMeta {
  return getRouteSeoMeta(pathname, isNotFound);
}

export function buildStructuredDataGraph(origin: string, pathname: string, cmsState?: Record<string, unknown>, isNotFound = false) {
  const snap = extractCmsSnapshot(cmsState);
  const meta = getRouteMeta(pathname, isNotFound);
  const canonicalUrl = `${origin}${meta.canonicalPath}`;
  const logoUrl = `${origin}/favicon-192x192.png`;

  const breadcrumbItems: Array<{ '@type': 'ListItem'; position: number; name: string; item: string }> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'PRIZE FOR DICE',
      item: `${origin}/`,
    },
  ];
  if (meta.parentPath && meta.parentPath !== '/') {
    const parentMeta = getRouteMeta(meta.parentPath, false);
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: parentMeta.breadcrumbLabel,
      item: `${origin}${parentMeta.canonicalPath}`,
    });
  }
  if (meta.canonicalPath !== '/' && !isNotFound) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: breadcrumbItems.length + 1,
      name: meta.breadcrumbLabel,
      item: canonicalUrl,
    });
  }

  const hasBreadcrumbs = !isNotFound && !meta.noIndex && meta.canonicalPath !== '/';

  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'Organization',
      '@id': `${origin}/#organization`,
      name: snap.websiteName,
      alternateName: ['PRIZEFORDICE', 'prizefordice.com'],
      url: `${origin}/`,
      logo: {
        '@type': 'ImageObject',
        url: logoUrl,
        width: 192,
        height: 192,
      },
      description: snap.description,
      email: snap.contactEmail,
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'customer support',
          email: snap.contactEmail,
          url: `${origin}/contact`,
          availableLanguage: ['Thai', 'English'],
        },
      ],
      sameAs: snap.socialUrls,
    },
    {
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      url: `${origin}/`,
      name: snap.websiteName,
      alternateName: ['PRIZEFORDICE', 'prizefordice.com'],
      description: snap.description,
      inLanguage: ['th', 'en'],
      publisher: {
        '@id': `${origin}/#organization`,
      },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${origin}/search?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'MusicGroup',
      '@id': `${origin}/#musicgroup`,
      name: 'DICE',
      alternateName: ['DICE (SONRAY MUSIC)', 'วงไดซ์'],
      description:
        '10-member T-Pop boy group under SONRAY MUSIC (TADA Entertainment) formed from 789 SURVIVAL and debuted on March 19, 2024 with digital single Mona Lisa.',
      genre: ['T-Pop', 'Pop', 'Dance', 'R&B'],
      foundingDate: '2024-03-19',
      url: `${origin}/dice`,
      recordLabel: {
        '@type': 'Organization',
        name: 'SONRAY MUSIC',
      },
      sameAs: [
        ...OFFICIAL_DICE_SOCIAL_LINKS.map((s) => s.url),
        'https://www.youtube.com/@DICE.SONRAY',
        'https://www.youtube.com/@TADALabels',
      ],
      member: snap.members.map((m) => ({
        '@type': 'Person',
        name: m.fullName || m.stageName,
        alternateName: m.stageName,
        jobTitle: m.position,
      })),
    },
    {
      '@type': meta.pageType,
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: meta.title,
      description: meta.description,
      isPartOf: {
        '@id': `${origin}/#website`,
      },
      about: {
        '@id': `${origin}/#musicgroup`,
      },
      publisher: {
        '@id': `${origin}/#organization`,
      },
      ...(hasBreadcrumbs ? { breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` } } : {}),
    },
  ];

  if (hasBreadcrumbs) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#breadcrumb`,
      itemListElement: breadcrumbItems,
    });
  }

  if (meta.canonicalPath === '/') {
    graph.push({
      '@type': 'ItemList',
      '@id': `${origin}/#sitenav`,
      name: 'PRIZE FOR DICE Primary Navigation',
      itemListElement: PRIMARY_SITELINK_ITEMS.map((item, idx) => ({
        '@type': 'SiteNavigationElement',
        position: idx + 1,
        name: item.schemaName,
        description: item.description,
        url: `${origin}${item.path}`,
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function buildLinkHeader(origin: string, rawPath: string): string {
  const pathname = normalizeRoutePath(rawPath);
  return [
    `<${origin}/llms.txt>; rel="alternate"; type="text/plain"; title="LLMs.txt"`,
    `<${origin}${pathname}>; rel="alternate"; type="text/markdown"; title="Markdown version"`,
    `<${origin}/sitemap.xml>; rel="sitemap"; type="application/xml"`,
  ].join(', ');
}

export function buildRobotsTxt(origin: string): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    'Content-Signal: search=yes, ai-train=no',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildSitemapXml(origin: string, cmsState?: Record<string, unknown>): string {
  const updatedMs = typeof cmsState?._updatedAt === 'number' && cmsState._updatedAt > 0 ? cmsState._updatedAt : Date.now();
  const lastmod = new Date(updatedMs).toISOString().slice(0, 10);
  const urlNodes = SITEMAP_PATHS.map(
    (entry) =>
      `  <url>\n    <loc>${escapeHtml(`${origin}${entry.path}`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
  ).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes}\n</urlset>\n`;
}

export function buildLlmsTxt(origin: string, cmsState?: Record<string, unknown>): string {
  const snap = extractCmsSnapshot(cmsState);
  return [
    `# ${snap.websiteName}`,
    '',
    `> Independent fan-operated information platform for T-Pop boy group DICE (SONRAY MUSIC), providing live #DICESCHEDULE updates, complete discography and studio albums, news, high-resolution fan gallery, and profiles for all 10 DICE members.`,
    '',
    `Contact: ${snap.contactEmail}`,
    '',
    '## Main Sections',
    `- [Home](${origin}/): Platform overview, TODAY UPDATE highlights, interactive 3D Dice Roll stage, schedule, news, works, and artist overview`,
    `- [DICE Artist Hub](${origin}/dice): Complete overview of DICE, unit concepts (DICEBLUE / DICERED), and fandom PRIZE`,
    `- [All 10 DICE Members](${origin}/dice/members): Detailed profiles of MIN, ALEX, JAY, APO, JISANG, OBO, CHEESE, MADDOC, OTTO, and FRAME`,
    `- [Schedule (#DICESCHEDULE)](${origin}/schedule): Calendar of upcoming open events, closed events, and broadcasts`,
    `- [News & Announcements](${origin}/news): Latest news, recaps, and event announcements`,
    `- [Music & Discography](${origin}/works): Complete catalog of singles, POSSIBILITIES (1st Studio Album), and unit releases`,
    `- [Fan Gallery](${origin}/gallery): Photo and video gallery curated with PRIZE fandom`,
    `- [A Little Galaxy for DICE](${origin}/little-galaxy): Standalone interactive galaxy where fans leave heartfelt star messages for the 10 DICE members`,
    `- [P'PRIZE Guide](${origin}/prize-guide): Starter guide and official SONRAY MUSIC / DICE links`,
    '',
    '## Organization, Support & Legal',
    `- [About Website](${origin}/about): About prizefordice.com and platform mission`,
    `- [Contact](${origin}/contact): Contact channels and support email (${snap.contactEmail})`,
    `- [Help & FAQ](${origin}/help): Usage guide and frequently asked questions`,
    `- [Terms of Service](${origin}/terms): Platform terms of use`,
    `- [Privacy Policy](${origin}/privacy): Data handling and privacy policy`,
    '',
    '## Machine-Readable Endpoints',
    `- [Sitemap](${origin}/sitemap.xml): XML sitemap of all indexable routes`,
    `- [Robots Policy](${origin}/robots.txt): Crawler rules and Content-Signal directives`,
    `- [MCP Server Card](${origin}/.well-known/mcp/server-card.json): Model Context Protocol SEP-1649 capability manifest`,
    '',
  ].join('\n');
}

export function buildMcpServerCard(origin: string) {
  return {
    name: 'prizefordice-mcp',
    title: 'PRIZE FOR DICE Knowledge Server',
    version: '1.0.0',
    description:
      'Read-only Model Context Protocol metadata and information server for PRIZE FOR DICE (prizefordice.com), covering DICE (SONRAY MUSIC) artist profiles, discography, schedules, and fan platform documentation.',
    protocolVersion: '2025-03-26',
    endpoint: `${origin}/api/mcp`,
    url: `${origin}/api/mcp`,
    homepage: `${origin}/`,
    contactEmail: DEFAULT_CONTACT_EMAIL,
    authentication: {
      required: false,
      type: 'none',
    },
    capabilities: {
      tools: {
        listChanged: false,
      },
      resources: {
        subscribe: false,
        listChanged: false,
      },
    },
    tools: [
      {
        name: 'get_dice_overview',
        description: 'Return DICE group overview, debut info, all 10 member names, units, and official links.',
      },
      {
        name: 'get_schedules',
        description: 'Return upcoming DICE schedule events (#DICESCHEDULE).',
      },
      {
        name: 'get_works',
        description: 'Return DICE albums and singles discography with official streaming links.',
      },
      {
        name: 'get_news',
        description: 'Return latest published news and announcements on prizefordice.com.',
      },
    ],
  };
}

export function renderMarkdownForRoute(
  origin: string,
  pathname: string,
  cmsState?: Record<string, unknown>,
  isNotFound = false
): string {
  const snap = extractCmsSnapshot(cmsState);
  const meta = getRouteMeta(pathname, isNotFound);
  const lines: string[] = [
    `# ${meta.h1}`,
    '',
    `> ${meta.lead}`,
    '',
    `- Canonical URL: ${origin}${meta.canonicalPath}`,
    `- Contact: mailto:${snap.contactEmail}`,
    '',
  ];

  if (isNotFound) {
    lines.push('## Available Pages');
    lines.push(`- [Home](${origin}/)`);
    lines.push(`- [About](${origin}/about)`);
    lines.push(`- [Schedule](${origin}/schedule)`);
    lines.push(`- [Works](${origin}/works)`);
    lines.push(`- [Contact](${origin}/contact)`);
    return lines.join('\n') + '\n';
  }

  if (pathname === '/' || pathname.startsWith('/dice') || pathname === '/information') {
    lines.push('## DICE (SONRAY MUSIC) — 10 Members');
    for (const m of snap.members) {
      lines.push(`- **${m.stageName}** (${m.fullName}) — ${m.position}${m.unit ? ` · ${m.unit}` : ''}`);
    }
    lines.push('');
  }

  if (pathname === '/' || pathname === '/schedule') {
    lines.push('## Recent & Upcoming Schedule (#DICESCHEDULE)');
    for (const s of snap.schedules) {
      lines.push(`- **${s.date}** (${s.timeDisplay || 'TBA'}): ${s.title}${s.location ? ` — ${s.location}` : ''}`);
    }
    lines.push('');
  }

  if (pathname === '/' || pathname.startsWith('/works')) {
    lines.push('## Discography & Releases');
    for (const w of snap.works) {
      lines.push(`- **${w.title}** (${w.subtitle}) — ${w.externalUrl || `${origin}/works/${w.categorySlug}`}`);
    }
    lines.push('');
  }

  if (pathname === '/' || pathname === '/news') {
    lines.push('## Latest News');
    for (const n of snap.news) {
      lines.push(`- **${n.title}** (${n.displayDate}): ${n.description}`);
    }
    lines.push('');
  }

  lines.push('## Site Navigation & Policies');
  lines.push(`- [About](${origin}/about) | [Contact](${origin}/contact) | [Help](${origin}/help) | [Terms of Service](${origin}/terms) | [Privacy Policy](${origin}/privacy)`);
  lines.push(`- Official Email: ${snap.contactEmail}`);
  return lines.join('\n') + '\n';
}

export function renderCompactSsrBody(
  origin: string,
  pathname: string,
  cmsState?: Record<string, unknown>,
  isNotFound = false
): string {
  const snap = extractCmsSnapshot(cmsState);
  const meta = getRouteMeta(pathname, isNotFound);

  const navHtml = [
    ['/', 'Home | หน้าหลัก'],
    ...PRIMARY_SITELINK_ITEMS.map((item) => [item.path, item.navLabel]),
  ]
    .map(([href, label]) => `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`)
    .join(' · ');

  let mainSectionHtml = '';
  if (isNotFound) {
    mainSectionHtml = `<section><h2>Navigation</h2><p>Requested path <code>${escapeHtml(pathname)}</code> was not found. Visit <a href="/">Home</a> or <a href="/search">Search</a>.</p></section>`;
  } else if (pathname === '/contact') {
    mainSectionHtml = `<section><h2>Contact Channels</h2><p>Email: <a href="mailto:${escapeHtml(snap.contactEmail)}">${escapeHtml(snap.contactEmail)}</a></p></section>`;
  } else if (pathname === '/about') {
    mainSectionHtml = `<section><h2>Platform Purpose</h2><p>${escapeHtml(snap.description)}</p></section>`;
  } else if (pathname === '/terms' || pathname === '/terms-of-service' || pathname === '/privacy' || pathname === '/privacy-policy') {
    mainSectionHtml = `<section><h2>Platform Policy</h2><p>${escapeHtml(meta.lead)}</p><p>Contact: <a href="mailto:${escapeHtml(snap.contactEmail)}">${escapeHtml(snap.contactEmail)}</a></p></section>`;
  } else if (pathname === '/schedule') {
    const list = snap.schedules
      .map((s) => `<li><strong>${escapeHtml(s.date)}</strong> ${escapeHtml(s.timeDisplay)}: ${escapeHtml(s.title)} (${escapeHtml(s.location)})</li>`)
      .join('');
    mainSectionHtml = `<section><h2>Upcoming Events</h2><ul>${list}</ul></section>`;
  } else if (pathname.startsWith('/works')) {
    const list = snap.works
      .map((w) => `<li><a href="${escapeHtml(w.externalUrl || `/works/${w.categorySlug}`)}">${escapeHtml(w.title)}</a> — ${escapeHtml(w.subtitle)}</li>`)
      .join('');
    mainSectionHtml = `<section><h2>Discography</h2><ul>${list}</ul></section>`;
  } else if (pathname === '/news') {
    const list = snap.news
      .map((n) => `<li><strong>${escapeHtml(n.title)}</strong> (${escapeHtml(n.displayDate)}) — ${escapeHtml(n.description)}</li>`)
      .join('');
    mainSectionHtml = `<section><h2>Latest Articles</h2><ul>${list}</ul></section>`;
  } else {
    const newsList = snap.news
      .slice(0, 3)
      .map((n) => `<li><strong>${escapeHtml(n.title)}</strong> (${escapeHtml(n.displayDate)})</li>`)
      .join('');
    const schedList = snap.schedules
      .slice(0, 3)
      .map((s) => `<li>${escapeHtml(s.date)} · ${escapeHtml(s.title)}</li>`)
      .join('');
    const worksList = snap.works
      .slice(0, 4)
      .map((w) => `<li><a href="${escapeHtml(w.externalUrl || '/works')}">${escapeHtml(w.title)}</a></li>`)
      .join('');
    const membersSummary = snap.members.map((m) => escapeHtml(m.stageName)).join(', ');

    mainSectionHtml = [
      `<section><h2>DICE (SONRAY MUSIC)</h2><p>DICE is a 10-member T-Pop boy group under SONRAY MUSIC (debuted March 19, 2024): ${membersSummary}.</p></section>`,
      `<section><h2>#DICESCHEDULE Highlights</h2><ul>${schedList}</ul></section>`,
      `<section><h2>Latest News</h2><ul>${newsList}</ul></section>`,
      `<section><h2>Selected Music &amp; Albums</h2><ul>${worksList}</ul></section>`,
    ].join('');
  }

  return `<div style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:sans-serif;line-height:1.6">
<header><nav aria-label="Primary">${navHtml}</nav></header>
<main>
<h1>${escapeHtml(meta.h1)}</h1>
<p>${escapeHtml(meta.lead)}</p>
${mainSectionHtml}
</main>
<footer>
<p>Contact: <a href="mailto:${escapeHtml(snap.contactEmail)}">${escapeHtml(snap.contactEmail)}</a></p>
<p><a href="/about">About</a> · <a href="/contact">Contact</a> · <a href="/help">Help</a> · <a href="/terms">Terms of Service</a> · <a href="/privacy">Privacy Policy</a></p>
<p>Copyright &copy; 2026 prizefordice.com. Canonical: <a href="${escapeHtml(origin)}/">${escapeHtml(origin)}/</a></p>
</footer>
</div>`;
}

export interface PublicRuntimeClientConfig {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}

function buildCompactBootstrapCms(cmsState?: Record<string, unknown>): Record<string, unknown> | null {
  if (!cmsState || typeof cmsState !== 'object') return null;
  const keys = [
    '_updatedAt',
    '_meta',
    'siteSettings',
    'menus',
    'spotlights',
    'homepageSections',
    'banners',
    'todayUpdates',
    'dicePicks',
    'news',
    'schedules',
    'artists',
    'artistFacts',
    'diceCategoryBlocks',
    'works',
    'workCategoryBlocks',
    'prizeGuide',
    'engagementMetrics',
  ];
  const out: Record<string, unknown> = {};
  let hasAny = false;
  for (const k of keys) {
    if (k in cmsState && cmsState[k] !== undefined) {
      out[k] = cmsState[k];
      hasAny = true;
    }
  }
  return hasAny ? out : null;
}

function resolveHeroPreloadHref(cmsState?: Record<string, unknown>): string | null {
  const banners = Array.isArray(cmsState?.banners)
    ? (cmsState.banners as Array<{ image?: string; isActive?: boolean; order?: number }>)
    : [];
  const active = banners
    .filter((b) => b && b.isActive !== false && typeof b.image === 'string' && b.image.trim())
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  if (active.length === 0) return null;
  const raw = active[0].image!.trim();
  const clean = raw.split('?')[0].split('#')[0].toLowerCase();
  if (
    clean.endsWith('.mp4') ||
    clean.endsWith('.webm') ||
    clean.endsWith('.mov') ||
    clean.endsWith('.m4v')
  ) {
    return null;
  }
  if (
    clean.startsWith('/assets/aistudio/') ||
    clean.startsWith('/uploads/') ||
    clean.startsWith('/src/assets/images/')
  ) {
    if (
      clean.endsWith('.png') ||
      clean.endsWith('.jpg') ||
      clean.endsWith('.jpeg') ||
      clean.endsWith('.webp')
    ) {
      return `/api/media/opt?src=${encodeURIComponent(raw.split('#')[0])}&w=1280`;
    }
  }
  return raw;
}

export function injectSeoAndSsrIntoHtml(
  templateHtml: string,
  origin: string,
  pathname: string,
  cmsState?: Record<string, unknown>,
  isNotFound = false,
  runtimeClientConfig?: PublicRuntimeClientConfig | null
): string {
  const meta = getRouteMeta(pathname, isNotFound);
  const canonicalUrl = `${origin}${meta.canonicalPath}`;
  const websiteLogoPath = '/pwa-512x512.png';
  const ogImageUrl = `${origin}${websiteLogoPath}`;
  const jsonLd = safeJsonLdStringify(buildStructuredDataGraph(origin, pathname, cmsState, isNotFound));
  const ssrBody = renderCompactSsrBody(origin, pathname, cmsState, isNotFound);

  const runtimeConfigScript =
    runtimeClientConfig?.supabaseUrl && runtimeClientConfig?.supabaseAnonKey
      ? `<script>window.__PFD_RUNTIME_CONFIG__=${JSON.stringify({
          supabaseUrl: runtimeClientConfig.supabaseUrl,
          supabaseAnonKey: runtimeClientConfig.supabaseAnonKey,
        })
          .replace(/</g, '\\u003c')
          .replace(/>/g, '\\u003e')
          .replace(/&/g, '\\u0026')};</script>`
      : '';

  const isAdminPath = pathname === '/admin' || pathname.startsWith('/admin/');
  const compactBootstrap = !isAdminPath ? buildCompactBootstrapCms(cmsState) : null;
  const bootstrapCmsScript = compactBootstrap
    ? `<script>window.__PFD_BOOTSTRAP_CMS__=${JSON.stringify(compactBootstrap)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026')};</script>`
    : '';
  const heroPreloadHref = pathname === '/' ? resolveHeroPreloadHref(cmsState) : null;

  const headTags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    isNotFound || meta.noIndex ? `<meta name="robots" content="noindex, nofollow" />` : '',
    `<link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png" />`,
    `<link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />`,
    `<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />`,
    `<link rel="shortcut icon" href="/favicon.ico" />`,
    `<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    heroPreloadHref
      ? `<link rel="preload" as="image" href="${escapeHtml(heroPreloadHref)}" fetchpriority="high" />`
      : '',
    `<meta name="application-name" content="PRIZE FOR DICE" />`,
    `<meta property="og:site_name" content="PRIZE FOR DICE" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:image" content="${escapeHtml(ogImageUrl)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(ogImageUrl)}" />`,
    `<link rel="alternate" type="text/plain" title="LLMs.txt" href="/llms.txt" />`,
    `<link rel="alternate" type="text/markdown" title="Markdown" href="${escapeHtml(meta.canonicalPath)}" />`,
    `<link rel="sitemap" type="application/xml" title="Sitemap" href="/sitemap.xml" />`,
    runtimeConfigScript,
    bootstrapCmsScript,
    `<script type="application/ld+json">${jsonLd}</script>`,
  ]
    .filter(Boolean)
    .join('\n    ');

  let html = templateHtml;
  // Strip existing default title/description/icons/og/twitter/canonical/json-ld so we replace cleanly without duplicates
  html = html.replace(/<title>[\s\S]*?<\/title>/i, '');
  html = html.replace(/<meta\s+name="(?:description|application-name|robots)"[^>]*>/gi, '');
  html = html.replace(/<meta\s+property="og:(?:site_name|title|description|url|image|type)"[^>]*>/gi, '');
  html = html.replace(/<meta\s+name="twitter:(?:card|title|description|image)"[^>]*>/gi, '');
  html = html.replace(/<link\s+rel="(?:icon|shortcut icon|apple-touch-icon|canonical|sitemap)"[^>]*>/gi, '');
  html = html.replace(/<link\s+rel="alternate"\s+type="text\/(?:plain|markdown)"[^>]*>/gi, '');
  html = html.replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/gi, '');
  html = html.replace('</head>', `    ${headTags}\n  </head>`);
  html = html.replace('<div id="root"></div>', `<div id="root">${ssrBody}</div>`);
  return html;
}

export function handleMcpJsonRpc(
  origin: string,
  body: Record<string, unknown>,
  cmsState?: Record<string, unknown>
): Record<string, unknown> {
  const id = body.id ?? null;
  const method = typeof body.method === 'string' ? body.method : '';
  const snap = extractCmsSnapshot(cmsState);
  const card = buildMcpServerCard(origin);

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: card.protocolVersion,
        serverInfo: { name: card.name, version: card.version },
        capabilities: card.capabilities,
      },
    };
  }

  if (method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        tools: card.tools.map((t) => ({
          ...t,
          inputSchema: { type: 'object', properties: {} },
        })),
      },
    };
  }

  if (method === 'tools/call') {
    const params = body.params && typeof body.params === 'object' ? (body.params as Record<string, unknown>) : {};
    const toolName = typeof params.name === 'string' ? params.name : '';
    let payload: unknown = null;
    if (toolName === 'get_dice_overview') {
      payload = { websiteName: snap.websiteName, description: snap.description, members: snap.members, socialUrls: snap.socialUrls };
    } else if (toolName === 'get_schedules') {
      payload = { schedules: snap.schedules };
    } else if (toolName === 'get_works') {
      payload = { works: snap.works };
    } else if (toolName === 'get_news') {
      payload = { news: snap.news };
    } else {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` },
      };
    }
    return {
      jsonrpc: '2.0',
      id,
      result: {
        content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
      },
    };
  }

  if (method === 'resources/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        resources: [
          { uri: `${origin}/llms.txt`, name: 'LLMs.txt', mimeType: 'text/plain' },
          { uri: `${origin}/sitemap.xml`, name: 'Sitemap XML', mimeType: 'application/xml' },
        ],
      },
    };
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}
