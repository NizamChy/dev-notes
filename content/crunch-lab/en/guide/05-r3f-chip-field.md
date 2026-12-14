---
title: "React Three Fiber: procedural chips with one instanced mesh"
summary: "Bending a ring geometry into a chip shape, drawing 46 chips in one draw call, and moving them in useFrame without React re-renders."
---

There are no 3D model files. The chip shape is built in code from a flat ring.

## Making the geometry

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

- `RingGeometry` with inner radius ~0 is a flat disc with many vertices.
- **wobble** makes the edge irregular (not a perfect circle); `* 1.1` and `* 0.85` make it an ellipse.
- **z**: `x² - y²` is a saddle (the classic Pringle curve), `sin(x * 18)` adds ridges, `- r²` cups it.
- `computeVertexNormals()` so light shades the new curved surface.
- Wrapped in `useMemo`, so this runs once, not every render.

## One draw call for all chips

```tsx
// src/components/ChipField.tsx
<instancedMesh ref={ref} args={[geo, undefined, count]}>
  <meshStandardMaterial color="#f3c96b" roughness={0.55} metalness={0.05} side={THREE.DoubleSide} />
</instancedMesh>
```

An `InstancedMesh` draws the same geometry + material many times with a different matrix each. 46 separate meshes = 46 draw calls; one instanced mesh = 1. On the GPU that is the biggest win.

## Animating without React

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

- `useFrame` runs every frame **outside** React's render cycle. No `setState`, so no re-render 60 times a second.
- Chip data lives in plain objects (`useMemo`), mutated in place.
- `dummy` is one reusable `Object3D`: set position/rotation, `updateMatrix()`, copy into the instance slot. No new objects per frame, so no garbage-collector pauses.
- Multiplying by `dt` (seconds since last frame) keeps speed the same at 60 Hz and 120 Hz.
- When a chip falls below `-8` it is recycled to the top: an endless field with a fixed count.
- `pointer` from `useThree()` is the mouse in -1..1; it tilts the big chip and shifts the others by depth (parallax).

## Lighting and phone mode

```tsx
// src/components/ChipField.tsx
const [lite] = useState(() => window.matchMedia("(max-width: 767px), (pointer: coarse)").matches);
<Canvas camera={{ position: [0, 0, 7], fov: 45 }} dpr={lite ? [1, 1.25] : [1, 1.75]}
  gl={{ antialias: !lite, alpha: true, powerPreference: "high-performance" }}>
```

On phones: 22 chips instead of 46, a lower-poly ring (48x14 vs 96x28), pixel ratio capped at 1.25, no antialiasing. Reading `window` in the `useState` initializer is safe only because the component is loaded with `ssr: false`. `fog` fades far chips into the background colour, which adds depth for free.
