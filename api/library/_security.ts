import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

function isPublicIp(value: string): boolean {
  const version = isIP(value);
  if (version === 4) {
    const p = value.split('.').map(Number);
    const [a,b] = p;
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)));
  }
  if (version === 6) {
    const ip = value.toLowerCase();
    return ip.startsWith('2') || ip.startsWith('3'); // Global unicast 2000::/3 only.
  }
  return false;
}

export async function safePublicUrl(raw: string, sourceDomains: string[]): Promise<URL> {
  const url = new URL(raw);
  if (url.protocol !== 'https:' || url.username || url.password || url.port) {
    throw new Error('Only public HTTPS URLs on approved domains are accepted.');
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  const configured = (process.env.TUNCAR_LIBRARY_ALLOWED_DOMAINS || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  if (!configured.length) throw new Error('Set TUNCAR_LIBRARY_ALLOWED_DOMAINS in Vercel before using the importer.');
  const approved = sourceDomains.map(x => x.toLowerCase().trim()).filter(Boolean);
  if (!approved.length || approved.some(d => !configured.includes(d))) {
    throw new Error('The source domain is not in the server-approved TUNCAR_LIBRARY_ALLOWED_DOMAINS list.');
  }
  if (!approved.some(d => host === d || host.endsWith('.' + d))) {
    throw new Error('This URL is outside the source approved domains.');
  }
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(record => !isPublicIp(record.address))) {
    throw new Error('Private, reserved or unresolved network addresses are not accepted.');
  }
  return url;
}

export async function readBodyLimited(response: Response, limit: number): Promise<Uint8Array> {
  if (!response.body) throw new Error('Source returned an empty response.');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel();
      throw new Error('Downloaded content exceeds the configured size limit.');
    }
    chunks.push(value);
  }
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.byteLength; }
  return result;
}

export async function requireCatalogueAdmin(base: string, publishableKey: string, token: string): Promise<{id:string}|null> {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!serviceKey) throw new Error('Technical library admin verification is not configured on the server.');
  const auth = await fetch(base + '/auth/v1/user', { headers: { apikey: publishableKey, Authorization: 'Bearer ' + token } });
  if (!auth.ok) return null;
  const user = await auth.json();
  if (!user?.id) return null;
  const response = await fetch(base + '/rest/v1/profiles?id=eq.' + encodeURIComponent(user.id) + '&select=role,is_suspended', {
    headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey }
  });
  if (!response.ok) throw new Error('Could not verify catalogue administrator permissions.');
  const profile = (await response.json())[0];
  if (!profile || profile.is_suspended || !['catalog_admin','owner','super_admin'].includes(profile.role)) return null;
  return { id: user.id };
}
