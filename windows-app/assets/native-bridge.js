/* SAND admin app bridge: runs inside the APK before app.js.
   Keeps the panel's own behaviour, but routes the things a WebView cannot do
   (file downloads, printing, new windows, service worker, push) to the native app. */
(function () {
  if (window.__SAND_APP_BRIDGE__) return;
  window.__SAND_APP_BRIDGE__ = 1;
  var N = window.SandAdminNative || null;
  window.__SAND_NATIVE__ = !!N;

  /* 1. no service worker inside the app (push is native FCM) */
  try {
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        register: function () { return Promise.reject(new Error('disabled')); },
        ready: new Promise(function () {}),
        getRegistration: function () { return Promise.resolve(undefined); },
        getRegistrations: function () { return Promise.resolve([]); },
        addEventListener: function () {}, removeEventListener: function () {},
        startMessages: function () {}, controller: null
      }
    });
  } catch (e) {}

  /* 2. SandPush -> native notifications */
  window.SandPush = {
    init: function () { try { if (N && N.requestNotifications) N.requestNotifications(); } catch (e) {} },
    enable: function () { try { if (N && N.requestNotifications) N.requestNotifications(); } catch (e) {} return Promise.resolve({ ok: true }); }
  };

  /* 3. downloads: blob:/data: anchors get saved by the app */
  function toB64(blob, cb) {
    var r = new FileReader();
    r.onloadend = function () { var s = String(r.result || ''); cb(s.slice(s.indexOf(',') + 1)); };
    r.readAsDataURL(blob);
  }
  function say(m) { try { if (window.toast) window.toast(m); } catch (e) {} }
  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    try {
      var href = this.getAttribute('href') || '', name = this.getAttribute('download');
      if (name && /^(blob:|data:)/i.test(href) && N && N.saveFile) {
        fetch(href).then(function (r) { return r.blob(); }).then(function (bl) {
          toB64(bl, function (data) { N.saveFile(String(name), bl.type || 'application/octet-stream', data); });
        }).catch(function () { say('تعذّر تنزيل الملف'); });
        return;
      }
    } catch (e) {}
    return origClick.apply(this, arguments);
  };

  /* 4. printing */
  window.print = function () { if (N && N.printPage) N.printPage(); else say('الطباعة غير متاحة'); };
  function patchFrames() {
    var fs = document.querySelectorAll('iframe');
    for (var i = 0; i < fs.length; i++) {
      (function (f) {
        try {
          if (f.__sandPatched || !f.contentWindow) return;
          f.__sandPatched = 1;
          f.contentWindow.print = function () {
            var html = '';
            try { html = f.contentDocument.documentElement.outerHTML; } catch (e) {}
            if (html && N && N.printHtml) N.printHtml(html); else window.print();
          };
        } catch (e) {}
      })(fs[i]);
    }
  }
  setInterval(patchFrames, 1200);
  document.addEventListener('DOMContentLoaded', patchFrames);

  /* 5. window.open: links go outside, blank print windows are captured and printed */
  var realOpen = window.open;
  window.open = function (url) {
    if (url) { if (N && N.openExternal) { N.openExternal(String(url)); return null; } return realOpen.apply(window, arguments); }
    var buf = '';
    var fake = {
      closed: false,
      focus: function () {},
      close: function () {},
      location: {
        set href(v) { if (N && N.openExternal) N.openExternal(String(v)); },
        get href() { return 'about:blank'; },
        assign: function (v) { if (N && N.openExternal) N.openExternal(String(v)); },
        replace: function (v) { if (N && N.openExternal) N.openExternal(String(v)); }
      },
      print: function () { if (N && N.printHtml) N.printHtml(buf); },
      document: {
        open: function () {},
        write: function (s) { buf += s; },
        writeln: function (s) { buf += s + '\n'; },
        close: function () {
          setTimeout(function () {
            if (/window\.print\s*\(/.test(buf)) { if (N && N.printHtml) N.printHtml(buf); }
          }, 250);
        },
        body: null
      }
    };
    return fake;
  };

  /* 6. admin token -> native (so the device can be registered for push) */
  try {
    var origSet = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      origSet.call(this, k, v);
      try { if (k === 'sand-admin-token' && N && N.onToken) N.onToken(v || ''); } catch (e) {}
    };
  } catch (e) {}
  document.addEventListener('DOMContentLoaded', function () {
    try { var t = localStorage.getItem('sand-admin-token'); if (t && N && N.onToken) N.onToken(t); } catch (e) {}
  });
})();
