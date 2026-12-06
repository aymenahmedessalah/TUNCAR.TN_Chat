import { createHash, randomUUID } from 'node:crypto';

const MAX_BYTES = 15 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['application/pdf', 'text/html', 'text/plain', 'application/xhtml+xml']);

function send(res: any, status: number, body: unknown) { return res.status(status).json(body); }
function safeUrl(raw: string, domains: string[]) {
  const url = new URL(raw);
  if (!['https:'].includes(url.protocol) || url.username || url.password || url.port) throw new Error('Only public HTTPS URLs on approved domains are accepted.');
  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) throw new Error('Private and IP-address hosts are not accepted.');
  if (!domains.some(d => host === d.toLowerCase() || host.endsWith('.' + d.toLowerCase()))) throw new Error('This URL is outside the source approved domains.');
  return url;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(res, 405, { error: 'Method not allowed' }); }
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return send(res, 401, { error: 'Sign in is required.' });
  const base = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) return send(res, 503, { error: 'Supabase server configuration is missing.' });
  const headers = { apikey: key, Authorization: 'Bearer ' + token };
  try {
    const auth = await fetch(base + '/auth/v1/user', { headers });
    if (!auth.ok) return send(res, 401, { error: 'Your session is invalid.' });
    const user = await auth.json();
    const body = req.body || {};
    if (!body.sourceId || typeof body.url !== 'string') return send(res, 400, { error: 'sourceId and url are required.' });

    const sourceResponse = await fetch(base + '/rest/v1/automotive_library_sources?id=eq.' + encodeURIComponent(body.sourceId) + '&select=*', { headers });
    if (!sourceResponse.ok) return send(res, 502, { error: 'Could not load the source configuration.' });
    const sources = await sourceResponse.json();
    const source = sources[0];
    if (!source || source.user_id !== user.id) return send(res, 404, { error: 'Source not found.' });
    if (source.rights_status !== 'approved' || !source.rights_evidence?.trim()) return send(res, 403, { error: 'This source is not approved for importing. Record the permission or licence basis first.' });

    let target = safeUrl(body.url, source.allowed_domains || []);
    let response: Response | undefined;
    for (let i = 0; i < 4; i++) {
      response = await fetch(target, { redirect: 'manual', headers: { 'User-Agent': 'TUNCAR-LibraryImporter/1.0 (contact: site administrator)' } });
      if ([301,302,303,307,308].includes(response.status)) {
        const location = response.headers.get('location');
        if (!location || i === 3) return send(res, 400, { error: 'Too many or invalid redirects.' });
        target = safeUrl(new URL(location, target).toString(), source.allowed_domains || []);
        continue;
      }
      break;
    }
    if (!response?.ok) return send(res, 502, { error: 'Source returned HTTP ' + (response?.status || 'error') + '.' });
    const contentType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_TYPES.has(contentType)) return send(res, 415, { error: 'Only PDF, HTML and plain-text documents can be imported.' });
    const declared = Number(response.headers.get('content-length') || 0);
    if (declared > MAX_BYTES) return send(res, 413, { error: 'File exceeds the 15 MB per-document limit.' });
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.byteLength || bytes.byteLength > MAX_BYTES) return send(res, 413, { error: 'Downloaded file is empty or exceeds the 15 MB limit.' });

    const id = randomUUID();
    const ext = contentType === 'application/pdf' ? 'pdf' : contentType === 'text/plain' ? 'txt' : 'html';
    const path = user.id + '/' + source.id + '/' + id + '.' + ext;
    const upload = await fetch(base + '/storage/v1/object/automotive-library/' + path.split('/').map(encodeURIComponent).join('/'), {
      method: 'POST', headers: { ...headers, 'Content-Type': contentType, 'x-upsert': 'false' }, body: bytes
    });
    if (!upload.ok) return send(res, 502, { error: 'Storage upload failed: ' + (await upload.text()).slice(0, 300) });

    const digest = createHash('sha256').update(bytes).digest('hex');
    const title = String(body.title || target.pathname.split('/').pop() || 'Automotive document').slice(0, 240);
    const metadata = {
      id, source_id: source.id, user_id: user.id, title, source_url: target.toString(),
      storage_path: path, content_type: contentType, file_size_bytes: bytes.byteLength, sha256: digest,
      make: body.make || null, model: body.model || null, generation: body.generation || null,
      year_from: body.yearFrom || null, year_to: body.yearTo || null, engine: body.engine || null,
      subsystem: body.subsystem || null, language: body.language || null
    };
    const saved = await fetch(base + '/rest/v1/automotive_library_documents', {
      method: 'POST', headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(metadata)
    });
    if (!saved.ok) {
      await fetch(base + '/storage/v1/object/automotive-library/' + path.split('/').map(encodeURIComponent).join('/'), { method: 'DELETE', headers });
      return send(res, 502, { error: 'Document metadata could not be saved: ' + (await saved.text()).slice(0, 300) });
    }
    return send(res, 201, { document: (await saved.json())[0], message: 'Document imported and stored privately.' });
  } catch (error) {
    return send(res, 400, { error: error instanceof Error ? error.message : 'Import failed.' });
  }
}
