import crypto from 'crypto';
import type { Express, Request, RequestHandler, Response } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  GalaxyColorTone,
  GalaxyMessageStar,
  GalaxyMessagesResponse,
  GalaxyReportItem,
  GalaxyStreamEvent,
} from './src/types/galaxy';

interface StoredGalaxyMessage extends GalaxyMessageStar {
  memberId?: string | null;
}

interface StoredGalaxyReport {
  id: string;
  messageId: string;
  reason: string;
  reporterHash?: string | null;
  status: 'open' | 'resolved' | 'dismissed';
  resolvedBy?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
}

interface GalaxyStoreData {
  seededSamples?: boolean;
  messages: StoredGalaxyMessage[];
  reports: StoredGalaxyReport[];
}

export interface RegisterGalaxyDeps {
  app: Express;
  galaxyFile: string;
  readCloudBackedJson: <T>(
    filePath: string,
    fallback: T,
    options?: { bypassCache?: boolean }
  ) => Promise<T>;
  writeJsonAtomic: (filePath: string, data: unknown) => Promise<boolean | void>;
  getSupabaseAdminClient: () => SupabaseClient | null;
  resolveOptionalMember: (req: Request) => Promise<{ id: string; displayName: string } | null>;
  requireAdminRole: RequestHandler;
  getAdminFromReq: (req: Request) => { id: string; email: string; role: string } | undefined;
  checkRateLimit: (key: string, maxRequests?: number, windowMs?: number) => boolean;
  detectSpamKeyword: (text: string) => string | null;
  sanitizeText: (raw: unknown, maxLen: number) => string;
}

const VALID_TONES: GalaxyColorTone[] = ['lavender', 'violet', 'starlight', 'amethyst'];

const BASE_RING_RADIUS = 215;
const RING_RADIUS_STEP = 78;

function getRingCapacity(ringIdx: number): number {
  return Math.max(3, Math.floor(3 + ringIdx * 1.6));
}

function getRingRadius(ringIdx: number): number {
  return BASE_RING_RADIUS + ringIdx * RING_RADIUS_STEP;
}

function getRingOrbitSpeed(ringIdx: number): number {
  const r = getRingRadius(ringIdx);
  // Uniform counter-clockwise angular velocity per ring
  return Number((0.000056 * Math.pow(BASE_RING_RADIUS / r, 0.45)).toFixed(6));
}

function pickSpreadSlotOrder(capacity: number): number[] {
  const order: number[] = [];
  const used = new Set<number>();
  if (capacity <= 0) return [0];
  order.push(0);
  used.add(0);

  while (order.length < capacity) {
    let bestSlot = 0;
    let bestDist = -1;
    for (let s = 0; s < capacity; s++) {
      if (used.has(s)) continue;
      let minDist = capacity;
      for (const u of used) {
        const raw = Math.abs(s - u);
        const circ = Math.min(raw, capacity - raw);
        if (circ < minDist) minDist = circ;
      }
      if (minDist > bestDist) {
        bestDist = minDist;
        bestSlot = s;
      }
    }
    order.push(bestSlot);
    used.add(bestSlot);
  }
  return order;
}

const SIZE_VARIETY_CURVE = [0.88, 0.98, 1.08, 0.92, 1.04, 0.95, 1.1, 0.9, 1.01];

function generateOrbitalPlacement(index: number) {
  const minInitialRings = 6;
  const counts: number[] = Array(minInitialRings).fill(0);
  let assignedRing = 0;
  let assignedSlot = 0;

  for (let i = 0; i <= index; i++) {
    // Expand outer ring whenever existing rings pass ~65% capacity
    const totalCap = counts.reduce((acc, _c, rIdx) => acc + getRingCapacity(rIdx), 0);
    const totalUsed = i;
    if (totalUsed >= Math.floor(totalCap * 0.65)) {
      counts.push(0);
    }

    // Round-robin across available rings preferring least-filled relative ratio
    let chosenRing = 0;
    let lowestFillRatio = Infinity;
    for (let r = 0; r < counts.length; r++) {
      const cap = getRingCapacity(r);
      if (counts[r] >= cap) continue;
      const ratio = counts[r] / cap;
      if (ratio < lowestFillRatio - 1e-6) {
        lowestFillRatio = ratio;
        chosenRing = r;
      }
    }

    // If every ring happened to be full, open one more outer ring
    if (lowestFillRatio === Infinity) {
      counts.push(0);
      chosenRing = counts.length - 1;
    }

    const slotOrder = pickSpreadSlotOrder(getRingCapacity(chosenRing));
    const slotWithinRing = slotOrder[counts[chosenRing]] ?? 0;
    counts[chosenRing] += 1;
    assignedRing = chosenRing;
    assignedSlot = slotWithinRing;
  }

  const cap = getRingCapacity(assignedRing);
  const phaseOffset = (assignedRing * 2.399963) % (Math.PI * 2);
  const orbitRadius = getRingRadius(assignedRing);
  const orbitAngle = Number(
    ((phaseOffset + (assignedSlot / cap) * Math.PI * 2) % (Math.PI * 2)).toFixed(4)
  );
  const orbitSpeed = getRingOrbitSpeed(assignedRing);
  const diceFace = (((index % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6);
  const starSize = SIZE_VARIETY_CURVE[index % SIZE_VARIETY_CURVE.length];
  const colorTone = VALID_TONES[index % VALID_TONES.length];

  return {
    diceFace,
    orbitRadius,
    orbitAngle,
    orbitSpeed,
    starSize,
    colorTone,
  };
}

const STARTER_SAMPLE_STARS: StoredGalaxyMessage[] = [
  {
    id: 'gal-sample-1',
    senderName: 'พี่ไพรซ์คนหนึ่งที่เฝ้าดูอยู่เสมอ',
    message:
      'ถึงน้องไดซ์...\n\nขอบคุณที่ทำให้ทุกวันของพี่มีเรื่องให้ยิ้มได้เสมอ\nดีใจมาก ๆ ที่ได้รู้จักพวกหนูนะ',
    diceFace: 6,
    orbitRadius: getRingRadius(0),
    orbitAngle: 0,
    orbitSpeed: getRingOrbitSpeed(0),
    starSize: 1.06,
    colorTone: 'starlight',
    memberId: null,
    isSample: true,
    isHidden: false,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'gal-sample-2',
    senderName: 'PRIZE ตั้งแต่ 789',
    message:
      'ในวันที่เหนื่อยล้า แค่เปิดเพลงของ DICE ฟังก็เหมือนมีเพื่อนเดินข้าง ๆ อยู่ตลอดเลย\nโตไปด้วยกันอย่างมีความสุขนะทั้ง 10 คน',
    diceFace: 5,
    orbitRadius: getRingRadius(1),
    orbitAngle: 2.4,
    orbitSpeed: getRingOrbitSpeed(1),
    starSize: 0.9,
    colorTone: 'lavender',
    memberId: null,
    isSample: true,
    isHidden: false,
    createdAt: '2026-12-02T14:20:00.000Z',
  },
  {
    id: 'gal-sample-3',
    senderName: 'ดาวลูกเต๋าหมายเลขสิบ',
    message:
      'ถึงมิน อเล็กซ์ เจย์ อาโป จีซัง โอโบ ชีส แมดด็อค อ๊อตโต้ และเฟรม\nดูแลสุขภาพกันดี ๆ นะคะ พวกหนูเก่งมาก ๆ แล้วจริง ๆ',
    diceFace: 4,
    orbitRadius: getRingRadius(2),
    orbitAngle: 4.8,
    orbitSpeed: getRingOrbitSpeed(2),
    starSize: 1.02,
    colorTone: 'violet',
    memberId: null,
    isSample: true,
    isHidden: false,
    createdAt: '2026-12-03T18:45:00.000Z',
  },
  {
    id: 'gal-sample-4',
    senderName: 'คนที่ตกหลุมรัก Mona Lisa',
    message:
      'ไม่รู้ว่าโลกหมุนพาให้เรามาเจอกันได้ยังไง แต่ดีใจที่สุดเลยที่ได้มาเป็น PRIZE ของ DICE ในชีวิตนี้',
    diceFace: 3,
    orbitRadius: getRingRadius(3),
    orbitAngle: 0.92,
    orbitSpeed: getRingOrbitSpeed(3),
    starSize: 0.92,
    colorTone: 'amethyst',
    memberId: null,
    isSample: true,
    isHidden: false,
    createdAt: '2026-12-04T21:10:00.000Z',
  },
  {
    id: 'gal-sample-5',
    senderName: 'แสงไฟเล็ก ๆ หน้าเวที',
    message:
      'ขอให้ทุกก้าวของลูกเต๋ากลิ้งไปเจอกับความฝันที่สวยงามเสมอนะคะ พวกเราจะคอยส่งเสียงเชียร์อยู่ตรงนี้ไม่ไปไหน',
    diceFace: 2,
    orbitRadius: getRingRadius(4),
    orbitAngle: 3.32,
    orbitSpeed: getRingOrbitSpeed(4),
    starSize: 1.08,
    colorTone: 'lavender',
    memberId: null,
    isSample: true,
    isHidden: false,
    createdAt: '2026-12-05T19:30:00.000Z',
  },
  {
    id: 'gal-sample-6',
    senderName: 'PRIZE ยามเที่ยงคืน',
    message:
      'คิดถึงรอยยิ้มและเสียงหัวเราะของน้องไดซ์ทั้ง 10 คนจังเลย ขอให้คืนนี้เป็นคืนที่อบอุ่นและหลับฝันดีนะทุกคน',
    diceFace: 1,
    orbitRadius: getRingRadius(5),
    orbitAngle: 5.71,
    orbitSpeed: getRingOrbitSpeed(5),
    starSize: 0.96,
    colorTone: 'starlight',
    memberId: null,
    isSample: true,
    isHidden: false,
    createdAt: '2026-12-06T23:15:00.000Z',
  },
];

function createInitialStore(): GalaxyStoreData {
  return {
    seededSamples: true,
    messages: STARTER_SAMPLE_STARS.map((s) => ({ ...s })),
    reports: [],
  };
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
}

function getClientIp(req: Request): string {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.ip || 'unknown';
}

function hashIp(ip: string): string {
  return crypto.createHash('sha256').update(`galaxy:${ip}`).digest('hex').slice(0, 16);
}

function toPublicStar(row: StoredGalaxyMessage): GalaxyMessageStar {
  return {
    id: row.id,
    senderName: row.senderName,
    message: row.message,
    diceFace: row.diceFace,
    orbitRadius: Number(row.orbitRadius) || BASE_RING_RADIUS,
    orbitAngle: Number(row.orbitAngle) || 0,
    orbitSpeed: Math.abs(Number(row.orbitSpeed) || 0.00005),
    starSize: Number(row.starSize) || 1,
    colorTone: VALID_TONES.includes(row.colorTone) ? row.colorTone : 'lavender',
    isSample: Boolean(row.isSample),
    isHidden: Boolean(row.isHidden),
    createdAt: row.createdAt,
  };
}

export function registerGalaxyRoutes(deps: RegisterGalaxyDeps): void {
  const {
    app,
    galaxyFile,
    readCloudBackedJson,
    writeJsonAtomic,
    getSupabaseAdminClient,
    resolveOptionalMember,
    requireAdminRole,
    getAdminFromReq,
    checkRateLimit,
    detectSpamKeyword,
    sanitizeText,
  } = deps;

  const MAX_GALAXY_SSE_CLIENTS = 1000;
  const sseClients = new Set<Response>();

  const broadcastEvent = (evt: Omit<GalaxyStreamEvent, 'at'>) => {
    if (sseClients.size === 0) return;
    const payload: GalaxyStreamEvent = { ...evt, at: Date.now() };
    const chunk = `event: galaxy-update\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of sseClients) {
      if (client.writableEnded || client.destroyed) {
        sseClients.delete(client);
        continue;
      }
      try {
        client.write(chunk);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  let sbReadyCache = { checkedAt: 0, ready: false };
  const checkSupabaseReady = async (forceRefresh = false): Promise<SupabaseClient | null> => {
    const sb = getSupabaseAdminClient();
    if (!sb) return null;
    const now = Date.now();
    if (!forceRefresh && now - sbReadyCache.checkedAt < 15_000) {
      return sbReadyCache.ready ? sb : null;
    }
    try {
      const { error } = await sb
        .from('galaxy_messages')
        .select('id', { count: 'exact', head: true });
      const ok = !error;
      sbReadyCache = { checkedAt: now, ready: ok };
      return ok ? sb : null;
    } catch {
      sbReadyCache = { checkedAt: now, ready: false };
      return null;
    }
  };

  let jsonQueue: Promise<unknown> = Promise.resolve();
  const enqueueJsonMutation = async <T>(fn: () => Promise<T>): Promise<T> => {
    const run = jsonQueue.then(fn, fn);
    jsonQueue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  };

  const readFallbackStore = async (bypassCache = false): Promise<GalaxyStoreData> => {
    const raw = await readCloudBackedJson<Partial<GalaxyStoreData> | null>(
      galaxyFile,
      null as unknown as Partial<GalaxyStoreData>,
      bypassCache ? { bypassCache: true } : undefined
    );

    if (!raw || !Array.isArray(raw.messages)) {
      // Never overwrite disk/cloud state during read paths; return read-only fallback in memory
      return createInitialStore();
    }

    const reports = Array.isArray(raw.reports) ? raw.reports : [];
    return {
      seededSamples: raw.seededSamples ?? true,
      messages: raw.messages,
      reports,
    };
  };

  const mapSupabaseMessageRows = (rows: Record<string, unknown>[]): StoredGalaxyMessage[] =>
    rows.map((r) => ({
      id: String(r.id),
      senderName: String(r.sender_name || 'PRIZE'),
      message: String(r.message || ''),
      diceFace: Math.min(6, Math.max(1, Number(r.dice_face) || 6)) as 1 | 2 | 3 | 4 | 5 | 6,
      orbitRadius: Number(r.orbit_radius) || 260,
      orbitAngle: Number(r.orbit_angle) || 0,
      orbitSpeed: Number(r.orbit_speed) || 0.00015,
      starSize: Number(r.star_size) || 1,
      colorTone: VALID_TONES.includes(r.color_tone as GalaxyColorTone)
        ? (r.color_tone as GalaxyColorTone)
        : 'lavender',
      memberId: r.member_id ? String(r.member_id) : null,
      isSample: Boolean(r.is_sample),
      isHidden: Boolean(r.is_hidden),
      createdAt: String(r.created_at || new Date().toISOString()),
    }));

  const fetchAllSupabaseMessages = async (sb: SupabaseClient): Promise<StoredGalaxyMessage[]> => {
    const PAGE_SIZE = 1000;
    const allRows: Record<string, unknown>[] = [];
    for (let from = 0; from < 20_000; from += PAGE_SIZE) {
      const { data, error } = await sb
        .from('galaxy_messages')
        .select('*')
        .order('created_at', { ascending: false })
        .range(from, from + PAGE_SIZE - 1);
      if (error) throw error;
      if (!data || data.length === 0) break;
      allRows.push(...(data as Record<string, unknown>[]));
      if (data.length < PAGE_SIZE) break;
    }
    return mapSupabaseMessageRows(allRows);
  };

  const GALAXY_MESSAGES_CACHE_TTL_MS = 20_000;
  let messagesCache: {
    messages: StoredGalaxyMessage[];
    storageMode: 'supabase-postgres' | 'cloud-storage-fallback';
    builtAt: number;
  } | null = null;
  let lastKnownGoodSupabaseMessages: StoredGalaxyMessage[] | null = null;
  let lastKnownGoodFallbackMessages: StoredGalaxyMessage[] | null = null;
  let inFlightPublicMessages: Promise<{
    messages: StoredGalaxyMessage[];
    storageMode: 'supabase-postgres' | 'cloud-storage-fallback';
  }> | null = null;

  const invalidateGalaxyCache = () => {
    messagesCache = null;
  };

  const loadPublicMessages = async (
    bypassCache = false
  ): Promise<{
    messages: StoredGalaxyMessage[];
    storageMode: 'supabase-postgres' | 'cloud-storage-fallback';
  }> => {
    const now = Date.now();
    if (!bypassCache && messagesCache && now - messagesCache.builtAt < GALAXY_MESSAGES_CACHE_TTL_MS) {
      return {
        messages: messagesCache.messages,
        storageMode: messagesCache.storageMode,
      };
    }
    if (!bypassCache && inFlightPublicMessages) {
      return inFlightPublicMessages;
    }

    const loader = async (): Promise<{
      messages: StoredGalaxyMessage[];
      storageMode: 'supabase-postgres' | 'cloud-storage-fallback';
    }> => {
      const sbClient = getSupabaseAdminClient();
      const skipPostgresProbe =
        sbReadyCache.checkedAt > 0 &&
        !sbReadyCache.ready &&
        Date.now() - sbReadyCache.checkedAt < 300_000;

      if (sbClient && !skipPostgresProbe) {
        let lastErr: unknown = null;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const messages = await fetchAllSupabaseMessages(sbClient);
            sbReadyCache = { checkedAt: Date.now(), ready: true };
            lastKnownGoodSupabaseMessages = messages;
            messagesCache = {
              messages,
              storageMode: 'supabase-postgres',
              builtAt: Date.now(),
            };
            return { messages, storageMode: 'supabase-postgres' };
          } catch (err) {
            lastErr = err;
            const code =
              err && typeof err === 'object' && 'code' in err
                ? String((err as { code?: unknown }).code || '')
                : '';
            const msg =
              err && typeof err === 'object' && 'message' in err
                ? String((err as { message?: unknown }).message || '')
                : String(err || '');
            // If Postgres table is not provisioned, use Supabase Storage cloud-backed JSON immediately
            if (
              code === 'PGRST205' ||
              code === '42P01' ||
              msg.includes('Could not find the table') ||
              msg.includes('does not exist')
            ) {
              sbReadyCache = { checkedAt: Date.now(), ready: false };
              break;
            }
            if (attempt === 0) {
              await new Promise((resolve) => setTimeout(resolve, 220));
            }
          }
        }
        if (lastErr && sbReadyCache.ready) {
          console.error('[Galaxy] Supabase read warning:', lastErr);
        }
        // If Postgres table was previously confirmed working and only failed transiently, NEVER drop to 6-star fallback
        if (lastKnownGoodSupabaseMessages) {
          return {
            messages: lastKnownGoodSupabaseMessages,
            storageMode: 'supabase-postgres',
          };
        }
        if (sbReadyCache.ready) {
          throw new Error('GALAXY_SUPABASE_TEMPORARILY_UNAVAILABLE');
        }
        // If table isn't provisioned yet, read Supabase Storage cloud-backed JSON (readFallbackStore)
      }

      const fallback = await readFallbackStore(bypassCache);
      const safeMessages =
        fallback.messages.length > 0
          ? fallback.messages
          : lastKnownGoodFallbackMessages ?? fallback.messages;
      if (fallback.messages.length > 0) {
        lastKnownGoodFallbackMessages = fallback.messages;
      }
      messagesCache = {
        messages: safeMessages,
        storageMode: 'cloud-storage-fallback',
        builtAt: Date.now(),
      };
      return {
        messages: safeMessages,
        storageMode: 'cloud-storage-fallback',
      };
    };

    if (!bypassCache) {
      inFlightPublicMessages = loader().finally(() => {
        inFlightPublicMessages = null;
      });
      return inFlightPublicMessages;
    }
    return loader();
  };

  const loadStore = async (
    forceProbe = false,
    bypassFallbackCache = false
  ): Promise<{
    store: GalaxyStoreData;
    storageMode: 'supabase-postgres' | 'cloud-storage-fallback';
    sb: SupabaseClient | null;
  }> => {
    const sb = await checkSupabaseReady(forceProbe);
    if (!sb) {
      if (getSupabaseAdminClient() && lastKnownGoodSupabaseMessages) {
        return {
          store: {
            seededSamples: true,
            messages: lastKnownGoodSupabaseMessages,
            reports: [],
          },
          storageMode: 'supabase-postgres',
          sb: null,
        };
      }
      return {
        store: await readFallbackStore(bypassFallbackCache),
        storageMode: 'cloud-storage-fallback',
        sb: null,
      };
    }

    try {
      const [messages, repRes] = await Promise.all([
        fetchAllSupabaseMessages(sb),
        sb.from('galaxy_reports').select('*').order('created_at', { ascending: false }),
      ]);
      if (repRes.error) {
        throw repRes.error;
      }

      lastKnownGoodSupabaseMessages = messages;
      messagesCache = {
        messages,
        storageMode: 'supabase-postgres',
        builtAt: Date.now(),
      };

      const reports: StoredGalaxyReport[] = (repRes.data || []).map(
        (r: Record<string, unknown>) => ({
          id: String(r.id),
          messageId: String(r.message_id),
          reason: String(r.reason || ''),
          reporterHash: r.reporter_hash ? String(r.reporter_hash) : null,
          status:
            r.status === 'resolved' || r.status === 'dismissed' ? r.status : 'open',
          resolvedBy: r.resolved_by ? String(r.resolved_by) : null,
          createdAt: String(r.created_at || new Date().toISOString()),
          resolvedAt: r.resolved_at ? String(r.resolved_at) : null,
        })
      );

      return {
        store: {
          seededSamples: true,
          messages,
          reports,
        },
        storageMode: 'supabase-postgres',
        sb,
      };
    } catch {
      if (lastKnownGoodSupabaseMessages) {
        return {
          store: {
            seededSamples: true,
            messages: lastKnownGoodSupabaseMessages,
            reports: [],
          },
          storageMode: 'supabase-postgres',
          sb: null,
        };
      }
      return {
        store: await readFallbackStore(bypassFallbackCache),
        storageMode: 'cloud-storage-fallback',
        sb: null,
      };
    }
  };

  // Real-time SSE stream
  app.get('/api/galaxy/stream', (req: Request, res: Response) => {
    if (sseClients.size >= MAX_GALAXY_SSE_CLIENTS) {
      res.status(503).json({ error: 'STREAM_CAPACITY_REACHED' });
      return;
    }
    req.socket?.setTimeout(0);
    req.socket?.setNoDelay(true);
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
    }
    res.flushHeaders?.();
    sseClients.add(res);
    try {
      res.write(
        `event: galaxy-update\ndata: ${JSON.stringify({ type: 'connected', at: Date.now() })}\n\n`
      );
    } catch {
      sseClients.delete(res);
      return;
    }

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      clearInterval(heartbeat);
      sseClients.delete(res);
    };
    const heartbeat = setInterval(() => {
      try {
        if (res.writableEnded || res.destroyed) {
          cleanup();
          return;
        }
        res.write(': ping\n\n');
      } catch {
        cleanup();
      }
    }, 25_000);

    req.on('close', cleanup);
    req.on('aborted', cleanup);
    res.on('close', cleanup);
    res.on('error', cleanup);
  });

  // Public GET paginated message stars (RAM-cached + last-known-good resilient)
  app.get('/api/galaxy/messages', async (req: Request, res: Response) => {
    try {
      const limit = Math.min(500, Math.max(12, Number(req.query.limit) || 120));
      const offset = Math.max(0, Number(req.query.offset) || 0);
      const bypassCache = req.query.fresh === '1';
      const { messages, storageMode } = await loadPublicMessages(bypassCache);
      const visible = messages
        .filter((m) => !m.isHidden)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const slice = visible.slice(offset, offset + limit).map(toPublicStar);
      const payload: GalaxyMessagesResponse = {
        stars: slice,
        totalCount: visible.length,
        hasMore: offset + limit < visible.length,
        storageMode,
      };
      res.setHeader('Cache-Control', 'no-store');
      res.json(payload);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      res.status(msg === 'GALAXY_SUPABASE_TEMPORARILY_UNAVAILABLE' ? 503 : 500).json({
        error: msg || 'FAILED_TO_LOAD_GALAXY_MESSAGES',
      });
    }
  });

  // Public POST leave a warm message on a Dice Star
  app.post('/api/galaxy/messages', async (req: Request, res: Response) => {
    try {
      const ip = getClientIp(req);
      if (!checkRateLimit(`galaxy-post:${ip}`, 10, 10 * 60 * 1000)) {
        res.status(429).json({ error: 'RATE_LIMITED' });
        return;
      }

      const senderName = sanitizeText(req.body?.senderName, 45);
      const message = sanitizeText(req.body?.message, 900);
      if (senderName.length < 1 || message.length < 3) {
        res.status(400).json({ error: 'INVALID_GALAXY_MESSAGE' });
        return;
      }
      if (detectSpamKeyword(`${senderName} ${message}`)) {
        res.status(400).json({ error: 'SPAM_OR_RESTRICTED_CONTENT' });
        return;
      }

      const member = await resolveOptionalMember(req).catch(() => null);
      const { store, sb } = await loadStore(false, true);

      // Prevent accidental duplicate clicks within 2 minutes
      const twoMinAgo = Date.now() - 2 * 60 * 1000;
      const isDuplicate = store.messages.some(
        (m) =>
          m.senderName.trim().toLowerCase() === senderName.toLowerCase() &&
          m.message.trim() === message &&
          new Date(m.createdAt).getTime() >= twoMinAgo
      );
      if (isDuplicate) {
        res.status(409).json({ error: 'DUPLICATE_MESSAGE' });
        return;
      }

      const placement = generateOrbitalPlacement(store.messages.length + 1);
      const nowIso = new Date().toISOString();
      const newStar: StoredGalaxyMessage = {
        id: makeId('gal'),
        senderName,
        message,
        diceFace: placement.diceFace,
        orbitRadius: placement.orbitRadius,
        orbitAngle: placement.orbitAngle,
        orbitSpeed: placement.orbitSpeed,
        starSize: placement.starSize,
        colorTone: placement.colorTone,
        memberId: member?.id || null,
        isSample: false,
        isHidden: false,
        createdAt: nowIso,
      };

      if (sb) {
        const { error } = await sb.from('galaxy_messages').insert({
          id: newStar.id,
          sender_name: newStar.senderName,
          message: newStar.message,
          dice_face: newStar.diceFace,
          orbit_radius: newStar.orbitRadius,
          orbit_angle: newStar.orbitAngle,
          orbit_speed: newStar.orbitSpeed,
          star_size: newStar.starSize,
          color_tone: newStar.colorTone,
          member_id: newStar.memberId,
          is_sample: false,
          is_hidden: false,
          created_at: nowIso,
        });
        if (error) {
          res.status(500).json({ error: 'FAILED_TO_SAVE_GALAXY_MESSAGE' });
          return;
        }
      } else {
        await enqueueJsonMutation(async () => {
          const current = await readFallbackStore(true);
          current.seededSamples = true;
          current.messages.unshift(newStar);
          await writeJsonAtomic(galaxyFile, current);
        });
      }

      invalidateGalaxyCache();
      if (lastKnownGoodSupabaseMessages) {
        lastKnownGoodSupabaseMessages = [
          newStar,
          ...lastKnownGoodSupabaseMessages.filter((s) => s.id !== newStar.id),
        ];
      }
      if (!sb && lastKnownGoodFallbackMessages) {
        lastKnownGoodFallbackMessages = [
          newStar,
          ...lastKnownGoodFallbackMessages.filter((s) => s.id !== newStar.id),
        ];
      }
      const publicStar = toPublicStar(newStar);
      broadcastEvent({ type: 'star_created', starId: newStar.id, star: publicStar });
      res.status(201).json({ star: publicStar });
    } catch {
      res.status(500).json({ error: 'FAILED_TO_SAVE_GALAXY_MESSAGE' });
    }
  });

  // Public POST report inappropriate star message
  app.post('/api/galaxy/reports', async (req: Request, res: Response) => {
    try {
      const ip = getClientIp(req);
      if (!checkRateLimit(`galaxy-report:${ip}`, 8, 15 * 60 * 1000)) {
        res.status(429).json({ error: 'RATE_LIMITED' });
        return;
      }
      const messageId = sanitizeText(req.body?.messageId, 120);
      const reason = sanitizeText(req.body?.reason, 260);
      if (!messageId || reason.length < 4) {
        res.status(400).json({ error: 'INVALID_REPORT' });
        return;
      }
      const { store, sb } = await loadStore(false, true);
      if (!store.messages.some((m) => m.id === messageId)) {
        res.status(404).json({ error: 'STAR_NOT_FOUND' });
        return;
      }
      const reporterHash = hashIp(ip);
      const dup = store.reports.some(
        (r) =>
          r.messageId === messageId && r.reporterHash === reporterHash && r.status === 'open'
      );
      if (dup) {
        res.status(409).json({ error: 'ALREADY_REPORTED' });
        return;
      }

      const newReport: StoredGalaxyReport = {
        id: makeId('grpt'),
        messageId,
        reason,
        reporterHash,
        status: 'open',
        createdAt: new Date().toISOString(),
      };

      if (sb) {
        await sb.from('galaxy_reports').insert({
          id: newReport.id,
          message_id: newReport.messageId,
          reason: newReport.reason,
          reporter_hash: newReport.reporterHash,
          status: 'open',
          created_at: newReport.createdAt,
        });
      } else {
        await enqueueJsonMutation(async () => {
          const current = await readFallbackStore(true);
          current.seededSamples = true;
          current.reports.unshift(newReport);
          await writeJsonAtomic(galaxyFile, current);
        });
      }

      res.status(201).json({ ok: true });
    } catch {
      res.status(500).json({ error: 'FAILED_TO_REPORT' });
    }
  });

  // Admin moderation routes
  app.get('/api/admin/galaxy/overview', requireAdminRole, async (_req: Request, res: Response) => {
    try {
      const { store, storageMode } = await loadStore(true, true);
      const messages = [...store.messages].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      const reports: GalaxyReportItem[] = [...store.reports]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((r) => {
          const target = store.messages.find((m) => m.id === r.messageId);
          return {
            id: r.id,
            messageId: r.messageId,
            reason: r.reason,
            status: r.status,
            resolvedBy: r.resolvedBy || null,
            createdAt: r.createdAt,
            resolvedAt: r.resolvedAt || null,
            targetPreview: target
              ? `${target.senderName}: ${target.message.slice(0, 90)}`
              : '(ลบแล้ว)',
          };
        });

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        storageMode,
        supabaseTablesReady: storageMode === 'supabase-postgres',
        stats: {
          totalStars: messages.length,
          visibleStars: messages.filter((m) => !m.isHidden).length,
          hiddenStars: messages.filter((m) => m.isHidden).length,
          sampleStars: messages.filter((m) => m.isSample).length,
          openReports: reports.filter((r) => r.status === 'open').length,
        },
        messages,
        reports,
      });
    } catch {
      res.status(500).json({ error: 'FAILED_TO_LOAD_ADMIN_GALAXY' });
    }
  });

  const handleModerateOne = async (
    messageId: string,
    action: 'hide' | 'restore' | 'delete'
  ) => {
    const { store, sb } = await loadStore(false, true);
    if (!store.messages.some((m) => m.id === messageId)) {
      return { notFound: true };
    }

    if (sb) {
      if (action === 'delete') {
        const { error } = await sb.from('galaxy_messages').delete().eq('id', messageId);
        if (error) throw error;
        if (lastKnownGoodSupabaseMessages) {
          lastKnownGoodSupabaseMessages = lastKnownGoodSupabaseMessages.filter(
            (m) => m.id !== messageId
          );
        }
        await enqueueJsonMutation(async () => {
          const current = await readFallbackStore(true);
          current.seededSamples = true;
          current.messages = current.messages.filter((m) => m.id !== messageId);
          lastKnownGoodFallbackMessages = current.messages;
          await writeJsonAtomic(galaxyFile, current);
        });
      } else {
        const { error } = await sb
          .from('galaxy_messages')
          .update({ is_hidden: action === 'hide' })
          .eq('id', messageId);
        if (error) throw error;
        if (lastKnownGoodSupabaseMessages) {
          lastKnownGoodSupabaseMessages = lastKnownGoodSupabaseMessages.map((m) =>
            m.id === messageId ? { ...m, isHidden: action === 'hide' } : m
          );
        }
      }
    } else {
      await enqueueJsonMutation(async () => {
        const current = await readFallbackStore(true);
        current.seededSamples = true;
        if (action === 'delete') {
          current.messages = current.messages.filter((m) => m.id !== messageId);
        } else {
          const target = current.messages.find((m) => m.id === messageId);
          if (target) target.isHidden = action === 'hide';
        }
        lastKnownGoodFallbackMessages = current.messages;
        await writeJsonAtomic(galaxyFile, current);
      });
    }

    invalidateGalaxyCache();
    broadcastEvent({ type: 'moderation_updated', starId: messageId });
    return { notFound: false };
  };

  app.post(
    '/api/admin/galaxy/messages/:messageId/moderate',
    requireAdminRole,
    async (req: Request, res: Response) => {
      try {
        const messageId = sanitizeText(req.params.messageId, 120);
        const action = String(req.body?.action || '');
        if (!['hide', 'restore', 'delete'].includes(action)) {
          res.status(400).json({ error: 'INVALID_ACTION' });
          return;
        }
        const result = await handleModerateOne(
          messageId,
          action as 'hide' | 'restore' | 'delete'
        );
        if (result.notFound) {
          res.status(404).json({ error: 'STAR_NOT_FOUND' });
          return;
        }
        res.json({ ok: true, id: messageId });
      } catch {
        res.status(500).json({ error: 'FAILED_TO_MODERATE_STAR' });
      }
    }
  );

  app.delete(
    '/api/admin/galaxy/messages/:messageId',
    requireAdminRole,
    async (req: Request, res: Response) => {
      try {
        const messageId = sanitizeText(req.params.messageId, 120);
        const result = await handleModerateOne(messageId, 'delete');
        if (result.notFound) {
          res.status(404).json({ error: 'STAR_NOT_FOUND' });
          return;
        }
        res.json({ ok: true, id: messageId });
      } catch {
        res.status(500).json({ error: 'FAILED_TO_DELETE_STAR' });
      }
    }
  );

  app.post(
    '/api/admin/galaxy/messages/bulk-delete',
    requireAdminRole,
    async (req: Request, res: Response) => {
      try {
        const mode = String(req.body?.mode || 'ids');
        const rawIds: string[] = Array.isArray(req.body?.ids)
          ? req.body.ids.map((id: unknown) => sanitizeText(id, 120)).filter(Boolean)
          : [];
        const { store, sb } = await loadStore(false, true);

        let targetIds: string[] = [];
        if (mode === 'samples') {
          targetIds = store.messages.filter((m) => m.isSample).map((m) => m.id);
        } else if (mode === 'hidden') {
          targetIds = store.messages.filter((m) => m.isHidden).map((m) => m.id);
        } else {
          targetIds = rawIds;
        }

        const idSet = new Set(targetIds);
        if (idSet.size === 0) {
          res.json({ ok: true, deletedCount: 0 });
          return;
        }

        if (sb) {
          const { error } = await sb.from('galaxy_messages').delete().in('id', targetIds);
          if (error) throw error;
          if (lastKnownGoodSupabaseMessages) {
            lastKnownGoodSupabaseMessages = lastKnownGoodSupabaseMessages.filter(
              (m) => !idSet.has(m.id)
            );
          }
        }

        await enqueueJsonMutation(async () => {
          const current = await readFallbackStore(true);
          current.seededSamples = true;
          current.messages = current.messages.filter((m) => !idSet.has(m.id));
          lastKnownGoodFallbackMessages = current.messages;
          await writeJsonAtomic(galaxyFile, current);
        });

        invalidateGalaxyCache();
        broadcastEvent({ type: 'moderation_updated' });
        res.json({ ok: true, deletedCount: idSet.size });
      } catch {
        res.status(500).json({ error: 'FAILED_TO_BULK_DELETE_STARS' });
      }
    }
  );

  app.post(
    '/api/admin/galaxy/reports/:reportId/resolve',
    requireAdminRole,
    async (req: Request, res: Response) => {
      try {
        const admin = getAdminFromReq(req);
        const reportId = sanitizeText(req.params.reportId, 120);
        const action = String(req.body?.action || '');
        if (!['hide_target', 'delete_target', 'dismiss'].includes(action)) {
          res.status(400).json({ error: 'INVALID_ACTION' });
          return;
        }
        const { store, sb } = await loadStore(false, true);
        const report = store.reports.find((r) => r.id === reportId);
        if (!report) {
          res.status(404).json({ error: 'REPORT_NOT_FOUND' });
          return;
        }
        const nowIso = new Date().toISOString();
        const nextStatus = action === 'dismiss' ? 'dismissed' : 'resolved';

        if (sb) {
          if (action === 'hide_target') {
            await sb
              .from('galaxy_messages')
              .update({ is_hidden: true })
              .eq('id', report.messageId);
            if (lastKnownGoodSupabaseMessages) {
              lastKnownGoodSupabaseMessages = lastKnownGoodSupabaseMessages.map((m) =>
                m.id === report.messageId ? { ...m, isHidden: true } : m
              );
            }
          } else if (action === 'delete_target') {
            await sb.from('galaxy_messages').delete().eq('id', report.messageId);
            if (lastKnownGoodSupabaseMessages) {
              lastKnownGoodSupabaseMessages = lastKnownGoodSupabaseMessages.filter(
                (m) => m.id !== report.messageId
              );
            }
            await enqueueJsonMutation(async () => {
              const current = await readFallbackStore(true);
              current.seededSamples = true;
              current.messages = current.messages.filter((m) => m.id !== report.messageId);
              lastKnownGoodFallbackMessages = current.messages;
              await writeJsonAtomic(galaxyFile, current);
            });
          }
          await sb
            .from('galaxy_reports')
            .update({
              status: nextStatus,
              resolved_by: admin?.email || 'admin',
              resolved_at: nowIso,
            })
            .eq('id', reportId);
        } else {
          await enqueueJsonMutation(async () => {
            const current = await readFallbackStore(true);
            current.seededSamples = true;
            if (action === 'hide_target') {
              const target = current.messages.find((m) => m.id === report.messageId);
              if (target) target.isHidden = true;
            } else if (action === 'delete_target') {
              current.messages = current.messages.filter((m) => m.id !== report.messageId);
            }
            const r = current.reports.find((item) => item.id === reportId);
            if (r) {
              r.status = nextStatus;
              r.resolvedBy = admin?.email || 'admin';
              r.resolvedAt = nowIso;
            }
            lastKnownGoodFallbackMessages = current.messages;
            await writeJsonAtomic(galaxyFile, current);
          });
        }

        invalidateGalaxyCache();
        broadcastEvent({ type: 'moderation_updated', starId: report.messageId });
        res.json({ ok: true });
      } catch {
        res.status(500).json({ error: 'FAILED_TO_RESOLVE_REPORT' });
      }
    }
  );
}
