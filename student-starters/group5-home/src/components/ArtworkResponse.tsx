"use client";

import { FormEvent, useEffect, useState } from "react";

type Comment = { id: string; name: string; text: string; createdAt: number };

export function ArtworkResponse({ workId }: { workId: string }) {
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [ready, setReady] = useState(false);
  const [commenting, setCommenting] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setLiked(localStorage.getItem(`mini-goose:like:${workId}`) === "1");
      try {
        const saved = JSON.parse(localStorage.getItem(`mini-goose:comments:${workId}`) || "[]");
        setComments(Array.isArray(saved) ? saved.filter((item) => typeof item.text === "string" && typeof item.name === "string").slice(0, 30) : []);
      } catch { setComments([]); }
      setReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [workId]);

  function toggleLike() {
    const next = !liked;
    setLiked(next);
    if (next) localStorage.setItem(`mini-goose:like:${workId}`, "1");
    else localStorage.removeItem(`mini-goose:like:${workId}`);
  }

  function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = String(data.get("comment") || "").trim();
    if (!text) return;
    const next = [...comments, { id: `${Date.now()}`, name: String(data.get("name") || "").trim() || "匿名", text, createdAt: Date.now() }];
    localStorage.setItem(`mini-goose:comments:${workId}`, JSON.stringify(next));
    setComments(next);
    event.currentTarget.reset();
    setCommenting(false);
    setSent(true);
  }

  return (
    <section className="detail-response" aria-label="作品点赞与评论">
      <h2>给创作者一点回应</h2>
      <div className="detail-response-actions">
        <button aria-pressed={liked} onClick={toggleLike} disabled={!ready}>♡ 点赞{liked ? " 1" : ""}</button>
        <button aria-expanded={commenting} onClick={() => { setCommenting((value) => !value); setSent(false); }} disabled={!ready}>↗ 评论</button>
      </div>
      <p className="detail-response-note">当前为本机互动版本：点赞与评论仅保存在此设备，不会公开或跨访客共享。</p>
      {commenting && <form className="detail-comment-form" onSubmit={submitComment}>
        <label htmlFor={`comment-${workId}`}>写下关于这幅作品的评论</label>
        <textarea id={`comment-${workId}`} name="comment" required maxLength={160} rows={3} placeholder="哪一处让你产生了共鸣？" />
        <div><input name="name" maxLength={16} placeholder="署名（可不填）" aria-label="评论署名，可不填" /><button type="submit">提交评论 ↗</button></div>
        <p>请不要填写姓名、学校、联系方式等个人信息。</p>
      </form>}
      {sent && <p className="detail-comment-sent" role="status">评论已保存在当前设备，仅你在此设备可见。</p>}
      {comments.length > 0 && <div className="detail-comments" aria-label="本机评论，可左右滚动">
        {comments.map((comment) => <blockquote className="detail-comment" key={comment.id}><p>{comment.text}</p><footer>— {comment.name}<span>本机评论</span></footer></blockquote>)}
      </div>}
    </section>
  );
}
