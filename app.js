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
    const metrics = Array.isArray(data.metrics) ? data.metrics.filter((m) => safeHref(m.evidence_url)) : [];
    const gate = data.readiness_gate || {};

    const items = projects.map((p) => ({
      id: p.id || p.name,
      label: p.name === "Python Error Logger" ? "Error Logger" : (p.name || "Project"),
      path: `${(p.repo_url || "").replace("https://", "")}`,
      type: "project",
      payload: p,
    }));

    items.push({
      id: "verified-kpis",
      label: "Verified KPIs",
      path: "github.com/nandan503 · public evidence index",
      type: "kpis",
      payload: metrics,
    });

    function show(index, animate) {
      const item = items[index] || items[0];
      if (!item) {
        pathEl.textContent = "No items";
        bodyEl.replaceChildren(el("p", "empty-state", "No projects published yet."));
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

      if (item.type === "project") {
        const p = item.payload;
        const left = el("div");
        left.appendChild(el("div", "showcase-title", `${p.name || ""} — ${p.subtitle || ""}`));
        left.appendChild(el("p", "showcase-desc", p.summary || ""));
        const tags = el("div", "tags");
        (Array.isArray(p.tech_stack) ? p.tech_stack.slice(0, 5) : []).forEach((t) => tags.appendChild(el("span", "tag", t)));
        left.appendChild(tags);

        const right = el("div", "meta-panel");
        const defense = p.defense_verified === "verified" ? "Verified" : `Pending (${gate.defended_repos || 0}/${gate.total_repos || 0})`;
        const rows = [
          ["Cold Defense", defense],
          ["Key Decisions", `${Array.isArray(p.decisions) ? p.decisions.length : 0} documented`],
          ["Repository", "Public on GitHub"],
        ];
        rows.forEach(([k, v]) => {
          const r = el("div", "meta-row");
          r.appendChild(el("span", "meta-key", k));
          r.appendChild(el("span", "meta-val mono", v));
          right.appendChild(r);
        });
        if (safeHref(p.repo_url)) {
          const linkRow = el("div", "meta-row");
          linkRow.appendChild(el("span", "meta-key", "Source"));
          linkRow.appendChild(linkEl(p.repo_url, "Open Repo ->", "inline-link mono"));
          right.appendChild(linkRow);
        }

        bodyEl.appendChild(left);
        bodyEl.appendChild(right);
      } else {
        const left = el("div");
        left.appendChild(el("div", "showcase-title", "Verified Engineering Proof Index"));
        left.appendChild(
          el("p", "showcase-desc", "Zero fabricated metrics: every public row links to an external GitHub commit, CI workflow, release doc, or test directory. Private learning quizzes remain private.")
        );
        const tags = el("div", "tags");
        [`${metrics.length} public rows`, "https:// verified", "Readiness-gated"].forEach((t) =>
          tags.appendChild(el("span", "tag", t))
        );
        left.appendChild(tags);

        const right = el("div", "meta-panel");
        [
          ["Readiness Gate", gate.unlocked ? "Unlocked" : "Locked (Prep Mode)"],
          ["Repos Defended", `${gate.defended_repos || 0}/${gate.total_repos || 0}`],
          ["Public Metrics", `${metrics.length} linked`],
        ].forEach(([k, v]) => {
          const r = el("div", "meta-row");
          r.appendChild(el("span", "meta-key", k));
          r.appendChild(el("span", "meta-val mono", v));
          right.appendChild(r);
        });

        bodyEl.appendChild(left);
        bodyEl.appendChild(right);
      }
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
    const gate = data.readiness_gate || {};

    document.getElementById("nav-brand").textContent = name;
    document.getElementById("footer-name").textContent = name;
    document.getElementById("footer-location").textContent = `${edu.college || "Ludhiana"} · ${contact.location || "Delhi-NCR, India"}`;

    const navGh = document.getElementById("nav-github");
    if (navGh && safeHref(contact.github_url)) {
      navGh.href = contact.github_url;
    }

    setupCopyButton(contact.github_url);

    const defended = typeof gate.defended_repos === "number" ? gate.defended_repos : 0;
    const total = typeof gate.total_repos === "number" ? gate.total_repos : 0;
    const badgeText = document.getElementById("readiness-badge-text");
    const badgeDot = document.querySelector(".prep-dot");
    if (badgeText) {
      badgeText.textContent = gate.unlocked
        ? `Ready for Applications · ${defended}/${total} repos cold-defended ->`
        : `Prep Mode · ${defended}/${total} repos cold-defended ->`;
    }
    if (badgeDot) {
      badgeDot.classList.toggle("unlocked", Boolean(gate.unlocked));
    }

    const subtitleEl = document.getElementById("hero-subtitle");
    if (subtitleEl) {
      subtitleEl.textContent = `I'm ${name}, a ${edu.year || "3rd-year"} ${edu.degree || "B.Tech CSE"} student at ${edu.college || "Gulzar Group of Institutes, Ludhiana"} building real web systems and strengthening core fundamentals from scratch.`;
    }

    renderShowcase(data);

    const projects = Array.isArray(data.featured_projects) ? data.featured_projects : [];
    const projectsMeta = document.getElementById("projects-meta");
    if (projectsMeta) {
      projectsMeta.textContent = `${projects.length} active repositories · honest status`;
    }

    const projectList = document.getElementById("project-list");
    projectList.replaceChildren();
    if (!projects.length) {
      projectList.appendChild(el("p", "empty-state", "No projects published yet."));
    } else {
      projects.forEach((p, idx) => {
        const card = el("article", "card reveal");
        card.style.setProperty("--reveal-delay", `${Math.min(idx * 0.08, 0.24)}s`);
        const head = el("div", "card-head");
        head.appendChild(el("h3", "", p.name || "Project"));
        const defense = p.defense_verified === "verified" ? "verified" : "pending";
        head.appendChild(el("span", `badge badge-${defense}`, `Defense: ${defense}`));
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
        if (safeHref(p.changelog_url)) links.appendChild(linkEl(p.changelog_url, "Decisions / CI"));
        if (links.childNodes.length) card.appendChild(links);
        projectList.appendChild(card);
      });
    }

    const metrics = Array.isArray(data.metrics) ? data.metrics.filter((m) => safeHref(m.evidence_url)) : [];
    const kpisMeta = document.getElementById("kpis-meta");
    if (kpisMeta) {
      kpisMeta.textContent = `${metrics.length} linked artifacts · zero fabricated metrics`;
    }

    const kpiRows = document.getElementById("kpi-rows");
    kpiRows.replaceChildren();
    if (!metrics.length) {
      const tr = el("tr");
      const td = el("td", "empty-state", "No externally verified metrics published yet.");
      td.colSpan = 6;
      tr.appendChild(td);
      kpiRows.appendChild(tr);
    } else {
      metrics.forEach((m) => {
        const tr = el("tr");
        tr.appendChild(el("td", "", m.name || ""));
        tr.appendChild(el("td", "", m.value || ""));
        tr.appendChild(el("td", "", m.target || ""));
        const defenseTd = el("td");
        const defense = m.defense_verified === "verified" ? "verified" : "pending";
        defenseTd.appendChild(el("span", `badge badge-${defense}`, defense));
        tr.appendChild(defenseTd);
        const evTd = el("td");
        evTd.appendChild(linkEl(m.evidence_url, "Verify ->", "inline-link"));
        tr.appendChild(evTd);
        tr.appendChild(el("td", "", m.verification_method || ""));
        kpiRows.appendChild(tr);
      });
    }

    const roadmap = data.roadmap || {};
    document.getElementById("roadmap-track").textContent = `Track: ${roadmap.track || "Python Backend -> Full-Stack Web"}`;
    document.getElementById("roadmap-level").textContent = roadmap.current_level || "Level 0";

    const stagesWrap = document.getElementById("roadmap-stages");
    stagesWrap.replaceChildren();
    (Array.isArray(roadmap.stages) ? roadmap.stages : []).forEach((s, idx) => {
      const card = el("article", "card reveal");
      card.style.setProperty("--reveal-delay", `${Math.min(idx * 0.08, 0.24)}s`);
      card.appendChild(el("h3", "", `${s.level || ""} — ${s.label || ""}`));
      const ul = el("ul", "bullet-list");
      (Array.isArray(s.topics) ? s.topics : []).forEach((t) => ul.appendChild(el("li", "", t)));
      card.appendChild(ul);
      if (safeHref(s.roadmap_url)) {
        const links = el("div", "card-links");
        links.appendChild(linkEl(s.roadmap_url, "Open roadmap.sh ->"));
        card.appendChild(links);
      }
      stagesWrap.appendChild(card);
    });

    const skills = data.skills || {};
    const fillList = (id, items, fallback) => {
      const target = document.getElementById(id);
      target.replaceChildren();
      (Array.isArray(items) && items.length ? items : [fallback]).forEach((item) => target.appendChild(el("li", "", item)));
    };
    fillList("skills-fundamentals", skills.working_fundamentals, "Calibrating baseline.");
    fillList("skills-projects", skills.used_in_projects, "None listed yet.");

    const renderProofList = (id, items, emptyText) => {
      const box = document.getElementById(id);
      box.replaceChildren();
      const valid = Array.isArray(items) ? items.filter((item) => safeHref(item.evidence_url)) : [];
      if (!valid.length) {
        box.appendChild(el("p", "empty-state", emptyText));
        return;
      }
      const ul = el("ul", "bullet-list");
      valid.forEach((item) => {
        const li = el("li");
        li.appendChild(linkEl(item.evidence_url, item.title || item.name || "Proof link", "inline-link"));
        if (item.issuer || item.date) {
          li.appendChild(document.createTextNode(` — ${item.issuer || item.date}`));
        }
        ul.appendChild(li);
      });
      box.appendChild(ul);
    };
    renderProofList("certificates-list", data.certificates, "No external certificates completed yet — LinkedIn Learning Level 0 path is queued.");
    renderProofList("weekly-proofs-list", data.weekly_proofs, "Weekly proof commits and public Gists will appear here starting Week 1.");

    const researchList = document.getElementById("research-list");
    researchList.replaceChildren();
    const research = Array.isArray(data.research_and_leadership) ? data.research_and_leadership : [];
    if (!research.length) {
      researchList.appendChild(el("p", "empty-state", "No verified research or leadership entries yet."));
    } else {
      research.forEach((r, idx) => {
        const card = el("article", "card reveal");
        card.style.setProperty("--reveal-delay", `${Math.min(idx * 0.06, 0.24)}s`);
        card.appendChild(el("h3", "", r.title || ""));
        card.appendChild(el("p", "subtitle", `${r.role || ""} · ${r.status || ""}`));
        card.appendChild(el("p", "", r.summary || ""));
        researchList.appendChild(card);
      });
    }

    const footerLinks = document.getElementById("footer-links");
    footerLinks.replaceChildren();
    if (safeHref(contact.github_url)) footerLinks.appendChild(linkEl(contact.github_url, "GitHub"));
    if (safeHref(contact.linkedin_url)) footerLinks.appendChild(linkEl(contact.linkedin_url, "LinkedIn"));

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
        bodyEl.replaceChildren(el("p", "empty-state", "Portfolio data could not be loaded. Serve via HTTP or GitHub Pages."));
      }
      setupRevealObserver();
    });
})();
