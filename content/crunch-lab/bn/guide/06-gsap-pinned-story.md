---
title: "GSAP ScrollTrigger: pinned, scrubbed Inside story"
summary: "useGSAP, scoped selector, pin + scrub-ওয়ালা একটা timeline, আর absolute time position দিয়ে tween বসানো।"
---

"Inside the bag" section হলো মূল scroll piece। Section টা screen-এ আটকে থাকে (pin) যতক্ষণ তুমি 4.5 screen সমান scroll করো; এই scroll দূরত্ব একটা timeline চালায় (scrub): তিনটা text step, bag ঘুরে পেছন দিক, তারপর কাঁপা, flash আর chips-এর বিস্ফোরণ।

## Setup

```tsx
// src/components/Inside.tsx
gsap.registerPlugin(ScrollTrigger, useGSAP);

useGSAP(
  () => {
    const q = gsap.utils.selector(root);
    gsap.set(q(".step"), { autoAlpha: 0 });
    gsap.set(q(".step-0"), { autoAlpha: 1 });
    gsap.set(q(".callout"), { autoAlpha: 0, scale: 0.8 });
    gsap.set(q(".fly-chip"), { x: 0, y: 0, scale: 0, autoAlpha: 0 });
    // ... timeline
  },
  { scope: root }
);
```

- **`useGSAP`** (`@gsap/react` থেকে) `useEffect`/`useLayoutEffect`-এর বদলে বসে। ভেতরে যা বানানো হয় সব একটা `gsap.context()`-এ record হয়, আর unmount-এ `context.revert()` call হয়: tween kill, ScrollTrigger kill, pin spacer সরায়, inline style ফিরে আসে। হাতে cleanup code লিখতে হয় না।
- **`gsap.utils.selector(root)`** একটা `q()` দেয় যেটা শুধু `root`-এর ভেতরে খোঁজে। `.step`-এর মতো class অন্য section-এ ভুল করে মেলে না।
- **`autoAlpha`** = `opacity` + `visibility`। 0-তে `visibility: hidden`-ও set করে, তাই অদৃশ্য callout click ধরে না।
- **আগে `gsap.set`**: শুরুর state JS-এ ঠিক করা, তাই timeline জানা value থেকে শুরু হয়।

## Timeline আর তার ScrollTrigger

```tsx
// src/components/Inside.tsx
const tl = gsap.timeline({
  defaults: { ease: "power2.inOut" },
  scrollTrigger: {
    trigger: root.current,
    start: "top top",
    end: "+=450%",
    pin: true,
    anticipatePin: 1,
    scrub: 1,
    onUpdate: (self) => { /* chips/sec counter, next section */ },
  },
});
```

| Option | মানে | এখানে কেন |
| --- | --- | --- |
| `start: "top top"` | Section-এর top viewport-এর top-এ লাগলে শুরু | আগে scene পুরো screen ভরুক |
| `end: "+=450%"` | 4.5 viewport-height scroll পরে শেষ | ৩টা step + burst-এর জন্য যথেষ্ট জায়গা, তাড়াহুড়ো নেই |
| `pin: true` | Trigger চলাকালীন section fixed; GSAP spacer দেয় তাই নিচের content অপেক্ষা করে | Scroll scene কে "চালায়", scene জায়গায় থাকে |
| `scrub: 1` | Timeline-এর progress scroll কে follow করে, 1 s catch-up smoothing | উল্টো scroll = animation উল্টো। `1` লাফ নরম করে |
| `anticipatePin: 1` | Pin একটু আগে লাগায় | দ্রুত scroll-এ pin-এর সময় এক-frame-এর কাঁপা থামায় |

`scrub` থাকলে **duration আপেক্ষিক**। Timeline মোটামুটি 10 "second" (burst ~9.5-এ শেষ, plus 0.6 padding); এই second গুলো 450% scroll-এ ছড়ানো। `duration: 1`-এর tween scroll-এর প্রায় এক-দশমাংশ।

## Position দিয়ে tween বসানো

```tsx
// src/components/Inside.tsx
tl.fromTo(q(".bag3d"), { rotateY: -40, rotateZ: -18, y: 80, scale: 0.85 }, { rotateY: 0, rotateZ: -12, y: 0, scale: 1, duration: 1 }, 0)
  .to(q(".step-0 .callout"), { autoAlpha: 1, scale: 1, stagger: 0.15, duration: 0.5, ease: "back.out(2)" }, 0.4)

  // -> step 1
  .to(q(".step-0"), { autoAlpha: 0, y: -40, duration: 0.5 }, 2)
  .fromTo(q(".step-1"), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.5 }, 2.4)
  .to(q(".bag3d"), { rotateZ: 10, rotateY: 25, x: "8vw", scale: 1.12, duration: 1.2 }, 2)

  // -> step 2 (flip to back)
  .to(q(".bag3d"), { rotateY: 180 + 18, rotateZ: -6, x: 0, scale: 1.05, duration: 1.4 }, 4)
```

- শেষ argument (`0`, `2`, `2.4`, `4`) হলো timeline-এ **absolute position**। Step গুলো 0, 2, 4-এ, তারপর burst 6-7.2-এ। পড়া সহজ, retime-ও সহজ: একটা number বদলাও।
- পুরনো text `2`-এ যায়, নতুন text `2.4`-এ আসে: ছোট gap, যাতে overlap না হয়।
- `stagger: 0.15` callout গুলো একটার পর একটা "pop" করায়; `back.out(2)` একটু বেশি গিয়ে ফিরে আসে।

## দুই-দিকওয়ালা bag

```tsx
// src/components/Inside.tsx
<div className="bag3d ..." style={{ transformStyle: "preserve-3d", willChange: "transform" }}>
  <div style={{ backfaceVisibility: "hidden" }}><Bag flavor={flavor} /></div>
  <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
    <Bag flavor={flavor} side="back" />
  </div>
</div>
```

Classic CSS card flip: দুইটা face, পেছনটা আগে থেকেই 180° ঘোরানো, দুটোতেই `backface-visibility: hidden`। GSAP `rotateY` 90°-এর বেশি নিলে সামনেরটা লুকায়, nutrition panel দেখা যায়। Parent-এ `perspective: 1400` তাই 3D লাগে।
