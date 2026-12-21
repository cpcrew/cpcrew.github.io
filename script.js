(function () {
  "use strict";

  const cfg = window.SITE_CONFIG || {};
  const $ = (id) => document.getElementById(id);

  const els = {
    search: $("search"),
    city: $("cityFilter"),
    chips: $("chips"),
    count: $("count"),
    grid: $("grid"),
    clear: $("clear"),
    share: $("share"),
  };

  let people = [];

  // ---------- Page text from config ----------

  // Fills in {company} and {count}; tidies spacing when either is blank.
  function fill(text, total) {
    const filled = String(text || "")
      .replace(/\{company\}/g, cfg.company || "")
      .replace(/\{count\}/g, total ? String(total) : "")
      .replace(/\s+/g, " ")
      .trim();
    return filled.charAt(0).toUpperCase() + filled.slice(1);
  }

  function applyConfig(total) {
    const siteName = fill(cfg.siteName, total);
    if (siteName) {
      document.title = siteName;
      $("siteName").textContent = siteName;
    }
    $("eyebrow").textContent = fill(cfg.eyebrow, total);
    $("headline").textContent = fill(cfg.headline, total);
    $("subtext").textContent = fill(cfg.subtext, total);

    if (cfg.note) {
      $("note").textContent = fill(cfg.note, total);
      $("note").hidden = false;
    }
    if (cfg.joinUrl) {
      $("joinLink").href = cfg.joinUrl;
      $("joinLink").hidden = false;
    }
    if (cfg.updateUrl) {
      $("updateLink").href = cfg.updateUrl;
      $("updateNote").hidden = false;
    }
  }

  // ---------- Data ----------

  function text(value) {
    return String(value || "").trim();
  }

  function list(value) {
    return (Array.isArray(value) ? value : []).map(text).filter(Boolean);
  }

  function normalize(row) {
    const person = {
      name: text(row.name),
      role: text(row.role),
      cities: list(row.cities),
      titles: list(row.titles).slice(0, 3),
      dream: text(row.dream),
      link: safeLink(text(row.link)),
    };
    person.haystack = [person.name, person.role, person.cities.join(" "), person.titles.join(" "), person.dream]
      .join(" ")
      .toLowerCase();
    return person;
  }

  // The form field is free text, so pull out the first thing that looks like a
  // web address and only ever link to it over http(s).
  function safeLink(value) {
    const match = value.match(/https?:\/\/\S+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?/i);
    if (!match) return null;
    const candidate = /^https?:\/\//i.test(match[0]) ? match[0] : "https://" + match[0];
    try {
      const url = new URL(candidate);
      if (url.protocol !== "https:" && url.protocol !== "http:") return null;
      const host = url.hostname.toLowerCase();
      const isLinkedIn = host === "linkedin.com" || host.endsWith(".linkedin.com");
      return { href: url.href, label: isLinkedIn ? "View LinkedIn" : "View reel / portfolio" };
    } catch (err) {
      return null;
    }
  }

  // ---------- Search ----------

  // Words must all match; "quoted phrases" match exactly.
  function parseQuery(value) {
    const terms = [];
    const pattern = /"([^"]+)"|(\S+)/g;
    let match;
    while ((match = pattern.exec(value.toLowerCase()))) {
      const term = (match[1] || match[2]).replace(/"/g, "").trim();
      if (term) terms.push(term);
    }
    return terms;
  }

  function filtered() {
    const terms = parseQuery(els.search.value);
    const city = els.city.value;
    return people.filter(
      (p) => (!city || p.cities.includes(city)) && terms.every((t) => p.haystack.includes(t))
    );
  }

  // ---------- Rendering ----------

  function el(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  }

  function card(p) {
    const node = el("article", "card");
    const head = el("div");
    head.append(el("h2", "", p.name), el("p", "role", p.role));
    node.append(head);

    if (p.cities.length) node.append(el("p", "meta", p.cities.join(" · ")));

    if (p.titles.length) {
      const wrap = el("div");
      wrap.append(el("p", "label", "Looking for"));
      const titles = el("ul", "skills");
      p.titles.forEach((t) => titles.append(el("li", "", t)));
      wrap.append(titles);
      node.append(wrap);
    }
    if (p.dream) node.append(el("p", "desc", p.dream));

    if (p.link) {
      const link = el("a", "btn", p.link.label);
      link.href = p.link.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", p.link.label + " for " + p.name);
      node.append(link);
    }
    return node;
  }

  function render() {
    const shown = filtered();
    els.grid.replaceChildren(...shown.map(card));
    if (!shown.length) {
      els.grid.append(el("p", "empty", people.length ? "No one matches that search. Try fewer keywords or clear the filters." : "Profiles are being added. Check back soon."));
    }
    els.count.textContent = !people.length
      ? ""
      : shown.length === people.length
        ? "Showing all " + people.length + " people"
        : "Showing " + shown.length + " of " + people.length + " people";

    els.chips.querySelectorAll(".chip").forEach((chip) => {
      chip.setAttribute("aria-pressed", String(chip.dataset.value === els.city.value));
    });
    writeUrl();
  }

  function buildFilters() {
    const counts = new Map();
    people.forEach((p) => p.cities.forEach((c) => counts.set(c, (counts.get(c) || 0) + 1)));

    [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .forEach(([name, n]) => {
        els.city.append(new Option(name + " (" + n + ")", name));

        const chip = el("button", "chip", name);
        chip.type = "button";
        chip.dataset.value = name;
        chip.append(el("span", "", String(n)));
        chip.addEventListener("click", () => {
          els.city.value = els.city.value === name ? "" : name;
          render();
        });
        els.chips.append(chip);
      });
  }

  // ---------- Shareable URL state ----------

  function writeUrl() {
    const params = new URLSearchParams();
    if (els.search.value.trim()) params.set("q", els.search.value.trim());
    if (els.city.value) params.set("city", els.city.value);
    const query = params.toString();
    history.replaceState(null, "", query ? "?" + query : location.pathname);
  }

  function readUrl() {
    const params = new URLSearchParams(location.search);
    els.search.value = params.get("q") || "";
    els.city.value = params.get("city") || "";
  }

  // ---------- Events ----------

  els.search.addEventListener("input", render);
  els.city.addEventListener("change", render);

  els.clear.addEventListener("click", () => {
    els.search.value = "";
    els.city.value = "";
    render();
  });

  els.share.addEventListener("click", async () => {
    const original = "Copy link to results";
    try {
      await navigator.clipboard.writeText(location.href);
      els.share.textContent = "Link copied";
    } catch (err) {
      els.share.textContent = "Copy the address bar link";
    }
    setTimeout(() => (els.share.textContent = original), 2000);
  });

  // ---------- Start ----------

  applyConfig(null);

  fetch("people.json", { cache: "no-cache" })
    .then((response) => {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    })
    .then((rows) => {
      people = rows
        .map(normalize)
        .filter((p) => p.name)
        .sort((a, b) => a.name.localeCompare(b.name));
      applyConfig(people.length);
      buildFilters();
      readUrl();
      render();
    })
    .catch((err) => {
      console.error(err);
      els.count.textContent = "Could not load the directory. Please refresh the page.";
    });
})();
