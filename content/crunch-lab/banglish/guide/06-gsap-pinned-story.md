---
title: "GSAP ScrollTrigger: pinned, scrubbed Inside story"
summary: "useGSAP, scoped selector, pin + scrub wala ekta timeline, ar absolute time position diye tween boshano."
---

"Inside the bag" section holo mul scroll piece. Section ta screen e atke thake (pin) jotokkhon tumi 4.5 screen shoman scroll koro; ei scroll dure ekta timeline chalay (scrub): tin ta text step, bag ghure pechon dik, tarpor kapa, flash ar chips er biskoron.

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

- **`useGSAP`** (`@gsap/react` theke) `useEffect`/`useLayoutEffect` er bodle boshe. Bhitore ja banano hoy shob ekta `gsap.context()` e record hoy, ar unmount e `context.revert()` call hoy: tween kill, ScrollTrigger kill, pin spacer shoray, inline style fire ashe. Hate cleanup code likhte hoy na.
- **`gsap.utils.selector(root)`** ekta `q()` dey jeta shudhu `root` er bhitore khoje. `.step` er moto class onno section e bhul kore mile na.
- **`autoAlpha`** = `opacity` + `visibility`. 0 te `visibility: hidden` o set kore, tai odrishyo callout click dhore na.
- **Age `gsap.set`**: shuru er state JS e thik kora, tai timeline jana value theke shuru hoy.

## Timeline ar tar ScrollTrigger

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

| Option | Mane | Ekhane keno |
| --- | --- | --- |
| `start: "top top"` | Section er top viewport er top e lagle shuru | Age scene puro screen bhoruk |
| `end: "+=450%"` | 4.5 viewport-height scroll pore shesh | 3 step + burst er jonno jothesto jayga, tara-huro nai |
| `pin: true` | Trigger cholakalin section fixed; GSAP spacer dey tai nicher content opekkha kore | Scroll scene ke "chalay", scene jaygay thake |
| `scrub: 1` | Timeline er progress scroll ke follow kore, 1 s catch-up smoothing | Ulto scroll = animation ulto. `1` laph naram kore |
| `anticipatePin: 1` | Pin ektu age lagay | Druto scroll e pin er shomoy ek-frame er kapa thamay |

`scrub` thakle **duration apekkhik**. Timeline mota-muti 10 "second" (burst ~9.5 e shesh, plus 0.6 padding); ei second gulo 450% scroll e chhorano. `duration: 1` er tween scroll er prai ek-doshomangsho.

## Position diye tween boshano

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

- Shesh argument (`0`, `2`, `2.4`, `4`) holo timeline e **absolute position**. Step gulo 0, 2, 4 e, tarpor burst 6-7.2 e. Pora shohoj, retime o shohoj: ekta number bodlao.
- Purono text `2` e jay, notun text `2.4` e ashe: chhoto gap, jate overlap na hoy.
- `stagger: 0.15` callout gulo ekta-r por ekta "pop" koray; `back.out(2)` ektu beshi giye fire ashe.

## Dui-dik wala bag

```tsx
// src/components/Inside.tsx
<div className="bag3d ..." style={{ transformStyle: "preserve-3d", willChange: "transform" }}>
  <div style={{ backfaceVisibility: "hidden" }}><Bag flavor={flavor} /></div>
  <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
    <Bag flavor={flavor} side="back" />
  </div>
</div>
```

Classic CSS card flip: duita face, pechon ta age thekei 180° ghurano, duitatei `backface-visibility: hidden`. GSAP `rotateY` 90° er beshi nile shamne lukay, nutrition panel dekha jay. Parent e `perspective: 1400` tai 3D lage.
