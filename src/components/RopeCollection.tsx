"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import * as THREE from "three";
import type { Artwork, Theme } from "@/content/exhibition";

const modulo = (value: number, total: number) => ((value % total) + total) % total;
const random = (seed: number) => { const value = Math.sin(seed * 127.1) * 43758.5453; return value - Math.floor(value); };
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function Paper({ texture, meshRef }: { texture: THREE.Texture; meshRef: (node: THREE.Mesh | null) => void }) {
  const material = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uArt: { value: texture },
      uTime: { value: 0 },
      uSway: { value: 0 },
      uTint: { value: new THREE.Color("#fffdfa") },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uSway;
      varying vec2 vUv;
      varying vec3 vNormal;
      void main() {
        vUv = uv;
        vNormal = normalMatrix * normal;
        vec3 p = position;
        float hang = 1.0 - uv.y;
        p.z += sin(uv.x * 7.0 + uTime * 1.3) * 0.009 * hang * uSway;
        p.z += sin(uv.y * 5.0 + uv.x * 3.0) * 0.003 * hang;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uArt;
      uniform vec3 uTint;
      varying vec2 vUv;
      varying vec3 vNormal;
      float weave(vec2 uv) {
        float warp = sin(uv.x * 1700.0) * 0.5 + 0.5;
        float weft = sin(uv.y * 1500.0) * 0.5 + 0.5;
        return mix(warp, weft, 0.5);
      }
      void main() {
        vec4 art = texture2D(uArt, vUv);
        float light = 0.94 + 0.06 * abs(normalize(vNormal).z);
        float grain = weave(vUv) * 0.022;
        vec3 color = mix(art.rgb, art.rgb * uTint, 0.05) * (light + grain);
        gl_FragColor = vec4(color, art.a);
      }
    `,
  }), [texture]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame((state) => { material.uniforms.uTime.value = state.clock.elapsedTime; });
  return <mesh ref={meshRef} position={[0, -1.5, 0]}><planeGeometry args={[1, 1, 28, 28]} /><primitive object={material} attach="material" /></mesh>;
}

function HangingWorks({ items, run, suppressClick, sway, layoutClearance, onSelect, onSway, onOpen, onSelectSlot, onReady }: {
  items: Artwork[];
  run: React.MutableRefObject<{ pos: number; vel: number }>;
  suppressClick: React.MutableRefObject<boolean>;
  sway: boolean;
  layoutClearance: number;
  onSelect: (index: number) => void;
  onSway: (value: number) => void;
  onOpen: (index: number, mesh: THREE.Mesh, camera: THREE.Camera) => void;
  onSelectSlot: (index: number) => void;
  onReady: () => void;
}) {
  const { viewport, camera, gl, scene, size, raycaster } = useThree();
  const groups = useRef<Array<THREE.Group | null>>([]);
  const paperPivots = useRef<Array<THREE.Group | null>>([]);
  const papers = useRef<Array<THREE.Mesh | null>>([]);
  const angles = useRef<number[]>([]);
  const velocities = useRef<number[]>([]);
  const selected = useRef(-1);
  const started = useRef(0);
  const lastSwayUpdate = useRef(0);
  const layoutOffset = useRef(0);
  const [ready, setReady] = useState(false);
  const compactLandscape = size.width > 640 && size.height < 600;
  const narrowWindow = size.width < 1150 || compactLandscape;
  const captionReserve = compactLandscape ? 88 : size.width <= 640 ? 150 : 112;
  const ropeCentreScreen = compactLandscape ? size.height * .53 : layoutClearance + 12;
  const pixelsPerUnit = size.height / viewport.height;
  const sceneHeight = viewport.height * (compactLandscape ? .58 : 1);
  const sag = sceneHeight * .075;
  const drop = sceneHeight * .03;
  const availableHeight = Math.max(40, (size.height - ropeCentreScreen - captionReserve) / pixelsPerUnit - sceneHeight * .03 - sag - drop);
  const widestArtworkRatio = Math.max(...items.map((item) => item.width / item.height));
  const mobileScale = size.width <= 640 ? 2 / 3 : 1;
  const height = Math.min(sceneHeight * (narrowWindow ? .39 : .42), viewport.width * (narrowWindow ? .46 : .54) / .7, availableHeight / widestArtworkRatio) * .75 * mobileScale;
  const baseWidth = height * .7;
  const count = Math.max(1, Math.ceil((Math.ceil(viewport.width / (height * (.7 + .56 * .7) * .55)) + 3) / items.length) * items.length);
  const gap = height * .7 * .56;
  const positions = useMemo(() => {
    const widths = Array.from({ length: count }, (_, slot) => {
      const ratio = items[modulo(slot - Math.floor(count / 2), items.length)].width / items[modulo(slot - Math.floor(count / 2), items.length)].height;
      return height * ratio;
    });
    const result = [0];
    for (let slot = 1; slot <= count; slot++) result.push(result[slot - 1] + (widths[slot - 1] + widths[slot % count]) / 2 + gap);
    return result;
  }, [count, height, gap, items]);
  const positionsRef = useRef(positions);
  const span = positions[count];
  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    return items.map((item) => { const texture = loader.load(item.image); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; return texture; });
  }, [items]);
  const rope = useMemo(() => {
    // The source curve spans the viewport, not the full circular track.
    const halfWidth = viewport.width / 2;
    const points = Array.from({ length: 61 }, (_, i) => {
      const x = -halfWidth + i * viewport.width / 60;
      const ratio = x / halfWidth;
      return new THREE.Vector3(x, -sag * (1 - ratio * ratio), 0);
    });
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: "#666960", transparent: true, opacity: .45 }));
  }, [sag, viewport.width]);
  useEffect(() => { positionsRef.current = positions; }, [positions]);
  useEffect(() => () => { textures.forEach((texture) => texture.dispose()); rope.geometry.dispose(); (rope.material as THREE.Material).dispose(); }, [textures, rope]);
  useEffect(() => {
    let cancelled = false;
    let compileFrame = 0;
    let warmed = false;
    const warm = () => {
      if (cancelled || warmed) return;
      warmed = true;
      gl.compile(scene, camera);
      setReady(true);
      onReady();
    };
    const watchdog = window.setTimeout(warm, 4000);
    Promise.all(textures.map((texture) => new Promise<void>((resolve) => {
      const image = texture.image as HTMLImageElement | undefined;
      if (image?.complete) { resolve(); return; }
      if (!image) { resolve(); return; }
      const finish = () => { image.removeEventListener("load", finish); image.removeEventListener("error", finish); resolve(); };
      image.addEventListener("load", finish);
      image.addEventListener("error", finish);
    }))).then(() => {
      if (cancelled) return;
      compileFrame = requestAnimationFrame(() => {
        if (cancelled) return;
        // Compile the custom paper shaders before accepting the first wheel.
        warm();
      });
    });
    return () => { cancelled = true; cancelAnimationFrame(compileFrame); window.clearTimeout(watchdog); };
  }, [textures, gl, scene, camera, onReady]);

  useEffect(() => {
    const hitSlot = (event: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObjects(papers.current.filter((mesh): mesh is THREE.Mesh => Boolean(mesh)), false)[0];
      return hit ? papers.current.indexOf(hit.object as THREE.Mesh) : -1;
    };
    const click = (event: MouseEvent) => {
      if (suppressClick.current) { suppressClick.current = false; return; }
      const slot = hitSlot(event as PointerEvent);
      if (slot < 0) return;
      const group = groups.current[slot];
      if (!group) return;
      const index = group.userData.itemIndex;
      if (Math.abs(xDistance(run.current.pos, slot, positionsRef.current, count)) < baseWidth * .55) onOpen(index, papers.current[slot]!, camera);
      else onSelectSlot(slot - Math.floor(count / 2));
    };
    gl.domElement.addEventListener("click", click);
    return () => gl.domElement.removeEventListener("click", click);
  }, [camera, raycaster, gl, count, baseWidth, gap, span, onOpen, onSelectSlot, suppressClick, run]);

  useFrame((state, delta) => {
    if (!ready) return;
    const dt = Math.min(delta, 1 / 30);
    if (!started.current) started.current = state.clock.elapsedTime;
    const entrance = sway ? Math.min(1, (state.clock.elapsedTime - started.current) / 1.4) : 1;
    layoutOffset.current += ((size.height / 2 - ropeCentreScreen) / pixelsPerUnit - (height / 2 + drop + sceneHeight * .05) - layoutOffset.current) * (1 - Math.exp(-delta * 7));
    const ropeTop = height / 2 + drop + sceneHeight * .05 + layoutOffset.current;
    rope.position.y = ropeTop;
    let swaySum = 0;
    let nearest = 0;
    let nearestDistance = Infinity;
    const currentSlot = modulo(Math.floor(run.current.pos), count);
    const localPosition = currentSlot ? positions[currentSlot] : 0;
    const nextPosition = positions[currentSlot + 1];
    const position = localPosition + (run.current.pos - Math.floor(run.current.pos)) * (nextPosition - localPosition);
    for (let slot = 0; slot < count; slot++) {
      const group = groups.current[slot]; if (!group) continue;
      // A slot keeps its artwork while moving. Reassigning textures at the
      // halfway boundary makes identical images jump between visible slots.
      const index = slot - Math.floor(count / 2);
      const itemIndex = modulo(index, items.length);
      const item = items[itemIndex];
      const ratio = item.width / item.height;
      const width = height * ratio;
      const artHeight = height;
      const x = wrapDistance(positions[slot] - position, span);
      const across = clamp(x / (viewport.width / 2), -1, 1);
      group.position.set(x, ropeTop - sag * (1 - across * across), 0);
      const frequency = .75 + .5 * random(slot + 1);
      const breeze = sway ? .045 * Math.sin(1.1 * state.clock.elapsedTime + 6.28 * random(slot + 1)) : 0;
      const currentAngle = angles.current[slot] || 0;
      const currentVelocity = velocities.current[slot] || 0;
      const drive = sway ? clamp(-2.4 * run.current.vel * frequency, -.42, .42) + breeze : 0;
      const acceleration = (drive - currentAngle) * (30 / frequency) - 4.4 * currentVelocity;
      const nextVelocity = currentVelocity + acceleration * dt;
      let nextAngle = currentAngle + nextVelocity * dt;
      if (Math.abs(nextAngle) > .42) { nextAngle = clamp(nextAngle, -.42, .42); velocities.current[slot] = nextVelocity * .4; } else velocities.current[slot] = nextVelocity;
      const centreDistance = Math.exp(-Math.pow(x / (.85 * (width + gap)), 2));
      const settle = Math.min(1, 6 * dt * centreDistance);
      nextAngle *= 1 - settle;
      velocities.current[slot] *= 1 - settle;
      if (!sway) {
        nextAngle *= Math.exp(-5 * dt);
        velocities.current[slot] *= Math.exp(-5 * dt);
      }
      angles.current[slot] = nextAngle;
      // Pegs remain vertical and attached to the rope; only paper sways.
      group.rotation.z = 0;
      group.rotation.x = 0;
      const paperPivot = paperPivots.current[slot];
      if (paperPivot) {
        paperPivot.rotation.z = nextAngle;
        paperPivot.rotation.x = (1 - entrance) * -Math.PI / 2;
        paperPivot.position.y = -(1 - entrance) * .65;
      }
      const paper = papers.current[slot]; if (!paper) continue;
      paper.scale.set(width, artHeight, 1);
      paper.position.y = -(drop + artHeight / 2);
      paper.position.z = .2 * centreDistance;
      const paperMaterial = paper.material as THREE.ShaderMaterial;
      if (paperMaterial.uniforms?.uArt) {
        paperMaterial.uniforms.uArt.value = textures[itemIndex];
        paperMaterial.uniforms.uSway.value = sway ? .5 + Math.min(1, Math.abs(nextAngle) * 3) : 0;
      }
      group.userData.index = index;
      group.userData.itemIndex = itemIndex;
      swaySum += Math.abs(nextAngle);
      if (Math.abs(x) < nearestDistance) { nearestDistance = Math.abs(x); nearest = itemIndex; }
    }
    if (nearest !== selected.current) { selected.current = nearest; onSelect(nearest); }
    if (state.clock.elapsedTime - lastSwayUpdate.current > .1) { lastSwayUpdate.current = state.clock.elapsedTime; onSway(Math.min(1, swaySum / count * 6)); }
  });

  return <>
    <primitive object={rope} />
    {Array.from({ length: count }, (_, slot) => <group key={slot} ref={(node) => { groups.current[slot] = node; }}>
      <mesh position={[0, -drop / 2, .015]}><planeGeometry args={[.045, drop]} /><meshBasicMaterial color="#30322d" /></mesh>
      <group ref={(node) => { paperPivots.current[slot] = node; }} onClick={(event) => {
        event.stopPropagation();
        const index = groups.current[slot]?.userData.index || 0;
        const itemIndex = modulo(index, items.length);
        if (Math.abs(xDistance(run.current.pos, slot, positionsRef.current, count)) < baseWidth * .55) onOpen(itemIndex, papers.current[slot]!, camera);
        else { onSelectSlot(slot - Math.floor(count / 2)); onSelect(itemIndex); }
      }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }}>
        <Paper texture={textures[slot % items.length]} meshRef={(node) => { papers.current[slot] = node; }} />
      </group>
    </group>)}
  </>;
}

function wrapDistance(value: number, span: number) {
  return value - Math.round(value / span) * span;
}

function xDistance(position: number, slot: number, positions: number[], count: number) {
  const span = positions[count];
  const currentSlot = modulo(Math.floor(position), count);
  const local = positions[currentSlot] + (position - Math.floor(position)) * (positions[currentSlot + 1] - positions[currentSlot]);
  return wrapDistance(positions[slot] - local, span);
}

export function RopeCollection({ theme, items }: { theme: Theme; items: Artwork[] }) {
  const target = useRef(0);
  const targetSlot = (slot: number) => {
    const cycle = Math.floor(target.current / items.length);
    const candidates = [cycle - 1, cycle, cycle + 1].map((round) => slot + round * items.length);
    return candidates.reduce((nearest, candidate) => Math.abs(candidate - target.current) < Math.abs(nearest - target.current) ? candidate : nearest, candidates[0]);
  };
  const run = useRef({ pos: 0, vel: 0 });
  const host = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [view, setView] = useState("gallery");
  const [sceneRevision, setSceneRevision] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [sway, setSway] = useState(true);
  const [swayAmount, setSwayAmount] = useState(0);
  const drag = useRef<{ x: number; v: number; moved: number; touch: boolean } | null>(null);
  const suppressClick = useRef(false);
  const work = items[active];
  const router = useRouter();
  const captionRef = useRef<HTMLAnchorElement>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [headingBottom, setHeadingBottom] = useState(234);
  const [compactLandscape, setCompactLandscape] = useState(false);
  const measuredHeadingBottom = compactLandscape ? Math.min(headingBottom, 182) : headingBottom;
  const headingRef = useRef<HTMLDivElement>(null);
  const handleSceneReady = useCallback(() => setSceneReady(true), []);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("mini-goose:gallery-return") || "null");
      if (saved?.theme === theme.slug) sessionStorage.removeItem("mini-goose:gallery-return");
    } catch { /* ignore malformed session state */ }
  }, [theme.slug]);
  useEffect(() => {
    sessionStorage.removeItem("mini-goose:gallery-origin");
    sessionStorage.removeItem("mini-goose:gallery-open");
  }, [theme.slug]);
  useEffect(() => {
    const element = captionRef.current;
    if (element && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });
    }
  }, [work.id]);
  useEffect(() => {
    const element = headingRef.current;
    if (!element) return;
    const update = () => {
      const rect = element.getBoundingClientRect();
      if (rect.height <= 0 || rect.bottom <= 0) return;
      setCompactLandscape(window.innerWidth > 640 && window.innerHeight < 600);
      setHeadingBottom(rect.bottom);
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    update();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setView(document.documentElement.dataset.view || "gallery");
      const saved = Number(sessionStorage.getItem(`mini-goose:scene:${theme.slug}`) || 0);
      target.current = saved;
      run.current.pos = saved;
      setActive(modulo(Math.round(saved), items.length));
      setSway(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      try {
        const savedView = JSON.parse(sessionStorage.getItem("mini-goose:return") || "null");
        if (savedView?.theme === theme.slug) setExpanded(!!savedView.expanded);
      } catch { /* ignore malformed view state */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [items.length, theme.slug]);
  useEffect(() => {
    const change = () => {
      setView(document.documentElement.dataset.view || "gallery");
      setSceneRevision((revision) => revision + 1);
    };
    window.addEventListener("view-mode-change", change);
    return () => window.removeEventListener("view-mode-change", change);
  }, []);
  useEffect(() => {
    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.min(.05, (now - previous) / 1000); previous = now;
      const next = run.current.pos + (target.current - run.current.pos) * (1 - Math.exp(-4.8 * elapsed));
      run.current.vel = next - run.current.pos; run.current.pos = next;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    const node = host.current; if (!node) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const raw = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const delta = clamp(raw * (event.deltaMode === 1 ? 16 : 1), -120, 120);
      target.current += delta / 420;
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [view]);

  function openArtwork(index: number, mesh?: THREE.Mesh, sourceCamera?: THREE.Camera) {
    const item = items[index];
    const rect = { x: window.innerWidth / 2 - 180, y: window.innerHeight / 2 - 120, width: 360, height: 240 };
    if (mesh && sourceCamera) {
      mesh.updateWorldMatrix(true, false);
      const corners = [new THREE.Vector3(-.5, -.5, 0), new THREE.Vector3(.5, -.5, 0), new THREE.Vector3(.5, .5, 0), new THREE.Vector3(-.5, .5, 0)].map((point) => point.applyMatrix4(mesh.matrixWorld).project(sourceCamera));
      const xs = corners.map((point) => (point.x * .5 + .5) * window.innerWidth);
      const ys = corners.map((point) => (-point.y * .5 + .5) * window.innerHeight);
      Object.assign(rect, { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) });
    }
    sessionStorage.setItem("mini-goose:transition", JSON.stringify({ src: item.image, ...rect }));
    sessionStorage.setItem(`mini-goose:scene:${theme.slug}`, String(run.current.pos));
    sessionStorage.setItem("mini-goose:return", JSON.stringify({ theme: theme.slug, index, scroll: window.scrollY, expanded }));
    router.push(`/works/${item.id}`);
  }

  function navigateCaption(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault(); openArtwork(active);
  }

  if (view === "list") return null;
  return <section ref={host} className="rope-experience" aria-label={`${theme.title}主题作品`} aria-busy={!sceneReady} data-scene-ready={sceneReady}
    onPointerDown={(event) => { if ((event.target as HTMLElement).closest("a,button")) return; suppressClick.current = false; drag.current = { x: event.clientX, v: 0, moved: 0, touch: event.pointerType !== "mouse" }; if (event.pointerType !== "mouse") event.currentTarget.setPointerCapture(event.pointerId); }}
    onPointerMove={(event) => { const current = drag.current; if (!current) return; const delta = event.clientX - current.x; current.x = event.clientX; current.v = delta; current.moved += Math.abs(delta); if (current.moved >= 6) suppressClick.current = true; target.current += (current.touch ? -1 : -1) * delta / 210; }}
    onPointerUp={() => {
      const current = drag.current;
      if (current && current.moved >= 6) {
        target.current += (current.touch ? -1 : -1) * current.v / 210 * 8;
        target.current = Math.round(target.current);
      }
      drag.current = null;
    }}
    onPointerCancel={() => { drag.current = null; }}
    onKeyDown={(event) => {
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); target.current = Math.round(target.current) + (event.key === "ArrowRight" ? 1 : -1); }
      if (event.key === "Enter") openArtwork(active);
    }} tabIndex={0}
  >
    <div className="collection-heading" ref={headingRef}>
      <Link href="/">← 全部主题</Link>
      <h1>{theme.title}<span>{theme.subtitle}</span></h1>
      <p className={expanded ? "expanded" : ""}>{theme.description} {expanded && theme.note}</p>
      <button className="read-more" onClick={() => setExpanded(!expanded)}>{expanded ? "收起 −" : "阅读更多 +"}</button>
    </div>
    <div className="rope-canvas"><Canvas key={sceneRevision} camera={{ far: 60, fov: 42, near: .1, position: [0, 0, 10] }} dpr={[1, 2]} flat gl={{ alpha: true, antialias: true }}><HangingWorks items={items} run={run} suppressClick={suppressClick} sway={sway} layoutClearance={measuredHeadingBottom} onSelect={setActive} onSway={setSwayAmount} onOpen={openArtwork} onSelectSlot={(slotIndex) => { target.current = targetSlot(slotIndex); }} onReady={handleSceneReady} /></Canvas></div>
    <div className="rope-caption"><Link ref={captionRef} href={`/works/${work.id}`} onClick={navigateCaption}><h2>{work.title}</h2><span>{work.artist} · 点击查看作品与故事</span></Link></div>
    <div className="rope-sway-meter" aria-label={`风铃摆动强度 ${Math.round(swayAmount * 100)}%`}><span><i style={{ transform: `scaleX(${swayAmount})` }} /></span>SWAY</div>
    <div className="rope-position"><button aria-label="上一件作品" onClick={() => { target.current = Math.round(target.current) - 1; }}>{String(active + 1).padStart(2, "0")}</button><span /><button aria-label="下一件作品" onClick={() => { target.current = Math.round(target.current) + 1; }}>{String(items.length).padStart(2, "0")}</button></div>
    <p className="rope-hint">拖动绳索，慢慢观看</p>
    <button className="sway-accessible" onClick={() => setSway(!sway)} aria-pressed={sway} aria-label={sway ? "停止风铃效果" : "开启风铃效果"} title={sway ? "停止风铃效果" : "开启风铃效果"} />
  </section>;
}
