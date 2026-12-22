
import crypto from 'node:crypto';

const COOKIE = 'tm_admin';

function getSecret() {
  if (!process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET missing');
  }

  return process.env.SESSION_SECRET;
}

function sign(value) {
  return crypto
    .createHmac('sha256', getSecret())
    .update(value)
    .digest('base64url');
}

export function createSession() {
  const payload = Buffer.from(JSON.stringify({
    admin: true,
    exp: Date.now() + 8 * 60 * 60 * 1000
  })).toString('base64url');

  return payload + '.' + sign(payload);
}

export function verifySession(req) {
  const cookie = (req.headers.cookie || '')
    .split(';')
    .map(x => x.trim())
    .find(x => x.startsWith(COOKIE + '='));

  if (!cookie) return false;

  const [payload, signature] =
    cookie.slice(COOKIE.length + 1).split('.');

  if (!payload || !signature) return false;

  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);

  if (a.length !== b.length) return false;
  if (!crypto.timingSafeEqual(a, b)) return false;

  try {
    const data = JSON.parse(
      Buffer.from(payload, 'base64url').toString()
    );

    return data.admin === true && data.exp > Date.now();
  } catch {
    return false;
  }
}

export function setSession(res) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE}=${createSession()}; HttpOnly; Path=/; SameSite=Strict; Max-Age=28800; Secure`
  );
}

export function clearSession(res) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE}=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0; Secure`
  );
}
