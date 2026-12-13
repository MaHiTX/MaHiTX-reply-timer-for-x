(function () {
  'use strict';

  var DEFAULTS = { lock: true, bar: true, seconds: 30 };
  var SEL = '[data-testid="tweetButton"], [data-testid="tweetButtonInline"]';
  var settings = { lock: true, bar: true, seconds: 30 };
  var lastReplyAt = 0;
  var wasWaiting = false;
  var doneUntil = 0;
  var bar = null, labelEl = null, secEl = null, fillEl = null;

  try {
    chrome.storage.sync.get(DEFAULTS, function (s) { settings = s; });
    chrome.storage.local.get({ lastReplyAt: 0 }, function (d) { lastReplyAt = d.lastReplyAt || 0; });
    chrome.storage.onChanged.addListener(function (changes, area) {
      if (area === 'sync') {
        for (var k in changes) settings[k] = changes[k].newValue;
      }
      if (area === 'local' && changes.lastReplyAt) {
        lastReplyAt = changes.lastReplyAt.newValue || 0;
      }
    });
  } catch (e) {}

  function remaining() {
    return Math.max(0, lastReplyAt + settings.seconds * 1000 - Date.now());
  }

  function isReply(btn) {
    return (btn.textContent || '').trim().toLowerCase() === 'reply';
  }

  function isDisabled(btn) {
    return btn.disabled || btn.getAttribute('aria-disabled') === 'true';
  }

  function startTimer() {
    lastReplyAt = Date.now();
    try { chrome.storage.local.set({ lastReplyAt: lastReplyAt }); } catch (e) {}
  }

  function block(e) {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  }

  // Click on a Reply button
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest(SEL);
    if (!btn || !isReply(btn)) return;
    if (settings.lock && remaining() > 0) { block(e); return; }
    if (isDisabled(btn)) return;
    startTimer();
  }, true);

  // Ctrl/Cmd + Enter shortcut
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey)) return;
    var scope = document.querySelector('[role="dialog"]') || document;
    var btns = scope.querySelectorAll(SEL);
    var btn = null;
    for (var i = 0; i < btns.length; i++) {
      if (isReply(btns[i])) { btn = btns[i]; break; }
    }
    if (!btn) return;
    if (settings.lock && remaining() > 0) { block(e); return; }
    if (isDisabled(btn)) return;
    startTimer();
  }, true);

  function ensureBar() {
    if (bar) return;
    bar = document.createElement('div');
    bar.id = 'rt-bar';
    bar.innerHTML =
      '<div class="rt-top"><span class="rt-label"></span><span class="rt-sec"></span></div>' +
      '<div class="rt-track"><div class="rt-fill"></div></div>';
    document.documentElement.appendChild(bar);
    labelEl = bar.querySelector('.rt-label');
    secEl = bar.querySelector('.rt-sec');
    fillEl = bar.querySelector('.rt-fill');
  }

  function clearBtn(b) {
    b.classList.remove('rt-waiting', 'rt-locked');
    b.removeAttribute('data-rt');
  }

  function tick() {
    var rem = remaining();
    var waiting = rem > 0;
    var secs = Math.ceil(rem / 1000);

    var btns = document.querySelectorAll(SEL);
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (!isReply(b) || !waiting) { clearBtn(b); continue; }
      b.classList.add('rt-waiting');
      b.setAttribute('data-rt', secs + 's');
      if (settings.lock) b.classList.add('rt-locked');
      else b.classList.remove('rt-locked');
    }

    if (waiting) wasWaiting = true;
    else if (wasWaiting) { wasWaiting = false; doneUntil = Date.now() + 3000; }

    if (!settings.bar) { if (bar) bar.classList.remove('rt-show'); return; }

    ensureBar();
    if (waiting) {
      bar.classList.add('rt-show');
      bar.classList.remove('rt-done');
      labelEl.textContent = 'Reply timer';
      secEl.textContent = secs + 's';
      fillEl.style.width = (100 - (rem / (settings.seconds * 1000)) * 100) + '%';
    } else if (Date.now() < doneUntil) {
      bar.classList.add('rt-show', 'rt-done');
      labelEl.textContent = '\u2713 Ready to reply';
      secEl.textContent = '';
      fillEl.style.width = '100%';
    } else {
      bar.classList.remove('rt-show');
    }
  }

  setInterval(tick, 250);
})();
