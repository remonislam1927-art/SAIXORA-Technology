(() => {
  "use strict";

  const DATA = {
    id: "root",
    title: "SAIXORA Technology",
    sub: "Tap to Expand",
    branches: [
      {
        id: "vision",
        title: "Our Vision",
        theme: "theme-blue",
        stroke: "#38d4ff",
        subtopics: [
          {
            id: "v-problems",
            title: "Solve Real-World Problems",
            details: [
              "Build practical software that fixes daily friction in schools, homes, and workspaces.",
              "Lean, bloat-free architecture tuned to run fast even on everyday hardware.",
              "Offline-resilient reliability so protection never breaks when internet drops."
            ]
          },
          {
            id: "v-india",
            title: "Empower Indian People",
            details: [
              "Inspire student-builders across India to ship real technology early.",
              "Deliver affordable, high-efficiency local SaaS tailored for Indian institutions.",
              "Grow skill-driven engineering opportunities and collaborations as SAIXORA scales."
            ]
          },
          {
            id: "v-nation",
            title: "Grow Our Country",
            details: [
              "Modernize classrooms and smart labs nationwide with disciplined digital security.",
              "Represent homegrown Indian software craftsmanship on the global stage."
            ],
            callout: {
              text: "Mission: Made in India — You Think, I Built.",
              href: "pages/about.html"
            }
          }
        ]
      },
      {
        id: "shield",
        title: "SAIXORA Shield",
        theme: "theme-lavender",
        stroke: "#c3a6ff",
        subtopics: [
          {
            id: "s-apps",
            title: "3-App Ecosystem",
            details: [
              "Device Shield (Windows & Android): Startup kiosk lock & offline session expiry.",
              "Staff Shield (Android): Fast period, class & subject-based screen unlock.",
              "Admin Shield (Android): Master command dashboard, remote locks & audit logs."
            ]
          },
          {
            id: "s-live",
            title: "Live Control & Alerts",
            details: [
              "WebRTC Remote Live View with optional MP4 session recording.",
              "Push-to-Talk (PTT) live voice & Text-to-Speech classroom broadcasts.",
              "Instant tamper alerts the second unauthorized access is attempted."
            ]
          },
          {
            id: "s-use",
            title: "Schools & Home Safety",
            details: [
              "Protects school smart boards, computer labs & coaching institutes from misuse.",
              "Helps parents supervise study PCs and build healthy screen habits at home."
            ],
            callout: {
              text: "Try SAIXORA Shield — Explore Official Downloads ->",
              href: "https://remonislam1927-art.github.io/saixora-shield-downloads/",
              external: true
            }
          }
        ]
      }
    ]
  };

  const stageEl    = document.getElementById("mm-stage");
  const svgEl      = document.getElementById("mm-svg");
  const colRoot    = document.getElementById("mm-col-root");
  const colBranch  = document.getElementById("mm-col-branch");
  const colSub     = document.getElementById("mm-col-sub");
  const colDetails = document.getElementById("mm-col-details");
  const btnExpand  = document.getElementById("mm-expand-all");
  const btnReset   = document.getElementById("mm-reset");

  if (!stageEl || !svgEl || !colRoot) return;

  const state = {
    rootOpen: false,
    openBranchId: null,
    openSubId: null
  };

  function makeCurve(fromEl, toEl, color, dashed = false) {
    if (!fromEl || !toEl) return;
    const sRect = stageEl.getBoundingClientRect();
    const a = fromEl.getBoundingClientRect();
    const b = toEl.getBoundingClientRect();

    const x1 = a.right - sRect.left + stageEl.scrollLeft;
    const y1 = a.top + a.height * 0.5 - sRect.top + stageEl.scrollTop;
    const x2 = b.left - sRect.left + stageEl.scrollLeft;
    const y2 = b.top + b.height * 0.5 - sRect.top + stageEl.scrollTop;
    const dx = Math.max(24, (x2 - x1) * 0.55);

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`);
    path.setAttribute("class", dashed ? "mm-curve dashed" : "mm-curve");
    path.setAttribute("stroke", color);
    svgEl.appendChild(path);
  }

  function redrawConnectors() {
    svgEl.innerHTML = "";
    svgEl.setAttribute("width", String(stageEl.scrollWidth));
    svgEl.setAttribute("height", String(stageEl.scrollHeight));

    const rootBtn = colRoot.querySelector("[data-node='root']");
    if (!state.rootOpen || !rootBtn) return;

    DATA.branches.forEach((br) => {
      const bEl = colBranch.querySelector(`[data-node='${br.id}']`);
      makeCurve(rootBtn, bEl, br.stroke, false);

      if (state.openBranchId === br.id) {
        br.subtopics.forEach((sub) => {
          const sEl = colSub.querySelector(`[data-node='${sub.id}']`);
          makeCurve(bEl, sEl, br.stroke, false);

          if (state.openSubId === sub.id) {
            colDetails.querySelectorAll("[data-detail-for='" + sub.id + "']").forEach((dEl) => {
              const isCallout = dEl.classList.contains("mm-callout");
              makeCurve(sEl, dEl, br.stroke, isCallout);
            });
          }
        });
      }
    });
  }

  function render() {
    colRoot.innerHTML = "";
    colBranch.innerHTML = "";
    colSub.innerHTML = "";
    colDetails.innerHTML = "";

    // Column 1: Central Node
    const rootBtn = document.createElement("button");
    rootBtn.type = "button";
    rootBtn.className = "mm-node mm-root";
    rootBtn.dataset.node = "root";
    rootBtn.innerHTML = `<strong>${DATA.title}</strong><small>${state.rootOpen ? "Click to Collapse" : "Tap to Open Branches"}</small>`;
    rootBtn.onclick = () => {
      state.rootOpen = !state.rootOpen;
      if (!state.rootOpen) {
        state.openBranchId = null;
        state.openSubId = null;
      }
      render();
    };
    colRoot.appendChild(rootBtn);

    // Column 2: Main Branches
    if (state.rootOpen) {
      DATA.branches.forEach((br) => {
        const bBtn = document.createElement("button");
        bBtn.type = "button";
        const isOpen = state.openBranchId === br.id;
        bBtn.className = `mm-node mm-branch ${br.theme}${isOpen ? " is-open" : ""}`;
        bBtn.dataset.node = br.id;
        bBtn.innerHTML = `<span>${br.title}</span><span>${isOpen ? "-" : "+"}</span>`;
        bBtn.onclick = () => {
          state.openBranchId = isOpen ? null : br.id;
          state.openSubId = null;
          render();
        };
        colBranch.appendChild(bBtn);

        // Column 3: Subtopics of Open Branch
        if (isOpen) {
          br.subtopics.forEach((sub) => {
            const sBtn = document.createElement("button");
            sBtn.type = "button";
            const subOpen = state.openSubId === sub.id;
            sBtn.className = `mm-node mm-sub ${br.theme}${subOpen ? " is-open" : ""}`;
            sBtn.dataset.node = sub.id;
            sBtn.innerHTML = `<span>${sub.title}</span><span>${subOpen ? "&rarr;" : "+"}</span>`;
            sBtn.onclick = () => {
              state.openSubId = subOpen ? null : sub.id;
              render();
            };
            colSub.appendChild(sBtn);

            // Column 4: Details + Callout of Open Subtopic
            if (subOpen) {
              const stack = document.createElement("div");
              stack.className = "mm-detail-stack";
              sub.details.forEach((line) => {
                const d = document.createElement("div");
                d.className = "mm-node mm-detail";
                d.dataset.detailFor = sub.id;
                d.textContent = line;
                stack.appendChild(d);
              });
              if (sub.callout) {
                const c = document.createElement("a");
                c.className = "mm-node mm-callout";
                c.dataset.detailFor = sub.id;
                c.href = sub.callout.href;
                if (sub.callout.external) {
                  c.target = "_blank";
                  c.rel = "noopener noreferrer";
                }
                c.textContent = sub.callout.text;
                stack.appendChild(c);
              }
              colDetails.appendChild(stack);
            }
          });
        }
      });
    }

    requestAnimationFrame(redrawConnectors);
  }

  if (btnExpand) {
    btnExpand.onclick = () => {
      state.rootOpen = true;
      state.openBranchId = "shield";
      state.openSubId = "s-use";
      render();
    };
  }

  if (btnReset) {
    btnReset.onclick = () => {
      state.rootOpen = false;
      state.openBranchId = null;
      state.openSubId = null;
      render();
    };
  }

  window.addEventListener("resize", () => requestAnimationFrame(redrawConnectors));
  stageEl.addEventListener("scroll", () => requestAnimationFrame(redrawConnectors), { passive: true });
  render();
})();