/* Progressive enhancement for the Material 3 academic homepage. */
(function () {
  "use strict";

  /* --- collapse long sections to their most recent entries ---------------- */

  /* Each section's content follows its h1 inside the same card.
     Items are list entries (news, honors, and all publications) or paper cards
     (selected publications). All publications are grouped by year headings.
     The collapsed view shows up to visibleCount eligible items. */
  function collapseSection(headingId, visibleCount, itemSelector, withGroups, selectItems) {
    var heading = document.getElementById(headingId);
    if (!heading) return;

    var items = [];
    var groups = [];
    var groupHeading = null;
    var el = heading.nextElementSibling;

    while (el && el.tagName !== "H1") {
      if (withGroups && el.tagName === "H2") {
        groupHeading = el;
      } else if (withGroups && el.tagName === "UL") {
        var group = { heading: groupHeading, list: el, items: [] };
        groups.push(group);
        for (var i = 0; i < el.children.length; i++) {
          if (el.children[i].matches && el.children[i].matches(itemSelector)) {
            group.items.push(el.children[i]);
            items.push(el.children[i]);
          }
        }
      } else if (el.matches && el.matches(itemSelector)) {
        items.push(el);
      }
      el = el.nextElementSibling;
    }

    var eligibleItems = selectItems ? selectItems(items) : items;
    var visibleItems = eligibleItems.slice(0, visibleCount);
    var hiddenItems = items.filter(function (item) {
      return visibleItems.indexOf(item) === -1;
    });
    if (!hiddenItems.length) return;

    var sectionName = heading.textContent.trim();
    var footer = document.getElementById("section-actions").content.cloneNode(true);
    var toggle = footer.querySelector("button");
    var toggleLabel = toggle.firstElementChild;
    var moreLabel = "Show " + hiddenItems.length + " more";

    var setCollapsed = function (collapsed) {
      hiddenItems.forEach(function (item) {
        item.classList.toggle("pub-hidden", collapsed);
      });
      /* Hide any empty list and its year heading, if present. */
      groups.forEach(function (group) {
        var anyVisible = group.items.some(function (item) {
          return !item.classList.contains("pub-hidden");
        });
        group.list.classList.toggle("pub-hidden", !anyVisible);
        if (group.heading) {
          group.heading.classList.toggle("pub-hidden", !anyVisible);
        }
      });
      toggle.setAttribute("aria-expanded", String(!collapsed));
      toggleLabel.textContent = collapsed ? moreLabel : "Show less";
      toggle.setAttribute("aria-label", toggleLabel.textContent + " · " + sectionName);
    };

    toggle.addEventListener("click", function () {
      if (toggle.getAttribute("aria-expanded") === "true") {
        // Keep the footer in place when a long list shrinks above it.
        var top = toggle.getBoundingClientRect().top;
        setCollapsed(true);
        window.scrollBy(0, toggle.getBoundingClientRect().top - top);
        return;
      }

      setCollapsed(false);
      // News can reveal entries above the highlights. Other lists continue in place.
      var start = hiddenItems[0] === items[0] ? heading : hiddenItems[0];
      start.tabIndex = -1;
      start.focus({ preventScroll: true });
      start.scrollIntoView({ block: "nearest" });
    });

    heading.parentElement.appendChild(footer);
    setCollapsed(true);
  }

  collapseSection("news", 5, "li", true, function (items) {
    return items.filter(function (item) {
      return /^\s*\d{4}[.-]\d{2}[.-]\d{2}\s*[:—–-]?\s*🔥🔥🔥(?!🔥)/.test(item.textContent);
    }).sort(function (first, second) {
      var firstDate = first.textContent.trim().slice(0, 10).replace(/\./g, "-");
      var secondDate = second.textContent.trim().slice(0, 10).replace(/\./g, "-");
      return secondDate.localeCompare(firstDate);
    });
  });

  collapseSection("honors-and-awards", 5, "li", true);

  /* the five most recent papers sit in the cards; the full list shows ten */
  collapseSection("selected-publications", 5, ".paper-box", false);
  collapseSection("all-publications", 10, "li", true);

  var main = document.getElementById("main");
  var rail = main.querySelector(".section-nav");
  var profile = main.querySelector(".profile-panel");
  var more = rail.querySelector("details");
  var summary = more.querySelector("summary");
  var links = Array.from(rail.querySelectorAll("a"));
  var cards = Array.from(main.querySelectorAll(".section-card"));
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var endTarget = null;
  var atEnd = false;
  var progress = document.createElement("div");
  progress.className = "scroll-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.appendChild(progress);

  function closeMore() {
    if (!more.open) return;
    if (more.contains(document.activeElement)) summary.focus({ preventScroll: true });
    more.open = false;
  }

  document.addEventListener("click", function (event) {
    if (!more.contains(event.target)) closeMore();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMore();
  });
  rail.addEventListener("focusout", function (event) {
    if (event.relatedTarget && !more.contains(event.relatedTarget)) more.open = false;
  });

  // The theme also registers a jQuery scroll handler on every link. Each
  // section link owns its scroll so the two animations never compete.
  links.forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.stopImmediatePropagation();
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      var heading = document.getElementById(link.hash.slice(1));
      var card = heading && heading.closest(".section-card");
      if (!card) return;
      event.preventDefault();
      closeMore();
      var inset = parseFloat(getComputedStyle(main).paddingTop);
      var top = card === cards[0] ? 0 : window.scrollY + card.getBoundingClientRect().top - inset;
      // Two short final sections may share the same maximum scroll position.
      endTarget = top >= document.documentElement.scrollHeight - window.innerHeight - 1 ? card : null;
      if (event.detail === 0) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
      window.scrollTo({ top: top, behavior: reducedMotion.matches ? "auto" : "smooth" });
      scheduleUpdate();
    });
  });

  var activeId;
  var frame;
  function updateReadingPosition() {
    frame = null;
    var distance = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = distance > 0 ? Math.max(0, Math.min(1, window.scrollY / distance)) : 0;
    progress.style.transform = "scaleX(" + ratio + ")";
    var current = cards[0];
    if (!current) return;
    var line = Math.min(144, window.innerHeight * 0.22);
    for (var i = 1; i < cards.length; i++) {
      if (cards[i].getBoundingClientRect().top > line) break;
      current = cards[i];
    }
    var reachedEnd = distance > 0 && window.scrollY >= distance - 1;
    if (atEnd && !reachedEnd) endTarget = null;
    atEnd = reachedEnd;
    if (atEnd) current = endTarget || cards[cards.length - 1];
    var id = current.getAttribute("aria-labelledby");
    if (id === activeId) return;
    activeId = id;
    links.forEach(function (link) {
      if (link.hash === "#" + id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    summary.classList.toggle("is-current", !!more.querySelector("a[aria-current]"));
  }

  function scheduleUpdate() {
    if (!frame) frame = window.requestAnimationFrame(updateReadingPosition);
  }

  function syncLayout() {
    if (profile) rail.style.setProperty("--rail-height", profile.getBoundingClientRect().height + "px");
    scheduleUpdate();
  }

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", function () {
    if (more.open && !more.offsetWidth) closeMore();
    syncLayout();
  });
  if (window.ResizeObserver) {
    if (profile) new ResizeObserver(syncLayout).observe(profile);
    new ResizeObserver(scheduleUpdate).observe(main);
  }
  syncLayout();
})();
