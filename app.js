(function () {
  "use strict";

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function safeHref(url) {
    return typeof url === "string" && url.startsWith("https://") ? url : "";
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function linkEl(href, label, className) {
    const a = document.createElement("a");
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = label;
    if (className) a.className = className;
    return a;
  }

  function setupRevealObserver() {
    const nodes = document.querySelectorAll(".reveal");
    if (reducedMotion || !("IntersectionObserver" in window)) {
      nodes.forEach((n) => n.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    nodes.forEach((n) => observer.observe(n));
  }

  function setupCardSpotlights() {
    if (reducedMotion) return;
    document.querySelectorAll(".card").forEach((card) => {
      if (card.dataset.spotlightBound === "1") return;
      card.dataset.spotlightBound = "1";
      card.addEventListener("pointermove", (ev) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${ev.clientX - rect.left}px`);
        card.style.setProperty("--my", `${ev.clientY - rect.top}px`);
      });
    });
  }

  function setupCopyButton(githubUrl) {
    const btn = document.getElementById("copy-handle-btn");
    const state = document.getElementById("copy-state");
    const textNode = document.getElementById("copy-handle-text");
    const cleanUrl = safeHref(githubUrl) || "https://github.com/nandan503";
    if (textNode) {
      textNode.textContent = cleanUrl.replace("https://", "");
    }
    if (!btn || !state) return;
    btn.addEventListener("click", () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(cleanUrl).then(() => {
          state.textContent = "Copied";
          window.setTimeout(() => { state.textContent = "Copy"; }, 1800);
        }).catch(() => {
          window.open(cleanUrl, "_blank", "noopener,noreferrer");
        });
      } else {
        window.open(cleanUrl, "_blank", "noopener,noreferrer");
      }
    });
  }

  function renderShowcase(data) {
    const tabsEl = document.getElementById("showcase-tabs");
    const pathEl = document.getElementById("showcase-path");
    const bodyEl = document.getElementById("showcase-body");
    if (!tabsEl || !pathEl || !bodyEl) return;

    const projects = Array.isArray(data.featured_projects) ? data.featured_projects : [];
    const items = projects.map((p) => ({
      id: p.id || p.name,
      label: p.name === "Python Error Logger" ? "Error Logger" : (p.name || "Project"),
      path: `${(p.repo_url || "").replace("https://", "")}`,
      payload: p,
    }));

    function show(index, animate) {
      const item = items[index] || items[0];
      if (!item) {
        pathEl.textContent = "No projects yet";
        bodyEl.replaceChildren(el("p", "empty-state", "Projects will appear here soon."));
        return;
      }

      Array.from(tabsEl.children).forEach((btn, i) => {
        const active = i === index;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });

      pathEl.textContent = item.path;
      bodyEl.replaceChildren();

      if (animate && !reducedMotion) {
        bodyEl.classList.remove("swap-in");
        void bodyEl.offsetWidth;
        bodyEl.classList.add("swap-in");
      }

      const p = item.payload;
      const left = el("div");
      left.appendChild(el("div", "showcase-title", `${p.name || ""} — ${p.subtitle || ""}`));
      left.appendChild(el("p", "showcase-desc", p.summary || ""));
      const tags = el("div", "tags");
      (Array.isArray(p.tech_stack) ? p.tech_stack.slice(0, 5) : []).forEach((t) => tags.appendChild(el("span", "tag", t)));
      left.appendChild(tags);

      const right = el("div", "meta-panel");
      const firstDecision = Array.isArray(p.decisions) && p.decisions[0] ? p.decisions[0] : "";
      const highlight = el("div", "meta-note");
      highlight.appendChild(el("span", "meta-key", "Key trade-off"));
      highlight.appendChild(el("p", "meta-copy", firstDecision));
      right.appendChild(highlight);

      if (safeHref(p.repo_url)) {
        const linkRow = el("div", "meta-row");
        linkRow.appendChild(linkEl(p.repo_url, "Open Repository ->", "inline-link mono"));
        if (safeHref(p.changelog_url) && p.changelog_url !== p.repo_url) {
          linkRow.appendChild(linkEl(p.changelog_url, "Changelog / CI", "inline-link mono"));
        }
        right.appendChild(linkRow);
      }

      bodyEl.appendChild(left);
      bodyEl.appendChild(right);
    }

    tabsEl.replaceChildren();
    items.forEach((item, idx) => {
      const btn = el("button", "tab-btn", item.label);
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.addEventListener("click", () => show(idx, true));
      tabsEl.appendChild(btn);
    });

    show(0, false);
  }

  function render(data) {
    const name = data.official_name || "Nandan Kumar";
    const contact = data.contact || {};
    const edu = data.education || {};

    document.getElementById("nav-brand").textContent = name;
    document.getElementById("footer-name").textContent = name;
    document.getElementById("footer-location").textContent = `${edu.college || "Ludhiana"} · Delhi-NCR`;

    const navGh = document.getElementById("nav-github");
    if (navGh && safeHref(contact.github_url)) {
      navGh.href = contact.github_url;
    }

    setupCopyButton(contact.github_url);
    renderShowcase(data);

    const projectList = document.getElementById("project-list");
    projectList.replaceChildren();
    const projects = Array.isArray(data.featured_projects) ? data.featured_projects : [];
    if (!projects.length) {
      projectList.appendChild(el("p", "empty-state", "No projects listed yet."));
    } else {
      projects.forEach((p, idx) => {
        const card = el("article", "card reveal");
        card.style.setProperty("--reveal-delay", `${Math.min(idx * 0.08, 0.24)}s`);
        const head = el("div", "card-head");
        head.appendChild(el("h3", "", p.name || "Project"));
        head.appendChild(el("span", "tag", p.id === "drywash" ? "v2.0.0" : (p.id === "apex-flow" ? "CI / PRs" : "Python")));
        card.appendChild(head);
        card.appendChild(el("p", "subtitle", p.subtitle || ""));
        card.appendChild(el("p", "", p.summary || ""));

        if (Array.isArray(p.decisions) && p.decisions.length) {
          const ul = el("ul", "bullet-list");
          p.decisions.forEach((d) => ul.appendChild(el("li", "", d)));
          card.appendChild(ul);
        }

        if (Array.isArray(p.tech_stack) && p.tech_stack.length) {
          const tags = el("div", "tags");
          p.tech_stack.forEach((t) => tags.appendChild(el("span", "tag", t)));
          card.appendChild(tags);
        }

        const links = el("div", "card-links");
        if (safeHref(p.repo_url)) links.appendChild(linkEl(p.repo_url, "Repository ->"));
        if (safeHref(p.changelog_url) && p.changelog_url !== p.repo_url) {
          links.appendChild(linkEl(p.changelog_url, p.id === "apex-flow" ? "CI Workflow" : "Changelog"));
        }
        if (links.childNodes.length) card.appendChild(links);
        projectList.appendChild(card);
      });
    }

    const expList = document.getElementById("experience-list");
    expList.replaceChildren();
    const entries = Array.isArray(data.research_and_leadership) ? data.research_and_leadership : [];
    entries.forEach((r, idx) => {
      const card = el("article", "card reveal");
      card.style.setProperty("--reveal-delay", `${Math.min(idx * 0.06, 0.24)}s`);
      card.appendChild(el("h3", "", r.title || ""));
      card.appendChild(el("p", "subtitle", `${r.role || ""}${r.status ? " · " + r.status : ""}`));
      card.appendChild(el("p", "", r.summary || ""));
      expList.appendChild(card);
    });

    const notesList = document.getElementById("notes-list");
    notesList.replaceChildren();
    const notes = [
      {
        title: "DRY WASH Release Notes",
        desc: "Changes and upgrade notes between v1.0.0 and v2.0.0.",
        url: "https://github.com/nandan503/drywash/blob/main/docs/RELEASES.md",
      },
      {
        title: "DRY WASH Security Policy",
        desc: "Password hashing, session flags, CSRF checks, and role limits.",
        url: "https://github.com/nandan503/drywash/blob/main/SECURITY.md",
      },
      {
        title: "Apex-Flow CI Pipeline",
        desc: "Syntax check, Gitleaks secret scan, and Semgrep rules run on PRs.",
        url: "https://github.com/nandan503/Apex-Flow/blob/main/.github/workflows/ci.yml",
      },
      {
        title: "Error Logger Test Suite",
        desc: "Flask route and exception-handling unit tests.",
        url: "https://github.com/nandan503/Nandanprince-python/tree/main/tests",
      },
    ];
    notes.forEach((n, idx) => {
      const a = linkEl(n.url, "", "card note-card reveal");
      a.style.setProperty("--reveal-delay", `${Math.min(idx * 0.06, 0.24)}s`);
      a.appendChild(el("h3", "", n.title));
      a.appendChild(el("p", "", n.desc));
      a.appendChild(el("span", "inline-link mono note-cta", "Read on GitHub ->"));
      notesList.appendChild(a);
    });

    const footerLinks = document.getElementById("footer-links");
    footerLinks.replaceChildren();
    if (safeHref(contact.github_url)) footerLinks.appendChild(linkEl(contact.github_url, "GitHub"));
    if (safeHref(contact.linkedin_url)) footerLinks.appendChild(linkEl(contact.linkedin_url, "LinkedIn"));
    if (contact.email) footerLinks.appendChild(linkEl(`mailto:${contact.email}`, "Email"));

    setupCardSpotlights();
    setupRevealObserver();
  }

  fetch("./data/portfolio.json", { cache: "no-store" })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then(render)
    .catch(() => {
      const bodyEl = document.getElementById("showcase-body");
      if (bodyEl) {
        bodyEl.replaceChildren(el("p", "empty-state", "Could not load project data. Try refreshing the page."));
      }
      setupRevealObserver();
    });
})();
