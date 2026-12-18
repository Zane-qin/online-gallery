// Artwork page.
// One image only: whatever picture was clicked on the grid. The intro text stays
// with its work, the caption names the picture itself. Nothing else is ever
// appended below it.

(function () {
  // img number -> [caption, alt]
  var PICTURES = {
    1: {
      1: ['白底版本', '头脑花束 · 白底版本'],
      2: ['黑底版本', '头脑花束 · 黑底版本'],
      13: ['白底版本', '头脑花束 · 白底版本'],
      14: ['黑底版本', '头脑花束 · 黑底版本']
    },
    2: {
      8: ['怎么还没有人来带我出去玩', '漫画分镜 · 怎么还没有人来带我出去玩'],
      9: ['难道还有什么流程没操作？', '漫画分镜 · 难道还有什么流程没操作？'],
      10: ['穿戴整齐，已静坐 N 分钟', '漫画分镜 · 穿戴整齐，已静坐 N 分钟'],
      11: ['穿好鞋子，就该我出去了', '漫画分镜 · 穿好鞋子，就该我出去了'],
      12: ['属实没想到，有些事还有这种自治的一天', '漫画分镜 · 属实没想到，有些事还有这种自治的一天'],
      20: ['怎么还没有人来带我出去玩', '漫画分镜 · 怎么还没有人来带我出去玩']
    },
    3: {
      3: ['雨窗', '暂停，是为了更好地播放 · 雨窗'],
      4: ['水与面孔', '暂停，是为了更好地播放 · 水与面孔'],
      5: ['海马', '暂停，是为了更好地播放 · 海马'],
      6: ['海马 · 其二', '暂停，是为了更好地播放 · 海马 · 其二'],
      7: ['树屋', '暂停，是为了更好地播放 · 树屋'],
      15: ['雨窗', '暂停，是为了更好地播放 · 雨窗'],
      16: ['水与面孔', '暂停，是为了更好地播放 · 水与面孔'],
      17: ['海马', '暂停，是为了更好地播放 · 海马'],
      18: ['海马 · 其二', '暂停，是为了更好地播放 · 海马 · 其二'],
      19: ['树屋', '暂停，是为了更好地播放 · 树屋']
    }
  };

  var root = document.querySelector('.work-single');
  var art = document.getElementById('workArt');
  var cap = document.getElementById('workCap');
  if (!root || !art) return;

  var work = String(root.getAttribute('data-work') || '');
  var set = PICTURES[work] || {};
  var wanted = new URLSearchParams(window.location.search).get('img');
  var picture = wanted && set[wanted] ? set[wanted] : null;

  if (picture) {
    art.src = 'img/' + wanted + '.jpg';
    art.alt = picture[1];
    if (cap) cap.textContent = picture[0];
  }

  // A broken picture should never leave a blank column behind.
  art.addEventListener('error', function () {
    art.style.visibility = 'hidden';
    if (cap) cap.hidden = true;
  });

  if (cap && !cap.textContent.trim()) cap.hidden = true;

  // "返回" goes back to the exact spot on the wall the picture was clicked
  // from, not to the top of the homepage. "全部作品" stays a plain link home.
  var back = document.getElementById('backLink');
  if (!back) return;

  var cameFromWall = function () {
    try {
      var ref = new URL(document.referrer);
      if (ref.origin !== window.location.origin) return false;
      return /index(-three)?\.html$/.test(ref.pathname) || ref.pathname === '/';
    } catch (err) {
      return false;
    }
  };

  var goBack = function (event) {
    if (!cameFromWall() || window.history.length < 2) return; // fall through to index.html
    event.preventDefault();
    window.history.back();

    // If the history entry cannot be used (opened in a fresh tab, etc.),
    // land on the wall anyway instead of doing nothing.
    window.setTimeout(function () {
      if (!document.hidden) window.location.href = 'index.html';
    }, 600);
  };

  back.addEventListener('click', goBack);
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    // Never yank the visitor out of the comment box while they are typing.
    var el = event.target;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
    back.click();
  });
})();
