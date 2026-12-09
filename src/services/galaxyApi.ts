import type {
  GalaxyAdminOverviewResponse,
  GalaxyMessageStar,
  GalaxyMessagesResponse,
  GalaxyStreamEvent,
} from '../types/galaxy';

function buildHeaders(token?: string | null, hasJson = false): Record<string, string> {
  const h: Record<string, string> = {};
  if (hasJson) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `HTTP_${res.status}`);
  }
  return data;
}

export async function fetchGalaxyMessages(params?: {
  limit?: number;
  offset?: number;
}): Promise<GalaxyMessagesResponse> {
  const qs = new URLSearchParams();
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.offset) qs.set('offset', String(params.offset));
  const q = qs.toString();
  const url = `/api/galaxy/messages${q ? `?${q}` : ''}`;

  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? window.setTimeout(() => controller.abort(), 9000) : null;
    try {
      const res = await fetch(url, {
        cache: 'no-store',
        signal: controller?.signal,
      });
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      return await parseJsonOrThrow<GalaxyMessagesResponse>(res);
    } catch (err) {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      lastError = err;
      if (attempt < 2) {
        await new Promise((resolve) => window.setTimeout(resolve, 350 * (attempt + 1)));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('FAILED_TO_LOAD_GALAXY_MESSAGES');
}

export async function submitGalaxyMessage(
  payload: { senderName: string; message: string },
  memberToken?: string | null
): Promise<{ star: GalaxyMessageStar }> {
  const res = await fetch('/api/galaxy/messages', {
    method: 'POST',
    credentials: 'include',
    headers: buildHeaders(memberToken, true),
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<{ star: GalaxyMessageStar }>(res);
}

export async function reportGalaxyMessage(payload: {
  messageId: string;
  reason: string;
}): Promise<{ ok: boolean }> {
  const res = await fetch('/api/galaxy/reports', {
    method: 'POST',
    headers: buildHeaders(null, true),
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<{ ok: boolean }>(res);
}

export function subscribeGalaxyStream(onEvent: (evt: GalaxyStreamEvent) => void): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => {};
  }
  let es: EventSource | null = null;
  let reconnectTimer: number | null = null;
  let retryDelayMs = 2000;
  let closed = false;

  const closeStream = () => {
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    try {
      es?.close();
    } catch {
      // ignore
    }
    es = null;
  };

  const connect = () => {
    if (closed || es) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    try {
      es = new EventSource('/api/galaxy/stream');
      es.addEventListener('open', () => {
        retryDelayMs = 2000;
      });
      es.addEventListener('galaxy-update', (msg) => {
        if (closed) return;
        try {
          const parsed = JSON.parse((msg as MessageEvent).data) as GalaxyStreamEvent;
          if (parsed && parsed.type !== 'connected') {
            onEvent(parsed);
          }
        } catch {
          // ignore
        }
      });
      es.onerror = () => {
        closeStream();
        if (closed || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) {
          return;
        }
        const wait = retryDelayMs;
        retryDelayMs = Math.min(20_000, Math.round(retryDelayMs * 1.6));
        reconnectTimer = window.setTimeout(() => {
          reconnectTimer = null;
          connect();
        }, wait);
      };
    } catch {
      es = null;
    }
  };

  const onVisibility = () => {
    if (closed) return;
    if (document.visibilityState === 'hidden') {
      closeStream();
    } else if (document.visibilityState === 'visible') {
      connect();
    }
  };

  const onPageHide = () => {
    closeStream();
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }
  window.addEventListener('pagehide', onPageHide);
  connect();

  return () => {
    closed = true;
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibility);
    }
    window.removeEventListener('pagehide', onPageHide);
    closeStream();
  };
}

export async function fetchAdminGalaxyOverview(
  adminToken: string
): Promise<GalaxyAdminOverviewResponse> {
  const res = await fetch('/api/admin/galaxy/overview', {
    headers: buildHeaders(adminToken),
    cache: 'no-store',
  });
  return parseJsonOrThrow<GalaxyAdminOverviewResponse>(res);
}

export async function adminModerateGalaxyMessage(
  adminToken: string,
  messageId: string,
  action: 'hide' | 'restore' | 'delete'
): Promise<{ ok: boolean }> {
  const res = await fetch(
    `/api/admin/galaxy/messages/${encodeURIComponent(messageId)}/moderate`,
    {
      method: 'POST',
      headers: buildHeaders(adminToken, true),
      body: JSON.stringify({ action }),
    }
  );
  return parseJsonOrThrow<{ ok: boolean }>(res);
}

export async function adminResolveGalaxyReport(
  adminToken: string,
  reportId: string,
  action: 'hide_target' | 'delete_target' | 'dismiss'
): Promise<{ ok: boolean }> {
  const res = await fetch(
    `/api/admin/galaxy/reports/${encodeURIComponent(reportId)}/resolve`,
    {
      method: 'POST',
      headers: buildHeaders(adminToken, true),
      body: JSON.stringify({ action }),
    }
  );
  return parseJsonOrThrow<{ ok: boolean }>(res);
}

export async function adminBulkDeleteGalaxyMessages(
  adminToken: string,
  payload: { mode: 'samples' | 'hidden' | 'ids'; ids?: string[] }
): Promise<{ ok: boolean; deletedCount: number }> {
  const res = await fetch('/api/admin/galaxy/messages/bulk-delete', {
    method: 'POST',
    headers: buildHeaders(adminToken, true),
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<{ ok: boolean; deletedCount: number }>(res);
}

export function translateGalaxyError(code: string, isEn = false): string {
  if (isEn) {
    switch (code) {
      case 'RATE_LIMITED':
        return 'You are sending stars a bit quickly—please wait a moment before sending another.';
      case 'SPAM_OR_RESTRICTED_CONTENT':
        return 'Your message contains restricted words or links. Please adjust it gently and try again.';
      case 'DUPLICATE_MESSAGE':
        return 'This message was already sent up into the galaxy. Look around the orbits to find it.';
      case 'ALREADY_REPORTED':
        return 'You have already reported this message. Thank you.';
      case 'INVALID_GALAXY_MESSAGE':
        return 'Please enter your name and a message of at least 3 characters for DICE.';
      default:
        return 'Unable to send your message to the stars right now. Please try again.';
    }
  }

  switch (code) {
    case 'RATE_LIMITED':
      return 'ส่งข้อความถี่เกินไปนิดนึง ลองรอสักครู่แล้วฝากดาวดวงใหม่นะ';
    case 'SPAM_OR_RESTRICTED_CONTENT':
      return 'ข้อความมีคำไม่เหมาะสมหรือลิงก์ต้องห้าม กรุณาปรับข้อความเล็กน้อยนะ';
    case 'DUPLICATE_MESSAGE':
      return 'ข้อความนี้เพิ่งถูกส่งขึ้นไปบนดาวแล้ว ลองมองหาดูในวงโคจรนะ';
    case 'ALREADY_REPORTED':
      return 'คุณได้แจ้งตรวจสอบข้อความนี้ไปแล้ว ขอบคุณนะคะ';
    case 'INVALID_GALAXY_MESSAGE':
      return 'กรุณากรอกชื่อและข้อความถึงน้องไดซ์อย่างน้อย 3 ตัวอักษร';
    default:
      return 'ไม่สามารถส่งข้อความขึ้นสู่ดวงดาวได้ในขณะนี้ ลองใหม่อีกครั้งนะ';
  }
}
