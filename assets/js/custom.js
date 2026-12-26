(() => {
  "use strict";

  const main = document.getElementById("main");
  const cards = [...main.querySelectorAll(".section-card")];
  const rail = main.querySelector(".section-nav");
  const indicator = rail.querySelector(".section-nav__indicator");
  const profile = main.querySelector(".profile-panel");
  const panels = [profile, ...cards];
  const more = rail.querySelector("details");
  const summary = more.querySelector("summary");
  const links = rail.querySelectorAll("a");
  const progress = document.querySelector(".scroll-progress");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function arrive(element, index, rise = 16) {
    element.style.setProperty("--delay", Math.min(index, 5) * 45 + "ms");
    element.style.setProperty("--rise", rise + "px");
    element.classList.add("is-arriving");
  }

  main.addEventListener("pointerdown", event => {
    if (reducedMotion.matches || event.button !== 0) return;
    const control = event.target.closest(".section-nav__item, .profile__links a, .pubs-more button");
    if (!control) return;
    const target = control.matches(".section-nav__item") ? control.querySelector(".md-symbol") : control;
    const rect = target.getBoundingClientRect();
    target.style.setProperty("--ink-origin", (event.clientX - rect.left) + "px " + (event.clientY - rect.top) + "px");
    target.classList.add("is-rippling");
  });

  function finishMotion(event) {
    const element = event.target;
    if (event.animationName === "ink-spread") {
      element.classList.remove("is-rippling");
      element.style.removeProperty("--ink-origin");
    }
    if (element.classList.contains("is-arriving")) {
      element.classList.remove("is-arriving");
      element.style.removeProperty("--delay");
      element.style.removeProperty("--rise");
    }
  }
  main.addEventListener("animationend", finishMotion);
  main.addEventListener("animationcancel", finishMotion);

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
      const closing = toggle.getAttribute("aria-expanded") === "true";
      if (closing) {
        // Keep the footer in place when a long list shrinks above it.
        const top = toggle.getBoundingClientRect().top;
        setCollapsed(true);
        window.scrollBy(0, toggle.getBoundingClientRect().top - top);
      } else {
        // Let scrollIntoView use the full-size list even during an edge fade.
        delete card.dataset.scrollEdge;
        card.style.removeProperty("--card-fade");
        setCollapsed(false);
        start.tabIndex = -1;
        start.focus({ preventScroll: true });
        start.scrollIntoView({ block: "nearest" });
      }
      scheduleUpdate();
      // Animate only the newly visible rows, after restoring the reading position.
      if (reducedMotion.matches) return;
      const rows = items.filter(item => {
        if (preview.has(item) !== closing) return false;
        const rect = item.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < window.innerHeight;
      });
      if (closing) rows.reverse();
      rows.forEach((row, i) => arrive(row, i, closing ? -10 : 14));
    });
    setCollapsed(true);
    footer.hidden = false;
  });

  if (window.IntersectionObserver) {
    const entrances = new IntersectionObserver(entries => {
      let index = 0;
      for (const entry of entries) {
        if (entry.target.matches(".card-art, .section-icon")) {
          entry.target.classList.toggle("is-paused", !entry.isIntersecting);
          continue;
        }
        if (!entry.isIntersecting) continue;
        entrances.unobserve(entry.target);
        if (!reducedMotion.matches) arrive(entry.target, index++);
      }
    }, { rootMargin: "0px 0px 32px" });
    main.querySelectorAll(".card-art, .section-icon, .experience-list > li, .paper-box:not(.pub-hidden)")
      .forEach(element => entrances.observe(element));
  }

  function closeMore() {
    if (!more.open) return;
    if (more.contains(document.activeElement)) summary.focus({ preventScroll: true });
    more.open = false;
  }

  document.addEventListener("click", event => {
    if (!more.contains(event.target)) closeMore();
  });
  // When the pointer rests over one icon, Tab should still reveal the next.
  function showRailTip(current) {
    rail.querySelectorAll("a.section-nav__item:is(:hover, :focus-visible)")
      .forEach(link => link.classList.toggle("is-dismissed", link !== current));
  }
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    closeMore();
    showRailTip(null);
  });
  rail.querySelectorAll("a.section-nav__item").forEach(link => {
    link.addEventListener("pointerenter", event => {
      showRailTip(event.pointerType === "touch" ? null : link);
    });
    link.addEventListener("focus", () => {
      if (link.matches(":focus-visible")) showRailTip(link);
    });
  });
  // Fixed labels escape the rail's clipping, so compensate for its own scroll.
  function syncRailOffset() {
    rail.style.setProperty("--rail-offset", -rail.scrollTop + "px");
  }
  rail.addEventListener("scroll", syncRailOffset, { passive: true });
  more.addEventListener("focusout", event => {
    if (event.relatedTarget && !more.contains(event.relatedTarget)) more.open = false;
  });
  more.addEventListener("toggle", () => placeIndicator(true));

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
    // Layout offsets stay fixed while the entrance transforms are running.
    const top = card === cards[0] ? 0 : card.offsetTop - inset;
    endTarget = top >= maxScroll() - 1 ? card : null;
    if (event.detail === 0) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    window.scrollTo({ top, behavior: reducedMotion.matches ? "auto" : "smooth" });
    scheduleUpdate();
  });

  function placeIndicator(animate) {
    const link = rail.querySelector(".section-nav__item[aria-current]");
    if (!link) return;
    // The More menu temporarily borrows the indicator without changing aria-current.
    const item = more.open || !link.offsetWidth ? summary : link;
    rail.querySelector(".is-current")?.classList.remove("is-current");
    item.classList.add("is-current");
    const icon = item.querySelector(".md-symbol");
    indicator.classList.toggle("is-moving", animate && !indicator.hidden);
    indicator.style.transform = "translate(" + icon.offsetLeft + "px, " + icon.offsetTop + "px)";
    indicator.hidden = false;
  }

  // Measure the untransformed layout before writing styles. A long card
  // stays opaque until its trailing edge approaches the viewport boundary.
  function updateCardMotion(top) {
    const height = window.innerHeight - (more.offsetWidth ? rail.offsetHeight : 0);
    const bottom = top + height;
    const edges = panels.map(panel => {
      const start = panel.offsetTop;
      const size = panel.offsetHeight;
      const fromTop = start + size - top;
      const fromBottom = bottom - start;
      const range = Math.max(1, Math.min(160, height * 0.2, size * 0.6));
      const visible = Math.max(0, Math.min(fromTop, fromBottom, range));
      return { edge: fromTop < fromBottom ? "top" : "bottom", fade: (1 - visible / range) ** 2 };
    });

    panels.forEach((panel, i) => {
      const { edge, fade } = edges[i];
      if (!fade && !panel.dataset.scrollEdge) return;
      if (fade && panel.dataset.scrollEdge !== edge) panel.dataset.scrollEdge = edge;
      const value = fade.toFixed(3);
      if (panel.style.getPropertyValue("--card-fade") !== value) {
        panel.style.setProperty("--card-fade", value);
      }
    });
  }

  function updateReadingPosition() {
    frame = null;
    const top = window.scrollY;
    const distance = maxScroll();
    const line = top + Math.min(144, window.innerHeight * 0.22);
    let current = cards[0];
    for (const card of cards) {
      if (card.offsetTop > line) break;
      current = card;
    }
    if (!reducedMotion.matches) updateCardMotion(top);
    const ratio = distance > 0 ? Math.max(0, Math.min(1, top / distance)) : 0;
    progress.style.transform = "scaleX(" + ratio + ")";
    const reachedEnd = distance > 0 && top >= distance - 1;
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
    placeIndicator(true);
  }

  function scheduleUpdate() {
    if (!frame) frame = window.requestAnimationFrame(updateReadingPosition);
  }

  function syncLayout() {
    rail.style.setProperty("--rail-height", profile.offsetHeight + "px");
    syncRailOffset();
    placeIndicator(false);
    scheduleUpdate();
  }

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  reducedMotion.addEventListener("change", scheduleUpdate);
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
