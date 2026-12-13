(function () {
  'use strict';

  var DEFAULTS = { lock: true, bar: true, seconds: 30 };
  function $(id) { return document.getElementById(id); }

  function clampSeconds(v) {
    var n = parseInt(v, 10);
    if (isNaN(n)) n = 30;
    return Math.min(120, Math.max(5, n));
  }

  chrome.storage.sync.get(DEFAULTS, function (s) {
    $('lock').checked = s.lock;
    $('bar').checked = s.bar;
    $('seconds').value = s.seconds;
  });

  $('lock').addEventListener('change', function () {
    chrome.storage.sync.set({ lock: $('lock').checked });
  });
  $('bar').addEventListener('change', function () {
    chrome.storage.sync.set({ bar: $('bar').checked });
  });
  $('seconds').addEventListener('change', function () {
    var n = clampSeconds($('seconds').value);
    $('seconds').value = n;
    chrome.storage.sync.set({ seconds: n });
  });

  $('reset').addEventListener('click', function () {
    chrome.storage.local.set({ lastReplyAt: 0 }, refresh);
  });

  function refresh() {
    chrome.storage.local.get({ lastReplyAt: 0 }, function (d) {
      var total = clampSeconds($('seconds').value) * 1000;
      var rem = Math.max(0, (d.lastReplyAt || 0) + total - Date.now());
      var st = $('status');
      if (rem > 0) {
        st.className = 'status waiting';
        st.textContent = 'Wait ' + Math.ceil(rem / 1000) + 's';
      } else {
        st.className = 'status ready';
        st.textContent = 'Ready to reply';
      }
    });
  }

  refresh();
  setInterval(refresh, 250);
})();
