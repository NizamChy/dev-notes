---
title: "React Three Fiber: একটা instanced mesh-এ procedural chips"
summary: "Ring geometry বাঁকিয়ে chip-এর shape, 46টা chip এক draw call-এ, আর React re-render ছাড়া useFrame-এ নড়ানো।"
---

কোনো 3D model file নেই। Chip-এর shape code-এ বানানো, একটা চ্যাপ্টা ring থেকে।

## Geometry বানানো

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

- Inner radius ~0-এর `RingGeometry` হলো অনেক vertex-ওয়ালা একটা চ্যাপ্টা disc।
- **wobble** কিনারা কে এবড়োথেবড়ো করে (নিখুঁত গোল না); `* 1.1` আর `* 0.85` দিয়ে ellipse।
- **z**: `x² - y²` হলো saddle (Pringle-এর মতো বাঁকানো), `sin(x * 18)` দিয়ে ridge, `- r²` দিয়ে বাটির মতো।
- `computeVertexNormals()` যাতে আলো নতুন বাঁকানো surface-এ ঠিকমতো পড়ে।
- `useMemo`-এর ভেতরে, তাই একবারই চলে, প্রতি render-এ না।

## সব chip-এর জন্য একটা draw call

```tsx
// src/components/ChipField.tsx
<instancedMesh ref={ref} args={[geo, undefined, count]}>
  <meshStandardMaterial color="#f3c96b" roughness={0.55} metalness={0.05} side={THREE.DoubleSide} />
</instancedMesh>
```

`InstancedMesh` একই geometry + material অনেকবার আঁকে, প্রতিবার আলাদা matrix দিয়ে। 46টা আলাদা mesh = 46টা draw call; একটা instanced mesh = 1। GPU-তে এটাই সবচেয়ে বড় লাভ।

## React ছাড়া animate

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

- `useFrame` প্রতি frame-এ চলে React-এর render cycle-এর **বাইরে**। কোনো `setState` নেই, তাই second-এ 60 বার re-render হয় না।
- Chip-এর data সাধারণ object-এ (`useMemo`), সেখানেই বদলানো হয়।
- `dummy` একটাই বারবার use করা `Object3D`: position/rotation set, `updateMatrix()`, instance slot-এ copy। প্রতি frame-এ নতুন object না, তাই garbage collector-এর থামা নেই।
- `dt` (আগের frame থেকে কত second) দিয়ে গুণ করলে 60 Hz আর 120 Hz-এ speed একই থাকে।
- Chip `-8`-এর নিচে গেলে উপরে ফিরে আসে: নির্দিষ্ট সংখ্যায় অশেষ field।
- `useThree()`-এর `pointer` হলো -1..1-এ mouse; বড় chip কে হেলায় আর বাকিগুলো depth অনুযায়ী সরায় (parallax)।

## আলো আর phone mode

```tsx
// src/components/ChipField.tsx
const [lite] = useState(() => window.matchMedia("(max-width: 767px), (pointer: coarse)").matches);
<Canvas camera={{ position: [0, 0, 7], fov: 45 }} dpr={lite ? [1, 1.25] : [1, 1.75]}
  gl={{ antialias: !lite, alpha: true, powerPreference: "high-performance" }}>
```

Phone-এ: 46-এর জায়গায় 22টা chip, কম-poly ring (48x14 বনাম 96x28), pixel ratio সর্বোচ্চ 1.25, antialiasing নেই। `useState` initializer-এ `window` পড়া নিরাপদ শুধু কারণ component টা `ssr: false` দিয়ে load হয়। `fog` দূরের chip কে background রঙে মিশিয়ে দেয়, free-তে depth।
