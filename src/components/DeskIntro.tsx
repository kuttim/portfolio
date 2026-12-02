import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox, useCursor } from "@react-three/drei";
import { AnimatePresence, motion } from "motion/react";
import * as THREE from "three";
import { sound } from "../lib/sound";

/* ─────────────────────────────────────────────────────────────
   A late-night desk. Click the laptop: the lid opens and the real
   portfolio is already on the screen, small, across the desk.
   Then the camera pushes in until the page fills the window and
   hands over to the live site.
   ───────────────────────────────────────────────────────────── */

type Phase = "idle" | "opening" | "zoom";

const C = {
  ink: "#0d0c0b",
  wall: "#1a1714",
  wood: "#5a3a22",
  paper: "#ede6d6",
  orange: "#ff6b2c",
  phosphor: "#c6ff3d",
  leaf: "#3f9e5f",
};

const LID_OPEN = -0.26;
const LID_CLOSED = Math.PI / 2;
const reduceMotion = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- helpers ---------- */

const damp = THREE.MathUtils.damp;

function useHover() {
  const [hovered, set] = useState(false);
  useCursor(hovered);
  return {
    hovered,
    bind: {
      onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); set(true); },
      onPointerOut: () => set(false),
    },
  };
}

/** A cylinder spanning two points. */
function Rod({ from, to, r = 0.032, color = "#d9d0bc" }: { from: THREE.Vector3Tuple; to: THREE.Vector3Tuple; r?: number; color?: string }) {
  const { pos, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    return {
      len: dir.length(),
      pos: a.clone().add(b).multiplyScalar(0.5),
      quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()),
    };
  }, [from, to]);
  return (
    <mesh position={pos} quaternion={quat} castShadow>
      <cylinderGeometry args={[r, r, len, 16]} />
      <meshStandardMaterial color={color} metalness={0.3} roughness={0.4} />
    </mesh>
  );
}

function useCanvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, deps: unknown[] = []) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [w, h]);
  useEffect(() => {
    const paint = () => {
      draw((tex.image as HTMLCanvasElement).getContext("2d")!);
      tex.needsUpdate = true;
    };
    paint();
    void Promise.all([
      document.fonts?.load('700 40px "Caveat"'),
      document.fonts?.load('600 22px "JetBrains Mono"'),
    ]).then(paint, paint);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tex, ...deps]);
  return tex;
}

/* ---------- objects ---------- */

function Laptop({ phase, setPhase, screenRef, screenW, screenH }: {
  phase: Phase;
  setPhase: (p: Phase) => void;
  screenRef: React.RefObject<THREE.Mesh | null>;
  screenW: number;
  screenH: number;
}) {
  const lid = useRef<THREE.Group>(null);
  const glow = useRef<THREE.PointLight>(null);
  const hold = useRef(0);
  const { hovered, bind } = useHover();
  const lidW = screenW + 0.12;

  useFrame((_, dt) => {
    const g = lid.current!;
    const target = phase === "idle" ? (hovered ? LID_CLOSED - 0.18 : LID_CLOSED) : LID_OPEN;
    g.rotation.x = damp(g.rotation.x, target, phase === "idle" ? 10 : 3.2, dt);

    // lid up -> let the visitor see the page on the screen for a beat -> zoom in
    if (phase === "opening" && Math.abs(g.rotation.x - LID_OPEN) < 0.03) {
      hold.current += dt;
      if (hold.current > (reduceMotion ? 0.2 : 1.1)) setPhase("zoom");
    }
    // the screen lights the desk as the lid opens
    const amt = THREE.MathUtils.clamp((LID_CLOSED - g.rotation.x) / (LID_CLOSED - LID_OPEN), 0, 1);
    if (glow.current) glow.current.intensity = damp(glow.current.intensity, amt * 1.8, 5, dt);
  });

  const open = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (phase !== "idle") return;
    sound.play("open");
    setPhase("opening");
  };

  const keys = useMemo(() => {
    const k: [number, number, number][] = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) k.push([-0.495 + c * 0.09, 0, -0.29 + r * 0.075]);
    return k;
  }, []);

  return (
    <group position={[0, 0, 0.2]} {...bind} onClick={open}>
      {/* base */}
      <RoundedBox args={[lidW, 0.05, 0.86]} radius={0.02} position={[0, 0.025, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#a39c90" metalness={0.5} roughness={0.5} />
      </RoundedBox>
      {keys.map((p, i) => (
        <mesh key={i} position={[p[0], 0.054, p[2]]} castShadow>
          <boxGeometry args={[0.072, 0.012, 0.058]} />
          <meshStandardMaterial color="#25231f" roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 0.051, 0.24]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.42, 0.22]} />
        <meshStandardMaterial color="#b4ada0" metalness={0.4} roughness={0.5} />
      </mesh>

      {/* lid, hinged at the back edge */}
      <group ref={lid} position={[0, 0.05, -0.43]} rotation-x={LID_CLOSED}>
        <RoundedBox args={[lidW, 0.86, 0.035]} radius={0.016} position={[0, 0.43, -0.0175]} castShadow>
          <meshStandardMaterial color="#aaa397" metalness={0.5} roughness={0.5} />
        </RoundedBox>
        {/* bezel + screen. The live page is laid over the screen mesh by the camera rig. */}
        <mesh position={[0, 0.43, 0.0005]}>
          <planeGeometry args={[lidW - 0.04, 0.82]} />
          <meshStandardMaterial color="#0b0b0a" roughness={0.3} />
        </mesh>
        <mesh ref={screenRef} position={[0, 0.44, 0.001]}>
          <planeGeometry args={[screenW, screenH]} />
          <meshBasicMaterial color="#121110" toneMapped={false} />
        </mesh>
        <pointLight ref={glow} position={[0, 0.44, 0.35]} color="#ffe6cc" intensity={0} distance={3} decay={2} />
      </group>
    </group>
  );
}

function Lamp({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const light = useRef<THREE.SpotLight>(null);
  const head = useRef<THREE.Group>(null);
  const bulb = useRef<THREE.MeshBasicMaterial>(null);
  const { hovered, bind } = useHover();
  const j1: THREE.Vector3Tuple = [0, 0.06, 0];
  const j2: THREE.Vector3Tuple = [0.31, 0.9, 0];
  const j3: THREE.Vector3Tuple = [0.93, 1.22, 0.05];
  const lampPos = new THREE.Vector3(-1.4, 0, -0.4);
  const target = new THREE.Vector3(0.15, 0, 0.3);

  const headQuat = useMemo(() => {
    const dir = target.clone().sub(lampPos).sub(new THREE.Vector3(...j3)).normalize();
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    const l = light.current!;
    l.target.position.copy(target);
    l.target.updateMatrixWorld();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((_, dt) => {
    light.current!.intensity = damp(light.current!.intensity, on ? 24 : 0, 12, dt);
    bulb.current!.color.lerp(new THREE.Color(on ? "#ffe2b0" : "#3a3631"), 1 - Math.exp(-12 * dt));
  });

  return (
    <group position={lampPos} {...bind} onClick={(e) => { e.stopPropagation(); onToggle(); }}>
      <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.23, 0.05, 40]} />
        <meshStandardMaterial color={hovered ? C.orange : "#2a2724"} metalness={0.5} roughness={0.4} />
      </mesh>
      <Rod from={j1} to={j2} />
      <Rod from={j2} to={j3} />
      {[j1, j2].map((j, i) => (
        <mesh key={i} position={j} castShadow>
          <sphereGeometry args={[0.045, 20, 20]} />
          <meshStandardMaterial color={C.orange} roughness={0.4} />
        </mesh>
      ))}
      <group ref={head} position={j3} quaternion={headQuat}>
        <mesh rotation-x={-Math.PI / 2} castShadow>
          <coneGeometry args={[0.2, 0.32, 40, 1, true]} />
          <meshStandardMaterial color={C.orange} side={THREE.DoubleSide} roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
          <sphereGeometry args={[0.075, 24, 24]} />
          <meshBasicMaterial ref={bulb} color="#ffe2b0" toneMapped={false} />
        </mesh>
      </group>
      <spotLight
        ref={light}
        position={[j3[0], j3[1], j3[2]]}
        angle={0.78}
        penumbra={0.65}
        intensity={24}
        decay={2}
        color="#ffd7a3"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
    </group>
  );
}

function Mug({ notify }: { notify: (s: string) => void }) {
  const g = useRef<THREE.Group>(null);
  const sip = useRef(0);
  const sips = useRef(0);
  const { bind } = useHover();

  useFrame((_, dt) => {
    sip.current = damp(sip.current, 0, 3, dt);
    g.current!.rotation.z = Math.sin(sip.current * Math.PI) * 0.5;
    g.current!.position.y = Math.sin(sip.current * Math.PI) * 0.12;
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    sip.current = 1;
    sips.current++;
    sound.play("boop");
    notify(sips.current < 3 ? "☕ sip. focus +10" : sips.current < 5 ? "☕ that's a lot of coffee" : "☕ ok now open the laptop");
  };

  return (
    <group position={[1.0, 0, 0.35]} {...bind} onClick={onClick}>
      <group ref={g}>
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.11, 0.1, 0.24, 40, 1, true]} />
          <meshStandardMaterial color={C.paper} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.005, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.01, 40]} />
          <meshStandardMaterial color={C.paper} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.2, 0]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.105, 40]} />
          <meshStandardMaterial color="#3b2416" roughness={0.15} />
        </mesh>
        <mesh position={[0.12, 0.13, 0]} castShadow>
          <torusGeometry args={[0.055, 0.016, 12, 24]} />
          <meshStandardMaterial color={C.paper} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}

/* ---------- plant ---------- */

const rand = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** One leaf: pointed oval, folded along the midrib, drooping at the tip. Length runs along +y, face along +z. */
function makeLeaf(len: number, wid: number, fold: number, droop: number, dark: THREE.Color, light: THREE.Color) {
  const rows = 12;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const hw = wid * Math.sin(Math.PI * t ** 0.75) ** 0.8 * (1 - 0.25 * t);
    const y = t * len;
    const z = -droop * t * t * len;
    pos.push(-hw, y, z + fold * hw, 0, y, z, hw, y, z + fold * hw);
    const mid = light.clone().lerp(dark, 0.15 + 0.5 * t); // lighter midrib, darker toward the tip
    col.push(dark.r, dark.g, dark.b, mid.r, mid.g, mid.b, dark.r, dark.g, dark.b);
  }
  for (let i = 0; i < rows; i++) {
    const a = i * 3;
    idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function Plant({ notify }: { notify: (s: string) => void }) {
  const g = useRef<THREE.Group>(null);
  const wiggle = useRef(0);
  const { bind } = useHover();

  const potGeo = useMemo(() => {
    const pts = [
      [0.001, 0], [0.1, 0], [0.12, 0.012], [0.17, 0.28], [0.18, 0.3], [0.18, 0.318], [0.168, 0.318], [0.165, 0.29], [0.001, 0.285],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 48);
  }, []);

  const stems = useMemo(() => {
    const r = rand(7);
    const greens = ["#3fae5f", "#52c070", "#63cf7c", "#35a055"];
    return Array.from({ length: 10 }, (_, i) => {
      const a = i * 2.399 + r() * 0.4; // golden-angle spread
      const reach = 0.09 + r() * 0.26;
      const h = 0.3 + r() * 0.3 - reach * 0.5;
      const lean = new THREE.Vector3(Math.cos(a) * reach, h, Math.sin(a) * reach);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.02, 0, Math.sin(a) * 0.02),
        new THREE.Vector3(lean.x * 0.25, h * 0.55, lean.z * 0.25),
        lean,
      ]);
      const tangent = curve.getTangent(1).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      // make the leaf face outward/up, then add a little random roll
      const faceUp = new THREE.Vector3(0, 0, 1).applyQuaternion(q).dot(new THREE.Vector3(0, 1, 0));
      q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (faceUp < 0 ? Math.PI : 0) + (r() - 0.5) * 0.7));
      const dark = new THREE.Color(greens[i % greens.length]);
      const light = dark.clone().lerp(new THREE.Color("#d6ffb0"), 0.55);
      return {
        tube: new THREE.TubeGeometry(curve, 14, 0.0085, 6),
        leaf: makeLeaf(0.17 + r() * 0.08, 0.075 + r() * 0.035, 0.28, 0.35 + r() * 0.25, dark, light),
        tip: lean,
        q,
        phase: r() * 6,
      };
    });
  }, []);

  useFrame((state, dt) => {
    wiggle.current = damp(wiggle.current, 0, 2.2, dt);
    const t = state.clock.elapsedTime;
    g.current!.children.forEach((c, i) => {
      const w = Math.sin(t * 18 + i) * wiggle.current * 0.1;
      c.rotation.z = Math.sin(t * 0.8 + stems[i].phase) * 0.018 + w;
      c.rotation.x = Math.cos(t * 0.6 + stems[i].phase) * 0.014;
    });
  });

  return (
    <group
      position={[1.55, 0, -0.5]}
      {...bind}
      onClick={(e) => {
        e.stopPropagation();
        wiggle.current = 1;
        sound.play("tick");
        notify("🌿 the plant says hi");
      }}
    >
      <pointLight position={[0.1, 0.95, 0.55]} color="#ffd9a8" intensity={1.1} distance={2.2} decay={2} />
      {/* wooden tripod stand */}
      <mesh position={[0, 0.125, 0]} castShadow>
        <cylinderGeometry args={[0.135, 0.135, 0.014, 32]} />
        <meshStandardMaterial color="#a8703f" roughness={0.6} />
      </mesh>
      {[90, 210, 330].map((deg) => {
        const a = (deg * Math.PI) / 180;
        return (
          <Rod
            key={deg}
            from={[Math.cos(a) * 0.19, 0.004, Math.sin(a) * 0.19]}
            to={[Math.cos(a) * 0.075, 0.125, Math.sin(a) * 0.075]}
            r={0.011}
            color="#a8703f"
          />
        );
      })}

      {/* pot */}
      <group position={[0, 0.132, 0]}>
        <mesh geometry={potGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#e8dfcc" roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.165, 0]} rotation-x={Math.PI / 2} castShadow>
          <torusGeometry args={[0.1455, 0.0075, 8, 48]} />
          <meshStandardMaterial color={C.orange} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.275, 0]}>
          <cylinderGeometry args={[0.166, 0.166, 0.02, 40]} />
          <meshStandardMaterial color="#2b1c12" roughness={1} />
        </mesh>
        {/* little pebbles on the soil */}
        {[[-0.08, 0.04], [0.09, -0.05], [0.02, 0.1], [-0.05, -0.09]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.29, z]} scale={[1, 0.6, 1]}>
            <sphereGeometry args={[0.012 + i * 0.002, 8, 8]} />
            <meshStandardMaterial color="#b9b0a0" roughness={0.9} />
          </mesh>
        ))}

        {/* stems + leaves */}
        <group position={[0, 0.285, 0]} ref={g}>
          {stems.map((st, i) => (
            <group key={i}>
              <mesh geometry={st.tube} castShadow>
                <meshStandardMaterial color="#5aa66a" roughness={0.7} />
              </mesh>
              <mesh geometry={st.leaf} position={st.tip} quaternion={st.q} castShadow receiveShadow>
                <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.55} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

/* ---------- sticky notes ---------- */

const INK = "#2a2724";

/** Paper with a darker sticky strip at the top and a little grain. */
function paper(ctx: CanvasRenderingContext2D, color: string) {
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, color);
  g.addColorStop(1, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "rgba(0,0,0,0.07)";
  ctx.fillRect(0, 0, 256, 30);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(0, 30, 256, 3);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.035})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  ctx.fillStyle = INK;
  ctx.textBaseline = "alphabetic";
}

function wobble(ctx: CanvasRenderingContext2D, x0: number, y: number, x1: number, color = INK) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y);
  for (let x = x0; x <= x1; x += 8) ctx.lineTo(x, y + Math.sin(x * 0.35) * 2);
  ctx.stroke();
}

const hand = (px: number) => px + 'px "Caveat", cursive';
const mono = (px: number) => '600 ' + px + 'px "JetBrains Mono", monospace';


// Drawn on a 256×256 canvas (rendered at 2x). Few words, big letters: these have to read from across the desk.
const NOTES: { size: number; pos: [number, number, number]; rot: number; curl: number; draw: (ctx: CanvasRenderingContext2D) => void }[] = [
  {
    // debugging at 3am
    size: 0.52,
    pos: [-0.88, 0.002, 1.0],
    rot: 0.07,
    curl: 0.2,
    draw: (ctx) => {
      paper(ctx, "#8fd3ff");
      ctx.fillStyle = INK;
      ctx.font = "700 " + hand(54);
      ctx.fillText("debugging:", 20, 76);
      wobble(ctx, 20, 90, 166);
      ctx.font = mono(20);
      ctx.fillStyle = "#14425e";
      ctx.fillText('console.log("here")', 18, 134);
      ctx.fillText('console.log("pls")', 18, 170);
      ctx.fillStyle = "#c2260c";
      ctx.fillText('console.log("WHY")', 18, 206);
      ctx.fillStyle = INK;
      ctx.font = "700 " + hand(44);
      ctx.fillText("still broken", 20, 244);
    },
  },
  {
    // merge conflict
    size: 0.46,
    pos: [-0.02, 0.002, 1.04],
    rot: -0.05,
    curl: 0.35,
    draw: (ctx) => {
      paper(ctx, "#ffe066");
      ctx.fillStyle = INK;
      ctx.font = "700 " + hand(40);
      ctx.fillText("merge conflict:", 16, 58);
      const row = (y: number, text: string, bg: string | null, color: string, px: number) => {
        if (bg) {
          ctx.fillStyle = bg;
          ctx.fillRect(12, y, 232, 30);
        }
        ctx.fillStyle = color;
        ctx.font = mono(px);
        ctx.fillText(text, 18, y + 22);
      };
      row(70, "<<<<<<< HEAD", null, "rgba(42,39,36,0.85)", 19);
      row(100, "my code", "rgba(46,160,67,0.55)", INK, 22);
      row(130, "=======", null, "rgba(42,39,36,0.85)", 19);
      row(160, "your code", "rgba(56,139,253,0.65)", INK, 22);
      row(190, ">>>>>>> main", null, "rgba(42,39,36,0.85)", 19);
      ctx.fillStyle = "#c2260c";
      ctx.font = "700 " + hand(33);
      ctx.fillText("accept both, pray", 16, 246);
    },
  },
  {
    // not a bug, it's a feature
    size: 0.44,
    pos: [0.86, 0.002, 1.0],
    rot: 0.09,
    curl: 0.4,
    draw: (ctx) => {
      paper(ctx, "#fffdf4");
      ctx.fillStyle = INK;
      ctx.font = "700 " + hand(46);
      ctx.fillText("it's not a", 22, 76);
      ctx.fillText("bug", 22, 124);
      wobble(ctx, 18, 108, 88, "#c2260c"); // "bug" struck out
      ctx.fillText("it's a", 22, 176);
      // ladybug beside the struck-out word
      ctx.save();
      ctx.translate(176, 120);
      ctx.scale(0.78, 0.78);
      ctx.translate(-160, -126);
      ctx.fillStyle = "#d62a1a";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(160, 126, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); // body
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(160, 98, 9, 0, Math.PI * 2); ctx.fill(); // head
      ctx.beginPath(); ctx.moveTo(160, 104); ctx.lineTo(160, 148); ctx.stroke(); // wing split
      [[148, 118], [172, 118], [150, 136], [170, 136]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); });
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(154, 92); ctx.lineTo(146, 80); ctx.moveTo(166, 92); ctx.lineTo(174, 80); ctx.stroke(); // antennae
      ctx.restore();
      // the verdict
      ctx.fillStyle = "#1d7a3c";
      ctx.font = "700 " + hand(76);
      ctx.fillText("feature", 22, 240);
      wobble(ctx, 22, 250, 200, "#1d7a3c");
    },
  },
];

function Note({ size, pos, rot, curl, draw }: (typeof NOTES)[number]) {
  const tex = useCanvasTexture(512, 512, (ctx) => { ctx.save(); ctx.setTransform(2, 0, 0, 2, 0, 0); draw(ctx); ctx.restore(); });
  // a plane with one corner gently lifting off the desk, like real sticky notes do
  const geo = useMemo(() => {
    const gm = new THREE.PlaneGeometry(size, size, 10, 10);
    const p = gm.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / size + 0.5;
      const v = p.getY(i) / size + 0.5;
      const d = Math.max(0, u + (1 - v) - 1.2);
      p.setZ(i, d * d * curl * size);
    }
    gm.computeVertexNormals();
    return gm;
  }, [size, curl]);
  return (
    <mesh geometry={geo} position={pos} rotation={[-Math.PI / 2, 0, rot]} castShadow receiveShadow>
      <meshStandardMaterial map={tex} roughness={0.9} side={THREE.DoubleSide} />
    </mesh>
  );
}

function StickyNotes() {
  return (
    <>
      {NOTES.map((n, i) => (
        <Note key={i} {...n} />
      ))}
    </>
  );
}

function Books() {
  return (
    <group position={[-0.75, 0, -0.55]} rotation-y={0.3}>
      {[
        { c: "#2f4f6b", h: 0.06, w: 0.5 },
        { c: C.paper, h: 0.05, w: 0.45 },
        { c: "#8a2f0b", h: 0.07, w: 0.48 },
      ].map((b, i, arr) => {
        const y = arr.slice(0, i).reduce((s, x) => s + x.h, 0) + b.h / 2;
        return (
          <RoundedBox key={i} args={[b.w, b.h, 0.34]} radius={0.008} position={[0, y, 0]} rotation-y={(i - 1) * 0.12} castShadow receiveShadow>
            <meshStandardMaterial color={b.c} roughness={0.8} />
          </RoundedBox>
        );
      })}
    </group>
  );
}

function Room() {
  return (
    <>
      {/* desk */}
      <RoundedBox args={[4.4, 0.1, 2.6]} radius={0.02} position={[0, -0.05, 0.3]} receiveShadow castShadow>
        <meshStandardMaterial color={C.wood} roughness={0.75} />
      </RoundedBox>
      {[[-2, -0.8], [2, -0.8], [-2, 1.4], [2, 1.4]].map(([x, z], i) => (
        <mesh key={i} position={[x, -0.85, z]} castShadow>
          <boxGeometry args={[0.08, 1.5, 0.08]} />
          <meshStandardMaterial color="#2a2724" />
        </mesh>
      ))}
      {/* floor + wall */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -1.6, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#141210" roughness={1} />
      </mesh>
      <mesh position={[0, 1, -1.2]} receiveShadow>
        <planeGeometry args={[30, 8]} />
        <meshStandardMaterial color={C.wall} roughness={1} />
      </mesh>
    </>
  );
}

/**
 * CSS matrix3d that maps a w×h box onto any quad (corners TL, TR, BR, BL in px).
 * This is what lets a flat iframe sit on the tilted, perspective-projected laptop screen.
 */
function quadMatrix(w: number, h: number, q: number[][]) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let a: number, b: number, c: number, d: number, g: number, hh: number;
  if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) {
    g = 0; hh = 0;
    a = x1 - x0; b = y1 - y0; c = x3 - x0; d = y3 - y0;
  } else {
    const det = dx1 * dy2 - dx2 * dy1;
    g = (dx3 * dy2 - dx2 * dy3) / det;
    hh = (dx1 * dy3 - dx3 * dy1) / det;
    a = x1 - x0 + g * x1; b = y1 - y0 + g * y1;
    c = x3 - x0 + hh * x3; d = y3 - y0 + hh * y3;
  }
  return `matrix3d(${a / w},${b / w},0,${g / w},${c / h},${d / h},0,${hh / h},0,0,1,0,${x0},${y0},0,1)`;
}

function CameraRig({ phase, screenRef, frameRef, screenW, screenH, onNear, onDone }: {
  phase: Phase;
  screenRef: React.RefObject<THREE.Mesh | null>;
  frameRef: React.RefObject<HTMLIFrameElement | null>;
  screenW: number;
  screenH: number;
  onNear: () => void;
  onDone: () => void;
}) {
  const look = useRef(new THREE.Vector3(0, 0.35, 0));
  const dive = useRef<{ t: number; fromPos: THREE.Vector3; fromLook: THREE.Vector3; toPos: THREE.Vector3; toLook: THREE.Vector3 } | null>(null);
  const flags = useRef({ near: false, done: false });
  const corners = useMemo(
    () => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => new THREE.Vector3((x * screenW) / 2, (y * screenH) / 2, 0)),
    [screenW, screenH],
  );
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const nrm = useMemo(() => new THREE.Vector3(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const quat = useMemo(() => new THREE.Quaternion(), []);
  const lastSize = useRef("");

  useFrame((state, dt) => {
    const cam = state.camera as THREE.PerspectiveCamera;

    if (phase !== "zoom") {
      const close = phase !== "idle";
      const px = reduceMotion ? 0 : state.pointer.x;
      const py = reduceMotion ? 0 : state.pointer.y;
      const want = close
        ? new THREE.Vector3(px * 0.12, 1.2 + py * 0.06, 2.3)
        : new THREE.Vector3(px * 0.55, 1.95 + py * 0.25, 3.25);
      const wantLook = close ? new THREE.Vector3(0, 0.45, 0) : new THREE.Vector3(0, 0.18, 0.3);
      cam.position.lerp(want, 1 - Math.exp(-(close ? 2 : 3) * dt));
      look.current.lerp(wantLook, 1 - Math.exp(-3 * dt));
      cam.lookAt(look.current);
    } else {
      // Push in until the screen plane exactly fills the viewport, square-on.
      if (!dive.current) {
        const s = screenRef.current!;
        s.updateWorldMatrix(true, false);
        const p = s.getWorldPosition(new THREE.Vector3());
        const n = new THREE.Vector3(0, 0, 1).applyQuaternion(s.getWorldQuaternion(new THREE.Quaternion()));
        const dist = screenH / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
        dive.current = { t: 0, fromPos: cam.position.clone(), fromLook: look.current.clone(), toPos: p.clone().add(n.multiplyScalar(dist)), toLook: p };
      }
      const d = dive.current;
      d.t = Math.min(1, d.t + dt / (reduceMotion ? 0.5 : 1.9));
      const e = d.t < 0.5 ? 4 * d.t ** 3 : 1 - (-2 * d.t + 2) ** 3 / 2;
      cam.position.lerpVectors(d.fromPos, d.toPos, e);
      look.current.lerpVectors(d.fromLook, d.toLook, e);
      cam.lookAt(look.current);
      if (!flags.current.near && d.t > 0.86) { flags.current.near = true; onNear(); }
      if (d.t >= 1 && !flags.current.done) { flags.current.done = true; onDone(); }
    }

    // Lay the live page over the 3D screen: project the 4 screen corners to pixels
    // and warp the iframe onto that quad. Runs after the camera moved, every frame.
    const s = screenRef.current;
    const fr = frameRef.current;
    if (!s || !fr) return;
    cam.updateMatrixWorld();
    s.updateWorldMatrix(true, false);
    const W = state.size.width;
    const H = state.size.height;
    const FW = Math.round((H * screenW) / screenH);
    const key = FW + "x" + H;
    if (lastSize.current !== key) {
      lastSize.current = key;
      fr.style.width = FW + "px";
      fr.style.height = H + "px";
    }
    // fade the page in as the lid turns the screen toward the camera
    s.getWorldPosition(tmp);
    nrm.set(0, 0, 1).applyQuaternion(s.getWorldQuaternion(quat));
    dir.copy(cam.position).sub(tmp).normalize();
    fr.style.opacity = String(THREE.MathUtils.clamp((nrm.dot(dir) - 0.1) / 0.3, 0, 1));
    const q = corners.map((c) => {
      const v = c.clone();
      s.localToWorld(v);
      v.project(cam);
      return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H];
    });
    fr.style.transform = quadMatrix(FW, H, q);
  });
  return null;
}

/* ---------- main ---------- */

/** Reports the real canvas shape, so the laptop screen matches the window exactly. */
function AspectSync({ onAspect }: { onAspect: (a: number) => void }) {
  const { width, height } = useThree((st) => st.size);
  useEffect(() => onAspect(THREE.MathUtils.clamp(width / height, 1.25, 1.95)), [width, height, onAspect]);
  return null;
}

export default function DeskIntro({ onDone, onPortal }: { onDone: () => void; onPortal: () => void }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [lampOn, setLampOn] = useState(true);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [aspect, setAspect] = useState(1.6);
  const screenRef = useRef<THREE.Mesh>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const toastTimer = useRef(0);

  // The laptop screen takes the shape of the window, so the zoom lands pixel-for-pixel.
  const screenH = 0.738;
  const screenW = screenH * aspect;

  const notify = (text: string) => {
    setToast({ id: Date.now(), text });
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  };

  const toggleLamp = () => {
    sound.play("toggle");
    setLampOn((v) => {
      notify(v ? "💡 lights off… spooky" : "💡 that\u2019s better");
      return !v;
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDone();
      if (e.key === "Enter" && phase === "idle") { sound.play("open"); setPhase("opening"); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [phase, onDone]);

  return (
    <div className="desk">
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 2]}
        camera={{ position: [0, 1.6, 3.3], fov: 40, near: 0.05, far: 40 }}
        gl={{ antialias: true }}
        onPointerMissed={() => phase === "idle" && notify("psst — click the laptop")}
        fallback={<div className="desk__fallback"><button onClick={onDone}>Enter site →</button></div>}
      >
        <color attach="background" args={[C.ink]} />
        <fog attach="fog" args={[C.ink, 4.5, 10]} />
        <ambientLight intensity={lampOn ? 0.35 : 0.08} />
        <hemisphereLight args={["#6d6a8a", "#1a120c", lampOn ? 0.35 : 0.12]} />
        <directionalLight position={[3, 4, 3]} intensity={lampOn ? 0.25 : 0.05} color="#9aa7ff" />

        <AspectSync onAspect={setAspect} />
        <pointLight position={[0, 1.2, 1.9]} color="#ffd9b0" intensity={lampOn ? 1.8 : 0.15} distance={4.5} decay={2} />
        <Room />
        <Lamp on={lampOn} onToggle={toggleLamp} />
        <Laptop phase={phase} setPhase={setPhase} screenRef={screenRef} screenW={screenW} screenH={screenH} />
        <Mug notify={notify} />
        <Plant notify={notify} />
        <StickyNotes />
        <Books />
        <CameraRig
          phase={phase}
          screenRef={screenRef}
          frameRef={frameRef}
          screenW={screenW}
          screenH={screenH}
          onNear={onPortal}
          onDone={onDone}
        />
      </Canvas>

      {/* The real portfolio, running live. The camera rig warps it onto the laptop screen. */}
      <iframe
        ref={frameRef}
        className="desk__frame"
        src={`${import.meta.env.BASE_URL}?nointro`}
        title="Portfolio preview"
        tabIndex={-1}
        aria-hidden
      />

      {/* HTML overlay */}

      <AnimatePresence mode="wait">
        {phase === "idle" ? (
          <motion.div
            key="hint"
            className="desk__hint"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.8 } }}
            exit={{ opacity: 0, y: 8 }}
          >
            <b>Click the laptop</b> to open my portfolio
            <small>or play with the lamp, mug &amp; plant · <kbd>enter</kbd> to open</small>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="desk__toast"
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>

      <button className="desk__skip" onClick={onDone}>Skip intro (esc)</button>
    </div>
  );
}
