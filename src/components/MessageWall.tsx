"use client";

import { FormEvent, useState } from "react";

const notes = [
  { text: "慢慢走，也没有关系。", name: "一位观众" },
  { text: "谢谢你把这些感受画出来。", name: "留一束光" },
  { text: "原来停下来的时候，也可以被理解。", name: "匿名" },
  { text: "愿你找到愿意听你说完的人。", name: "一只纸飞机" },
  { text: "有些说不出口的话，在画里被看见了。", name: "路过的人" },
  { text: "今天，也允许自己休息一会儿。", name: "匿名" },
  { text: "每一幅小小的画，都值得认真看完。", name: "观众留言" },
  { text: "希望你在这里找到一处可以落脚的地方。", name: "风经过" },
];

export function MessageWall() {
  const [paused, setPaused] = useState(false);
  const [sent, setSent] = useState(false);
  const [remaining, setRemaining] = useState(120);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.currentTarget.reset();
    setRemaining(120);
    setSent(true);
  }

  return (
    <div className="messages-page">
      <section className={`message-stream${paused ? " paused" : ""}`} aria-labelledby="message-stream-title" aria-describedby="message-demo-note">
        <div className="message-stream-heading"><div><span className="eyebrow">NOTES FROM THE GALLERY</span><h2 id="message-stream-title">从画廊经过的声音</h2></div><button onClick={() => setPaused((value) => !value)} aria-pressed={paused}>{paused ? "继续流动 ↗" : "暂停阅读 Ⅱ"}</button></div>
        <div className="message-lanes">
          {[0, 1, 2].map((lane) => <div className={`message-lane lane-${lane + 1}`} key={lane}>{[...notes.slice(lane * 2, lane * 2 + 3), ...notes.slice(lane * 2, lane * 2 + 3)].map((note, index) => <blockquote className="message-note" key={`${lane}-${index}`} aria-hidden={index >= 3}><p>“{note.text}”</p><footer>— {note.name}</footer></blockquote>)}</div>)}
        </div>
        <p className="message-demo-note" id="message-demo-note">以上为示例留言，用于展示页面效果，并非真实观众提交。留言持续流动，触屏可左右滑动。</p>
      </section>

      <section className="message-compose" aria-labelledby="message-compose-title">
        <div className="message-compose-intro"><h2 id="message-compose-title">写下你的留言</h2></div>
        {sent ? <div className="message-confirmation" role="status"><span>已收到你的留言</span><h3>谢谢你，愿意留下这句话。</h3><p>这是页面原型，内容尚未公开或上传。正式版本将在审核通过后展示留言。</p><button onClick={() => setSent(false)}>再写一句 ↗</button></div> : <form className="message-form" onSubmit={submit}>
          <div className="message-textarea"><textarea id="message-content" name="message" required maxLength={120} rows={5} placeholder="写下一句想说的话……" onChange={(event) => setRemaining(120 - event.target.value.length)} /><span>{remaining} / 120</span></div>
          <div className="message-form-bottom"><label className="message-name">署名 <span>可不填</span><input name="name" maxLength={16} placeholder="匿名..." /></label><button type="submit">发送留言 ↗</button></div>
          <p className="message-privacy">请不要填写姓名、学校、联系方式等个人信息。原型不会保存或公开你写下的内容。</p>
        </form>}
      </section>
    </div>
  );
}
