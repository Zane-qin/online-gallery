/**
 * 嵌入适配层（embed.js）
 * ---------------------------------------------------------------------------
 * 仅在画廊被 iframe 嵌入到其他网站时生效；独立访问时直接返回，不做任何事。
 *
 * 必须在 app.js 之前引入（app.js 会读取下面设置的 __GALLERY_EMBEDDED__）。
 *
 * 职责：
 *   1. 标记嵌入模式，供 app.js 判断是否启用「滚轮到边界时放行」，
 *      避免访客在画廊区域滚动时把宿主页面卡住（滚动陷阱）。
 *   2. 向宿主页面发送状态消息（可选），宿主可用于埋点或自定义交互。
 *
 * 留言墙的云端/本机降级逻辑在 guestbook.js 内部实现，不在这里处理。
 */

;(function () {
  'use strict'

  var isEmbedded = false
  try {
    isEmbedded = window.self !== window.top
  } catch (e) {
    // 跨域访问 window.top 抛错，说明确实在 iframe 中
    isEmbedded = true
  }

  // 独立访问：完全不介入，保持原有行为
  if (!isEmbedded) return

  window.__GALLERY_EMBEDDED__ = true

  /* ---------- 向宿主页面发消息 ---------- */

  function notify(type, detail) {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          { source: 'yiyi-gallery', type: type, detail: detail || null },
          '*'
        )
      }
    } catch (e) {
      // 宿主页面不可访问时忽略
    }
  }

  window.__galleryNotify = notify

  /* ---------- 画廊就绪 ---------- */

  window.addEventListener('load', function () {
    setTimeout(function () {
      notify('ready', {
        works: document.querySelectorAll('.product').length,
        embedded: true,
      })
    }, 300)
  })

  /* ---------- 详情开合 ---------- */

  document.addEventListener('click', function () {
    setTimeout(function () {
      var open = document.body.classList.contains('details-open')
      var title = document.querySelector('.details__title p.is-active')
      notify('detail', {
        open: open,
        title: open && title ? title.textContent.trim() : null,
      })
    }, 120)
  })

  /* ---------- 留言墙开合 ---------- */

  var gb = document.getElementById('guestbook')
  if (gb) {
    var lastOpen = false
    setInterval(function () {
      var open = gb.classList.contains('is-open')
      if (open !== lastOpen) {
        lastOpen = open
        notify('guestbook', {
          open: open,
          mode: window.__GUESTBOOK_MODE__ || null,
        })
      }
    }, 300)
  }
})()
