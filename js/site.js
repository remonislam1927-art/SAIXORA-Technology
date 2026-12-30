(() => {
  "use strict";

  // Mobile Menu Toggle
  const toggleBtn = document.getElementById("nav-toggle");
  const navLinks  = document.getElementById("nav-links");
  if (toggleBtn && navLinks) {
    toggleBtn.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }

  // Graceful Logo Fallback
  document.querySelectorAll(".nav-logo-img").forEach((img) => {
    img.addEventListener("error", () => {
      img.style.display = "none";
      const fallback = img.nextElementSibling;
      if (fallback && fallback.classList.contains("nav-logo-fallback")) {
        fallback.style.display = "inline-flex";
      }
    });
  });

  // Contact Form Handler -> saixoratechnology@gmail.com
  const contactForm = document.getElementById("contact-form");
  const feedbackEl  = document.getElementById("form-feedback");
  if (contactForm && feedbackEl) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name    = document.getElementById("cf-name").value.trim();
      const email   = document.getElementById("cf-email").value.trim();
      const topic   = document.getElementById("cf-topic").value;
      const message = document.getElementById("cf-message").value.trim();

      if (!name || !email || !message) return;

      const subject = encodeURIComponent(`[SAIXORA Inquiry - ${topic}] from ${name}`);
      const body    = encodeURIComponent(
        `Name: ${name}\nEmail: ${email}\nCategory: ${topic}\n\nMessage:\n${message}`
      );

      feedbackEl.textContent = "Inquiry prepared for saixoratechnology@gmail.com. Opening your email app...";
      feedbackEl.classList.add("show");

      window.location.href = `mailto:saixoratechnology@gmail.com?subject=${subject}&body=${body}`;
    });
  }
})();
/* === SMOOTH_SCROLL_V4_START === */
(() => {
  "use strict";

  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NAV_OFFSET = 82;

  function smoothScrollToY(targetY, duration = 720) {
    const clampedY = Math.max(0, Math.min(targetY, document.documentElement.scrollHeight - window.innerHeight));
    if (window.__SAIXORA_LENIS__) {
      window.__SAIXORA_LENIS__.scrollTo(clampedY, { duration: duration / 1000 });
      return;
    }
    if (REDUCED) {
      window.scrollTo(0, clampedY);
      return;
    }
    const startY = window.scrollY || window.pageYOffset || 0;
    const diff = clampedY - startY;
    if (Math.abs(diff) < 2) return;

    const startTime = performance.now();
    function step(now) {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      window.scrollTo(0, startY + diff * ease);
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function smoothScrollToTarget(selector) {
    if (!selector) return false;
    if (selector === "#top") {
      smoothScrollToY(0, 750);
      return true;
    }
    const el = document.querySelector(selector);
    if (!el) return false;
    const top = el.getBoundingClientRect().top + (window.scrollY || 0) - NAV_OFFSET;
    smoothScrollToY(top, 780);
    return true;
  }

  // Smooth scroll for ALL in-page links (#section) and [data-scroll-to] buttons
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest('a[href^="#"], button[data-scroll-to], [data-scroll-to]');
    if (!trigger) return;
    if (document.body.classList.contains("scroll-locked")) return;

    const dataTarget = trigger.getAttribute("data-scroll-to");
    const hrefTarget = trigger.getAttribute("href");
    const targetSel = dataTarget || (hrefTarget && hrefTarget.length > 1 ? hrefTarget : "");

    if (targetSel && smoothScrollToTarget(targetSel)) {
      e.preventDefault();
      // Close mobile nav drawer if open
      const navLinks = document.getElementById("nav-links");
      const navToggle = document.getElementById("nav-toggle");
      if (navLinks && navLinks.classList.contains("open")) {
        navLinks.classList.remove("open");
        if (navToggle) navToggle.setAttribute("aria-expanded", "false");
      }
    }
  });

  // Clicking the active page's own nav link smoothly scrolls back to top
  document.querySelectorAll(".navbar .nav-links a.active").forEach((a) => {
    a.addEventListener("click", (e) => {
      if ((window.scrollY || 0) > 40) {
        e.preventDefault();
        smoothScrollToY(0, 760);
      }
    });
  });

  // Floating Smooth Scroll-to-Top Button on Subpages
  if (!document.getElementById("experience-3d") && !document.getElementById("sx-top-btn")) {
    const topBtn = document.createElement("button");
    topBtn.id = "sx-top-btn";
    topBtn.type = "button";
    topBtn.className = "sx-top-btn";
    topBtn.setAttribute("aria-label", "Scroll smoothly to top");
    topBtn.innerHTML = "&uarr;";
    topBtn.addEventListener("click", () => smoothScrollToY(0, 780));
    document.body.appendChild(topBtn);

    const syncTopBtn = () => topBtn.classList.toggle("is-visible", (window.scrollY || 0) > 320);
    window.addEventListener("scroll", syncTopBtn, { passive: true });
    syncTopBtn();
  }
})();
/* === SMOOTH_SCROLL_V4_END === */
/* === V5_INQUIRY_START === */
(() => {
  "use strict";
  const form = document.getElementById("sx-inquiry-form");
  if (!form) return;

  const nameEl    = document.getElementById("inq-name");
  const typeEl    = document.getElementById("inq-type");
  const detailsEl = document.getElementById("inq-details");
  const btnWa     = document.getElementById("btn-send-wa");
  const btnMail   = document.getElementById("btn-send-mail");

  function composeText() {
    const name = (nameEl?.value || "").trim() || "Client";
    const type = typeEl?.value || "General Inquiry";
    const details = (detailsEl?.value || "").trim() || "Please share more details and next steps.";
    return {
      subject: `${type} - ${name}`,
      body: `Hello SAIXORA Technology,\n\nName / Organization: ${name}\nInquiry Type: ${type}\nDetails:\n${details}\n\nSent via SAIXORA Technology Website`
    };
  }

  if (btnWa) {
    btnWa.addEventListener("click", () => {
      const msg = composeText();
      const url = `https://wa.me/917001644186?text=${encodeURIComponent(msg.body)}`;
      window.open(url, "_blank", "noopener,noreferrer");
    });
  }

  if (btnMail) {
    btnMail.addEventListener("click", () => {
      const msg = composeText();
      const url = `mailto:saixoratechnology@gmail.com?subject=${encodeURIComponent(msg.subject)}&body=${encodeURIComponent(msg.body)}`;
      window.location.href = url;
    });
  }
})();
/* === V5_INQUIRY_END === */