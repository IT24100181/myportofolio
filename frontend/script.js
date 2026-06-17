const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");

navToggle?.addEventListener("click", () => {
  navLinks?.classList.toggle("open");
});

document.querySelectorAll(".nav-links a").forEach((link) => {
  link.addEventListener("click", () => navLinks?.classList.remove("open"));
});

document.querySelectorAll(".tilt-card").forEach((card) => {
  card.addEventListener("pointermove", (event) => {
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-3px)`;
  });

  card.addEventListener("pointerleave", () => {
    card.style.transform = "";
  });
});

const heroStage = document.querySelector(".hero-stage");

if (heroStage) {
  const sparkCount = 18;

  for (let index = 0; index < sparkCount; index += 1) {
    const spark = document.createElement("span");
    spark.className = "cyber-spark";
    spark.style.setProperty("--x", `${12 + Math.random() * 76}%`);
    spark.style.setProperty("--y", `${12 + Math.random() * 76}%`);
    spark.style.setProperty("--size", `${2 + Math.random() * 3}px`);
    spark.style.setProperty("--speed", `${2.8 + Math.random() * 3.8}s`);
    spark.style.setProperty("--delay", `${Math.random() * -6}s`);
    heroStage.append(spark);
  }
}

document.querySelectorAll(".project-visual[data-image]").forEach((visual) => {
  const imagePath = visual.dataset.image;

  if (!imagePath) {
    return;
  }

  const image = new Image();
  image.src = imagePath;
  image.alt = "";
  image.onload = () => {
    visual.textContent = "";
    visual.append(image);
    visual.classList.add("has-image");
  };
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("revealed");
      }
    });
  },
  { threshold: 0.16 }
);

document.querySelectorAll(".section, .project-card, .skill-panel").forEach((item) => {
  item.classList.add("reveal");
  revealObserver.observe(item);
});

document
  .querySelectorAll(
    ".hero-copy p, .hero-actions a, .section h2, .section h3, .section p, .section li, .section a, .metric strong, .metric span, .tag-list span, .chip-grid span, .progress-grid span, .mini-tags span, .timeline span, .contact-form label, .contact-form button"
  )
  .forEach((item, index) => {
    item.classList.add("text-reveal");
    item.style.setProperty("--text-delay", `${Math.min(index % 8, 7) * 70}ms`);
    revealObserver.observe(item);
  });
