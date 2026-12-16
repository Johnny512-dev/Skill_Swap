const { createHash } = require('node:crypto');
const revoked = new Map();
const key = token => createHash('sha256').update(token).digest('hex');
function revoke(token, expires, now = Date.now()) { if (Number.isFinite(expires) && expires * 1000 > now) revoked.set(key(token), expires * 1000); }
function isRevoked(token, now = Date.now()) { const k = key(token), expiry = revoked.get(k); if (expiry > now) return true; revoked.delete(k); return false; }
const timer = setInterval(() => { const now = Date.now(); for (const [k, expiry] of revoked) if (expiry <= now) revoked.delete(k); }, 60000); timer.unref();
module.exports = { revoke, isRevoked };
