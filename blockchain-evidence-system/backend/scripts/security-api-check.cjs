const assert = require('node:assert/strict');

const BASE = 'http://localhost:5001/api';
const PASSWORD = 'ChainGuard-Demo-2026!';
const results = [];

async function request(path, {
  method = 'GET',
  session,
  token,
  body,
  origin
} = {}) {
  const headers = {};

  if (session) headers['X-Demo-Session'] = session;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (origin) headers.Origin = origin;

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(120000)
  });

  const data = await res.json().catch(() => ({}));

  return {
    status: res.status,
    data,
    headers: res.headers
  };
}

async function check(name, fn) {
  try {
    await fn();
    results.push({ name, result: 'PASS' });
    console.log(`PASS | ${name}`);
  } catch (err) {
    results.push({ name, result: 'FAIL' });
    console.log(`FAIL | ${name}: ${err.message}`);
  }
}

async function workspace() {
  const r = await request('/demo/session', {
    method: 'POST'
  });

  assert.equal(r.status, 201, 'Workspace creation failed');
  assert.ok(r.data.sessionToken);

  return r.data.sessionToken;
}

async function login(session, role) {
  const r = await request('/auth/login', {
    method: 'POST',
    session,
    body: {
      email: `${role}@example.com`,
      password: PASSWORD
    }
  });

  assert.equal(r.status, 200, `${role} login failed`);
  assert.ok(r.data.token);

  return r.data.token;
}

async function expectStatus(path, options, expected) {
  const r = await request(path, options);
  assert.equal(r.status, expected);
}

async function main() {
  console.log('\nCHAINGUARD API SECURITY ASSESSMENT\n');

  await check('Missing workspace rejected', async () => {
    await expectStatus('/cases', {}, 401);
  });

  await check('Invalid workspace rejected', async () => {
    await expectStatus('/cases', {
      session: '0'.repeat(64)
    }, 401);
  });

  console.log('\nProvisioning two temporary workspaces...');

  const a = await workspace();
  const b = await workspace();

  assert.notEqual(a, b);

  const adminA = await login(a, 'admin');
  const adminB = await login(b, 'admin');
  const policeA = await login(a, 'police');
  const auditorA = await login(a, 'auditor');

  await check('Missing JWT rejected', async () => {
    await expectStatus('/cases', { session: a }, 401);
  });

  await check('Modified JWT rejected', async () => {
    const parts = adminA.split('.');
    parts[2] = (parts[2][0] === 'A' ? 'B' : 'A')
      + parts[2].slice(1);

    await expectStatus('/cases', {
      session: a,
      token: parts.join('.')
    }, 401);
  });

  await check('Workspace A JWT rejected in B', async () => {
    await expectStatus('/cases', {
      session: b, token: adminA
    }, 401);
  });

  await check('Workspace B JWT rejected in A', async () => {
    await expectStatus('/cases', {
      session: a, token: adminB
    }, 401);
  });

  await check('Auditor cannot create cases', async () => {
    await expectStatus('/cases', {
      method: 'POST',
      session: a,
      token: auditorA,
      body: {}
    }, 403);
  });

  await check('Police cannot access admin statistics', async () => {
    await expectStatus('/cases/stats/overview', {
      session: a, token: policeA
    }, 403);
  });

  await check('Malformed login input rejected', async () => {
    await expectStatus('/auth/login', {
      method: 'POST',
      session: a,
      body: {
        email: { $ne: null },
        password: { $ne: null }
      }
    }, 400);
  });

  await check('Incorrect password rejected', async () => {
    await expectStatus('/auth/login', {
      method: 'POST',
      session: a,
      body: {
        email: 'admin@example.com',
        password: 'incorrect-password'
      }
    }, 401);
  });

  const casesA = await request('/cases', {
    session: a, token: adminA
  });

  const casesB = await request('/cases', {
    session: b, token: adminB
  });

  assert.equal(casesA.status, 200);
  assert.equal(casesB.status, 200);

  assert.ok(casesA.data.cases?.length);
  assert.ok(casesB.data.cases?.length);

  const caseId = casesA.data.cases[0]._id;

  await check('Authorized case access succeeds', async () => {
    await expectStatus(`/cases/${caseId}`, {
      session: a, token: adminA
    }, 200);
  });

  await check('Cross-workspace case access rejected', async () => {
    await expectStatus(`/cases/${caseId}`, {
      session: b, token: adminB
    }, 404);
  });

  await check('Cross-workspace evidence listing rejected', async () => {
    await expectStatus(`/evidence/case/${caseId}`, {
      session: b, token: adminB
    }, 404);
  });

  await check('Untrusted origin not granted CORS access', async () => {
    const r = await request('/cases', {
      session: a,
      token: adminA,
      origin: 'https://untrusted.example'
    });

    assert.equal(
      r.headers.get('access-control-allow-origin'),
      null
    );
  });

  await check('Security headers enforced', async () => {
    const r = await request('/cases', {
      session: a, token: adminA
    });

    assert.equal(r.status, 200);
    assert.ok(r.headers.get('content-security-policy'));
    assert.ok(r.headers.get('x-frame-options'));
    assert.equal(
      r.headers.get('x-content-type-options'), 'nosniff'
    );
    assert.equal(
      r.headers.get('cache-control'), 'no-store'
    );
    assert.equal(r.headers.get('x-powered-by'), null);
  });

  const passed = results.filter(r => r.result === 'PASS').length;

  console.log(`\nRESULT: ${passed}/${results.length} PASSED`);
  console.log(`FAILED: ${results.length - passed}`);

  process.exitCode = passed === results.length ? 0 : 1;
}

main().catch(err => {
  console.error('Assessment interrupted:', err.message);
  process.exitCode = 1;
});
