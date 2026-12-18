// Likes and comments for the picture on screen.
// Every picture keeps its own thread: the key is the image number, so
// "img/8.jpg" and "img/20.jpg" never share a count. Data lives in this
// browser's localStorage.

(function () {
  var STORE = 'hummingbird:talk:v1';
  var LIKED = 'hummingbird:liked:v1';
  var MINE = 'hummingbird:mine:v1';
  var NAME = 'hummingbird:name:v1';

  var root = document.getElementById('talk');
  if (!root) return;

  var likeBtn = document.getElementById('likeBtn');
  var likeNum = document.getElementById('likeNum');
  var countEl = document.getElementById('talkCount');
  var form = document.getElementById('talkForm');
  var nameEl = document.getElementById('talkName');
  var textEl = document.getElementById('talkText');
  var tipEl = document.getElementById('talkTip');
  var listEl = document.getElementById('talkList');
  var emptyEl = document.getElementById('talkEmpty');
  var topEl = document.getElementById('talkTop');

  // Which picture is this page showing? ?img= wins, otherwise read the src.
  var key = new URLSearchParams(window.location.search).get('img');
  if (!key) {
    var art = document.getElementById('workArt');
    var m = art && /img\/(\d+)\./.exec(art.getAttribute('src') || '');
    key = m ? m[1] : '0';
  }
  key = String(key);

  var read = function (name) {
    try {
      var raw = window.localStorage.getItem(name);
      var data = raw ? JSON.parse(raw) : {};
      return data && typeof data === 'object' ? data : {};
    } catch (err) {
      return {};
    }
  };

  var write = function (name, data) {
    try {
      window.localStorage.setItem(name, JSON.stringify(data));
      return true;
    } catch (err) {
      return false;
    }
  };

  var all = read(STORE);
  var liked = read(LIKED);   // picture key -> 1 when this browser liked it
  var mine = read(MINE);     // comment id -> 1 when this browser wrote it

  var thread = all[key] && typeof all[key] === 'object' ? all[key] : {};
  if (!Array.isArray(thread.comments)) thread.comments = [];
  if (typeof thread.likes !== 'number') thread.likes = 0;

  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  var stamp = function (ts) {
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    var now = new Date();
    var date = pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    if (d.getFullYear() !== now.getFullYear()) date = d.getFullYear() + '-' + date;
    return date + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  };

  var say = function (message) {
    if (!tipEl) return;
    tipEl.textContent = message || '';
  };

  var renderLikes = function () {
    if (likeNum) likeNum.textContent = String(thread.likes);
    var on = !!liked[key];
    if (likeBtn) {
      likeBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      likeBtn.classList.toggle('is-on', on);
    }
  };

  var renderComments = function () {
    if (!listEl) return;
    listEl.textContent = '';

    var items = thread.comments.slice().reverse(); // newest first
    items.forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'work-talk__item';

      var head = document.createElement('div');
      head.className = 'work-talk__meta';

      var who = document.createElement('span');
      who.className = 'work-talk__who';
      who.textContent = item.name || '匿名';

      var when = document.createElement('span');
      when.className = 'work-talk__when';
      when.textContent = stamp(item.ts);

      head.appendChild(who);
      head.appendChild(when);

      if (item.id && mine[item.id]) {
        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'work-talk__del';
        del.textContent = '删除';
        del.addEventListener('click', function () {
          thread.comments = thread.comments.filter(function (c) { return c.id !== item.id; });
          delete mine[item.id];
          all[key] = thread;
          write(STORE, all);
          write(MINE, mine);
          renderComments();
        });
        head.appendChild(del);
      }

      var body = document.createElement('p');
      body.className = 'work-talk__body';
      body.textContent = item.text;

      li.appendChild(head);
      li.appendChild(body);
      listEl.appendChild(li);
    });

    if (countEl) countEl.textContent = thread.comments.length + ' 条评论';
    if (emptyEl) emptyEl.hidden = thread.comments.length > 0;
    if (listEl) listEl.hidden = thread.comments.length === 0;
  };

  if (likeBtn) {
    likeBtn.addEventListener('click', function () {
      var on = !liked[key];
      thread.likes = Math.max(0, thread.likes + (on ? 1 : -1));
      if (on) liked[key] = 1; else delete liked[key];
      all[key] = thread;
      if (!write(STORE, all) || !write(LIKED, liked)) {
        say('浏览器不允许保存，刷新后可能丢失');
      } else {
        say('');
      }
      renderLikes();
    });
  }

  if (nameEl) {
    var saved = '';
    try { saved = window.localStorage.getItem(NAME) || ''; } catch (err) { saved = ''; }
    if (saved) nameEl.value = saved;
  }

  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var text = (textEl && textEl.value || '').trim();
      if (!text) {
        say('先写下一句想法吧');
        if (textEl) textEl.focus();
        return;
      }

      var name = (nameEl && nameEl.value || '').trim().slice(0, 20) || '匿名';
      var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

      thread.comments.push({ id: id, name: name, text: text.slice(0, 600), ts: Date.now() });
      mine[id] = 1;
      all[key] = thread;

      var ok = write(STORE, all) && write(MINE, mine);
      try { window.localStorage.setItem(NAME, name); } catch (err) { /* ignore */ }

      if (textEl) textEl.value = '';
      say(ok ? '已发布' : '浏览器不允许保存，刷新后可能丢失');
      renderComments();

      if (ok) window.setTimeout(function () { say(''); }, 2600);
    });
  }

  if (topEl) {
    topEl.addEventListener('click', function (event) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  renderLikes();
  renderComments();
})();
