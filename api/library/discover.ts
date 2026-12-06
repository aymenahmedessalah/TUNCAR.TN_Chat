function send(res: any, status: number, body: unknown) { return res.status(status).json(body); }

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(res, 405, { error: 'Method not allowed' }); }
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const base = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!token) return send(res, 401, { error: 'Sign in is required.' });
  if (!base || !key) return send(res, 503, { error: 'Supabase server configuration is missing.' });
  const headers = { apikey: key, Authorization: 'Bearer ' + token };
  try {
    const auth = await fetch(base + '/auth/v1/user', { headers });
    if (!auth.ok) return send(res, 401, { error: 'Your session is invalid.' });
    const user = await auth.json();
    const { sourceId, pageUrl } = req.body || {};
    if (!sourceId || typeof pageUrl !== 'string') return send(res, 400, { error: 'sourceId and pageUrl are required.' });
    const sourceRes = await fetch(base + '/rest/v1/automotive_library_sources?id=eq.' + encodeURIComponent(sourceId) + '&select=*', { headers });
    if (!sourceRes.ok) return send(res, 502, { error: 'Could not load source.' });
    const source = (await sourceRes.json())[0];
    if (!source || source.user_id !== user.id) return send(res, 404, { error: 'Source not found.' });
    const page = new URL(pageUrl);
    const host = page.hostname.toLowerCase();
    if (page.protocol !== 'https:' || !source.allowed_domains.some((d: string) => host === d || host.endsWith('.' + d))) return send(res, 400, { error: 'Page is outside the source approved domains.' });
    const upstream = await fetch(page, { headers: { 'User-Agent': 'TUNCAR-LibraryImporter/1.0' }, signal: AbortSignal.timeout(12000) });
    if (!upstream.ok) return send(res, 502, { error: 'Source returned HTTP ' + upstream.status });
    const type = (upstream.headers.get('content-type') || '').toLowerCase();
    if (!type.includes('text/html')) return send(res, 415, { error: 'Discovery requires an HTML index page.' });
    const html = (await upstream.text()).slice(0, 2_000_000);
    const found = new Map<string, { url: string; title: string; kind: string }>();
    const pattern = /<a\b[^>]*href\s*=\s*(['"])(.*?)\1[^>]*>([\s\S]*?)<\/a>/gi;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(html)) && found.size < 100) {
      try {
        const url = new URL(match[2].replace(/&amp;/g, '&'), page);
        const allowed = source.allowed_domains.some((d: string) => url.hostname === d || url.hostname.endsWith('.' + d));
        if (!allowed || url.protocol !== 'https:') continue;
        const clean = url.toString();
        if (!/\.(pdf|html?|txt)(?:$|[?#])/i.test(url.pathname + url.search)) continue;
        const title = match[3].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180) || url.pathname.split('/').pop() || 'Document';
        found.set(clean, { url: clean, title, kind: /\.pdf(?:$|[?#])/i.test(url.pathname) ? 'pdf' : 'html/text' });
      } catch { /* ignore malformed links */ }
    }
    return send(res, 200, { page: page.toString(), candidates: [...found.values()], count: found.size, note: 'Discovery lists candidate links only; each document must pass the source permission check before import.' });
  } catch (error) {
    return send(res, 400, { error: error instanceof Error ? error.message : 'Discovery failed.' });
  }
}
