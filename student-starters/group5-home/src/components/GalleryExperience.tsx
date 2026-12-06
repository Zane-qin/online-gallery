"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import * as THREE from "three";
import { artworks, themes } from "@/content/exhibition";
import { Hummingbird } from "./Hummingbird";

const SLOTS: SlotEntry[] = themes.flatMap((theme): SlotEntry[] => {
  const items = artworks.filter((work) => work.theme === theme.slug);
  return items.length ? items.map((work, index) => ({ work, theme, index })) : Array.from({ length: 9 }, (_, index) => ({ work: null, theme, index: -1 }));
});
const STEP = 2.5 / 12;
// Inner-wall pieces are sparse and never reuse the outer wall's artwork.
const INNER_ART = themes.map((theme) => artworks.filter((work) => work.theme === theme.slug).slice(2, 5));
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const wrap = (value: number, total: number) => ((value % total) + total) % total;
type Walk = { at: number; target: number; moved: number };
type Focus = { object: THREE.Mesh; index: number; slot: number; wall: "outer" | "inner"; at: number } | null;
type GalleryReturn = { position: number; theme: string; wall: "outer" | "inner"; slot: number; index: number };

const EMPTY_TEXTURE = "/artworks/empty.jpg";
type SlotEntry = { work: (typeof artworks)[number] | null; theme: (typeof themes)[number]; index: number };

function labelTexture(title: string, artist: string, theme: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f7f6f2"; ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "#1a1a1a"; ctx.textBaseline = "top";
  ctx.font = '600 48px "PingFang SC", "Microsoft YaHei", sans-serif'; ctx.fillText(artist, 30, 30);
  ctx.font = '400 40px "Songti SC", SimSun, serif';
  const short = title.length > 18 ? title.slice(0, 17) + "…" : title;
  ctx.fillText(short, 30, 104);
  ctx.font = "26px ui-monospace, monospace"; ctx.globalAlpha = .6; ctx.fillText(theme.toUpperCase(), 30, 200);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; return texture;
}

function plaqueTexture(title: string, subtitle: string, count: number) {
  const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 640;
  const ctx = canvas.getContext("2d")!; ctx.fillStyle = "#efede7"; ctx.fillRect(0, 0, 512, 640); ctx.fillStyle = "#1a1a1a"; ctx.textBaseline = "top";
  ctx.font = '400 66px "Songti SC", SimSun, serif'; ctx.fillText(title, 50, 70);
  ctx.font = '400 34px "Songti SC", SimSun, serif'; ctx.fillText(subtitle, 50, 190);
  ctx.font = "26px ui-monospace, monospace"; ctx.globalAlpha = .6; ctx.fillText(`${count} WORKS`, 50, 310);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
}

function Scene({ walk, dragged, focused, interrupted, restoreFocus, onFocus, onActive, onProgress, reduced }: {
  walk: React.MutableRefObject<Walk>; dragged: React.MutableRefObject<boolean>; focused: Focus; interrupted: React.MutableRefObject<boolean>;
  restoreFocus: GalleryReturn | null;
  onFocus: (value: Focus) => void; onActive: (index: number) => void; onProgress: (progress: number) => void; reduced: boolean;
}) {
  const { camera, pointer, gl } = useThree();
  const router = useRouter();
  const outer = useRef<Array<THREE.Group | null>>([]);
  const inner = useRef<Array<THREE.Group | null>>([]);
  const innerArtRefs = useRef<Array<THREE.Mesh | null>>([]);
  const innerLabels = useRef<Array<THREE.Mesh | null>>([]);
  const innerSlots = useRef<number[]>([]);
  const artRefs = useRef<Array<THREE.Mesh | null>>([]);
  const labels = useRef<Array<THREE.Mesh | null>>([]);
  const slots = useRef<number[]>([]);
  const currentPosition = useRef<THREE.Vector3 | null>(null);
  const currentLook = useRef<THREE.Vector3 | null>(null);
  const active = useRef(-1);
  const start = useRef({ at: 0, from: 0, phase: "done", to: 0 });
  const textureMap = useRef(new Map<string, THREE.Texture>());
  const loader = useMemo(() => new THREE.TextureLoader(), []);
  const texture = (src: string) => {
    const cached = textureMap.current.get(src);
    if (cached) return cached;
    const next = loader.load(src); next.colorSpace = THREE.SRGBColorSpace; next.anisotropy = 4; textureMap.current.set(src, next); return next;
  };
  const labelMap = useMemo(() => new Map(artworks.map((work) => [work.id, labelTexture(work.title, work.artist, themes.find((theme) => theme.slug === work.theme)?.title || "")])), []);
  const plaques = useMemo(() => themes.map((theme) => plaqueTexture(theme.title, theme.subtitle, artworks.filter((work) => work.theme === theme.slug).length)), []);
  const glow = useMemo(() => {
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = 256;
    const ctx = canvas.getContext("2d")!; const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, "rgba(255,255,255,1)"); gradient.addColorStop(.35, "rgba(255,255,255,.55)"); gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(canvas);
  }, []);
  useEffect(() => () => { textureMap.current.forEach((item) => item.dispose()); labelMap.forEach((item) => item.dispose()); plaques.forEach((item) => item.dispose()); glow.dispose(); }, [labelMap, plaques, glow]);
  useEffect(() => { const escape = (event: KeyboardEvent) => { if (event.key === "Escape") onFocus(null); }; window.addEventListener("keydown", escape); return () => window.removeEventListener("keydown", escape); }, [onFocus]);
  useEffect(() => {
    if (!restoreFocus) return;
    const frame = requestAnimationFrame(() => {
      const refs = restoreFocus.wall === "inner" ? innerArtRefs : artRefs;
      const object = refs.current[restoreFocus.slot];
      if (object) onFocus({ object, index: restoreFocus.index, slot: restoreFocus.slot, wall: restoreFocus.wall, at: performance.now() });
    });
    return () => cancelAnimationFrame(frame);
  }, [restoreFocus, onFocus]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30); const w = walk.current; const now = performance.now(); const entrance = start.current;
    // A click or drag only ends the entrance animation. It must never snap
    // the camera's current angle to its destination; always travel from here.
    if (interrupted.current) entrance.phase = "done";
    if (focused) { entrance.phase = "done"; w.target = w.at; w.moved = 0; }
    if (entrance.phase === "wait" && (reduced || now - entrance.at > 1800)) { entrance.phase = "run"; entrance.at = now; }
    if (entrance.phase === "run") {
      const elapsed = Math.min(1, (now - entrance.at) / 5000);
      w.at = entrance.from + (entrance.to - entrance.from) * (1 - (1 - elapsed) ** 3);
      if (elapsed >= 1) { entrance.phase = "done"; w.target = entrance.to; }
    } else if (entrance.phase === "done") {
      if (!focused && !reduced) w.target += .0075 * dt;
      w.at += (w.target - w.at) * Math.min(1, 2.4 * dt);
    }
    // The waiting phase holds the starting position. Only a completed
    // entrance may idle-walk; waiting must not animate to the destination.
    const angle = w.at;
    const desired = new THREE.Vector3(9.7 * Math.sin(angle), 1.55 + (reduced ? 0 : .012 * Math.sin(state.clock.elapsedTime * 1.4)), 9.7 * Math.cos(angle));
    const ahead = angle + .32 + .25 * pointer.x;
    const look = new THREE.Vector3(9.7 * Math.sin(ahead), 1.5 + .25 * pointer.y, 9.7 * Math.cos(ahead));
    if (focused) {
      const world = new THREE.Vector3(); const direction = new THREE.Vector3(); focused.object.getWorldPosition(world); focused.object.getWorldDirection(direction);
      desired.copy(world).addScaledVector(direction, 2.2); look.copy(world); look.y -= .3;
    }
    if (!currentPosition.current) currentPosition.current = desired.clone();
    if (!currentLook.current) currentLook.current = look.clone();
    const factor = Math.min(1, dt * (reduced ? 20 : 2.8));
    currentPosition.current.lerp(desired, factor); currentLook.current.lerp(look, factor);
    if (!focused && entrance.phase === "done") {
      const radius = Math.hypot(currentPosition.current.x, currentPosition.current.z) || 1;
      currentPosition.current.x *= 9.7 / radius; currentPosition.current.z *= 9.7 / radius;
    }
    camera.position.copy(currentPosition.current); camera.lookAt(currentLook.current);
    const base = Math.floor(angle / STEP);
    for (let slot = 0; slot < 15; slot++) {
      const index = base + slot - 3; slots.current[slot] = index;
      const group = outer.current[slot]; if (!group) continue;
      const valid = index >= 0 && index < SLOTS.length;
      const entry = valid ? SLOTS[index] : null;
      group.visible = true;
      const themeIndex = entry ? themes.findIndex((theme) => theme.slug === entry.theme.slug) : Math.floor(wrap(index, SLOTS.length) / 9) % 4;
      const isPlaque = false;
      const angleAt = index * STEP;
      group.position.set(11.97 * Math.sin(angleAt), 0, 11.97 * Math.cos(angleAt)); group.rotation.y = angleAt + Math.PI;
      const art = artRefs.current[slot]; if (!art) continue;
      const ratio = entry?.work ? clamp(entry.work.width / entry.work.height, .55, 1.5) : 1;
      const height = isPlaque ? 1.44 : 1.45;
      art.scale.set(height * ratio, height, 1); art.position.y = isPlaque ? 1.55 : 1.6;
      const material = art.material as THREE.MeshBasicMaterial;
      material.map = entry?.work ? texture(entry.work.image) : texture(EMPTY_TEXTURE); material.needsUpdate = true;
      const label = labels.current[slot]; if (label) {
        label.visible = !!entry?.work;
        (label.material as THREE.MeshBasicMaterial).map = entry?.work ? labelMap.get(entry.work.id)! : null;
        label.position.set(-height * ratio / 2 + .25, 1.6 - height / 2 - .225, .035);
      }
    }
    const selectedSlot = clamp(Math.round((angle + .25) / STEP), 0, SLOTS.length - 1);
    onProgress(clamp((angle + .25) / ((SLOTS.length - 1) * STEP), 0, 1));
    const selected = themes.findIndex((item) => item.slug === SLOTS[selectedSlot].theme.slug);
    if (selected !== active.current) { active.current = selected; onActive(selected); }
    for (let slot = 0; slot < 15; slot++) {
      const group = inner.current[slot]; if (!group) continue;
      const index = base + slot - 3; innerSlots.current[slot] = index;
      const hasArtwork = index >= 0 && index < SLOTS.length && index % 2 === 1;
      const entry = hasArtwork ? SLOTS[index] : null;
      const themeIndex = entry ? themes.findIndex((theme) => theme.slug === entry.theme.slug) : -1;
      const innerItems = themeIndex >= 0 ? INNER_ART[themeIndex] : [];
      const innerIndex = hasArtwork ? Math.floor(index / 2) % 3 : -1;
      const work = innerItems[innerIndex];
      group.visible = !!work;
      if (!work) continue;
      const theta = index * STEP + .04;
      group.position.set(7.43 * Math.sin(theta), 0, 7.43 * Math.cos(theta));
      group.rotation.y = theta;
      const art = innerArtRefs.current[slot]!;
      const ratio = clamp(work.width / work.height, .55, 1.5);
      const height = Math.min(1.305, (STEP * 14.8 - .7) / ratio);
      art.scale.set(height * ratio, height, 1); art.position.y = 1.6;
      const material = art.material as THREE.MeshBasicMaterial;
      const map = texture(work.image);
      if (material.map !== map) { material.map = map; material.needsUpdate = true; }
      const label = innerLabels.current[slot];
      if (label) {
        label.position.set(-height * ratio / 2 + .25, 1.6 - height / 2 - .225, .035);
        (label.material as THREE.MeshBasicMaterial).map = labelMap.get(work.id)!;
      }
    }
  });

  function open(slot: number, event: { stopPropagation: () => void }) {
    event.stopPropagation(); if (dragged.current) return;
    const index = slots.current[slot]; if (index < 0 || index >= SLOTS.length) return;
    const entry = SLOTS[index];
    if (!entry.work) { router.push(`/themes/${entry.theme.slug}`); return; }
    const object = artRefs.current[slot]!;
    if (focused?.object === object) {
      sessionStorage.setItem("mini-goose:gallery-return", JSON.stringify({ position: walk.current.at, theme: entry.theme.slug, wall: "outer", slot, index }));
      sessionStorage.setItem("mini-goose:gallery-origin", "1");
      sessionStorage.setItem("mini-goose:gallery-open", entry.work.id);
      router.push(`/works/${entry.work.id}`);
    }
    else onFocus({ object, index, slot, wall: "outer", at: performance.now() });
  }

  function openInner(slot: number, event: { stopPropagation: () => void }) {
    event.stopPropagation(); if (dragged.current) return;
    const index = innerSlots.current[slot];
    if (index < 0 || index >= SLOTS.length || index % 2 !== 1) return;
    const entry = SLOTS[index];
    const themeIndex = themes.findIndex((theme) => theme.slug === entry.theme.slug);
    const work = INNER_ART[themeIndex][Math.floor(index / 2) % 3];
    const object = innerArtRefs.current[slot]!;
    if (focused?.object === object) {
      sessionStorage.setItem("mini-goose:gallery-return", JSON.stringify({ position: walk.current.at, theme: work.theme, wall: "inner", slot, index }));
      sessionStorage.setItem("mini-goose:gallery-origin", "1");
      sessionStorage.setItem("mini-goose:gallery-open", work.id);
      router.push(`/works/${work.id}`);
    }
    else onFocus({ object, index, slot, wall: "inner", at: performance.now() });
  }

  return (
    <>
      <color attach="background" args={["#11151f"]} /><fog attach="fog" args={["#11151f", 8, 24]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} onClick={() => { if (!dragged.current) onFocus(null); }}><ringGeometry args={[7.2, 12.2, 160]} /><meshBasicMaterial color="#2a2a2e" toneMapped={false} /></mesh>
      <mesh position={[0, 1.8, 0]} onClick={() => { if (!dragged.current) onFocus(null); }}><cylinderGeometry args={[12, 12, 3.6, 160, 1, true]} /><meshBasicMaterial color="#e9e7e1" side={THREE.BackSide} toneMapped={false} /></mesh>
      <mesh position={[0, 1.8, 0]} onClick={() => { if (!dragged.current) onFocus(null); }}><cylinderGeometry args={[7.4, 7.4, 3.6, 120, 1, true]} /><meshBasicMaterial color="#e2e0da" toneMapped={false} /></mesh>
      {Array.from({ length: 15 }, (_, slot) => <group key={slot} ref={(node) => { outer.current[slot] = node; }}>
        <mesh position={[0, 1.8, .01]}><planeGeometry args={[2.5, 3]} /><meshBasicMaterial color="#fff1d6" map={glow} transparent opacity={.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
        <mesh position={[0, .02, 1.1]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.6, 2]} /><meshBasicMaterial color="#ffe8c2" map={glow} transparent opacity={.16} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
        <mesh ref={(node) => { artRefs.current[slot] = node; }} position={[0, 1.6, .03]} onClick={(event) => open(slot, event)} onPointerOver={() => { gl.domElement.style.cursor = "pointer"; }} onPointerOut={() => { gl.domElement.style.cursor = "grab"; }}><planeGeometry /><meshBasicMaterial toneMapped={false} /></mesh>
        <mesh ref={(node) => { labels.current[slot] = node; }}><planeGeometry args={[.5, .25]} /><meshBasicMaterial toneMapped={false} /></mesh>
      </group>)}
      {Array.from({ length: 15 }, (_, slot) => <group key={`inner-${slot}`} ref={(node) => { inner.current[slot] = node; }}>
        <mesh position={[0, 1.8, .01]}><planeGeometry args={[2.3, 2.8]} /><meshBasicMaterial color="#fff1d6" map={glow} transparent opacity={.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
        <mesh ref={(node) => { innerArtRefs.current[slot] = node; }} position={[0, 1.6, .03]} onClick={(event) => openInner(slot, event)} onPointerOver={() => { gl.domElement.style.cursor = "pointer"; }} onPointerOut={() => { gl.domElement.style.cursor = "grab"; }}><planeGeometry /><meshBasicMaterial toneMapped={false} /></mesh>
        <mesh ref={(node) => { innerLabels.current[slot] = node; }}><planeGeometry args={[.5, .25]} /><meshBasicMaterial toneMapped={false} /></mesh>
      </group>)}
    </>
  );
}

export function GalleryExperience() {
  const searchParams = useSearchParams();
  const [initialWalk] = useState<Walk>(() => {
    let at = 0;
    try {
      const restoring = searchParams.get("restore") === "gallery" && sessionStorage.getItem("mini-goose:restore-gallery") === "1";
      const saved = restoring ? JSON.parse(sessionStorage.getItem("mini-goose:gallery-return") || "null") : null;
      if (saved && Number.isFinite(saved.position)) at = saved.position;
    } catch { /* a normal visit starts at the first theme */ }
    return { at, target: at, moved: 0 };
  });
  const walk = useRef<Walk>(initialWalk);
  const dragged = useRef(false);
  const interrupted = useRef(false);
  const drag = useRef<{ id: number; x: number; y: number; t: number; v: number; touch: boolean } | null>(null);
  const host = useRef<HTMLElement>(null);
  const [focused, setFocused] = useState<Focus>(null);
  const [restoreFocus, setRestoreFocus] = useState<GalleryReturn | null>(null);
  const [active, setActive] = useState(0);
  const [reduced, setReduced] = useState(false);
  const theme = themes[active];
  const progress = useRef<HTMLDivElement>(null);
  const onProgress = (value: number) => { progress.current?.style.setProperty("--walk-progress", String(value)); };
  useEffect(() => {
    if (searchParams.get("restore") === "gallery") return;
    sessionStorage.removeItem("mini-goose:gallery-return");
    sessionStorage.removeItem("mini-goose:gallery-origin");
    sessionStorage.removeItem("mini-goose:gallery-open");
    walk.current.at = 0;
    walk.current.target = 0;
    interrupted.current = true;
    const frame = requestAnimationFrame(() => {
      setFocused(null);
      setRestoreFocus(null);
      setActive(0);
    });
    return () => cancelAnimationFrame(frame);
  }, [searchParams]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    });
    try {
      const restoring = searchParams.get("restore") === "gallery" && sessionStorage.getItem("mini-goose:restore-gallery") === "1";
      sessionStorage.removeItem("mini-goose:restore-gallery");
      const saved = restoring ? JSON.parse(sessionStorage.getItem("mini-goose:gallery-return") || "null") : null;
      if (saved && Number.isFinite(saved.position) && (saved.wall === "outer" || saved.wall === "inner")) {
        interrupted.current = true;
        requestAnimationFrame(() => setRestoreFocus(saved));
      }
      sessionStorage.removeItem("mini-goose:gallery-origin");
      sessionStorage.removeItem("mini-goose:gallery-open");
    } catch { /* invalid state falls back to the beginning */ }
    return () => cancelAnimationFrame(frame);
  }, [searchParams]);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaMode === 1 ? (event.deltaY + event.deltaX) * 16 : event.deltaY + event.deltaX;
      walk.current.target += .0009 * clamp(delta, -120, 120);
      walk.current.moved = performance.now(); interrupted.current = true; setFocused(null);
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, []);
  function goTheme(index: number) {
    const next = SLOTS.findIndex((slot) => slot.theme.slug === themes[index].slug);
    // Explicit navigation owns the walk from now on. Cancel both the old
    // destination and idle drift, so the camera only moves toward this theme.
    walk.current.target = walk.current.at;
    walk.current.moved = performance.now();
    walk.current.target = next * STEP - .3;
    interrupted.current = true;
    setFocused(null);
  }
  return (
    <section ref={host} className="gallery-experience" aria-label="四主题三维展厅"
      onPointerDown={(event) => { if ((event.target as HTMLElement).closest("a,button")) return; if (!drag.current) { drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, t: event.timeStamp, v: 0, touch: event.pointerType !== "mouse" }; dragged.current = false; } }}
      onPointerMove={(event) => { const current = drag.current; if (!current || current.id !== event.pointerId) return; const dx = event.clientX - current.x; const dy = event.clientY - current.y; const delta = Math.abs(dx) >= Math.abs(dy) ? dx : dy; if (Math.abs(delta) > 3) { dragged.current = true; walk.current.moved = performance.now(); } walk.current.target += (current.touch ? 1 : -1) * .0022 * delta; const time = Math.max(1, event.timeStamp - current.t); current.v = .6 * current.v + .4 * delta / time; current.t = event.timeStamp; current.x = event.clientX; current.y = event.clientY; }}
      onPointerUp={(event) => { const current = drag.current; if (current && current.id === event.pointerId) { drag.current = null; if (dragged.current && event.timeStamp - current.t < 80) { walk.current.target += (current.touch ? 1 : -1) * 220 * clamp(current.v, -3, 3) * .0022; walk.current.moved = performance.now(); } } }}
      onPointerCancel={() => { drag.current = null; }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") drag.current = null; }}
      onKeyDown={(event) => { if (["ArrowRight", "ArrowDown", "ArrowUp"].includes(event.key)) walk.current.target += 2 * STEP; if (event.key === "ArrowLeft") walk.current.target -= 2 * STEP; walk.current.moved = performance.now(); }}
      tabIndex={0}
    >
      <div className="gallery-canvas"><Canvas camera={{ far: 60, fov: 62, near: .1, position: [0, 1.55, 9.7] }} dpr={[1, 2]} flat gl={{ antialias: true }} fallback={<div>当前设备不支持三维展厅，请使用列表浏览。</div>}><Scene walk={walk} dragged={dragged} focused={focused} interrupted={interrupted} restoreFocus={restoreFocus} onFocus={setFocused} onActive={setActive} onProgress={onProgress} reduced={reduced} /></Canvas></div>
      <div className="gallery-title-block"><span className="eyebrow">YOU ARE WALKING PAST</span><p className="gallery-subtitle">{theme.subtitle}</p><Link href={`/themes/${theme.slug}`}>进入这个主题<span> →</span></Link></div>
      <div className="gallery-controls"><div className="gallery-arrows"><button aria-label="上一主题" disabled={active === 0} onClick={() => goTheme(active - 1)}>←</button><button aria-label="下一主题" disabled={active === themes.length - 1} onClick={() => goTheme(active + 1)}>→</button></div><p>{focused ? "再次点击作品，阅读它的故事" : "滑动或拖拽，走过四个主题展厅"}<br /><span>{focused ? "按 ESC 退后一步" : "点击作品，可以靠近一点"}</span></p></div>
      <nav ref={progress} className="gallery-theme-progress" aria-label={`展厅游览进度：当前${theme.title}，第${active + 1}个主题，共四个主题`}>
        <div className="gallery-theme-track" aria-hidden="true"><i /></div>
        {themes.map((item, index) => <button key={item.slug} className={index === active ? "active" : ""} onClick={() => goTheme(index)} aria-current={index === active ? "step" : undefined} aria-label={`前往${item.title}展厅`}><strong>{item.title}</strong></button>)}
      </nav>
      <div className="gallery-bird"><Hummingbird /><span>{theme.number} / 04</span></div>
    </section>
  );
}
