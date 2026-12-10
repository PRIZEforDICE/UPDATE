// Supabase Edge Function: dice-chart-sync
// Scheduled / On-Demand Music Metrics Sync for DICE CHART (YouTube Data API v3 & Spotify Web API)
// Deploy via: supabase functions deploy dice-chart-sync

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const YOUTUBE_API_KEY = Deno.env.get('YOUTUBE_API_KEY') || '';
const SPOTIFY_CLIENT_ID = Deno.env.get('SPOTIFY_CLIENT_ID') || '';
const SPOTIFY_CLIENT_SECRET = Deno.env.get('SPOTIFY_CLIENT_SECRET') || '';

async function fetchWithRetry(url: string, init?: RequestInit, retries = 2): Promise<Response> {
  let lastError: unknown;
  for (let i = 0; i <= retries; i += 1) {
    try {
      const res = await fetch(url, init);
      if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) {
        return res;
      }
      lastError = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
    }
    if (i < retries) {
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Request failed');
}

Deno.serve(async (req) => {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return new Response(JSON.stringify({ ok: false, error: 'SUPABASE_NOT_CONFIGURED' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const nowIso = new Date().toISOString();

  const [{ data: platforms }, { data: links }] = await Promise.all([
    supabase.from('platforms').select('*'),
    supabase.from('song_platform_links').select('*').eq('is_active', true),
  ]);

  const summary: Record<string, unknown> = {};

  // 1. YouTube Data API v3
  const ytPlatform = (platforms || []).find((p) => p.slug === 'youtube');
  if (ytPlatform?.enabled) {
    if (!YOUTUBE_API_KEY) {
      await supabase
        .from('platforms')
        .update({ last_status: 'not_connected', last_error: null, updated_at: nowIso })
        .eq('slug', 'youtube');
      await supabase.from('sync_logs').insert({
        id: `log-yt-${Date.now()}`,
        platform_slug: 'youtube',
        status: 'skipped',
        trigger_type: 'scheduled',
        songs_processed: 0,
        records_updated: 0,
        message: 'YOUTUBE_API_KEY is not configured',
        created_at: nowIso,
      });
      summary.youtube = 'not_connected';
    } else {
      const ytLinks = (links || []).filter((l) => l.platform_slug === 'youtube' && l.platform_track_id);
      const videoIds = ytLinks.map((l) => l.platform_track_id).slice(0, 50);
      if (videoIds.length > 0) {
        try {
          const url = `https://www.googleapis.com/youtube/v3/videos?part=statistics,snippet&id=${encodeURIComponent(
            videoIds.join(',')
          )}&key=${encodeURIComponent(YOUTUBE_API_KEY)}`;
          const res = await fetchWithRetry(url);
          if (!res.ok) throw new Error(`YouTube API HTTP ${res.status}`);
          const payload = await res.json();
          const items = Array.isArray(payload.items) ? payload.items : [];
          let updated = 0;

          const ranked = items
            .map((vid: { id: string; statistics?: { viewCount?: string; likeCount?: string; commentCount?: string } }) => {
              const link = ytLinks.find((l) => l.platform_track_id === vid.id);
              const views = Number(vid.statistics?.viewCount || 0);
              return link
                ? {
                    songId: link.song_id,
                    views,
                    likes: Number(vid.statistics?.likeCount || 0),
                    comments: Number(vid.statistics?.commentCount || 0),
                  }
                : null;
            })
            .filter(Boolean)
            .sort((a: { views: number }, b: { views: number }) => b.views - a.views);

          for (let i = 0; i < ranked.length; i += 1) {
            const row = ranked[i];
            if (!row) continue;
            await supabase.from('streaming_statistics').insert({
              id: `stat-yt-${row.songId}-${Date.now()}-${i}`,
              song_id: row.songId,
              platform_slug: 'youtube',
              recorded_at: nowIso,
              youtube_views: row.views,
              youtube_likes: row.likes,
              youtube_comments: row.comments,
              entry_type: 'api',
              source_note: 'YouTube Data API v3',
            });
            await supabase.from('chart_history').insert({
              id: `hist-yt-${row.songId}-${Date.now()}-${i}`,
              song_id: row.songId,
              platform_slug: 'youtube',
              rank: i + 1,
              metric_value: row.views,
              entry_type: 'api',
              recorded_at: nowIso,
            });
            updated += 1;
          }

          await supabase
            .from('platforms')
            .update({
              last_synced_at: nowIso,
              last_status: 'connected',
              last_error: null,
              updated_at: nowIso,
            })
            .eq('slug', 'youtube');
          await supabase.from('sync_logs').insert({
            id: `log-yt-${Date.now()}`,
            platform_slug: 'youtube',
            status: 'success',
            trigger_type: 'scheduled',
            songs_processed: videoIds.length,
            records_updated: updated,
            message: `Synced ${updated} YouTube tracks`,
            created_at: nowIso,
          });
          summary.youtube = { updated };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'YouTube sync error';
          await supabase
            .from('platforms')
            .update({ last_status: 'error', last_error: msg, updated_at: nowIso })
            .eq('slug', 'youtube');
          await supabase.from('sync_logs').insert({
            id: `log-yt-${Date.now()}`,
            platform_slug: 'youtube',
            status: 'error',
            trigger_type: 'scheduled',
            songs_processed: videoIds.length,
            records_updated: 0,
            message: msg,
            created_at: nowIso,
          });
          summary.youtube = { error: msg };
        }
      }
    }
  }

  // 2. Spotify Web API (Client Credentials)
  const spPlatform = (platforms || []).find((p) => p.slug === 'spotify');
  if (spPlatform?.enabled) {
    if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET) {
      await supabase
        .from('platforms')
        .update({ last_status: 'not_connected', last_error: null, updated_at: nowIso })
        .eq('slug', 'spotify');
      summary.spotify = 'not_connected';
    } else {
      const spLinks = (links || []).filter((l) => l.platform_slug === 'spotify' && l.platform_track_id);
      const trackIds = spLinks.map((l) => l.platform_track_id).slice(0, 50);
      if (trackIds.length > 0) {
        try {
          const basic = btoa(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`);
          const tokenRes = await fetchWithRetry('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: {
              Authorization: `Basic ${basic}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: 'grant_type=client_credentials',
          });
          if (!tokenRes.ok) throw new Error(`Spotify Auth HTTP ${tokenRes.status}`);
          const tokenData = await tokenRes.json();
          const accessToken = tokenData.access_token;

          const tracksRes = await fetchWithRetry(
            `https://api.spotify.com/v1/tracks?ids=${encodeURIComponent(trackIds.join(','))}&market=TH`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          if (!tracksRes.ok) throw new Error(`Spotify Tracks HTTP ${tracksRes.status}`);
          const tracksPayload = await tracksRes.json();
          const tracks = Array.isArray(tracksPayload.tracks) ? tracksPayload.tracks.filter(Boolean) : [];
          let updated = 0;

          const ranked = tracks
            .map((t: { id: string; popularity?: number }) => {
              const link = spLinks.find((l) => l.platform_track_id === t.id);
              return link ? { songId: link.song_id, popularity: Number(t.popularity ?? 0) } : null;
            })
            .filter(Boolean)
            .sort((a: { popularity: number }, b: { popularity: number }) => b.popularity - a.popularity);

          for (let i = 0; i < ranked.length; i += 1) {
            const row = ranked[i];
            if (!row) continue;
            await supabase.from('streaming_statistics').insert({
              id: `stat-sp-${row.songId}-${Date.now()}-${i}`,
              song_id: row.songId,
              platform_slug: 'spotify',
              recorded_at: nowIso,
              spotify_popularity: row.popularity,
              entry_type: 'api',
              source_note: 'Spotify Web API',
            });
            await supabase.from('chart_history').insert({
              id: `hist-sp-${row.songId}-${Date.now()}-${i}`,
              song_id: row.songId,
              platform_slug: 'spotify',
              rank: i + 1,
              metric_value: row.popularity,
              entry_type: 'api',
              recorded_at: nowIso,
            });
            updated += 1;
          }

          await supabase
            .from('platforms')
            .update({
              last_synced_at: nowIso,
              last_status: 'connected',
              last_error: null,
              updated_at: nowIso,
            })
            .eq('slug', 'spotify');
          await supabase.from('sync_logs').insert({
            id: `log-sp-${Date.now()}`,
            platform_slug: 'spotify',
            status: 'success',
            trigger_type: 'scheduled',
            songs_processed: trackIds.length,
            records_updated: updated,
            message: `Synced ${updated} Spotify tracks`,
            created_at: nowIso,
          });
          summary.spotify = { updated };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Spotify sync error';
          await supabase
            .from('platforms')
            .update({ last_status: 'error', last_error: msg, updated_at: nowIso })
            .eq('slug', 'spotify');
          summary.spotify = { error: msg };
        }
      }
    }
  }

  return new Response(JSON.stringify({ ok: true, syncedAt: nowIso, summary }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
