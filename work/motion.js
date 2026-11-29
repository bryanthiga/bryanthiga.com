// Case study motion, matching the homepage (assets/motion.js): Lenis smooth scrolling, GSAP reveals.
// Skipped for reduced motion or if a library failed to load; the page is fully visible without it.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains("gs")) return;
  if (!(window.gsap && window.ScrollTrigger && window.SplitText && window.Lenis)) { root.classList.remove("gs"); return; }
  gsap.registerPlugin(ScrollTrigger, SplitText);
  const $$ = s => [...document.querySelectorAll(s)];
  const once = (trigger, start = "top 86%") => ({ trigger, start, once: true });

  const lenis = new Lenis({ lerp: .1, anchors: { offset: -80 } });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  const lines = (el, vars, trigger) => SplitText.create(el, {
    type: "lines", mask: "lines", linesClass: "ln", autoSplit: true,
    onSplit: s => gsap.from(s.lines, { yPercent: 105, duration: 1.1, ease: "expo.out", stagger: .08, ...vars,
      scrollTrigger: trigger && once(trigger) })
  });

  // header: title rises, then the rest in reading order
  gsap.set("main > header", { autoAlpha: 1 });
  lines("main > header h1", { delay: .2, duration: 1.3 });
  gsap.from("main > header .back, main > header .kicker", { y: 10, autoAlpha: 0, duration: .8, ease: "power3.out", stagger: .08 });
  gsap.from("main > header .lede", { y: 18, autoAlpha: 0, duration: 1, ease: "power3.out", delay: .45 });
  gsap.from("main > header .facts > div", { y: 14, autoAlpha: 0, duration: .8, ease: "power3.out", stagger: .08, delay: .65 });

  // reading progress along the bottom of the nav
  gsap.to("#prog", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: .3 } });

  // film: the frame opens and the picture settles, finishing well before it is centred
  $$(".film").forEach(f => {
    const st = { trigger: f, start: "top 95%", end: "top 35%", scrub: .6 };
    gsap.fromTo(f.querySelector(".frame"), { clipPath: "inset(6% 6% 6% 6% round 14px)" }, { clipPath: "inset(0% 0% 0% 0% round 14px)", ease: "none", scrollTrigger: st });
    gsap.fromTo(f.querySelector("video, img"), { scale: 1.1 }, { scale: 1, ease: "none", scrollTrigger: st });
  });

  // section headings, labels and body copy
  $$("section.part h2").forEach(h => lines(h, {}, h));
  ScrollTrigger.batch(".part .label, .part > p, .part > .col > p, .flow .loop, .film figcaption", { start: "top 90%", once: true,
    onEnter: b => gsap.from(b, { y: 16, autoAlpha: 0, duration: .8, ease: "power3.out", stagger: .07 }) });

  // flows step left to right, ending on the highlighted gate
  $$(".flow ol").forEach(ol => {
    const tl = gsap.timeline({ scrollTrigger: once(ol, "top 85%") });
    tl.from(ol.children, { y: 18, autoAlpha: 0, duration: .6, ease: "power3.out", stagger: .1 });
    const gate = ol.querySelector(".gate");
    if (gate) tl.fromTo(gate, { boxShadow: "0 0 0 0 rgba(91,240,210,.55)" }, { boxShadow: "0 0 0 10px rgba(91,240,210,0)", duration: 1, ease: "power2.out" }, "-=.2");
  });

  // lists and cards
  ScrollTrigger.batch(".rows li, .rules li, .nums > div, .tiers > div, .skills > div", { start: "top 92%", once: true,
    onEnter: b => gsap.from(b, { y: 20, autoAlpha: 0, duration: .7, ease: "power3.out", stagger: .07 }) });
  $$(".chain").forEach(c => gsap.from(c.children, { x: -6, autoAlpha: 0, duration: .45, ease: "power2.out", stagger: .07, scrollTrigger: once(c, "top 90%") }));

  // next case study
  $$(".next").forEach(n => gsap.from(n.children, { y: 18, autoAlpha: 0, duration: .9, ease: "power3.out", stagger: .12, scrollTrigger: once(n, "top 90%") }));

  // buttons lean toward the cursor
  if (matchMedia("(pointer: fine)").matches) $$(".btn").forEach(b => {
    const x = gsap.quickTo(b, "x", { duration: .4, ease: "power3.out" }), y = gsap.quickTo(b, "y", { duration: .4, ease: "power3.out" });
    b.addEventListener("pointermove", e => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .25); y((e.clientY - r.top - r.height / 2) * .35); });
    b.addEventListener("pointerleave", () => { x(0); y(0); });
  });

  addEventListener("load", () => ScrollTrigger.refresh());
})();
