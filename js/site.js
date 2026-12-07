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