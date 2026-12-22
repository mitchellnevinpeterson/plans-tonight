(() => {
  'use strict';

  const root = document.getElementById('app');
  const sky = document.getElementById('sparks');
  const motion = document.getElementById('motion');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const delivery = window.Delivery || { ready: false };
  const labels = { food: 'Food', drinks: 'Drinks', dessert: 'Dessert', fun: 'Something fun' };
  const glyphs = {
    glitter: '<path d="M10 3C9 9 8 10 2 11c6 1 7 2 8 8 1-6 2-7 8-8-6-1-7-2-8-8ZM19 2v5m-2.5-2.5h5M18 16v6m-3-3h6"/>',
    star: '<path fill="currentColor" stroke="none" d="M12 0Q13 10 23.5 12Q13 13.5 12 24Q11 13.5 .5 12Q11 10 12 0Z"/>',
    edit: '<path d="m4 16 13-13a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-6 2 2-6Zm10-10 4 4M4 16l4 4"/>',
    pause: '<path stroke-width="3" d="M8.5 5v14m7-14v14"/>',
    play: '<path d="m7 4 13 8-13 8Z" fill="currentColor"/>',
    clock: '<circle r="9.3" cx="12" cy="12"/><path d="M12 6v6l4 2"/>',
    link: '<path d="M9 15l6-6M7 10l-2.6 2.6a5 5 0 0 0 7 7L14 17M10 7l2.6-2.6a5 5 0 0 1 7 7L17 14"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M3 16V6q0-3 3-3h10"/>',
    mail: '<rect x="2" y="4.5" width="20" height="15" rx="3"/><path d="m3 7 9 7 9-7"/>',
  };
  function icon(name) {
    return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + glyphs[name] + '</svg>';
  }

  const illustrations = {
    food: '<path d="M22 34q6-15 19-4 15-22 24 0 8-3 11 4" fill="#ffda80"/><path d="m48 32 25-26m-16 28 24-20M28 21q-5-5 1-12m8 11q8-5 1-14"/><path d="M16 34h64q-4 21-23 24v5H39v-5Q20 54 16 34Z" fill="#fa917b"/><path d="M19 41h58M33 42v9m10-9v13" stroke="#fff5df" stroke-width="3"/>',
    drinks: '<path d="M19 16h57L47 44Z" fill="#fff4d7"/><path d="M27 24h41L47 44Z" fill="#f79275"/><path d="M47 44v17m-14 0h28M40 30l16-22"/><circle cx="42" cy="28" r="5" fill="#a4b676"/><path d="M58 16a13 13 0 1 1 13 13V16Z" fill="#ffbf5f"/><path d="M71 16l-4-7m4 7 7-4m-7 4 7 6" stroke="#fff8cd" stroke-width="2"/>',
    dessert: '<path d="M32 33h32L49 66Z" fill="#ffc37a"/><path d="m39 46 10-10m-5 20 13-14m-2 10L41 38" stroke="#bd754e" stroke-width="2"/><path d="M28 28C28 7 42 5 48 5S68 9 68 28Q78 40 63 39Q53 48 48 38Q39 45 33 38Q18 42 28 28Z" fill="#fa9f98"/><path d="m39 18 4-3m8 9 3 2m2-12 3 3m-26 8 4 2" stroke="#ffecad" stroke-width="3"/>',
    fun: '<g transform="rotate(-15 39 36)"><rect x="13" y="12" width="44" height="44" rx="8" fill="#a7abdf"/><path stroke-width="6" d="M23 22h.1m22 0h.1M23 46h.1m22 0h.1M34 34h.1"/></g><g transform="rotate(13 63 44)"><rect x="43" y="25" width="39" height="38" rx="8" fill="#ffb184"/><path stroke-width="6" d="M53 35h.1m19 18h.1M62 44h.1"/></g>',
  };
  function art(name) {
    return '<svg class="art" viewBox="0 0 96 72" aria-hidden="true" stroke="#392e4b" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" fill="none">' +
      '<ellipse cx="49" cy="63" rx="31" ry="4" fill="#e8d4bb" stroke="none"/>' + illustrations[name] +
      '<path d="M15 5v12M9 11h12M83 20v8m-4-4h8" stroke="#ac6443" stroke-width="2.1"/></svg>';
  }

  function escape(value) {
    return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }
  function button(action, label, css = 'text-button', symbol = '') {
    return '<button type="button" class="' + css + '" data-act="' + action + '">' + (symbol ? icon(symbol) : '') + label + '</button>';
  }
  function render(content, style = 'sheet-wrap') {
    document.body.classList.toggle('landing', style === 'intro');
    root.innerHTML = '<section class="' + style + '">' + content + '</section>';
    if (window.scrollY) window.scrollTo(0, 0);
    const heading = root.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  const steps = Object.keys(labels);
  const prompts = {
    food: 'Tacos around 7?', drinks: 'A favorite spot for drinks?',
    dessert: 'Maybe a bakery?', fun: 'A walk downtown?'
  };
  const heading = '<h1>Plans <em>tonight?<svg class="swoop" aria-hidden="true" viewBox="0 0 280 18"><path d="M3 15Q117 -4 275 9Q197 4 102 15" stroke="#ffbe9d" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none" pathLength="1"/></svg></em></h1>';
  let step, picks, drafts, draftEmail, editing, sentPlan, failedPlan, confirmation, copyFailed;
  const lastStep = () => step === steps.length - 1 && !editing && delivery.ready;

  let choosing = false, sending = false;

  function start() {
    step = 0;
    picks = {};
    drafts = {};
    draftEmail = '';
    editing = false;
    sentPlan = failedPlan = confirmation = '';
    copyFailed = false;
    if (!delivery.ready) return question();
    const privacy = /^https:\/\//i.test(delivery.privacyUrl || '') ?
      '<div class="privacy">' + link(delivery.supportsCopy ? 'Google privacy' : 'FormsList privacy', delivery.privacyUrl) + '</div>' : '';
    render(heading + '<div class="welcome"><p class="tagline">Four quick picks around Palo Alto.</p><p class="disclosure">I’ll get an email when you start and your picks when you finish, including anything you write.</p>' +
      button('begin', 'Start', 'primary', 'glitter') + privacy + '</div>', 'intro');
  }

  function begin() {
    if (!root.querySelector('.welcome')) return;
    question();
    // Only an explicit start triggers an alert. Delivery queues completion separately.
    Promise.resolve().then(() => delivery.start()).catch(() => {});
  }

  function copyField() {
    return delivery.supportsCopy ?
      '<div class="copy-field"><label for="email">Email me a copy (optional)</label>' +
      '<input type="email" id="email" inputmode="email" maxlength="254" autocomplete="email" aria-describedby="email-info" placeholder="you@example.com">' +
      '<p id="email-info">If you request a copy, I’ll see your address too.</p></div>' : '';
  }

  function restoreEmail() {
    const field = root.querySelector('#email');
    if (!field) return;
    field.value = draftEmail;
    field.oninput = () => { draftEmail = field.value; field.setCustomValidity(''); };
  }

  function emailValid() {
    const field = root.querySelector('#email');
    if (!field) return true;
    draftEmail = field.value.trim();
    field.setCustomValidity(draftEmail && (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(draftEmail) ||
      draftEmail.includes('..') || draftEmail.startsWith('.') || draftEmail.includes('.@')) ?
      'Check the email address, or leave it blank to skip your copy.' : '');
    return field.reportValidity();
  }

  function question() {
    const category = steps[step];
    const options = window.PLANS.filter(p => p.category === category);
    const title = '<div class="step-title">' + art(category) + '<h2>' + labels[category] + '</h2>' +
      '<span>' + (step + 1) + ' of ' + steps.length + '</span></div>';
    const cards = options.map((plan, i) => {
      const selected = picks[category]?.id === plan.id;
      return '<button type="button" class="choice" data-act="choose" data-value="' + escape(plan.id) +
        '" aria-pressed="' + selected + '" style="--n:' + i + '">' +
        '<strong>' + escape(plan.title) + '</strong>' +
        (plan.description ? '<span>' + escape(plan.description) + '</span>' : '') + '</button>';
    }).join('');
    const back = editing || step ? button('prev', 'Back') : '';
    const customLabel = picks[category]?.written ? 'Edit my idea' : 'My own idea';
    const footer = '<div class="nav">' + back + button('custom', customLabel, 'text-button', 'edit') +
      button('skip', 'Skip', 'text-button skip') + '</div>';
    const notice = lastStep() ? '<div class="finish-note"><p>Choosing or skipping sends me your picks, including any write-ins.</p>' + copyField() + '</div>' : '';
    render(heading + '<div class="question" data-category="' + category + '">' + title + notice +
      '<div class="choices count-' + options.length + '">' + cards + '</div>' + footer + '</div>', 'intro');
    restoreEmail();
    const h = root.querySelector('h2');
    h.tabIndex = -1;
    h.setAttribute('aria-label', labels[category] + ', ' + (step + 1) + ' of ' + steps.length);
    h.focus({preventScroll:true});
  }

  function advance(value) {
    const key = steps[step];
    picks[key] = value;
    if (editing || step === steps.length - 1) {
      const celebrate = !editing;
      editing = false;
      review(celebrate);
      if (celebrate && delivery.ready) send();
    } else {
      step++;
      question();
    }
  }

  function choose(control) {
    const selected = window.PLANS.find(plan => plan.category === steps[step] && plan.id === control.dataset.value);
    if (!selected || !emailValid()) return;
    const field = root.querySelector('#email');
    if (field) field.disabled = true;
    choosing = true;
    control.classList.add('picked');
    burst(control);
    setTimeout(() => {
      choosing = false;
      advance(selected);
    }, paused() ? 0 : 185);
  }

  function custom() {
    const category = steps[step];
    render('<form id="idea-form" class="sheet"><div class="caption">' + icon('edit') + labels[category] + '</div>' +
      '<h1>What sounds good?</h1>' +
      '<textarea id="idea" aria-label="My idea" maxlength="300" required rows="3" placeholder="' + prompts[category] + '"></textarea>' +
      (lastStep() ? '<p class="note">This sends me your picks, including what you write here.</p>' + copyField() : '') +
      '<div class="actions"><button class="primary" type="submit">' +
      (editing ? 'Save change' : lastStep() ? 'Send plan' : step === steps.length - 1 ? 'See plan' : 'Next') + '</button></div></form>' +
      '<div class="under">' + button('return', 'Back') + '</div>');
    restoreEmail();
    const input = document.getElementById('idea');
    input.value = drafts[category] ?? picks[category]?.written ?? '';
    input.oninput = () => { drafts[category] = input.value; input.setCustomValidity(''); };
  }

  // Keep each stop short so four choices always fit the email service's 1,800-character limit.
  function summary(compact = false) {
    const blocks = ['Plans tonight'];
    for (const key of steps) {
      const p = picks[key];
      if (!p) {
        if (delivery.ready) blocks.push(labels[key] + ' — Skipped');
        continue;
      }
      if (p.written) {
        blocks.push(labels[key] + ' — ' + p.written);
        continue;
      }
      const title = labels[key] + ' — ' + p.title;
      // A list of venue links trips the form provider’s spam filter. Keep the
      // guest's own words intact and include the full links in Copy and Share.
      if (compact) {
        blocks.push(title);
        continue;
      }
      const details = [title, p.description, p.hours, p.url, p.barUrl && p.barName + ' · ' + p.barUrl].filter(Boolean);
      const block = details.join('\n');
      if (block.length <= 410) blocks.push(block);
      else {
        let short = title.slice(0, 200);
        for (const line of [p.hours, p.url, p.barUrl && p.barName + ' · ' + p.barUrl]) {
          if (line && short.length + line.length < 410) short += '\n' + line;
        }
        blocks.push(short);
      }
    }
    return blocks.join('\n\n');
  }

  function link(label, url) {
    return '<a href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">' + escape(label) + '</a>';
  }

  function itinerary(editable) {
    return '<div class="summary">' + steps.map(key => {
      const p = picks[key];
      if (!p && !editable) return '';
      const edit = editable ? '<button class="edit-link" type="button" data-act="edit" data-value="' + key +
        '" aria-label="' + (p ? 'Edit ' : 'Add ') + labels[key] + '">' + (p ? 'Edit' : 'Add') + '</button>' : '';
      let stop = delivery.ready ? '<span class="hours">Skipped</span>' : '';
      if (p) {
        if (p.written) stop = '<span class="written">' + escape(p.written) + '</span>';
        else {
          stop = '<strong>' + link(p.title, p.url) + '</strong>' +
            (p.barUrl ? ' · ' + link(p.barName, p.barUrl) : '') +
            '<span class="hours">' + escape(p.hours) + '</span>';
        }
      }
      return '<div class="stop' + (p ? '' : ' omitted') + '"><div><span class="stop-label">' + labels[key] +
        '</span>' + stop + '</div>' + edit + '</div>';
    }).join('') + '</div>';
  }

  function shareButtons() {
    const share = typeof navigator.share === 'function';
    return (share ? button('share', 'Share plan', delivery.ready ? 'secondary' : 'primary') : '') +
      button('copy', 'Copy plan', delivery.ready || share ? 'secondary' : 'primary', 'copy');
  }

  function review(celebrate = false) {
    const hasStops = steps.some(key => picks[key]);
    const accessible = delivery.ready || hasStops;
    const draft = delivery.ready && !delivery.supportsCopy ?
      '<a class="mail-draft" href="mailto:?subject=Plans%20tonight&amp;body=' + encodeURIComponent(summary()) + '">' +
      icon('mail') + 'Email myself a copy (opens mail app)</a>' : '';
    const deliveryBox = delivery.ready ?
      '<div id="delivery-status" role="status"></div><div id="delivery-controls"></div>' : '';
    const controls = accessible ? '<div class="actions">' + shareButtons() + '</div>' + draft +
      '<div id="status" class="status" role="status"></div>' : '';
    render('<form id="' + (accessible ? 'review' : 'empty') + '" class="sheet"><h1>' +
      (hasStops ? 'Tonight’s plan' : 'Add a stop?') + '</h1>' + deliveryBox + itinerary(true) +
      controls + '</form><div class="under">' + button('start', 'Start over') + '</div>');
    if (delivery.ready && !celebrate) showDelivery();
    if (hasStops && celebrate) burst(root.querySelector('h1'), true);
  }

  function showDelivery() {
    const text = summary();
    const pending = failedPlan === text;
    const changed = sentPlan !== text;
    const feedback = root.querySelector('#delivery-status');
    const controls = root.querySelector('#delivery-controls');
    feedback.className = 'status' + (pending ? ' error' : '');
    feedback.textContent = sending ? 'Sending your picks…' : pending ? confirmation :
      changed ? 'Your edits haven’t been sent yet.' : failedPlan ? 'These picks were already sent.' : confirmation;
    const label = pending ? (copyFailed ? 'Retry email copy' : 'Try again') : 'Send changes';
    controls.innerHTML = (!sending && (pending || changed)) ?
      (delivery.supportsCopy ? copyField() : '') +
      '<button type="submit" class="primary">' + icon('mail') + label + '</button>' : '';
    restoreEmail();
    root.querySelectorAll('[data-act="edit"], [data-act="start"]').forEach(el => { el.disabled = sending; });
  }

  function status(text, error = false) {
    const message = document.getElementById('status');
    message.classList.toggle('error', error);
    message.textContent = text;
  }

  async function share(copy) {
    const page = root.firstElementChild;
    const text = summary();
    if (!copy) {
      try {
        await navigator.share({ text });
        return;
      } catch (err) {
        if (err.name === 'AbortError' || page !== root.firstElementChild) return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      if (page === root.firstElementChild) {
        status('Plan copied!');
        burst(document.getElementById('status'));
      }
    } catch (_) {
      if (page !== root.firstElementChild) return;
      let field = root.querySelector('#manual-copy');
      if (!field) {
        field = document.createElement('textarea');
        field.id = 'manual-copy';
        field.setAttribute('aria-label', 'Copy this plan');
        field.readOnly = true;
        field.value = text;
        document.getElementById('status').before(field);
      }
      field.focus();
      field.select();
      field.setSelectionRange(0, field.value.length);
      let copied = false;
      try { copied = document.execCommand('copy'); } catch (_) { /* Keep it selected. */ }
      if (copied) field.remove();
      status(copied ? 'Plan copied!' : 'Your plan is selected. Use Copy to save it.');
    }
  }

  async function send() {
    if (!delivery.ready || sending || !emailValid()) return;
    const text = summary();
    const email = delivery.supportsCopy ? draftEmail.trim() : '';
    if (sentPlan === text && !failedPlan) return;
    sending = true;
    showDelivery();
    try {
      const response = await delivery.send({ summary: summary(!delivery.supportsCopy), email });
      if (!response || !response.ok) {
        failedPlan = text;
        copyFailed = false;
        confirmation = response?.message || 'Couldn’t confirm delivery. You can still copy the plan.';
      } else {
        sentPlan = text;
        copyFailed = Boolean(email && !response.copySent);
        failedPlan = copyFailed ? text : '';
        confirmation = copyFailed ? 'Your picks went through, but the email copy didn’t.' :
          email ? 'Picks sent. Your copy is on its way.' : 'Picks sent!';
      }
    } catch (_) {
      failedPlan = text;
      copyFailed = false;
      confirmation = 'Couldn’t confirm delivery. You can still copy the plan.';
    } finally {
      sending = false;
      showDelivery();
    }
  }

  root.addEventListener('submit', event => {
    event.preventDefault();
    if (sending || choosing) return;
    if (event.target.id === 'idea-form') {
      const input = document.getElementById('idea');
      const idea = input.value.trim();
      if (!idea || idea.length > 300) {
        input.setCustomValidity(idea ? 'Please keep it to 300 characters.' : 'What’s your idea?');
        input.reportValidity();
        return;
      }
      if (!emailValid()) return;
      drafts[steps[step]] = idea;
      advance({ written: idea });
    } else if (event.target.id === 'review' && delivery.ready && event.target.querySelector('[type=submit]')) {
      send();
    }
  });

  root.addEventListener('click', event => {
    const control = event.target.closest('[data-act]');
    if (!control || choosing || (sending && !['share', 'copy'].includes(control.dataset.act))) return;
    switch (control.dataset.act) {
      case 'begin': begin(); break;
      case 'start': start(); break;
      case 'choose': choose(control); break;
      case 'skip': if (emailValid()) advance(null); break;
      case 'edit':
        step = steps.indexOf(control.dataset.value);
        editing = true;
        question();
        break;
      case 'prev':
        if (editing) { editing = false; review(); }
        else { step = Math.max(0, step - 1); question(); }
        break;
      case 'custom': custom(); break;
      case 'return': question(); break;
      case 'share': share(false); break;
      case 'copy': share(true); break;
    }
  });

  function paused() { return document.body.classList.contains('paused'); }
  function setMotion(stopped) {
    document.body.classList.toggle('paused', stopped);
    sky.replaceChildren();
    motion.hidden = reduced.matches;
    motion.title = stopped ? 'Play animations' : 'Pause animations';
    motion.setAttribute('aria-label', motion.title);
    motion.innerHTML = icon(stopped ? 'play' : 'pause');
  }
  function burst(target, big = false) {
    if (paused()) return;
    const r = target.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const colors = ['#ffbb94', '#ffde76', '#feeecc', '#e58a84', '#b0a9f4'];
    const count = big ? 47 : 17;
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('i');
      const angle = Math.PI * 2 * i / count;
      const range = (.6 + Math.random() * .67) * (big ? 245 : 80);
      const dx = Math.cos(angle) * range;
      const dy = Math.sin(angle) * range - (big ? 15 : 22);
      dot.className = 'spark';
      dot.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--size:' + (5 + Math.random() * 13) + 'px;--dx:' + dx + 'px;--dy:' + dy +
        'px;--tint:' + colors[i % colors.length] + ';--time:' + ((big ? 700 : 420) + Math.random() * 440) + 'ms';
      sky.appendChild(dot);
      setTimeout(() => dot.remove(), 1200);
    }
  }
  motion.addEventListener('click', () => setMotion(!paused()));
  if (reduced.addEventListener) reduced.addEventListener('change', () => setMotion(reduced.matches));
  setMotion(reduced.matches);
  start();
})();
