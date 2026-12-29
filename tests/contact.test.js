import assert from 'node:assert/strict';
import test from 'node:test';
import contact from '../api/contact.js';

const validRequest = {
  name: 'Amina Example',
  company: 'Example Ltd',
  email: 'amina@example.com',
  country: 'Kenya',
  type: 'project',
  service: 'research',
  message: 'Please contact me about a project.',
  consent: 'on'
};

function createResponse() {
  return {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(body) { this.body = JSON.parse(body); }
  };
}

async function invoke(body = validRequest, method = 'POST') {
  const response = createResponse();
  await contact({ method, headers: { 'content-type': 'application/json' }, body }, response);
  return response;
}

test('rejects invalid requests without sending email', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('Email must not be sent'); };
  try {
    const invalid = await invoke({ ...validRequest, email: 'not-an-email' });
    assert.equal(invalid.statusCode, 400);
    assert.match(invalid.body.error, /required fields/);

    const wrongMethod = await invoke(validRequest, 'GET');
    assert.equal(wrongMethod.statusCode, 405);
    assert.equal(wrongMethod.headers.Allow, 'POST');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('sends valid requests only to Generation Aid and uses the submitter as reply-to', async () => {
  const previousKey = process.env.RESEND_API_KEY;
  const previousFrom = process.env.RESEND_FROM_EMAIL;
  const originalFetch = globalThis.fetch;
  process.env.RESEND_API_KEY = 'test-api-key';
  process.env.RESEND_FROM_EMAIL = 'website@example.com';
  let sent;
  globalThis.fetch = async (url, options) => {
    sent = { url, options };
    return { ok: true, status: 200 };
  };

  try {
    const response = await invoke();
    assert.equal(response.statusCode, 200);
    assert.match(response.body.message, /received your request/);
    assert.equal(sent.url, 'https://api.resend.com/emails');
    assert.equal(sent.options.headers.Authorization, 'Bearer test-api-key');
    const payload = JSON.parse(sent.options.body);
    assert.deepEqual(payload.to, ['info@generationaid.org']);
    assert.equal(payload.reply_to, validRequest.email);
    assert.match(payload.text, /Please contact me about a project\./);
  } finally {
    globalThis.fetch = originalFetch;
    if (previousKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previousKey;
    if (previousFrom === undefined) delete process.env.RESEND_FROM_EMAIL;
    else process.env.RESEND_FROM_EMAIL = previousFrom;
  }
});

test('reports missing email configuration instead of claiming delivery', async () => {
  const previousKey = process.env.RESEND_API_KEY;
  const previousFrom = process.env.RESEND_FROM_EMAIL;
  const originalFetch = globalThis.fetch;
  delete process.env.RESEND_API_KEY;
  delete process.env.RESEND_FROM_EMAIL;
  globalThis.fetch = async () => { throw new Error('Email must not be sent'); };

  try {
    const response = await invoke();
    assert.equal(response.statusCode, 503);
    assert.match(response.body.error, /not configured/);
  } finally {
    globalThis.fetch = originalFetch;
    if (previousKey !== undefined) process.env.RESEND_API_KEY = previousKey;
    if (previousFrom !== undefined) process.env.RESEND_FROM_EMAIL = previousFrom;
  }
});

test('reports delivery failures without exposing provider details', async () => {
  const previousKey = process.env.RESEND_API_KEY;
  const previousFrom = process.env.RESEND_FROM_EMAIL;
  const originalFetch = globalThis.fetch;
  process.env.RESEND_API_KEY = 'test-api-key';
  process.env.RESEND_FROM_EMAIL = 'website@example.com';
  globalThis.fetch = async () => ({ ok: false, status: 401 });

  try {
    const response = await invoke();
    assert.equal(response.statusCode, 502);
    assert.match(response.body.error, /could not send/);
    assert.doesNotMatch(response.body.error, /401|Resend/);
  } finally {
    globalThis.fetch = originalFetch;
    if (previousKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previousKey;
    if (previousFrom === undefined) delete process.env.RESEND_FROM_EMAIL;
    else process.env.RESEND_FROM_EMAIL = previousFrom;
  }
});
