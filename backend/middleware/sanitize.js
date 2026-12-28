/**
 * Express 5 compatible sanitizer (express-mongo-sanitize breaks on read-only req.query).
 * Removes keys that start with $ or contain . from objects in-place.
 */
const clean = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    obj.forEach((item) => clean(item));
    return obj;
  }
  Object.keys(obj).forEach((key) => {
    if (key.startsWith('$') || key.includes('.')) {
      delete obj[key];
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      clean(obj[key]);
    }
  });
  return obj;
};

const sanitizeRequest = (req, res, next) => {
  if (req.body) clean(req.body);
  if (req.params) clean(req.params);
  // req.query is read-only in Express 5 — sanitize values without reassignment
  if (req.query) clean(req.query);
  next();
};

module.exports = sanitizeRequest;
