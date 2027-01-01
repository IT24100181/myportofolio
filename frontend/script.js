(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  /* =========================================================
     1. THEME SWITCHER (DARK / LIGHT)
     ========================================================= */
  const rootEl = document.documentElement;
  const themeToggle = document.getElementById("theme-toggle");

  function applyTheme(theme) {
    rootEl.setAttribute("data-theme", theme);
    if (themeToggle) {
      const isLight = theme === "light";
      themeToggle.setAttribute("aria-pressed", String(isLight));
      themeToggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
    }
    try {
      localStorage.setItem("portfolio-theme", theme);
    } catch {}
    window.dispatchEvent(new CustomEvent("portfolio:theme", { detail: { theme } }));
  }

  applyTheme(rootEl.getAttribute("data-theme") === "light" ? "light" : "dark");

  themeToggle?.addEventListener("click", () => {
    const current = rootEl.getAttribute("data-theme") === "light" ? "light" : "dark";
    applyTheme(current === "dark" ? "light" : "dark");
  });

  /* =========================================================
     2. LIQUID NAVIGATION & MOBILE DRAWER
     ========================================================= */
  const header = document.getElementById("top-header");
  const navToggle = document.querySelector(".nav-toggle");
  const navLinksWrap = document.getElementById("primary-nav");
  const navPill = document.querySelector(".nav-liquid-pill");
  const navItems = Array.from(document.querySelectorAll(".nav-links a[data-nav-link]"));
  let activeNavId = "";

  function moveLiquidPill(target) {
    if (!navPill || !navLinksWrap || !target) return;
    if (window.innerWidth <= 920) {
      navPill.classList.remove("is-visible");
      return;
    }
    const left = target.offsetLeft;
    const width = target.offsetWidth;
    navPill.style.width = `${width}px`;
    navPill.style.transform = `translateX(${left}px)`;
    navPill.classList.add("is-visible");
  }

  function resetLiquidPill() {
    const activeEl = navItems.find((item) => item.dataset.navLink === activeNavId);
    if (activeEl) {
      moveLiquidPill(activeEl);
    } else {
      navPill?.classList.remove("is-visible");
    }
  }

  function setActiveNav(id) {
    activeNavId = id || "";
    navItems.forEach((link) => {
      link.classList.toggle("is-active", link.dataset.navLink === activeNavId);
    });
    resetLiquidPill();
  }

  navItems.forEach((link) => {
    link.addEventListener("mouseenter", () => moveLiquidPill(link));
    link.addEventListener("focus", () => moveLiquidPill(link));
    link.addEventListener("click", () => {
      setActiveNav(link.dataset.navLink);
      closeMobileNav();
    });
  });

  navLinksWrap?.addEventListener("mouseleave", resetLiquidPill);

  function closeMobileNav() {
    navLinksWrap?.classList.remove("open");
    navToggle?.setAttribute("aria-expanded", "false");
  }

  navToggle?.addEventListener("click", () => {
    const isOpen = navLinksWrap?.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(Boolean(isOpen)));
  });

  document.querySelectorAll(".nav-links a, .brand").forEach((link) => {
    link.addEventListener("click", closeMobileNav);
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMobileNav();
  });

  // Deterministic scroll-spy for liquid pill
  const sectionIds = ["home", "about", "skills", "projects", "experience", "contact"];
  const observedSections = sectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function syncActiveNavFromScroll() {
    if (!observedSections.length) return;
    const scrollBottom = window.scrollY + window.innerHeight;
    const docHeight = document.documentElement.scrollHeight;

    // Only highlight Contact at the very bottom if Contact is actually on screen
    if (window.scrollY > 80 && scrollBottom >= docHeight - 24) {
      if (activeNavId !== "contact") setActiveNav("contact");
      return;
    }

    const probeY = window.innerHeight * 0.36;
    let currentId = "home";

    for (const section of observedSections) {
      const rect = section.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom > probeY) {
        currentId = section.id;
        break;
      }
      if (rect.top <= probeY) {
        currentId = section.id;
      }
    }

    const nextNavId = currentId === "home" ? "" : currentId;
    if (nextNavId !== activeNavId) {
      setActiveNav(nextNavId);
    }
  }

  window.addEventListener(
    "resize",
    () => {
      resetLiquidPill();
    },
    { passive: true }
  );

  /* =========================================================
     3. KINETIC HERO TYPOGRAPHY
     ========================================================= */
  const heroTitle = document.querySelector(".hero-title");
  if (heroTitle) {
    let charIndex = 0;
    heroTitle.querySelectorAll("[data-kinetic]").forEach((line) => {
      const text = line.textContent || "";
      line.textContent = "";
      Array.from(text).forEach((ch) => {
        const span = document.createElement("span");
        span.className = "kinetic-char";
        span.setAttribute("aria-hidden", "true");
        span.textContent = ch === " " ? "\u00A0" : ch;
        span.style.setProperty("--char-delay", `${charIndex * 26}ms`);
        span.style.setProperty("--shine-delay", `${charIndex * 48}ms`);
        line.append(span);
        charIndex += 1;
      });
    });

    if (prefersReducedMotion) {
      heroTitle.classList.add("is-animated");
    } else {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => heroTitle.classList.add("is-animated"));
      });
    }
  }

  /* =========================================================
     4. SCROLL PROGRESS & HEADER ELEVATION
     ========================================================= */
  let scrollTicking = false;
  function updateScrollProgress() {
    scrollTicking = false;
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
    document.documentElement.style.setProperty("--scroll-progress", ratio.toFixed(4));
    header?.classList.toggle("is-scrolled", scrollTop > 24);
    syncActiveNavFromScroll();
  }

  document.querySelector(".site-header .brand")?.addEventListener("click", () => {
    setActiveNav("");
  });

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateScrollProgress);
      }
    },
    { passive: true }
  );
  updateScrollProgress();

  /* =========================================================
     5. POINTER SPOTLIGHT, 3D TILT & MAGNETIC INTERACTIONS
     ========================================================= */
  if (finePointer && !prefersReducedMotion) {
    document.body.classList.add("has-pointer");

    window.addEventListener(
      "pointermove",
      (event) => {
        document.documentElement.style.setProperty("--cursor-x", `${event.clientX}px`);
        document.documentElement.style.setProperty("--cursor-y", `${event.clientY}px`);
      },
      { passive: true }
    );

    // Card spotlight & gentle 3D tilt
    document.querySelectorAll(".glass-surface").forEach((surface) => {
      surface.addEventListener("pointermove", (event) => {
        const rect = surface.getBoundingClientRect();
        const px = event.clientX - rect.left;
        const py = event.clientY - rect.top;
        surface.style.setProperty("--mx", `${px}px`);
        surface.style.setProperty("--my", `${py}px`);

        if (surface.classList.contains("tilt-card") && !surface.hasAttribute("data-portrait-dome")) {
          const rx = (px / rect.width - 0.5) * 6;
          const ry = (py / rect.height - 0.5) * -6;
          surface.style.transform = `perspective(900px) rotateY(${rx.toFixed(2)}deg) rotateX(${ry.toFixed(2)}deg) translateY(-3px)`;
        }
      });

      surface.addEventListener("pointerleave", () => {
        if (surface.classList.contains("tilt-card") && !surface.hasAttribute("data-portrait-dome")) {
          surface.style.transform = "";
        }
      });
    });

    // Magnetic buttons & links
    document.querySelectorAll("[data-magnetic]").forEach((el) => {
      el.addEventListener("pointermove", (event) => {
        const rect = el.getBoundingClientRect();
        const dx = (event.clientX - (rect.left + rect.width / 2)) * 0.22;
        const dy = (event.clientY - (rect.top + rect.height / 2)) * 0.22;
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      el.addEventListener("pointerleave", () => {
        el.style.transform = "";
      });
    });
  }

  /* =========================================================
     6. PROJECT GALLERY IMAGES & FEATURED SPOTLIGHT CONTROLS
     ========================================================= */
  document.querySelectorAll(".project-visual[data-image]").forEach((visual) => {
    if (visual.querySelector("img")) return;
    const imagePath = visual.dataset.image;
    if (!imagePath) return;

    const image = new Image();
    image.src = imagePath;
    image.alt = "";
    image.onload = () => {
      const badge = visual.querySelector(".project-index-badge");
      visual.textContent = "";
      if (badge) visual.append(badge);
      visual.append(image);
      visual.classList.add("has-image");
    };
  });

  const projectCards = Array.from(document.querySelectorAll(".project-card[data-project-index]"));
  const projectCounter = document.getElementById("project-counter");
  const spotlightLabel = document.getElementById("project-spotlight-name");
  const prevBtn = document.getElementById("project-prev");
  const nextBtn = document.getElementById("project-next");
  let spotlightIndex = 0;

  function updateProjectSpotlight(nextIndex) {
    if (!projectCards.length) return;
    spotlightIndex = (nextIndex + projectCards.length) % projectCards.length;
    let activeTitle = "";
    projectCards.forEach((card, index) => {
      const isActive = index === spotlightIndex;
      card.classList.toggle("is-spotlight", isActive);
      card.classList.toggle("featured-project", isActive);
      if (isActive) activeTitle = card.dataset.projectTitle || "";
    });
    if (projectCounter) {
      projectCounter.textContent = `${String(spotlightIndex + 1).padStart(2, "0")} / ${String(projectCards.length).padStart(2, "0")}`;
    }
    if (spotlightLabel && activeTitle) {
      spotlightLabel.textContent = `Featured: ${activeTitle}`;
    }
  }

  prevBtn?.addEventListener("click", () => updateProjectSpotlight(spotlightIndex - 1));
  nextBtn?.addEventListener("click", () => updateProjectSpotlight(spotlightIndex + 1));

  /* =========================================================
     8. COPY CODE SNIPPET MICRO-INTERACTION
     ========================================================= */
  const copyBtn = document.querySelector(".copy-code-btn");
  const devSnippet = document.getElementById("dev-snippet");

  copyBtn?.addEventListener("click", async () => {
    if (!devSnippet) return;
    const label = copyBtn.querySelector(".copy-label");
    try {
      await navigator.clipboard.writeText(devSnippet.textContent || "");
      if (label) label.textContent = "Copied";
    } catch {
      if (label) label.textContent = "Ready";
    }
    window.setTimeout(() => {
      if (label) label.textContent = "Copy";
    }, 1600);
  });

  /* =========================================================
     9. SCROLL REVEALS & METRIC COUNT-UP
     ========================================================= */
  function animateCounter(el) {
    const target = Number(el.dataset.count || 0);
    const suffix = el.dataset.suffix || "";
    if (!target || prefersReducedMotion) {
      el.textContent = `${target}${suffix}`;
      return;
    }
    const duration = 850;
    const start = performance.now();
    function step(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = `${Math.max(1, Math.round(eased * target))}${suffix}`;
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = `${target}${suffix}`;
    }
    requestAnimationFrame(step);
  }

  const revealTargets = document.querySelectorAll(
    ".section, .bento-card, .skill-panel, .project-card, .timeline article, .contact-hero"
  );
  const textTargets = document.querySelectorAll("[data-reveal-text]");

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealTargets.forEach((el) => el.classList.add("revealed"));
    textTargets.forEach((el) => el.classList.add("revealed"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("revealed");
          entry.target.querySelectorAll("[data-count]").forEach((counter) => {
            if (!counter.dataset.counted) {
              counter.dataset.counted = "true";
              animateCounter(counter);
            }
          });
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12 }
    );

    revealTargets.forEach((el) => {
      el.classList.add("reveal");
      revealObserver.observe(el);
    });

    textTargets.forEach((el, index) => {
      el.classList.add("text-reveal");
      el.style.setProperty("--text-delay", `${Math.min(index, 4) * 65}ms`);
      revealObserver.observe(el);
    });
  }

  /* =========================================================
     9. CONTACT FORM REAL-TIME VALIDATION & DIRECT EMAIL DELIVERY
     ========================================================= */
  const contactForm = document.getElementById("contact-form");
  const contactNote = document.getElementById("contact-form-note");

  const fieldValidators = {
    name(value) {
      const v = value.trim();
      if (!v) return "Full name is required.";
      if (/\d/.test(v)) return "Numbers are not allowed in full name.";
      if (v.length < 2) return "Enter at least 2 characters.";
      return "";
    },
    email(value) {
      const v = value.trim();
      if (!v) return "";
      if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(v)) {
        return "Enter a valid email address (e.g., name@example.com).";
      }
      return "";
    },
    phone(value) {
      const v = value.trim();
      if (!v) return "Phone number is required.";
      if (!/^[+\d\s().-]+$/.test(v)) return "Only digits, spaces, +, -, and () are allowed.";
      const digits = v.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) {
        return "Enter a valid phone number (7 to 15 digits).";
      }
      return "";
    },
    subject(value) {
      const v = value.trim();
      if (!v) return "";
      if (v.length < 3) return "Subject must be at least 3 characters.";
      return "";
    },
    message(value) {
      const v = value.trim();
      if (!v) return "";
      if (v.length < 3) return "Please write at least 3 characters.";
      return "";
    }
  };

  function validateField(input) {
    if (!input || !fieldValidators[input.name]) return true;
    const isRequired = input.hasAttribute("required");
    const hasValue = input.value.trim().length > 0;
    const errorMsg = fieldValidators[input.name](input.value);
    const errorEl = document.getElementById(`err-${input.name}`);
    const isValid = !errorMsg;

    input.classList.toggle("is-invalid", !isValid);
    input.classList.toggle("is-valid", isValid && (isRequired || hasValue));
    input.setAttribute("aria-invalid", String(!isValid));
    if (errorEl) errorEl.textContent = errorMsg;
    return isValid;
  }

  function resetFieldValidation() {
    if (!contactForm) return;
    Object.keys(fieldValidators).forEach((fieldName) => {
      const input = contactForm.elements.namedItem(fieldName);
      const errorEl = document.getElementById(`err-${fieldName}`);
      if (input) {
        input.classList.remove("is-invalid", "is-valid");
        input.removeAttribute("aria-invalid");
      }
      if (errorEl) errorEl.textContent = "";
    });
  }

  if (contactForm) {
    Object.keys(fieldValidators).forEach((fieldName) => {
      const input = contactForm.elements.namedItem(fieldName);
      if (!input) return;
      let timerId = null;

      input.addEventListener("keydown", (event) => {
        if (fieldName === "name" && !event.ctrlKey && !event.metaKey && !event.altKey && /^\d$/.test(event.key)) {
          event.preventDefault();
          const errEl = document.getElementById("err-name");
          input.classList.add("is-invalid");
          input.classList.remove("is-valid");
          input.setAttribute("aria-invalid", "true");
          if (errEl) errEl.textContent = "Numbers are not allowed in full name.";
        }
      });

      input.addEventListener("input", () => {
        window.clearTimeout(timerId);

        if (fieldName === "name" && /\d/.test(input.value)) {
          input.value = input.value.replace(/\d+/g, "");
          const errEl = document.getElementById("err-name");
          input.classList.add("is-invalid");
          input.classList.remove("is-valid");
          input.setAttribute("aria-invalid", "true");
          if (errEl) errEl.textContent = "Numbers are not allowed in full name.";
          return;
        }

        // Immediately clear error as soon as the value becomes valid
        if (!fieldValidators[fieldName](input.value)) {
          validateField(input);
          return;
        }
        // Show instant feedback right after brief typing pause (or immediately if already marked invalid)
        if (input.classList.contains("is-invalid")) {
          validateField(input);
        } else {
          timerId = window.setTimeout(() => {
            if (input.value.trim().length > 0) validateField(input);
          }, 220);
        }
      });

      input.addEventListener("blur", () => {
        window.clearTimeout(timerId);
        if (input.value.trim().length > 0 || input.classList.contains("is-invalid")) {
          validateField(input);
        }
      });
    });
  }

  contactForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    let firstInvalid = null;
    let allValid = true;
    Object.keys(fieldValidators).forEach((fieldName) => {
      const input = contactForm.elements.namedItem(fieldName);
      if (input && !validateField(input)) {
        allValid = false;
        if (!firstInvalid) firstInvalid = input;
      }
    });

    if (!allValid) {
      if (contactNote) {
        contactNote.classList.remove("is-success");
        contactNote.classList.add("is-error");
        contactNote.textContent = "Please fix the highlighted fields above.";
      }
      firstInvalid?.focus();
      return;
    }

    const submitBtn = contactForm.querySelector('button[type="submit"]');
    const btnLabel = submitBtn?.querySelector("span");
    const formData = new FormData(contactForm);

    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const subject = String(formData.get("subject") || "").trim() || "Portfolio Inquiry";
    const message = String(formData.get("message") || "").trim() || "No additional message provided.";

    const accessKey = String(formData.get("access_key") || "").trim();
    const hasWeb3Key = Boolean(accessKey && accessKey !== "YOUR_WEB3FORMS_ACCESS_KEY");
    const isLocalhost = /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);

    if (!hasWeb3Key && isLocalhost) {
      if (contactNote) {
        contactNote.classList.remove("is-success");
        contactNote.classList.add("is-error");
        contactNote.textContent =
          "Add your Web3Forms access_key in index.html (get a free key for visakithan315@gmail.com at web3forms.com).";
      }
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    if (btnLabel) btnLabel.textContent = "Sending...";
    if (contactNote) {
      contactNote.classList.remove("is-success", "is-error");
      contactNote.textContent = "Sending your message...";
    }

    const netlifyParams = new URLSearchParams(formData);
    if (!hasWeb3Key) netlifyParams.delete("access_key");

    try {
      if (!hasWeb3Key && !isLocalhost) {
        const netlifyRes = await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: netlifyParams.toString()
        });
        if (!netlifyRes.ok) throw new Error("Unable to submit form right now.");
        if (contactNote) {
          contactNote.textContent = "Message sent! Thank you for reaching out.";
          contactNote.classList.add("is-success");
        }
        contactForm.reset();
        resetFieldValidation();
        return;
      }

      // Also record submission in Netlify Forms when deployed on non-local host
      if (!isLocalhost) {
        fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: netlifyParams.toString()
        }).catch(() => {});
      }

      const payload = {
        access_key: accessKey,
        from_name: name,
        subject: `Portfolio Inquiry: ${subject}`,
        name,
        phone,
        message
      };
      if (email) {
        payload.email = email;
        payload.replyto = email;
      }

      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json().catch(() => ({}));

      if (response.ok && result.success) {
        if (contactNote) {
          contactNote.textContent = "Message sent directly to visakithan315@gmail.com!";
          contactNote.classList.add("is-success");
        }
        contactForm.reset();
        resetFieldValidation();
        return;
      }

      throw new Error(result.message || "Could not send message right now.");
    } catch (err) {
      if (contactNote) {
        contactNote.textContent =
          err?.message && err.message !== "Failed to fetch"
            ? err.message
            : "Unable to send right now. Please check your internet connection and try again.";
        contactNote.classList.add("is-error");
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (btnLabel) btnLabel.textContent = "Send Message";
    }
  });
})();
