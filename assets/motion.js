// Scroll and entrance motion: Lenis for smooth scrolling, GSAP + ScrollTrigger + SplitText for the rest.
// Skipped entirely for reduced motion or if a library failed to load; the CSS reveal then takes over.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains("gs")) return;
  if (!(window.gsap && window.ScrollTrigger && window.SplitText && window.Lenis)) { root.classList.remove("gs"); return; }
  gsap.registerPlugin(ScrollTrigger, SplitText);
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const fine = matchMedia("(pointer: fine)").matches;

  // smooth scroll, driven by GSAP's ticker so scroll-linked tweens stay in step
  const lenis = new Lenis({ lerp: .1, anchors: { offset: -70 } });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // GSAP owns these reveals; drop the CSS fade so the two don't stack
  $$(".head.rv, .proj.rv, .rules li.rv, .end .rv").forEach(el => el.classList.remove("rv"));

  const lines = (el, vars, trigger) => SplitText.create(el, {
    type: "lines", mask: "lines", linesClass: "ln", autoSplit: true,
    onSplit: s => gsap.from(s.lines, { yPercent: 105, duration: 1, ease: "expo.out", stagger: .08, ...vars,
      scrollTrigger: trigger && { trigger, start: "top 86%", once: true } })
  });

  // hero: headline rises line by line, then the copy
  gsap.set(".hero-in", { autoAlpha: 1 });
  lines(".hero h1", { delay: .15, duration: 1.2 });
  gsap.from(".hero p", { y: 18, autoAlpha: 0, duration: 1, ease: "power3.out", delay: .55 });
  gsap.from("#hud", { autoAlpha: 0, duration: 1, delay: .9 });

  // hero: on the way out, the copy lifts and fades while the sky falls behind
  gsap.timeline({ scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } })
    .to(".hero-in", { yPercent: -35, autoAlpha: 0, ease: "none" }, 0)
    .to(".hero .sky", { yPercent: 22, ease: "none" }, 0)
    .to(".hud-row", { autoAlpha: 0, ease: "none", duration: .4 }, 0);

  // reading progress under the bar
  gsap.to("#prog", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: .3 } });

  // section headings
  $$(".head").forEach(h => {
    lines(h.querySelector("h2"), {}, h);
    gsap.from(h.querySelectorAll(".m, p"), { y: 12, autoAlpha: 0, duration: .8, ease: "power3.out", stagger: .1,
      scrollTrigger: { trigger: h, start: "top 86%", once: true } });
  });

  // projects: the frame opens up as it arrives, the picture settles inside it, the text follows
  $$(".proj").forEach(p => {
    const vis = p.querySelector(".vis"), media = vis.querySelector("video, img");
    gsap.fromTo(vis, { clipPath: "inset(7% 7% 7% 7% round 12px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none",
      scrollTrigger: { trigger: p, start: "top 92%", end: "top 40%", scrub: .6 } });
    gsap.fromTo(media, { scale: 1.14 }, { scale: 1, ease: "none",
      scrollTrigger: { trigger: p, start: "top bottom", end: "bottom top", scrub: .6 } });
    gsap.from(p.querySelectorAll(".txt > *, .txt li"), { y: 16, autoAlpha: 0, duration: .8, ease: "power3.out", stagger: .06,
      scrollTrigger: { trigger: p, start: "top 75%", once: true } });
  });

  // principles land one after another
  ScrollTrigger.batch(".rules li", { start: "top 88%", once: true,
    onEnter: b => gsap.from(b, { y: 26, autoAlpha: 0, duration: .9, ease: "power3.out", stagger: .1 }) });

  // pipelines run left to right, ending on the human step
  $$(".case .chips").forEach(c => {
    const steps = c.children, gate = c.querySelector(".g");
    const tl = gsap.timeline({ scrollTrigger: { trigger: c, start: "top 85%", once: true } });
    tl.from(steps, { autoAlpha: .12, x: -6, duration: .45, ease: "power2.out", stagger: .09 });
    if (gate) tl.fromTo(gate, { boxShadow: "0 0 0 0 rgba(91,240,210,.55)" }, { boxShadow: "0 0 0 8px rgba(91,240,210,0)", duration: .9, ease: "power2.out" }, "-=.2");
  });

  // stack chips fall into place
  ScrollTrigger.batch(".agentic > div", { start: "top 90%", once: true,
    onEnter: b => b.forEach((d, i) => gsap.from(d.querySelectorAll(".chips span"), { y: 10, autoAlpha: 0, duration: .5, ease: "power2.out", stagger: .025, delay: i * .08 })) });

  // closing line
  lines(".end h2", { yPercent: 110, duration: 1.1 }, ".end");
  gsap.from(".end .btns", { y: 14, autoAlpha: 0, duration: .8, ease: "power3.out", delay: .25,
    scrollTrigger: { trigger: ".end", start: "top 86%", once: true } });

  // the primary buttons lean toward the cursor
  if (fine) $$(".btn.fill, .bar .cta").forEach(b => {
    const x = gsap.quickTo(b, "x", { duration: .4, ease: "power3.out" }), y = gsap.quickTo(b, "y", { duration: .4, ease: "power3.out" });
    b.addEventListener("pointermove", e => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .25); y((e.clientY - r.top - r.height / 2) * .35); });
    b.addEventListener("pointerleave", () => { x(0); y(0); });
  });

  addEventListener("load", () => ScrollTrigger.refresh());
})();
