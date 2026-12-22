(() => {
  'use strict';

  const { formEndpoint = '', deploymentId = '' } = window.TonightConfig || {};
  const form = /^https:\/\/formslist\.com\/f\/[a-zA-Z0-9_-]+$/.test(formEndpoint);
  // Only a deployment explicitly chosen by the site owner can receive an invitation.
  const match = /^#invite=([A-Za-z0-9_-]{20,256})\.([a-f0-9]{32})$/.exec(location.hash);
  const invited = Boolean(match && deploymentId && deploymentId === match[1]);
  if (match) {
    try { history.replaceState(history.state, '', location.pathname + location.search); }
    catch (_) { /* History updates can be restricted in embedded browsers. */ }
  }
  const ready = invited || form;
  const url = invited ? 'https://script.google.com/macros/s/' + deploymentId + '/exec' : formEndpoint;
  const messages = {
    invite: 'The invite expired. You can still copy your plan.',
    email: 'Check the address, or leave it blank to skip your copy.',
    limit: 'The email limit was reached. You can still copy your plan.',
    guest: 'Use the original copy address, or leave it blank.',
    busy: 'Give it a few seconds, then try again.',
    summary: 'Try a shorter note and send again.'
  };
  function failure(code) {
    return { ok: false, copySent: false, message: Object.hasOwn(messages, code)
      ? messages[code] : 'Couldn’t confirm delivery. Try again or copy your picks.' };
  }

  function formBody(event, summary, time) {
    const started = event === 'started';
    const data = new URLSearchParams();
    data.set('_subject', started ? 'Plans tonight — Survey started' : 'Plans tonight — Survey results');
    data.set('_gotcha', '');
    data.set('Survey', started ? 'Someone started the survey.' : 'Someone finished the survey.');
    data.set('Time', time);
    if (!started) data.set('Plan', summary);
    return data;
  }

  async function post(attempt, event, summary = '', email = '') {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), invited ? 24000 : 12000);
    try {
      const time = new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles', timeZoneName: 'short' });
      const body = invited
        ? JSON.stringify({ token: match[2], event, attempt, summary, email })
        : formBody(event, summary, time);
      // URLSearchParams and plain text are both simple cross-origin POST requests.
      const response = await fetch(url, {
        method: 'POST', body, headers: { Accept: 'application/json' },
        credentials: 'omit', redirect: invited ? 'follow' : 'error',
        referrerPolicy: 'no-referrer', signal: controller.signal, keepalive: true
      });
      if (!response.ok) return failure(response.status === 429 ? 'busy' : '');
      const result = await response.json();
      if (!result || result.ok !== true) return failure(result?.code);
      return { ok: true, copySent: !!(invited && email && result.copySent === true) };
    } catch (_) {
      return failure();
    } finally {
      clearTimeout(timer);
    }
  }

  let round;
  function start() {
    if (!ready) return Promise.resolve(failure('invite'));
    if (round && !round.finished) return round.start;
    // The optional private script uses a per-attempt ID to de-duplicate messages.
    const id = invited ? Array.from(crypto.getRandomValues(new Uint8Array(16)),
      b => b.toString(16).padStart(2, '0')).join('') : '';
    round = { id, start: post(id, 'started'), finished: false, pending: null, last: '' };
    return round.start;
  }

  async function send({ summary, email = '' }) {
    if (!ready || !round) return failure('invite');
    if (typeof summary !== 'string' || !summary.trim() || summary.length > 1800) return failure('summary');
    if (email && (!invited || typeof email !== 'string' || email.length > 254)) return failure('email');
    const current = round;
    const key = JSON.stringify([summary, email]);
    if (current.pending) return current.key === key ? current.pending : failure('busy');
    if (current.last === key) return { ok: true, copySent: !!email };
    current.key = key;
    // Send the results even if the start alert could not be confirmed.
    current.pending = current.start.then(() => post(current.id, 'completed', summary, email));
    try {
      const result = await current.pending;
      if (result.ok && (!email || result.copySent)) current.last = key;
      return result;
    } finally {
      current.finished = true;
      current.pending = null;
    }
  }

  window.Delivery = Object.freeze({
    ready, start, send, supportsCopy: invited,
    privacyUrl: invited ? 'https://policies.google.com/privacy' : 'https://formslist.com/privacy'
  });
})();
