import dns from 'node:dns/promises';
import net from 'node:net';

function isPrivateIPv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

function isPrivateIPv6(ip) {
  const lower = ip.toLowerCase();
  if (lower.startsWith('::ffff:')) {
    const mapped = lower.slice(7);
    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(mapped)) return isPrivateIPv4(mapped);
  }
  return lower === '::1' || lower === '::' || lower.startsWith('fc') || lower.startsWith('fd') ||
    lower.startsWith('fe80:') || lower.startsWith('ff') || lower.startsWith('2001:db8:');
}

export async function validateTargetUrl(rawUrl) {
  let url;
  try { url = new URL(rawUrl); } catch { throw new Error('Enter a valid website URL, including https://.'); }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Only HTTP and HTTPS URLs can be tested.');
  if (url.username || url.password) throw new Error('URLs containing embedded credentials are not allowed.');
  if (url.port && !/^\d+$/.test(url.port)) throw new Error('Invalid port number.');

  const allowPrivate = process.env.ALLOW_PRIVATE_TARGETS === 'true';
  const hostname = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!allowPrivate) {
    if (hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local')) {
      throw new Error('Local/private targets are disabled. Set ALLOW_PRIVATE_TARGETS=true only for trusted development use.');
    }
    const ipType = net.isIP(hostname);
    if (ipType === 4 && isPrivateIPv4(hostname)) throw new Error('Private or reserved IP addresses cannot be tested.');
    if (ipType === 6 && isPrivateIPv6(hostname)) throw new Error('Private or reserved IP addresses cannot be tested.');
    if (!ipType) {
      const records = await dns.lookup(hostname, { all: true, verbatim: true });
      if (!records.length || records.some((r) => r.family === 4 ? isPrivateIPv4(r.address) : isPrivateIPv6(r.address))) {
        throw new Error('This hostname resolves to a private or reserved address and cannot be tested.');
      }
    }
  }
  return url.toString();
}
