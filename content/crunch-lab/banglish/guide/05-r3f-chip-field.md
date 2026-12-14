---
title: "React Three Fiber: ekta instanced mesh e procedural chips"
summary: "Ring geometry bakiye chip er shape, 46 ta chip ek draw call e, ar React re-render chara useFrame e nara."
---

Kono 3D model file nai. Chip er shape code e banano, ekta chapta ring theke.

## Geometry banano

```tsx
// src/components/ChipField.tsx
const g = lite ? new THREE.RingGeometry(0.001, 1, 48, 14) : new THREE.RingGeometry(0.001, 1, 96, 28);
const pos = g.attributes.position as THREE.BufferAttribute;
for (let i = 0; i < pos.count; i++) {
  v.fromBufferAttribute(pos, i);
  const a = Math.atan2(v.y, v.x);
  const r = Math.hypot(v.x, v.y);
  const wobble = 1 + 0.07 * Math.sin(a * 3 + 1.3) + 0.04 * Math.sin(a * 7);
  const x = v.x * wobble * 1.1;
  const y = v.y * wobble * 0.85;
  const z = 0.19 * (x * x - y * y) + 0.035 * Math.sin(x * 18) * Math.min(1, r * 1.4) - 0.15 * r * r;
  pos.setXYZ(i, x, y, z);
}
g.computeVertexNormals();
```

- Inner radius ~0 er `RingGeometry` holo onek vertex wala ekta chapta disc.
- **wobble** kinara ke ebro-thebro kore (nikhut gol na); `* 1.1` ar `* 0.85` diye ellipse.
- **z**: `x² - y²` holo saddle (Pringle er moto bakano), `sin(x * 18)` diye ridge, `- r²` diye bati er moto.
- `computeVertexNormals()` jate alo notun bakano surface e thik moto pore.
- `useMemo` er bhitore, tai ekbar-i chole, protita render e na.

## Shob chip er jonno ekta draw call

```tsx
// src/components/ChipField.tsx
<instancedMesh ref={ref} args={[geo, undefined, count]}>
  <meshStandardMaterial color="#f3c96b" roughness={0.55} metalness={0.05} side={THREE.DoubleSide} />
</instancedMesh>
```

`InstancedMesh` ek-i geometry + material onekbar ake, protibar alada matrix diye. 46 ta alada mesh = 46 draw call; ekta instanced mesh = 1. GPU te etai shobcheye boro labh.

## React chara animate

```tsx
// src/components/ChipField.tsx
useFrame((state, dt) => {
  const m = ref.current;
  if (!m) return;
  data.forEach((c, i) => {
    if (i === 0) { /* the big hero chip: sways, follows the pointer */ }
    else {
      c.pos.y -= dt * c.speed;
      c.rot.x += c.spin.x * dt;
      if (c.pos.y < -8) { c.pos.y = 8; c.pos.x = (Math.random() - 0.5) * 16; }
    }
    dummy.position.copy(c.pos);
    dummy.rotation.copy(c.rot);
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
  });
  m.instanceMatrix.needsUpdate = true;
});
```

- `useFrame` protita frame e chole React er render cycle er **baire**. Kono `setState` nai, tai second e 60 bar re-render hoy na.
- Chip er data shadharon object e (`useMemo`), shekhanei bodlano hoy.
- `dummy` ekta-i bar bar use kora `Object3D`: position/rotation set, `updateMatrix()`, instance slot e copy. Protita frame e notun object na, tai garbage collector er thama nai.
- `dt` (ager frame theke koto second) diye gun korle 60 Hz ar 120 Hz e speed ek-i thake.
- Chip `-8` er niche gele upore fire ashe: nirdishto shonkhay oshesh field.
- `useThree()` er `pointer` holo -1..1 e mouse; boro chip ke helay ar baki gulo depth onujayi soray (parallax).

## Alo ar phone mode

```tsx
// src/components/ChipField.tsx
const [lite] = useState(() => window.matchMedia("(max-width: 767px), (pointer: coarse)").matches);
<Canvas camera={{ position: [0, 0, 7], fov: 45 }} dpr={lite ? [1, 1.25] : [1, 1.75]}
  gl={{ antialias: !lite, alpha: true, powerPreference: "high-performance" }}>
```

Phone e: 46 er jaygay 22 ta chip, kom-poly ring (48x14 bonam 96x28), pixel ratio max 1.25, antialiasing nai. `useState` initializer e `window` pora nirapod shudhu karon component ta `ssr: false` diye load hoy. `fog` dur er chip ke background rong e mishiye dey, free te depth.
