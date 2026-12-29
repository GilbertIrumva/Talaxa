const recipient = 'info@generationaid.org';
const requestTypes = new Set(['project', 'staff', 'worker', 'university', 'student', 'other']);
const services = new Set(['', 'research', 'sales', 'ecommerce', 'annotation', 'marketing']);

function respond(response, status, body) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify(body));
}

async function readBody(request) {
  if (request.body && typeof request.body === 'object' && !Buffer.isBuffer(request.body)) {
    return request.body;
  }

  if (Buffer.isBuffer(request.body)) return JSON.parse(request.body.toString('utf8'));
  if (typeof request.body === 'string') return JSON.parse(request.body);

  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 16_384) throw new Error('Request is too large.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function stringField(body, name, maxLength, required = false) {
  const value = body[name] ?? '';
  if (typeof value !== 'string') throw new Error(`Invalid ${name}.`);
  const trimmed = value.trim();
  if (trimmed.length > maxLength || (required && !trimmed)) throw new Error(`Invalid ${name}.`);
  return trimmed;
}

export default async function contact(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return respond(response, 405, { error: 'Use POST to send a request.' });
  }

  if (!String(request.headers?.['content-type'] || '').includes('application/json')) {
    return respond(response, 415, { error: 'Send the request as JSON.' });
  }

  let body;
  try {
    body = await readBody(request);
  } catch {
    return respond(response, 400, { error: 'The request is invalid or too large.' });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return respond(response, 400, { error: 'The request is invalid.' });
  }
  if (body.website) return respond(response, 400, { error: 'The request could not be accepted.' });

  let fields;
  try {
    fields = {
      name: stringField(body, 'name', 200, true),
      company: stringField(body, 'company', 200),
      email: stringField(body, 'email', 254, true),
      country: stringField(body, 'country', 100, true),
      type: stringField(body, 'type', 20, true),
      service: stringField(body, 'service', 30),
      message: stringField(body, 'message', 5000, true),
      start: stringField(body, 'start', 40),
      budget: stringField(body, 'budget', 100)
    };
    if (fields.type !== 'worker' && !fields.company) throw new Error('Invalid company.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) throw new Error('Invalid email.');
    if (!requestTypes.has(fields.type) || !services.has(fields.service)) throw new Error('Invalid request type.');
    if (body.consent !== 'on' && body.consent !== true) throw new Error('Consent is required.');
  } catch {
    return respond(response, 400, { error: 'Check the required fields and try again.' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !fromEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail)) {
    return respond(response, 503, {
      error: 'Email delivery is not configured yet. Please email info@generationaid.org directly.'
    });
  }

  const text = [
    'New request from the Talaxa website',
    '',
    `Name: ${fields.name}`,
    `Company, school, or university: ${fields.company || 'Not provided'}`,
    `Email: ${fields.email}`,
    `Country: ${fields.country}`,
    `Request type: ${fields.type}`,
    `Service: ${fields.service || 'Not specified'}`,
    `Start date: ${fields.start || 'Not specified'}`,
    `Budget: ${fields.budget || 'Not specified'}`,
    '',
    'Message:',
    fields.message
  ].join('\n');

  try {
    const result = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: `Talaxa <${fromEmail}>`,
        to: [recipient],
        reply_to: fields.email,
        subject: `Talaxa website request: ${fields.type}`,
        text
      })
    });
    if (!result.ok) {
      console.error(`Resend email request failed with HTTP ${result.status}.`);
      return respond(response, 502, {
        error: 'We could not send your request. Please email info@generationaid.org directly.'
      });
    }
  } catch (error) {
    console.error('Could not reach Resend to deliver a website request.', error);
    return respond(response, 502, {
      error: 'We could not send your request. Please email info@generationaid.org directly.'
    });
  }

  return respond(response, 200, {
    message: 'Thank you. We have received your request and will reply within two business days.'
  });
}
