function rateLimit({ limit, windowMs, maxKeys = 20000, now = Date.now }) {
  const buckets = new Map();
  return (req, res, next) => {
    const time = now(), key = req.ip || req.socket?.remoteAddress || 'unknown';
    let bucket = buckets.get(key);
    if (!bucket || time >= bucket.until) {
      if (buckets.size >= maxKeys) for (const [k, v] of buckets) if (time >= v.until) buckets.delete(k);
      if (!buckets.has(key) && buckets.size >= maxKeys) return res.status(503).json({success:false,message:'Server busy. Try again shortly.'});
      bucket = { count: 0, until: time + windowMs }; buckets.set(key, bucket);
    }
    if (++bucket.count > limit) { res.set('Retry-After', String(Math.max(1, Math.ceil((bucket.until-time)/1000)))); return res.status(429).json({success:false,message:'Too many requests. Try again shortly.'}); }
    next();
  };
}
module.exports = { rateLimit };
