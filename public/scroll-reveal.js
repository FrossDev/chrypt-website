(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !("IntersectionObserver" in window)) return;

  const targets = document.querySelectorAll([
    ".hero-copy",
    ".hero-visual",
    "main section:not(.hero) .section-heading",
    "main section:not(.hero) .grid > *",
    "main section:not(.hero) .split > *",
    ".showcase-heading",
    ".showcase-art",
    ".showcase-link",
    ".prose > *",
  ].join(","));

  if (!targets.length) return;
  document.documentElement.classList.add("has-scroll-reveal");
  targets.forEach((target) => target.classList.add("scroll-reveal"));

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      currentObserver.unobserve(entry.target);
    });
  }, {
    threshold: 0.12,
    rootMargin: "0px 0px -36px 0px",
  });

  targets.forEach((target) => observer.observe(target));
})();
