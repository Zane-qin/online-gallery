'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Phase = 'hidden' | 'playing' | 'closing';

const STORAGE_KEY = 'hummingbird-intro-seen';

/**
 * 全屏开场动画：首次进入（或带 ?intro=1）播放 /intro/index.html，
 * 动画结束或点击跳过后淡出，把页面交还给画廊。
 */
export function IntroOverlay() {
  const [phase, setPhase] = useState<Phase>('hidden');
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const closingRef = useRef(false);
  const scrollRef = useRef('');

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      /* 隐私模式下忽略 */
    }
    setPhase('closing');
    window.setTimeout(() => setPhase('hidden'), 720);
  }, []);

  useEffect(() => {
    let play = true;
    try {
      const forced = new URLSearchParams(window.location.search).has('intro');
      play = forced || window.localStorage.getItem(STORAGE_KEY) !== '1';
    } catch {
      play = true;
    }
    if (!play) return;
    // 异步挂载，避免与服务端渲染结果不一致
    const id = window.setTimeout(() => setPhase('playing'), 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    scrollRef.current = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onMessage = (event: MessageEvent) => {
      const data = event.data as { source?: string; type?: string } | null;
      if (!data || data.source !== 'hummingbird-intro' || data.type !== 'done') return;
      if (frameRef.current && event.source !== frameRef.current.contentWindow) return;
      close();
    };
    window.addEventListener('message', onMessage);

    // 兜底：动画文件加载失败或网络异常时不把观众困在白屏
    const fallback = window.setTimeout(close, 26000);

    return () => {
      window.removeEventListener('message', onMessage);
      window.clearTimeout(fallback);
      document.body.style.overflow = scrollRef.current;
      // 淡出计时器由 close() 自己负责，不能在这里清掉，
      // 否则 phase 变为 closing 时会同时取消卸载遮罩的定时器。
    };
  }, [phase, close]);

  const skip = () => {
    try {
      frameRef.current?.contentWindow?.postMessage(
        { source: 'hummingbird-gallery', type: 'skip' },
        '*'
      );
    } catch {
      /* iframe 尚未就绪 */
    }
    // 通信桥收到 skip 后会自行结束并回传 done；这里做兜底
    window.setTimeout(close, 320);
  };

  if (phase === 'hidden') return null;

  return (
    <div
      className={`intro-overlay${phase === 'closing' ? ' is-closing' : ''}`}
      role="dialog"
      aria-label="蜂鸟来访开场动画"
    >
      <iframe
        ref={frameRef}
        className="intro-overlay-frame"
        src="/intro/index.html"
        title="蜂鸟来访开场动画"
        allow="autoplay; fullscreen"
        onError={close}
      />
      <button type="button" className="intro-overlay-skip" onClick={skip}>
        跳过开场 <span aria-hidden="true">›</span>
      </button>
    </div>
  );
}
