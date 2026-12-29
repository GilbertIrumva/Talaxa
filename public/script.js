// Phone menu
const menu = document.querySelector('.menu'), nav = document.getElementById('nav');
menu.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menu.setAttribute('aria-expanded', open);
  menu.textContent = open ? 'Close' : 'Menu';
});

// Request form
const form = document.getElementById('request');
if (form) {
  const status = form.querySelector('.status');
  // Pre-select from links such as contact.html?service=sales or ?type=staff
  const query = new URLSearchParams(location.search);
  for (const key of ['service', 'type']) {
    const value = query.get(key), field = form.elements[key];
    if (value && [...field.options].some(o => o.value === value)) field.value = value;
  }
  // Change the questions to suit clients, workers, universities and students
  const words = {
    worker: ['', 'Tell us your skills and languages'],
    university: ['University', 'What could your university offer?'],
    student: ['Your secondary school', 'Tell us your results and what you want to study']
  };
  const adapt = () => {
    const w = words[form.elements.type.value], company = document.getElementById('lcompany');
    company.querySelector('span').textContent = w ? w[0] : 'Company';
    company.hidden = Boolean(w) && !w[0];
    form.elements.company.required = !company.hidden;
    form.elements.company.autocomplete = w ? 'off' : 'organization';
    document.querySelector('#lmessage span').textContent = w ? w[1] : 'Describe the work';
    form.querySelectorAll('.biz').forEach(el => { el.hidden = Boolean(w); });
  };
  form.elements.type.addEventListener('change', adapt);
  adapt();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    let first = null;
    for (const field of form.elements) {
      if (!field.willValidate) continue;
      const bad = !field.checkValidity();
      field.setAttribute('aria-invalid', bad);
      if (bad && !first) first = field;
    }
    if (first) { status.textContent = 'Please complete the highlighted fields.'; first.focus(); return; }
    status.textContent = 'Sending...';
    let reply;
    try {
      reply = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });
    } catch {
      status.textContent = 'We could not reach the email service. Please email info@generationaid.org directly.';
      return;
    }

    let result;
    try {
      result = await reply.json();
    } catch {
      status.textContent = 'The email service returned an invalid response. Please email info@generationaid.org directly.';
      return;
    }
    if (!reply.ok) {
      status.textContent = result.error || 'We could not send your request. Please email info@generationaid.org directly.';
      return;
    }
    form.reset();
    adapt();
    status.textContent = result.message;
  });
}
