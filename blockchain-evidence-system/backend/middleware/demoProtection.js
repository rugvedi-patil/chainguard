module.exports = function demoProtection(req, res, next) {
  if (process.env.DEMO_MODE !== 'true') return next();

  if (req.method === 'OPTIONS') return next();

  const path = req.path;
  const method = req.method;

  if (method === 'POST' && path === '/demo/session') {
    return next();
  }

  if (!req.demoSessionId) {
    return res.status(401).json({
      error: 'Workspace required'
    });
  }

  const allowed = [
    ['POST', /^\/incidents\/?$/],
    ['PATCH', /^\/incidents\/[a-f0-9]{24}$/i],

    ['POST', /^\/evidence\/upload\/?$/],
    ['POST', /^\/evidence\/verify\/[a-f0-9]{24}$/i],
    ['GET', /^\/evidence\/[a-f0-9]{24}\/download$/i],

    ['POST', /^\/auth\/login$/],
    ['POST', /^\/auth\/register$/],
    ['POST', /^\/cases\/?$/],
    ['PATCH', /^\/workflow\/cases\/[a-f0-9]{24}$/i],
    ['POST', /^\/examination\/[a-f0-9]{24}$/i],
    ['POST', /^\/admin\/users\/?$/],
    ['PUT', /^\/admin\/users\/[a-f0-9]{24}\/(role|approve|toggle-active)$/i]
  ];

  if (method === 'GET' &&
      !/\/(download|reset|seed)(\/|$)/i.test(path)) {
    return next();
  }

  if (allowed.some(([verb, pattern]) =>
      method === verb && pattern.test(path))) {
    return next();
  }

  console.warn('[WORKSPACE BLOCKED]', method, path);

  return res.status(403).json({
    error: 'This operation is not yet enabled in the interactive workspace.'
  });
};
