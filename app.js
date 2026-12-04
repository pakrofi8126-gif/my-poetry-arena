(function () {
  'use strict';

  /* ===========================================================
     GISCUS COMMENTS (GitHub Discussions) — paste your details here
     1. Make your repo public and turn on Discussions
        (repo > Settings > General > Features > Discussions).
     2. Install the giscus app: https://github.com/apps/giscus
     3. Go to https://giscus.app, enter your repo, pick a category,
        then copy the values it shows into the fields below.
     =========================================================== */
  const GISCUS = {
    repo: '',        // e.g. 'pakrofi8126-gif/my-poems'
    repoId: '',      // e.g. 'R_kgDO...'   (data-repo-id)
    category: '',    // e.g. 'Announcements'
    categoryId: ''   // e.g. 'DIC_kwDO...' (data-category-id)
  };

  /* ---------- Helpers ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const root = document.documentElement;
  const app = $('#app');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  let typed = null, sound = null, raf = 0, observer = null, activeNote = null;
  let annotations = [];

  if (window.marked) marked.setOptions({ breaks: true, gfm: true });
  if (window.AOS) AOS.init({ duration: 800, easing: 'ease-out', once: true, offset: 30, disable: reduceMotion });

  /* ---------- Text ---------- */
  function md(src) {
    if (window.marked) return marked.parse(src);
    return '<p>' + esc(src).replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>') + '</p>';
  }

  // Keep indentation and spacing: Markdown would otherwise strip leading spaces.
  function prepBody(src) {
    return src
      .replace(/^[ \t]+(?=\S)/gm, m => '\u00a0'.repeat(m.replace(/\t/g, '    ').length))
      .replace(/(\S) {2,}/g, (m, a) => a + '\u00a0'.repeat(m.length - 1));
  }

  function fmtDate(s) {
    const d = new Date(s + 'T00:00:00');
    return isNaN(d) ? s : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function firstLine(p) {
    if (p.excerpt) return p.excerpt;
    const l = (p.body || '').split('\n').find(x => x.trim());
    return l ? l.replace(/[*_>#`]/g, '').trim() : '';
  }

  /* ---------- Theme & size ---------- */
  const currentTheme = () => root.getAttribute('data-theme') || 'light';
  const currentSize = () => root.getAttribute('data-size') || 'medium';

  function markColor(type) {
    return getComputedStyle(root).getPropertyValue(type === 'highlight' ? '--mark-hl' : '--mark').trim();
  }

  function syncPressed() {
    document.querySelectorAll('[data-theme-btn]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.themeBtn === currentTheme())));
    document.querySelectorAll('[data-size-btn]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.sizeBtn === currentSize())));
  }

  function setTheme(t) {
    root.setAttribute('data-theme', t);
    store.set('poems-theme', t);
    syncPressed();
    annotations.forEach(x => { try { x.a.color = markColor(x.type); } catch (e) {} });
    syncGiscus();
  }

  function setSize(s) {
    root.setAttribute('data-size', s);
    store.set('poems-size', s);
    syncPressed();
    // text reflowed, so re-draw the hand-drawn marks in the right places
    annotations.forEach(x => { try { if (x.a.isShowing()) { x.a.hide(); x.a.show(); } } catch (e) {} });
  }

  document.querySelectorAll('[data-theme-btn]').forEach(b => b.addEventListener('click', () => setTheme(b.dataset.themeBtn)));
  document.querySelectorAll('[data-size-btn]').forEach(b => b.addEventListener('click', () => setSize(b.dataset.sizeBtn)));

  /* ---------- Poet notes (rough-notation + margin note) ---------- */
  const pop = document.createElement('div');
  pop.className = 'note-pop';
  pop.id = 'note-pop';
  pop.setAttribute('role', 'tooltip');
  document.body.appendChild(pop);

  function showNote(el) {
    pop.textContent = el.dataset.note;
    const r = el.getClientRects()[0] || el.getBoundingClientRect();
    const pr = pop.getBoundingClientRect();
    let left = r.left + r.width / 2 - pr.width / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - pr.width - 8));
    let top = r.top - pr.height - 10;
    if (top < 8) top = r.bottom + 10;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    pop.classList.add('on');
    el.setAttribute('aria-describedby', 'note-pop');
    activeNote = el;
  }

  function hideNote() {
    pop.classList.remove('on');
    if (activeNote) activeNote.removeAttribute('aria-describedby');
    activeNote = null;
  }

  app.addEventListener('mouseover', e => { const t = e.target.closest('.note-target'); if (t) showNote(t); });
  app.addEventListener('mouseout', e => {
    const t = e.target.closest('.note-target');
    if (t && !t.contains(e.relatedTarget)) hideNote();
  });
  app.addEventListener('focusin', e => { const t = e.target.closest('.note-target'); if (t) showNote(t); });
  app.addEventListener('focusout', e => { if (e.target.closest('.note-target')) hideNote(); });
  app.addEventListener('click', e => { const t = e.target.closest('.note-target'); if (t) showNote(t); });
  document.addEventListener('click', e => { if (!e.target.closest('.note-target')) hideNote(); });
  window.addEventListener('scroll', hideNote, { passive: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideNote(); });

  // Wrap the first occurrence of `needle` inside a <span> without touching the rest.
  function wrapText(container, needle) {
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const i = node.nodeValue.indexOf(needle);
      if (i === -1) continue;
      const range = document.createRange();
      range.setStart(node, i);
      range.setEnd(node, i + needle.length);
      const span = document.createElement('span');
      span.className = 'note-target';
      range.surroundContents(span);
      return span;
    }
    return null;
  }

  function applyNotes(poem, container) {
    (poem.notes || []).forEach(n => {
      const span = wrapText(container, n.line);
      if (!span) { console.warn('Poet note not matched (check the exact text):', n.line); return; }
      span.dataset.note = n.note;
      span.tabIndex = 0;
      if (!window.RoughNotation) { span.classList.add('plain'); return; }
      const type = n.type === 'highlight' ? 'highlight' : 'underline';
      const a = RoughNotation.annotate(span, {
        type,
        color: markColor(type),
        strokeWidth: 2,
        padding: type === 'highlight' ? 3 : 2,
        multiline: true,
        iterations: 2,
        animate: !reduceMotion,
        animationDuration: 900
      });
      span._a = a;
      annotations.push({ a, type });
      if (observer) observer.observe(span); else a.show();
    });
  }

  /* ---------- Audio (howler.js) ---------- */
  const fmtTime = t => { t = Math.max(0, t || 0); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); };

  function stopAudio() {
    cancelAnimationFrame(raf);
    if (sound) { sound.unload(); sound = null; }
  }

  function mountAudio(src, host) {
    if (!window.Howl) { host.innerHTML = '<span class="audio-msg">Audio player unavailable.</span>'; return; }
    host.innerHTML =
      '<button type="button" class="play" aria-label="Play audio">Listen</button>' +
      '<input class="seek" type="range" min="0" max="1000" value="0" aria-label="Seek" disabled>' +
      '<span class="time">0:00 / 0:00</span>';
    const btn = $('.play', host), seek = $('.seek', host), time = $('.time', host);
    const setPlaying = on => {
      btn.textContent = on ? 'Pause' : 'Listen';
      btn.setAttribute('aria-label', on ? 'Pause audio' : 'Play audio');
    };
    const tick = () => {
      if (!sound) return;
      const d = sound.duration() || 0, t = sound.seek() || 0;
      if (d) seek.value = Math.round(t / d * 1000);
      time.textContent = fmtTime(t) + ' / ' + fmtTime(d);
      if (sound.playing()) raf = requestAnimationFrame(tick);
    };
    const fail = () => { host.innerHTML = '<span class="audio-msg">Audio file not found: ' + esc(src) + '</span>'; };

    sound = new Howl({
      src: [src],
      html5: true,
      onload() { seek.disabled = false; tick(); },
      onplay() { setPlaying(true); raf = requestAnimationFrame(tick); },
      onpause() { setPlaying(false); },
      onstop() { setPlaying(false); },
      onend() { setPlaying(false); seek.value = 0; tick(); },
      onloaderror: fail,
      onplayerror: fail
    });
    btn.addEventListener('click', () => { if (sound) (sound.playing() ? sound.pause() : sound.play()); });
    seek.addEventListener('input', () => {
      const d = sound && sound.duration();
      if (d) { sound.seek(seek.value / 1000 * d); tick(); }
    });
  }

  /* ---------- Comments (giscus) ---------- */
  const giscusTheme = () => (currentTheme() === 'dark' ? 'dark' : 'light');

  function syncGiscus() {
    const frame = $('iframe.giscus-frame');
    if (frame && frame.contentWindow) {
      frame.contentWindow.postMessage({ giscus: { setConfig: { theme: giscusTheme() } } }, 'https://giscus.app');
    }
  }

  function mountComments(poem, host) {
    if (!GISCUS.repo || !GISCUS.repoId || !GISCUS.categoryId) {
      host.innerHTML =
        '<div class="comments-placeholder">Reader reactions and comments will appear here. ' +
        'To turn them on, paste your repo details into the <code>GISCUS</code> block at the top of <code>app.js</code>.</div>';
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://giscus.app/client.js';
    s.async = true;
    s.crossOrigin = 'anonymous';
    const attrs = {
      'data-repo': GISCUS.repo,
      'data-repo-id': GISCUS.repoId,
      'data-category': GISCUS.category,
      'data-category-id': GISCUS.categoryId,
      'data-mapping': 'specific',      // one discussion per poem...
      'data-term': poem.slug,          // ...named after its slug
      'data-strict': '0',
      'data-reactions-enabled': '1',
      'data-emit-metadata': '0',
      'data-input-position': 'top',
      'data-theme': giscusTheme(),
      'data-lang': 'en',
      'data-loading': 'lazy'
    };
    Object.keys(attrs).forEach(k => s.setAttribute(k, attrs[k]));
    host.appendChild(s);
  }

  /* ---------- Views ---------- */
  function teardown() {
    if (typed) { typed.destroy(); typed = null; }
    stopAudio();
    annotations.forEach(x => { try { x.a.remove(); } catch (e) {} });
    annotations = [];
    if (observer) { observer.disconnect(); observer = null; }
    hideNote();
  }

  function renderIndex() {
    document.title = SITE.title;
    const items = POEMS.map(p =>
      '<li><a href="#' + esc(p.slug) + '">' +
        '<span class="t">' + esc(p.title) + '</span>' +
        (p.date ? '<span class="d">' + esc(fmtDate(p.date)) + '</span>' : '') +
        '<span class="e">' + esc(firstLine(p)) + '</span>' +
      '</a></li>'
    ).join('');
    app.innerHTML =
      '<section>' +
        '<h1 class="site-title">' + esc(SITE.title) + '</h1>' +
        (SITE.tagline ? '<p class="tagline">' + esc(SITE.tagline) + '</p>' : '') +
        (SITE.author ? '<p class="byline">by ' + esc(SITE.author) + '</p>' : '') +
      '</section>' +
      (POEMS.length
        ? '<ol class="poem-list">' + items + '</ol>'
        : '<p class="empty">No poems yet. Add one to <code>poems.js</code>.</p>');
  }

  function renderMissing(slug) {
    document.title = 'Poem not found · ' + SITE.title;
    app.innerHTML =
      '<a class="back" href="#">Back to all poems</a>' +
      '<h1 class="site-title" style="font-size:2.2rem">Poem not found</h1>' +
      '<p class="tagline">There is no poem at “' + esc(slug) + '”. Check the link, or pick one from the list.</p>';
  }

  function pagerLink(p, cls, label) {
    return '<a class="' + cls + '" href="#' + esc(p.slug) + '"><small>' + label + '</small>' +
      '<span class="title">' + esc(p.title) + '</span></a>';
  }

  function renderPoem(i) {
    const p = POEMS[i], prev = POEMS[i - 1], next = POEMS[i + 1];
    document.title = p.title + ' · ' + SITE.title;

    app.innerHTML =
      '<article class="poem">' +
        '<a class="back" href="#">Back to all poems</a>' +
        '<header class="poem-head">' +
          '<h1 aria-label="' + esc(p.title) + '"><span class="ghost" aria-hidden="true">' + esc(p.title) + '</span>' +
            '<span class="typed" aria-hidden="true"></span></h1>' +
          (p.date ? '<p class="meta">' + esc(fmtDate(p.date)) + '</p>' : '') +
          (p.epigraph ? '<blockquote class="epigraph">' + md(p.epigraph) + '</blockquote>' : '') +
        '</header>' +
        (p.audio ? '<div class="audio" id="audio"></div>' : '') +
        '<div class="poem-body" id="poem-body">' + md(prepBody(p.body || '')) + '</div>' +
        '<div class="poem-tools"><button type="button" class="btn" id="copy">Copy link</button></div>' +
        '<nav class="pager" aria-label="More poems">' +
          (prev ? pagerLink(prev, 'prev', 'Previous') : '<span></span>') +
          (next ? pagerLink(next, 'next', 'Next') : '') +
        '</nav>' +
        '<section class="comments" aria-labelledby="comments-h"><h2 id="comments-h">Comments</h2><div id="comments"></div></section>' +
      '</article>';

    // Title typewriter
    const target = $('.typed', app);
    if (window.Typed && !reduceMotion) {
      typed = new Typed(target, {
        strings: [p.title],
        typeSpeed: 45,
        startDelay: 150,
        contentType: 'null',
        showCursor: true,
        cursorChar: '|',
        onComplete: self => { if (self.cursor) self.cursor.remove(); }
      });
    } else {
      target.textContent = p.title;
    }

    // Stanza reveals
    const body = $('#poem-body');
    Array.prototype.forEach.call(body.children, el => el.setAttribute('data-aos', 'fade'));

    // Poet notes
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (en.isIntersecting) { en.target._a.show(); observer.unobserve(en.target); }
        });
      }, { threshold: 0.6 });
    }
    applyNotes(p, body);
    if (window.AOS) AOS.refreshHard();

    // Audio, copy link, comments
    if (p.audio) mountAudio(p.audio, $('#audio'));
    $('#copy').addEventListener('click', e => copyLink(p.slug, e.currentTarget));
    mountComments(p, $('#comments'));
  }

  /* ---------- Copy link ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise((resolve, reject) => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }

  function copyLink(slug, btn) {
    const url = location.href.split('#')[0] + '#' + slug;
    const done = label => {
      btn.textContent = label;
      clearTimeout(btn._t);
      btn._t = setTimeout(() => { btn.textContent = 'Copy link'; }, 1800);
    };
    copyText(url).then(() => done('Copied!'), () => { window.prompt('Copy this link:', url); done('Copy link'); });
  }

  /* ---------- Router ---------- */
  function route() {
    let slug = '';
    try { slug = decodeURIComponent(location.hash.slice(1)); } catch (e) { slug = location.hash.slice(1); }
    teardown();
    if (!slug) renderIndex();
    else {
      const i = POEMS.findIndex(p => p.slug === slug);
      if (i < 0) renderMissing(slug); else renderPoem(i);
    }
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }

  /* ---------- Start ---------- */
  $('#brand').textContent = SITE.title;
  $('#footer').textContent = '© ' + new Date().getFullYear() + (SITE.author ? ' ' + SITE.author : '');
  syncPressed();
  window.addEventListener('hashchange', route);
  route();
})();
