(() => {
  const form = document.querySelector('#blast-form');
  const status = document.querySelector('#blast-status');
  const button = form.querySelector('button');
  const original = button.textContent;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled || form.hidden || !form.reportValidity()) return;
    const data = new FormData(form);
    const field = key => String(data.get(key) || '').trim();
    const title = field('title');
    const payload = {
      name: field('name'),
      email: field('email'),
      subject: 'Book Blast signup | Dec 23, 2026 | ' + title.slice(0, 180),
      honeypot: field('honeypot'),
      message: [
        'Book: ' + title,
        'Amazon: ' + (field('listing') || 'To follow'),
        'Campaign: December 23, 2026',
        'Fee acknowledged: $25 USD per book. Payment pending.',
        'Notes: ' + (field('pitch') || 'None')
      ].join('\n')
    };
    button.disabled = true;
    button.textContent = 'Sending…';
    status.textContent = '';
    status.className = '';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(form.action, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify(payload), signal: controller.signal
      });
      if (!response.ok || !(await response.json()).ok) throw new Error();
      form.hidden = true;
      form.closest('.entry').hidden = true;
      document.querySelector('#blast-receipt').hidden = false;
      form.reset();
    } catch {
      status.className = 'error';
      status.textContent = 'We couldn’t confirm your signup. Please email hello@halcyonliterary.com with your book title so we can check it for you.';
      button.disabled = false;
      button.textContent = original;
    } finally {
      clearTimeout(timeout);
      if (form.hidden) {
        document.querySelector('#receipt-title').focus({preventScroll:true});
        document.querySelector('#blast-receipt').scrollIntoView({block:'start'});
      } else {
        status.focus();
      }
    }
  });
  button.disabled = false;
})();