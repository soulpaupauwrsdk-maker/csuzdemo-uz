import fs from 'node:fs';

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || '').trim();
  return { url, serviceKey, anonKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, serviceKey } = getSupabaseConfig();
  return Boolean(url && serviceKey);
}

export async function checkSupabaseConnection(): Promise<{
  configured: boolean;
  reachable: boolean;
  buckets_ready: boolean;
  url?: string;
}> {
  const { url, serviceKey } = getSupabaseConfig();
  if (!url || !serviceKey) {
    return { configured: false, reachable: false, buckets_ready: false };
  }

  try {
    const res = await fetch(`${url}/storage/v1/bucket`, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      return { configured: true, reachable: true, buckets_ready: false, url };
    }
    const buckets = (await res.json()) as Array<{ id: string }>;
    const hasDemos = buckets.some((b) => b.id === 'demos');
    return { configured: true, reachable: true, buckets_ready: hasDemos, url };
  } catch {
    return { configured: true, reachable: false, buckets_ready: false, url };
  }
}

export async function ensureSupabaseBuckets(): Promise<void> {
  const { url, serviceKey } = getSupabaseConfig();
  if (!url || !serviceKey) return;

  for (const bucket of [
    { id: 'demos', name: 'demos', public: false },
    { id: 'clips', name: 'clips', public: true },
  ]) {
    try {
      await fetch(`${url}/storage/v1/bucket`, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bucket),
        signal: AbortSignal.timeout(6000),
      });
    } catch {
      // Bucket may already exist
    }
  }
}

export async function uploadDemoToSupabase(filePath: string, objectName: string): Promise<string | null> {
  const { url, serviceKey } = getSupabaseConfig();
  if (!url || !serviceKey) return null;

  try {
    const buffer = fs.readFileSync(filePath);
    const res = await fetch(`${url}/storage/v1/object/demos/${encodeURIComponent(objectName)}`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/octet-stream',
        'x-upsert': 'true',
      },
      body: buffer,
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) return null;
    return `${url}/storage/v1/object/demos/${encodeURIComponent(objectName)}`;
  } catch {
    return null;
  }
}
