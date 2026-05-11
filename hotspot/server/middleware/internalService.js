const INTERNAL_SERVICE_HEADER = 'x-service-secret';

const requireInternalService = (req, res, next) => {
  const expectedSecret = process.env.HOTSPOT_INTERNAL_API_SECRET;

  if (!expectedSecret) {
    return res.status(503).json({ error: 'Internal service secret is not configured' });
  }

  const providedSecret =
    req.headers[INTERNAL_SERVICE_HEADER] ||
    req.headers.authorization?.replace(/^Bearer\s+/i, '');

  if (!providedSecret || providedSecret !== expectedSecret) {
    return res.status(401).json({ error: 'Invalid internal service credentials' });
  }

  next();
};

module.exports = {
  INTERNAL_SERVICE_HEADER,
  requireInternalService
};
