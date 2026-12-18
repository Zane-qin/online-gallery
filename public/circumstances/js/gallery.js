/**
 * Framed art gallery interactions.
 * Click a frame to open the fullscreen viewer, browse with arrows or keyboard.
 *
 * The fullscreen spread is switched with a lightweight single-layer page turn.
 * We deliberately do NOT instantiate BookBlock here: its 3D flip clones the
 * spread into three .bb-page layers (front + back), so four full-size JPEGs
 * are composited at once — that is what produced the "several identical
 * pictures on screen" ghosting and the frame drops on large images.
 * Here only ONE .bb-item is ever painted at a time.
 */
(function () {
    'use strict';

    // ---- Cloud service: shared comments + end-user sign-in ----------------
    // Public values returned by workbuddy_cloud_service when this app's cloud
    // service was activated. publishableKey carries no permissions on its own;
    // the server enforces an exact Origin match. oauthRelayBaseUrl is required
    // by the WorkBuddy account web OAuth provider.
    var CLOUD_CONFIG = {
        endpoint: 'https://context-framed-gallery.app.workbuddy.host',
        oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
        publishableKey: 'wbpk_jVPZmR6VQDo1B5D6e509an_pemQUjybeIx5CtTeP86i4ZIDGXUqOzv4'
    };
    var COMMENT_TABLE = 'gallery_comments';
    var cloud = (window.WorkBuddyCloud && window.WorkBuddyCloud.createWorkBuddyCloud)
        ? window.WorkBuddyCloud.createWorkBuddyCloud(CLOUD_CONFIG)
        : null;
    var currentUser = null;      // signed-in end user, or null
    var authError = '';          // last OAuth failure, shown in the comment popover
    var commentCache = {};       // artwork index -> array of cloud comment rows
    var commentsReady = false;

    function fmtTime(iso) {
        var d = new Date(iso);
        if (isNaN(d.getTime())) return '';
        return (d.getMonth() + 1) + '月' + d.getDate() + '日';
    }
    // Load every shared comment once into an in-memory cache, grouped by
    // artwork. Reads are public (any visitor can see all comments, signed in
    // or not); writes/deletes are enforced server-side by RLS.
    function loadComments() {
        if (!cloud) return Promise.resolve();
        return cloud.database.from(COMMENT_TABLE)
            .select('*').order('created_at', { ascending: true })
            .then(function (res) {
                if (res.error) { console.warn('[gallery] comments load failed'); return; }
                var next = {};
                (res.data || []).forEach(function (r) {
                    var i = r.artwork_index;
                    if (!next[i]) next[i] = [];
                    next[i].push(r);
                });
                commentCache = next;
                commentsReady = true;
                figures.forEach(function (f, i) { syncBadge(i); });
                if (commentPop && commentPop._refresh) commentPop._refresh();
            });
    }
    function showAuthError(message) {
        authError = message || '登录失败，请稍后重试';
        if (commentPop && commentPop._refreshAuth) commentPop._refreshAuth();
        window.alert(authError);
    }
    function clearOAuthParams(url) {
        ['code', 'state', 'provider', 'error'].forEach(function (k) { url.searchParams.delete(k); });
        history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
    function promptSignIn() {
        if (commentPop && commentPop._askSignIn) commentPop._askSignIn();
    }
    // Start a web OAuth sign-in in the SAME tab. The SDK creates the Relay URL
    // (and the WorkBuddy PKCE proof); the callback always returns to site root
    // with the app's own query parameters preserved.
    function startOAuthSignIn(provider) {
        if (!cloud) return;
        authError = '';
        if (commentPop && commentPop._refreshAuth) commentPop._refreshAuth();
        var back = new URL(location.href);
        back.pathname = '/';
        ['code', 'state', 'provider', 'error'].forEach(function (k) { back.searchParams.delete(k); });
        cloud.auth.signInWithOAuth({ provider: provider, redirectTo: back.toString() })
            .then(function (res) {
                if (res.error) { showAuthError(res.error.message); return; }
                if (res.data && res.data.url) location.assign(res.data.url);
            })
            .catch(function (err) { showAuthError(err && err.message); });
    }
    function signInWithWorkBuddy() { startOAuthSignIn('workbuddy'); }
    function signOut() {
        if (!cloud) return;
        cloud.auth.signOut().then(function () {
            currentUser = null;
            if (commentPop && commentPop._refreshAuth) commentPop._refreshAuth();
        });
    }
    // Restore the session, or finish the WorkBuddy OAuth callback before any
    // route/identity guard would run.
    function restoreAuth() {
        if (!cloud) return loadComments();
        var url = new URL(location.href);
        var hasCallback = url.searchParams.has('code') || url.searchParams.has('error');
        if (!hasCallback) {
            return cloud.auth.getSession().then(function (res) {
                currentUser = (res && res.data && res.data.user) || null;
                return loadComments();
            }).catch(function () { return loadComments(); });
        }
        var provider = url.searchParams.get('provider');
        if (provider !== 'workbuddy') {
            showAuthError('授权回调缺少有效的登录方式，请重新登录。');
            clearOAuthParams(url);
            return loadComments();
        }
        var handler = cloud.auth.handleWorkBuddyCallback;
        if (typeof handler !== 'function') {
            showAuthError('当前登录 SDK 不支持此方式，请刷新后重试。');
            clearOAuthParams(url);
            return loadComments();
        }
        return Promise.resolve(handler.call(cloud.auth))
            .then(function (res) {
                if (res && res.error) {
                    showAuthError(res.error.message || '授权失败，请重新登录。');
                } else if (res && res.data) {
                    currentUser = res.data.user || null;
                    authError = '';
                    if (commentPop && commentPop._refreshAuth) commentPop._refreshAuth();
                } else {
                    return cloud.auth.getSession().then(function (s) {
                        currentUser = (s && s.data && s.data.user) || null;
                    });
                }
                clearOAuthParams(url);
                return loadComments();
            }).catch(function (err) {
                showAuthError(err && err.message);
                clearOAuthParams(url);
                return loadComments();
            });
    }

    var figures = [].slice.call(document.querySelectorAll('.gallery figure'));
    var items = [].slice.call(document.querySelectorAll('#bb-bookblock .bb-item'));
    var scrollWrap = document.getElementById('scroll-wrap');
    var viewer = document.getElementById('viewer');
    var viewerArt = viewer.querySelector('.artwork');
    var viewerTitle = viewer.querySelector('.viewer-info h3');
    var viewerArtist = viewer.querySelector('.viewer-info p');
    var viewerCounter = viewer.querySelector('.viewer-counter');
    var btnClose = viewer.querySelector('.viewer-close');
    var btnPrev = viewer.querySelector('.viewer-prev');
    var btnNext = viewer.querySelector('.viewer-next');
    var btnMode = document.getElementById('viewer-mode');
    var bbWrapper = document.getElementById('bb-wrapper');
    var frameWrap = document.getElementById('viewer-frame-wrap');
    var viewerFrame = frameWrap.querySelector('.frame');
    var frameBaseW = 320;
    var frameBaseH = 422;
    // Frame-mode actions reuse the exact same buttons as the gallery captions,
    // cloned once so their markup stays in one place. They live in a static
    // anchor that WRAPS #viewer-frame-wrap, as a sibling of the frame wrapper —
    // not inside it. popInFrame() animates frameWrap itself (scale + translateY)
    // on every picture change; if the buttons were its children they would ride
    // that transform, shrink/shift mid-pop and visually clip through the frame
    // on phones. The anchor carries the frame's final layout box and has no
    // transform, so the rail stays pixel-stable just outside the right edge.
    var viewerLike = null;
    var viewerComment = null;
    var sampleActions = figures[0] && figures[0].querySelector('.caption-actions');
    if (sampleActions && frameWrap) {
        var clonedActions = sampleActions.cloneNode(true);
        var oldBadges = clonedActions.querySelectorAll('.comment-count');
        for (var bi = 0; bi < oldBadges.length; bi++) oldBadges[bi].parentNode.removeChild(oldBadges[bi]);
        clonedActions.setAttribute('data-viewer', '1');
        clonedActions.className = 'caption-actions viewer-frame-actions';
        var frameAnchor = document.createElement('div');
        frameAnchor.className = 'viewer-frame-anchor';
        frameWrap.parentNode.insertBefore(frameAnchor, frameWrap);
        frameAnchor.appendChild(frameWrap);
        frameAnchor.appendChild(clonedActions);
        viewerLike = clonedActions.querySelector('.act-like');
        viewerComment = clonedActions.querySelector('.act-comment');
    }
    // Flip mode: give every spread's "作品简介" (.bb-copy) its own like/comment
    // pair. Each pair is tagged with the bb-item index so it shares the exact
    // same likes and comments as the gallery card and the frame-mode caption.
    var bbActions = [];
    if (sampleActions) {
        items.forEach(function (item, i) {
            var copy = item.querySelector('.bb-copy');
            if (!copy) { bbActions.push(null); return; }
            var acts = sampleActions.cloneNode(true);
            var badges = acts.querySelectorAll('.comment-count');
            for (var k = 0; k < badges.length; k++) badges[k].parentNode.removeChild(badges[k]);
            acts.setAttribute('data-bb-index', String(i));
            copy.appendChild(acts);
            bbActions.push({
                like: acts.querySelector('.act-like'),
                comment: acts.querySelector('.act-comment')
            });
        });
    }
    // Wrap each gallery frame in a shell and move its action pair out of the
    // caption and into that shell, as a sibling of the frame. This pins the
    // buttons to the frame's right edge, keeps them steady while the frame
    // tilts on hover, and stops a button click from opening the viewer (the
    // open handler is bound to .frame, which is no longer the button's parent).
    figures.forEach(function (fig) {
        var frame = fig.querySelector('.frame');
        var acts = fig.querySelector('.caption-actions');
        if (!frame || !acts) return;
        var shell = document.createElement('div');
        shell.className = 'frame-shell';
        fig.insertBefore(shell, frame);
        shell.appendChild(frame);
        shell.appendChild(acts);
    });

    var currentScale = 1;
    var savedScale = null;
    var popAnim = null;

    var current = 0;
    var spreadCurrent = 0;
    var scrollPos = 0;
    var isOpen = false;
    var flipMode = true;

    // Transition state. A page turn has two short phases: the old spread
    // turns out, then the new one turns in. They never overlap on screen.
    var OUT_MS = 130;
    var IN_MS = 210;
    var transitioning = false;
    var pending = 0;
    var timers = [];

    // Scale the frame uniformly, preserving its original aspect ratio.
    function fitFrame(forcedScale) {
        // Desktop keeps a wide margin so the frame never crowds the arrows.
        // On a phone the 140px margin shrank every artwork to ~250px, so use
        // nearly the full width. The right side must reserve: the vertical
        // like/comment rail (32px) + its 10px gap + the page's 10px decorative
        // stripe (.viewer::after, flush to the right edge) + breathing room —
        // ~104px total. Reserving only 80px let the rail overlap that stripe.
        var narrow = window.innerWidth <= 760 || window.innerHeight <= 500;
        var shortLandscape = window.innerHeight <= 500 && window.innerWidth > window.innerHeight;
        var availW = window.innerWidth - (narrow ? 104 : 140);
        var availH = window.innerHeight - (shortLandscape ? 150 : narrow ? 230 : 180);
        var scale = forcedScale || Math.min(availW / frameBaseW, availH / frameBaseH, 3.6);
        scale = Math.max(scale, 0.5);
        currentScale = scale;
        viewerFrame.style.width = frameBaseW + 'px';
        viewerFrame.style.height = frameBaseH + 'px';
        frameWrap.style.width = (frameBaseW * scale) + 'px';
        frameWrap.style.height = (frameBaseH * scale) + 'px';
        viewerFrame.style.transform = 'scale(' + scale + ')';
    }

    // Frame mode: picture pops in instead of swapping instantly. WAAPI keeps
    // this off the layout path (no forced reflow to restart a CSS animation),
    // and cancelling the previous animation makes fast repeated arrows cleanly
    // restart a single pop rather than queueing several.
    function popInFrame() {
        // Portrait frames are only ~half as wide as landscape ones, so a fixed
        // 8% shrink gave them half the visible travel ("the pop is too weak").
        // Normalise the start scale to ~80px of horizontal travel: every
        // artwork now pops in with the same strength. frameWrap.style.width is
        // written by fitFrame() immediately before, so no layout read here.
        var w = parseFloat(frameWrap.style.width) || 900;
        var start = Math.max(0.82, Math.min(0.92, 1 - 80 / w));
        if (frameWrap.animate) {
            if (popAnim) popAnim.cancel();
            popAnim = frameWrap.animate([
                { opacity: 0, transform: 'translateY(18px) scale(' + start + ')' },
                { opacity: 1, transform: 'translateY(0) scale(1)' }
            ], { duration: 380, easing: 'cubic-bezier(0.18, 0.72, 0.24, 1)' });
            return;
        }
        // Fallback for browsers without the Web Animations API.
        frameWrap.style.setProperty('--pop-start', start);
        frameWrap.classList.remove('is-popping');
        void frameWrap.offsetWidth;
        frameWrap.classList.add('is-popping');
    }

    // All viewer images get an async decode hint once, up front.
    items.forEach(function (it) {
        var im = it.querySelector('img');
        if (im) im.setAttribute('decoding', 'async');
    });

    // Pre-build the spread layout while the viewer is still hidden. Adding
    // .flip-mode at click time used to resize the whole book subtree from
    // 660x560 to full screen and force a ~45ms layout right on the click.
    viewer.classList.add('flip-mode');
    bbWrapper.setAttribute('aria-hidden', 'false');
    normalizeSpread(0);

    // Decode ONE image. Called on hover / touch, i.e. well before the click,
    // so the GPU decode of a 1800px JPEG is already finished by the time the
    // opening animation starts. Never called from the click handler.
    function warm(index) {
        var im = items[index] && items[index].querySelector('img');
        if (im && im.decode) im.decode().catch(function () {});
    }

    // Neighbours are decoded later, while the browser is idle — never during
    // a click or a running flip animation (a decode there stalls raster).
    var warmTimer = null;
    function warmNeighbours(index) {
        clearTimeout(warmTimer);
        warmTimer = setTimeout(function () {
            var n = items.length;
            var run = function () { warm((index + 1) % n); warm((index - 1 + n) % n); };
            if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 1500 });
            else run();
        }, 620);   // after the 0.5s opening / 0.34s page-turn animation
    }

    function clearTimers() {
        timers.forEach(function (t) { clearTimeout(t); });
        timers = [];
    }

    function normalizeSpread(index) {
        items.forEach(function (it, i) {
            it.className = 'bb-item' + (i === index ? ' is-current' : '');
        });
        spreadCurrent = index;
    }

    function cancelTransition(skipNormalize) {
        clearTimers();
        transitioning = false;
        pending = 0;
        // Opening immediately re-normalises to the clicked index, so skip the
        // redundant 20-element className pass in that case.
        if (!skipNormalize) normalizeSpread(current);
    }

    // Switch the visible spread. When animate is false (opening / mode change)
    // it is a single synchronous paint — no transition at all.
    function setSpread(index, animate, dir) {
        index = (index + items.length) % items.length;
        if (!animate) {
            clearTimers();
            transitioning = false;
            normalizeSpread(index);
            warmNeighbours(index);
            return;
        }
        if (index === spreadCurrent) return;
        if (transitioning) cancelTransition();

        transitioning = true;
        var d = dir || 1;
        var sideOut = d > 0 ? 'to-left' : 'to-right';
        var sideIn = d > 0 ? 'from-right' : 'from-left';
        var oldItem = items[spreadCurrent];
        var newItem = items[index];

        // Phase 1 — only the old page is painted, turning away and fading out.
        newItem.className = 'bb-item';
        oldItem.className = 'bb-item is-current is-out ' + sideOut;

        timers.push(setTimeout(function () {
            oldItem.className = 'bb-item';

            // Phase 2 — only the new page is painted, turning in from the side.
            newItem.className = 'bb-item is-current is-in ' + sideIn;
            void newItem.offsetWidth;                 // flush the start state
            newItem.className = 'bb-item is-current ' + sideIn;

            timers.push(setTimeout(function () {
                newItem.className = 'bb-item is-current';
                spreadCurrent = index;
                transitioning = false;
                clearTimers();
                warmNeighbours(index);

                // Presses that arrived mid-turn are merged into ONE jump, so
                // rapid key presses never produce a long chain of animations.
                if (pending !== 0) {
                    var p = pending;
                    pending = 0;
                    show(current + p, true, p > 0 ? 1 : -1);
                }
            }, IN_MS));
        }, OUT_MS));
    }

    function applyMeta(index) {
        var fig = figures[index];
        var titleText = fig.getAttribute('data-title');
        // The "画作1 / 画作2" suffix is a real element so mobile CSS can move
        // it onto its own line under the title (desktop keeps it inline).
        var suffix = titleText.match(/画作[12]$/);
        // This one caption is presented on two lines in frame mode, split
        // right after the comma (comma stays at the end of line one).
        if (titleText === '《我有如水的智慧，方能在坚硬的世界里继续向前》') {
            var commaAt = titleText.indexOf('，') + 1;
            viewerTitle.textContent = titleText.slice(0, commaAt);
            viewerTitle.appendChild(document.createElement('br'));
            viewerTitle.appendChild(document.createTextNode(titleText.slice(commaAt)));
        } else {
            viewerTitle.textContent = suffix ? titleText.slice(0, -suffix[0].length) : titleText;
        }
        if (suffix) {
            var indexTag = document.createElement('span');
            indexTag.className = 'artwork-index';
            indexTag.textContent = suffix[0];
            viewerTitle.appendChild(indexTag);
        }
        // Two artworks are meant to keep their captions on a single line in
        // frame mode too (the spread versions are handled by .title-one-line).
        viewerTitle.classList.toggle('title-one-line',
            titleText === '《分数不是我唯一的个人价值》' ||
            titleText === '《最初最坚强的生命力会枯萎吗》');
        // These captions keep every glyph (画作1 / 画作2 included) on one
        // line on phones. The spread copies carry the same class in HTML;
        // frame mode generates its caption here, so mirror it by title.
        var mobileOneLine = [
            '《强烈的竞争让我很疲惫》画作1', '《强烈的竞争让我很疲惫》画作2',
            '《喧嚣中我在寻找自我》画作1', '《喧嚣中我在寻找自我》画作2',
            '《优秀背后，孩子们或许是脆弱的“纸飞机”》',
            '《给世界最好的礼物，是真实且独一的我》画作1',
            '《给世界最好的礼物，是真实且独一的我》画作2'
        ];
        viewerTitle.classList.toggle('title-mobile-one-line',
            mobileOneLine.indexOf(titleText) !== -1);
        // Frame-mode caption subline: one continuous rule drawn in CSS under
        // the title (not four spaced dashes). Spread mode keeps its own author.
        viewerArtist.textContent = '';
        viewerArtist.classList.add('caption-rule');
        viewerCounter.textContent = (index + 1) + ' / ' + figures.length;
        syncActionState(index);
        viewer.setAttribute('data-finish', String(index % 10 + 1));
        var accent = fig.style.getPropertyValue('--frame-mid').trim() || '#a17b4e';
        viewer.style.setProperty('--viewer-accent', accent);
        frameBaseW = parseInt(fig.getAttribute('data-w'), 10) || 320;
        frameBaseH = parseInt(fig.getAttribute('data-h'), 10) || 422;

        // The frame-mode artwork is a separate hidden layer. Only touch it
        // when that mode is actually visible, otherwise every page turn would
        // trigger a pointless extra image load/decode.
        if (!flipMode) {
            viewerArt.style.backgroundImage = 'url(' + fig.getAttribute('data-art') + ')';
            savedScale = null;
            if (isOpen) {
                fitFrame();
                popInFrame();
            }
        }
    }

    function show(index, animate, dir) {
        current = (index + figures.length) % figures.length;
        applyMeta(current);
        if (flipMode) setSpread(current, !!animate, dir);
    }

    function setMode(flip) {
        cancelTransition();
        flipMode = flip;
        if (flip) {
            savedScale = currentScale;
            if (popAnim) { popAnim.cancel(); popAnim = null; }
            viewer.classList.add('flip-mode');
            bbWrapper.setAttribute('aria-hidden', 'false');
            setSpread(current, false);
        } else {
            viewer.classList.remove('flip-mode');
            bbWrapper.setAttribute('aria-hidden', 'true');
            viewerArt.style.backgroundImage = 'url(' + figures[current].getAttribute('data-art') + ')';
            // No saved scale on the first switch: compute the proper fit for
            // the current artwork instead of reusing the initial 1x (which
            // used to show a tiny 233x320 frame before the first arrow press).
            fitFrame(savedScale);
            popInFrame();
            savedScale = null;
        }
    }

    function step(delta) {
        // Fast presses during a turn are accumulated, then applied as a single
        // jump to the final page — no queued chain of 3D animations.
        if (transitioning) {
            pending += delta;
            return;
        }
        show(current + delta, true, delta > 0 ? 1 : -1);
    }

    function open(index) {
        // Read scroll position BEFORE any DOM writes — reading it after a
        // className change forces a synchronous full-document layout.
        scrollPos = window.pageYOffset || document.documentElement.scrollTop;
        cancelTransition(true);
        show(index, false);
        if (!flipMode) fitFrame();

        // Cheap scroll lock. Turning <body> into position:fixed used to
        // re-layout the whole 3000px page on every open (~43ms stall).
        document.documentElement.style.overflow = 'hidden';
        scrollWrap.classList.add('hide-overflow');

        viewer.classList.remove('hide');
        viewer.classList.add('show');
        isOpen = true;
        // Frame mode: opening a picture pops it in as well, so opening and
        // stepping through pictures use the same interaction.
        if (!flipMode) popInFrame();
    }

    function close() {
        cancelTransition();
        closeCommentPop();
        viewer.classList.remove('show');
        viewer.classList.add('hide');
        setTimeout(function () { viewer.classList.remove('hide'); }, 500);
        scrollWrap.classList.remove('hide-overflow');
        document.documentElement.style.overflow = '';
        isOpen = false;
    }

    figures.forEach(function (fig, index) {
        var openThis = function (ev) {
            ev.preventDefault();
            open(index);
        };
        fig.querySelector('.frame').addEventListener('click', openThis);

        // Decode the full-size spread while the pointer is still hovering
        // over the small frame. By click time the GPU decode is done, so the
        // viewer entrance never waits on a large JPEG.
        var warmOnHover = function () { warm(index); };
        fig.addEventListener('pointerenter', warmOnHover, { passive: true });
        fig.addEventListener('touchstart', warmOnHover, { passive: true });
    });

    // Warm the first spread immediately at load (still far away from any
    // click), plus the next two during idle time. This covers a direct tap
    // that never produced a hover event.
    warm(0);
    (function warmInitial() {
        var run = function () { warm(1); warm(2); };
        if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 2500 });
        else setTimeout(run, 500);
    })();

    window.addEventListener('resize', function () {
        if (isOpen && !flipMode) fitFrame();
    });

    // Staggered scroll-reveal for sections and gallery items.
    var reveals = [].slice.call(document.querySelectorAll('.reveal'));
    if ('IntersectionObserver' in window) {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in-view');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        reveals.forEach(function (el, i) {
            el.style.transitionDelay = (i % 4) * 0.07 + 's';
            observer.observe(el);
        });
    } else {
        reveals.forEach(function (el) { el.classList.add('in-view'); });
    }

    btnMode.addEventListener('click', function () { setMode(!flipMode); });
    bbWrapper.querySelector('.bb-nav-prev').addEventListener('click', function () { step(-1); });
    bbWrapper.querySelector('.bb-nav-next').addEventListener('click', function () { step(1); });

    btnClose.addEventListener('click', close);
    btnPrev.addEventListener('click', function () { step(-1); });
    btnNext.addEventListener('click', function () { step(1); });

    viewer.addEventListener('click', function (ev) {
        if (ev.target === viewer) close();
    });

    document.addEventListener('keydown', function (ev) {
        if (!isOpen) return;
        if (ev.key === 'Escape') close();
        if (ev.repeat) return;   // ignore OS key-repeat spam from holding a key
        if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') { ev.preventDefault(); step(-1); }
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') { ev.preventDefault(); step(1); }
    });

    var touchStartX = 0;
    var touchStartY = 0;
    viewer.addEventListener('touchstart', function (ev) {
        touchStartX = ev.changedTouches[0].clientX;
        touchStartY = ev.changedTouches[0].clientY;
    }, { passive: true });
    viewer.addEventListener('touchend', function (ev) {
        var t = ev.changedTouches[0];
        var dx = t.clientX - touchStartX;
        var dy = t.clientY - touchStartY;
        // On phones the spread copy scrolls vertically: only a clearly
        // horizontal swipe should change the artwork.
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            step(dx < 0 ? 1 : -1);
        }
    }, { passive: true });

    // Caption actions: heart to like, message bubble to comment. Both are
    // delegated from the document so all 20 captions share one handler.
    // The comment popover is a real comment area: remarks this visitor has
    // written are kept locally so they remain as history across reloads.
    var commentPop = null;
    // A visitor's chosen emoji avatar is a UI preference kept locally; the
    // posting identity itself (who wrote a comment) is the signed-in user,
    // enforced server-side via owner_id = auth.uid().
    var PROFILE_KEY = 'context-gallery-profile-v1';
    var AVATARS = ['🌸', '🍃', '☀️', '🌙', '🐝', '🦋', '🍄', '🌊'];
    function readProfile() {
        try {
            var raw = window.localStorage.getItem(PROFILE_KEY);
            var p = raw ? JSON.parse(raw) : null;
            if (p && typeof p === 'object') {
                return {
                    name: typeof p.name === 'string' ? p.name : '',
                    avatar: AVATARS.indexOf(p.avatar) >= 0 ? p.avatar : AVATARS[0]
                };
            }
        } catch (e) {}
        return { name: '', avatar: AVATARS[0] };
    }
    function writeProfile(p) {
        try { window.localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch (e) {}
    }
    function commentsFor(index) {
        return (commentCache[index] || []).slice();
    }
    // Create a comment in the cloud. owner_id is intentionally NOT sent — the
    // table's DEFAULT auth.uid() fills it and RLS rejects forgery. The nickname
    // shown is the signed-in user's name (or the visitor's chosen fallback).
    function addComment(index, name, avatar, text) {
        if (!cloud || !currentUser) return Promise.resolve({ error: true });
        return cloud.database.from(COMMENT_TABLE).insert({
            owner_name: name,
            avatar: avatar,
            artwork_index: index,
            text: text
        }).select().then(function (res) { return res; });
    }
    // Delete a comment by its cloud id. RLS guarantees only the owner's row is
    // deletable; an empty result means someone else's row was targeted.
    function deleteCommentById(id) {
        if (!cloud || !currentUser) return Promise.resolve({ data: [] });
        return cloud.database.from(COMMENT_TABLE).delete().eq('id', id).select()
            .then(function (res) { return res; });
    }
    function isMine(row) {
        return !!(currentUser && row && row.owner_id === currentUser.id);
    }
    var LIKES_KEY = 'context-gallery-likes-v1';
    function readLikes() {
        try {
            var raw = window.localStorage.getItem(LIKES_KEY);
            var obj = raw ? JSON.parse(raw) : null;
            return obj && typeof obj === 'object' ? obj : {};
        } catch (e) { return {}; }
    }
    function writeLikes(obj) {
        try { window.localStorage.setItem(LIKES_KEY, JSON.stringify(obj)); } catch (e) {}
    }
    function isLiked(index) { return !!readLikes()[index]; }
    function setLiked(index, on) {
        var likes = readLikes();
        if (on) likes[index] = true; else delete likes[index];
        writeLikes(likes);
    }
    // Resolve an action button to its artwork index. Gallery buttons sit in a
    // figure; the frame-mode caption buttons use `current`; flip-mode buttons
    // carry the exact bb-item/figure index on their wrapper.
    function actionIndex(btn) {
        if (btn && btn.closest('[data-viewer]')) return current;
        var bbWrap = btn && btn.closest ? btn.closest('[data-bb-index]') : null;
        if (bbWrap) {
            var bi = parseInt(bbWrap.getAttribute('data-bb-index'), 10);
            if (!isNaN(bi)) return bi;
        }
        var fig = btn && btn.closest ? btn.closest('figure') : null;
        var i = fig ? figures.indexOf(fig) : -1;
        if (i < 0) i = Array.prototype.indexOf.call(document.querySelectorAll('.gallery figure'), fig);
        return i;
    }
    function syncBadge(index) {
        var n = commentsFor(index).length;
        var buttons = [];
        var fig = figures[index];
        if (fig && fig.querySelector('.act-comment')) buttons.push(fig.querySelector('.act-comment'));
        if (viewerComment && index === current) buttons.push(viewerComment);
        if (bbActions[index] && bbActions[index].comment) buttons.push(bbActions[index].comment);
        buttons.forEach(function (btn) {
            btn.setAttribute('data-count', String(n));
            btn.classList.toggle('has-comments', n > 0);
            var badge = btn.querySelector('.comment-count');
            if (n > 0) {
                if (!badge) {
                    badge = document.createElement('span');
                    badge.className = 'comment-count';
                    btn.appendChild(badge);
                }
                badge.textContent = String(n);
            } else if (badge) {
                badge.remove();
            }
        });
    }
    function syncActionState(index) {
        var liked = isLiked(index);
        var fig = figures[index];
        var likeBtns = [];
        if (fig && fig.querySelector('.act-like')) likeBtns.push(fig.querySelector('.act-like'));
        if (viewerLike && index === current) likeBtns.push(viewerLike);
        if (bbActions[index] && bbActions[index].like) likeBtns.push(bbActions[index].like);
        likeBtns.forEach(function (btn) { btn.classList.toggle('is-liked', liked); });
        syncBadge(index);
    }
    function renderComments(list, index) {
        while (list.firstChild) list.removeChild(list.firstChild);
        var items = commentsFor(index);
        if (!commentsReady) {
            var loading = document.createElement('div');
            loading.className = 'comment-empty';
            loading.textContent = '正在加载评论…';
            list.appendChild(loading);
            return;
        }
        if (!items.length) {
            var empty = document.createElement('div');
            empty.className = 'comment-empty';
            empty.textContent = '还没有评论，来做第一个吧';
            list.appendChild(empty);
            return;
        }
        items.forEach(function (c) {
            var row = document.createElement('div');
            row.className = 'comment-item' + (isMine(c) ? ' is-mine' : '');
            row.setAttribute('data-id', String(c.id));
            var avatar = document.createElement('span');
            avatar.className = 'comment-avatar';
            if (c.avatar) {
                avatar.classList.add('has-emoji');
                avatar.textContent = c.avatar;
            } else {
                avatar.textContent = (c.owner_name || '访客').slice(0, 1);
            }
            var body = document.createElement('div');
            body.className = 'comment-body';
            var meta = document.createElement('div');
            meta.className = 'comment-meta';
            meta.textContent = (c.owner_name || '访客') + ' · ' + fmtTime(c.created_at);
            if (isMine(c)) {
                var mine = document.createElement('span');
                mine.className = 'comment-mine-tag';
                mine.textContent = '我';
                meta.appendChild(mine);
            }
            var text = document.createElement('div');
            text.className = 'comment-text';
            text.textContent = c.text;
            body.appendChild(meta);
            body.appendChild(text);
            row.appendChild(avatar);
            row.appendChild(body);
            list.appendChild(row);
        });
    }
    function closeCommentPop() {
        if (commentPop) {
            if (commentPop._clearPress) commentPop._clearPress();
            commentPop.remove();
            commentPop = null;
        }
    }
    // Hearts drift up out of the like button when a visitor likes a work.
    // Each particle is removed as soon as its CSS animation finishes.
    function burstHearts(btn) {
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        var r = btn.getBoundingClientRect();
        var x = window.scrollX + r.left + r.width / 2;
        var y = window.scrollY + r.top + r.height / 2;
        [-28, -17, -7, 7, 17, 28].forEach(function (dx, i) {
            var heart = document.createElement('span');
            heart.className = 'like-heart';
            var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 24 24');
            svg.setAttribute('aria-hidden', 'true');
            var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z');
            svg.appendChild(path);
            heart.appendChild(svg);
            heart.style.left = x + 'px';
            heart.style.top = y + 'px';
            heart.style.setProperty('--dx', dx + 'px');
            heart.style.setProperty('--dy', (-70 - (i % 3) * 18) + 'px');
            heart.style.setProperty('--dur', (720 + (i % 3) * 90) + 'ms');
            heart.style.setProperty('--delay', (i * 45) + 'ms');
            document.body.appendChild(heart);
            heart.addEventListener('animationend', function () { heart.remove(); }, { once: true });
            setTimeout(function () { if (heart.parentNode) heart.remove(); }, 1500);
        });
    }
    document.addEventListener('click', function (ev) {
        var t = ev.target;
        var like = t && t.closest ? t.closest('.act-like') : null;
        if (like) {
            ev.preventDefault();
            var index = actionIndex(like);
            var liked = !isLiked(index);
            setLiked(index, liked);
            syncActionState(index);
            if (liked) burstHearts(like);
            closeCommentPop();
            return;
        }
        var comment = t && t.closest ? t.closest('.act-comment') : null;
        if (comment) {
            ev.preventDefault();
            var wasOpen = commentPop && commentPop._owner === comment;
            closeCommentPop();
            if (wasOpen) return;
            var index = actionIndex(comment);
            if (index < 0) return;
            var r = comment.getBoundingClientRect();
            var pop = document.createElement('div');
            pop.className = 'caption-comment-pop';
            pop._owner = comment;
            var head = document.createElement('div');
            head.className = 'comment-head';
            head.appendChild(document.createTextNode('评论'));
            var total = document.createElement('span');
            total.className = 'comment-total';
            head.appendChild(total);
            var hint = document.createElement('span');
            hint.className = 'comment-hint';
            head.appendChild(hint);
            var list = document.createElement('div');
            list.className = 'comment-list';

            // Posting identity: logged-out state shows one WorkBuddy sign-in
            // button. Re-rendered on sign-in/sign-out via _refreshAuth.
            var profile = readProfile();
            var identity = document.createElement('div');
            identity.className = 'comment-identity';
            function renderIdentity() {
                while (identity.firstChild) identity.removeChild(identity.firstChild);
                if (!currentUser) {
                    var signInBox = document.createElement('div');
                    signInBox.className = 'identity-signin';
                    var primary = document.createElement('button');
                    primary.type = 'button';
                    primary.className = 'workbuddy-login-btn';
                    primary.textContent = '使用 WorkBuddy 登录';
                    primary.addEventListener('click', function (e) {
                        e.stopPropagation();
                        signInWithWorkBuddy();
                    });
                    signInBox.appendChild(primary);
                    if (authError) {
                        var err = document.createElement('div');
                        err.className = 'identity-signin-error';
                        err.textContent = authError;
                        signInBox.appendChild(err);
                    }
                    identity.appendChild(signInBox);
                    return;
                }
                var who = document.createElement('div');
                who.className = 'identity-signed';
                var whoName = document.createElement('span');
                whoName.className = 'identity-name';
                whoName.textContent = currentUser.name || '已登录用户';
                var logout = document.createElement('button');
                logout.type = 'button';
                logout.className = 'identity-logout';
                logout.textContent = '退出';
                logout.addEventListener('click', function (e) { e.stopPropagation(); signOut(); });
                who.appendChild(whoName);
                who.appendChild(logout);
                identity.appendChild(who);

                var idLabel = document.createElement('div');
                idLabel.className = 'identity-label';
                idLabel.textContent = '选个头像（昵称来自登录账号）';
                var idRow = document.createElement('div');
                idRow.className = 'identity-row';
                var avatarPicker = document.createElement('div');
                avatarPicker.className = 'avatar-picker';
                var avatarBtns = [];
                AVATARS.forEach(function (a) {
                    var b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'avatar-option' + (a === profile.avatar ? ' is-selected' : '');
                    b.textContent = a;
                    b.setAttribute('aria-label', '选择头像 ' + a);
                    b.addEventListener('click', function (e) {
                        e.stopPropagation();
                        profile.avatar = a;
                        writeProfile(profile);
                        avatarBtns.forEach(function (other) { other.classList.toggle('is-selected', other === b); });
                    });
                    avatarBtns.push(b);
                    avatarPicker.appendChild(b);
                });
                idRow.appendChild(avatarPicker);
                identity.appendChild(idLabel);
                identity.appendChild(idRow);
            }

            var compose = document.createElement('div');
            compose.className = 'comment-compose';
            var input = document.createElement('input');
            input.type = 'text';
            input.placeholder = '写下你的评论…';
            input.maxLength = 120;
            var send = document.createElement('button');
            send.type = 'button';
            send.textContent = '发送';
            function refresh() {
                var n = commentsFor(index).length;
                total.textContent = n ? '(' + n + ')' : '';
                renderComments(list, index);
                syncBadge(index);
            }
            function refreshAuth() {
                renderIdentity();
                hint.textContent = currentUser ? '长按自己的评论删除' : '登录后才可以发表评论';
                var signedIn = !!currentUser;
                input.disabled = !signedIn;
                send.disabled = !signedIn;
                input.placeholder = signedIn ? '写下你的评论…' : '登录后发表评论';
            }
            function submit() {
                if (!currentUser) { signInWithWorkBuddy(); return; }
                var text = input.value.trim();
                if (!text) { input.focus(); return; }
                var name = currentUser.name || '已登录用户';
                send.disabled = true;
                addComment(index, name, profile.avatar, text).then(function (res) {
                    send.disabled = false;
                    if (res.error) { alert('发表失败，请稍后重试'); return; }
                    input.value = '';
                    return loadComments().then(function () {
                        refresh();
                        list.scrollTop = list.scrollHeight;
                        input.focus();
                    });
                });
            }
            // Long-press a comment to delete it (600ms), with an undo strip so
            // an accidental press can be reversed. Only comments written by the
            // signed-in user carry .is-mine and respond; other people's rows are
            // never deletable from this client (and RLS blocks it server-side).
            var undoBar = null;
            var undoTimer = null;
            function showUndo(removed) {
                if (undoTimer) { clearTimeout(undoTimer); undoTimer = null; }
                if (undoBar && undoBar.parentNode) undoBar.parentNode.removeChild(undoBar);
                undoBar = document.createElement('div');
                undoBar.className = 'comment-undo';
                var msg = document.createElement('span');
                msg.textContent = '已删除评论';
                var undoBtn = document.createElement('button');
                undoBtn.type = 'button';
                undoBtn.textContent = '撤销';
                undoBtn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    // Restore by re-posting the same text under this identity;
                    // the cloud row gets a fresh id, which is fine.
                    addComment(index, removed.owner_name || (currentUser && currentUser.name) || '已登录用户',
                        removed.avatar || profile.avatar, removed.text).then(function (res) {
                        if (!res.error) loadComments().then(refresh);
                    });
                    if (undoBar && undoBar.parentNode) undoBar.parentNode.removeChild(undoBar);
                    undoBar = null;
                    if (undoTimer) { clearTimeout(undoTimer); undoTimer = null; }
                });
                undoBar.appendChild(msg);
                undoBar.appendChild(undoBtn);
                list.parentNode.insertBefore(undoBar, list.nextSibling);
                undoTimer = setTimeout(function () {
                    if (undoBar && undoBar.parentNode) undoBar.parentNode.removeChild(undoBar);
                    undoBar = null;
                    undoTimer = null;
                }, 5000);
            }
            var pressTimer = null;
            var pressRow = null;
            var pressX = 0;
            var pressY = 0;
            function clearPress() {
                if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
                if (pressRow) pressRow.classList.remove('is-pressing');
                pressRow = null;
            }
            list.addEventListener('pointerdown', function (e) {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                var row = e.target && e.target.closest ? e.target.closest('.comment-item') : null;
                if (!row || !list.contains(row) || !row.classList.contains('is-mine')) return;
                clearPress();
                pressRow = row;
                pressX = e.clientX;
                pressY = e.clientY;
                row.classList.add('is-pressing');
                var id = row.getAttribute('data-id');
                var cached = commentsFor(index).filter(function (c) { return String(c.id) === id; })[0];
                if (!cached) { clearPress(); return; }
                pressTimer = setTimeout(function () {
                    clearPress();
                    deleteCommentById(cached.id).then(function (res) {
                        if (res.error || !res.data || !res.data.length) return; // RLS denied / not found
                        loadComments().then(function () {
                            refresh();
                            showUndo(cached);
                        });
                    });
                }, 600);
            });
            list.addEventListener('pointermove', function (e) {
                if (!pressRow) return;
                if (Math.abs(e.clientX - pressX) > 9 || Math.abs(e.clientY - pressY) > 9) clearPress();
            });
            list.addEventListener('pointerup', clearPress);
            list.addEventListener('pointercancel', clearPress);
            list.addEventListener('pointerleave', clearPress);
            list.addEventListener('contextmenu', function (e) {
                if (e.target && e.target.closest && e.target.closest('.comment-item')) e.preventDefault();
            });
            pop._clearPress = clearPress;

            send.addEventListener('click', submit);
            input.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') submit();
                if (e.key === 'Escape') closeCommentPop();
            });
            compose.appendChild(input);
            compose.appendChild(send);
            pop.appendChild(head);
            pop.appendChild(identity);
            pop.appendChild(list);
            pop.appendChild(compose);
            document.body.appendChild(pop);
            commentPop = pop;
            // Hooks used by the async auth loader / comment refresher.
            pop._refresh = refresh;
            pop._refreshAuth = refreshAuth;
            pop._askSignIn = signInWithWorkBuddy;
            refreshAuth();
            refresh();
            var left = Math.max(8, Math.min(window.innerWidth - pop.offsetWidth - 8, r.left - 40));
            var below = r.bottom + 8;
            var top = below + pop.offsetHeight <= window.innerHeight
                ? window.scrollY + below
                : Math.max(window.scrollY + 8, window.scrollY + r.top - 8 - pop.offsetHeight);
            pop.style.left = left + 'px';
            pop.style.top = top + 'px';
            if (currentUser) input.focus();
            return;
        }
        if (commentPop && !(t && t.closest && t.closest('.caption-comment-pop'))) closeCommentPop();
    });
    document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') closeCommentPop();
    });
    figures.forEach(function (fig, i) { syncBadge(i); });

    // Restore the end-user session (and finish any web OAuth callback),
    // then load the shared comments. Badges/popovers refresh when data arrives.
    restoreAuth();

    // Home captions: a title that wraps onto two lines but leaves fewer than
    // 4 characters (punctuation counted) on the second line reads as a stray
    // fragment — e.g. 《最初最坚强的生命力会枯萎吗》 wrapped as "…枯萎" / "吗》".
    // Collapse those to a single line. We measure the REAL visual line breaks
    // per character (the markup has no <br>), so the rule applies to any title
    // automatically and never touches viewer/spread titles. To fit one line
    // we shrink the font just enough, capped so it never gets tiny.
    // A home caption whose title contains a comma reads as two phrases.
    // Break it exactly after the comma and bind the underline to the second
    // (bottom) line so the rule's width follows that line's length.
    function splitHomeTitlesAtComma() {
        var h2s = [].slice.call(document.querySelectorAll('.gallery figcaption h2'));
        h2s.forEach(function (h) {
            if (!h.firstChild || h.firstChild.nodeType !== 3) return;
            var text = h.firstChild.nodeValue;
            var commaAt = text.indexOf('，');
            if (commaAt < 0 || commaAt === text.length - 1) return;
            var line1 = text.slice(0, commaAt + 1);   // keep comma on line one
            var line2 = text.slice(commaAt + 1);
            h.textContent = '';
            h.appendChild(document.createTextNode(line1));
            h.appendChild(document.createElement('br'));
            var tail = document.createElement('span');
            tail.className = 'title-tail';
            tail.textContent = line2;
            h.appendChild(tail);
            h.classList.add('title-split');
        });
    }
    function collapseShortHomeTitles() {
        var h2s = [].slice.call(document.querySelectorAll('.gallery figcaption h2'));
        h2s.forEach(function (h) {
            if (h.classList.contains('title-split')) return;
            var node = h.firstChild;
            if (!node || node.nodeType !== 3) return; // only plain-text titles
            var text = node.nodeValue;
            var lines = [];
            var cur = '', curTop = null;
            for (var k = 0; k < text.length; k++) {
                var range = document.createRange();
                range.setStart(node, k);
                range.setEnd(node, k + 1);
                var top = range.getBoundingClientRect().top;
                if (curTop === null || Math.abs(top - curTop) > 1) {
                    if (cur) lines.push(cur);
                    cur = '';
                    curTop = top;
                }
                cur += text.charAt(k);
            }
            if (cur) lines.push(cur);
            if (lines.length !== 2) return;
            var tail = lines[1];
            // Count characters including punctuation (Range chars already do).
            if (tail.replace(/\s/g, '').length >= 4) return;
            var avail = h.parentNode.getBoundingClientRect().width;
            var fs = parseFloat(window.getComputedStyle(h).fontSize);
            var prev = h.style.whiteSpace;
            // Temporarily force one line, then measure the text's true width
            // with a Range (scrollWidth is clamped to the box under nowrap).
            h.style.whiteSpace = 'nowrap';
            var full = document.createRange();
            full.selectNodeContents(node);
            var need = full.getBoundingClientRect().width;
            // Leave a 2px safety margin so the last glyph never clips.
            var fit = need > 0 ? (avail - 2) / need : 1;
            if (fit < 1) {
                var target = fs * Math.max(fit, 0.8);
                h.style.fontSize = target + 'px';
                // font-size changes need a layout flush before scrollWidth
                // reflects them. Re-measure and step down until it fits.
                for (var guard = 0; guard < 12; guard++) {
                    void h.offsetWidth;
                    if (h.scrollWidth <= h.clientWidth) break;
                    target -= 0.25;
                    h.style.fontSize = target + 'px';
                }
            }
            h.style.whiteSpace = prev || 'nowrap';
        });
    }
    function prepareHomeTitles() {
        splitHomeTitlesAtComma();
        collapseShortHomeTitles();
    }
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(prepareHomeTitles);
    } else {
        window.addEventListener('load', prepareHomeTitles);
    }
})();
