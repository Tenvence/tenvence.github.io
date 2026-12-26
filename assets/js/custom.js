(() => {
  "use strict";

  const main = document.getElementById("main");
  const cards = [...main.querySelectorAll(".section-card")];
  const rail = main.querySelector(".section-nav");
  const profile = main.querySelector(".profile-panel");
  const more = rail.querySelector("details");
  const summary = more.querySelector("summary");
  const links = rail.querySelectorAll("a");
  const progress = document.querySelector(".scroll-progress");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Only triple-flame news is featured, newest first. Expansion keeps source order.
  function featuredNews(items) {
    const date = item => item.textContent.trim().slice(0, 10).replace(/\./g, "-");
    return items
      .filter(item => /^\s*\d{4}[.-]\d{2}[.-]\d{2}\s*[:—–-]?\s*🔥🔥🔥(?!🔥)/.test(item.textContent))
      .sort((a, b) => date(b).localeCompare(date(a)));
  }

  main.querySelectorAll("[data-preview]").forEach(footer => {
    const card = footer.parentElement;
    const heading = card.querySelector("h1");
    const items = [...card.querySelectorAll(":scope > ul > li, :scope > .paper-box")];
    const eligible = heading.id === "news" ? featuredNews(items) : items;
    const preview = new Set(eligible.slice(0, Number(footer.dataset.preview)));
    const extra = items.filter(item => !preview.has(item));
    if (!extra.length) return;

    const toggle = footer.querySelector("button");
    const label = toggle.firstElementChild;
    const moreLabel = "Show " + extra.length + " more";
    const start = extra[0] === items[0] ? heading : extra[0];

    // Collapse empty year groups without counting their headings as papers.
    card.querySelectorAll(":scope > ul").forEach(list => {
      if ([...list.children].some(item => preview.has(item))) return;
      extra.push(list);
      const year = list.previousElementSibling;
      if (year.matches("h2")) extra.push(year);
    });

    function setCollapsed(collapsed) {
      extra.forEach(item => item.classList.toggle("pub-hidden", collapsed));
      toggle.setAttribute("aria-expanded", String(!collapsed));
      label.textContent = collapsed ? moreLabel : "Show less";
      toggle.setAttribute("aria-label", label.textContent + " · " + heading.textContent.trim());
    }

    toggle.addEventListener("click", () => {
      if (toggle.getAttribute("aria-expanded") === "true") {
        // Keep the footer in place when a long list shrinks above it.
        const top = toggle.getBoundingClientRect().top;
        setCollapsed(true);
        window.scrollBy(0, toggle.getBoundingClientRect().top - top);
      } else {
        setCollapsed(false);
        start.tabIndex = -1;
        start.focus({ preventScroll: true });
        start.scrollIntoView({ block: "nearest" });
      }
    });
    setCollapsed(true);
    footer.hidden = false;
  });

  function closeMore() {
    if (!more.open) return;
    if (more.contains(document.activeElement)) summary.focus({ preventScroll: true });
    more.open = false;
  }

  document.addEventListener("click", event => {
    if (!more.contains(event.target)) closeMore();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMore();
  });
  more.addEventListener("focusout", event => {
    if (event.relatedTarget && !more.contains(event.relatedTarget)) more.open = false;
  });

  // Two short final sections can share the same maximum scroll position.
  let endTarget, atEnd, activeId, frame;
  const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

  rail.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const heading = document.getElementById(link.hash.slice(1));
    const card = heading?.closest(".section-card");
    if (!card) return;
    event.preventDefault();
    closeMore();
    const inset = parseFloat(getComputedStyle(main).paddingTop);
    const top = card === cards[0] ? 0 : window.scrollY + card.getBoundingClientRect().top - inset;
    endTarget = top >= maxScroll() - 1 ? card : null;
    if (event.detail === 0) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    window.scrollTo({ top, behavior: reducedMotion.matches ? "auto" : "smooth" });
    scheduleUpdate();
  });

  function updateReadingPosition() {
    frame = null;
    const distance = maxScroll();
    const ratio = distance > 0 ? Math.max(0, Math.min(1, window.scrollY / distance)) : 0;
    progress.style.transform = "scaleX(" + ratio + ")";
    const line = Math.min(144, window.innerHeight * 0.22);
    let current = cards[0];
    for (const card of cards) {
      if (card.getBoundingClientRect().top > line) break;
      current = card;
    }
    const reachedEnd = distance > 0 && window.scrollY >= distance - 1;
    if (atEnd && !reachedEnd) endTarget = null;
    atEnd = reachedEnd;
    if (atEnd) current = endTarget || cards[cards.length - 1];
    const id = current.getAttribute("aria-labelledby");
    if (id === activeId) return;
    activeId = id;
    links.forEach(link => {
      if (link.hash === "#" + id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    summary.classList.toggle("is-current", !!more.querySelector("a[aria-current]"));
  }

  function scheduleUpdate() {
    if (!frame) frame = window.requestAnimationFrame(updateReadingPosition);
  }

  function syncLayout() {
    rail.style.setProperty("--rail-height", profile.getBoundingClientRect().height + "px");
    scheduleUpdate();
  }

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", () => {
    if (more.open && !more.offsetWidth) closeMore();
    syncLayout();
  });
  if (window.ResizeObserver) {
    new ResizeObserver(syncLayout).observe(profile);
    new ResizeObserver(scheduleUpdate).observe(main);
  }
  syncLayout();
})();
