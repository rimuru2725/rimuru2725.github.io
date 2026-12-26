/* ============================================================
   VIVEK SHARMA — PORTFOLIO INTERACTIONS & ENHANCEMENTS
   Safe DOM updates, reduced-motion support, keyboard access
   ============================================================ */

(function () {
  "use strict";

  const EMAIL_ADDRESS = "vikysharma644@gmail.com";
  const RESUME_URL = "https://drive.google.com/file/d/1pvI7WLxbsBXQDKs5vn1Cu9C-skKc_ysC/view?usp=sharing";
  const GITHUB_URL = "https://github.com/rimuru2725";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const prefersReducedMotion = () => reducedMotionQuery.matches;

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let scrollDir = "down";
  let lastScroll = 0;

  /* ──────────────────────────────────────────
     1 ▸ THREE.JS — AMBIENT BACKGROUND SCENE
     ────────────────────────────────────────── */
  function initHeroScene() {
    if (prefersReducedMotion() || typeof THREE === "undefined") return;
    const canvas = document.getElementById("heroCanvas");
    if (!canvas) return;

    const isMobile = window.innerWidth <= 768;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isMobile,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch (_) {
      canvas.style.display = "none";
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 30;

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.5));

    const torusKnot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(9, 2.8, isMobile ? 48 : 96, isMobile ? 8 : 14),
      new THREE.MeshBasicMaterial({
        color: 0x02794c,
        wireframe: true,
        transparent: true,
        opacity: 0.08,
      })
    );
    scene.add(torusKnot);

    const shapes = [];
    const geos = [
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.OctahedronGeometry(1, 0),
      new THREE.TetrahedronGeometry(1, 0),
    ];
    const palette = [0x02794c, 0x04a66b, 0x34d399];
    const shapeCount = isMobile ? 4 : 10;

    for (let i = 0; i < shapeCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: palette[i % palette.length],
        wireframe: true,
        transparent: true,
        opacity: 0.14 + Math.random() * 0.08,
      });
      const mesh = new THREE.Mesh(geos[i % geos.length], mat);
      mesh.position.set(
        (Math.random() - 0.5) * 55,
        (Math.random() - 0.5) * 38,
        (Math.random() - 0.5) * 24 - 6
      );
      const s = 0.5 + Math.random() * 1.4;
      mesh.scale.set(s, s, s);
      mesh.userData = {
        rx: 0.0015 + Math.random() * 0.005,
        ry: 0.0015 + Math.random() * 0.004,
        offset: Math.random() * Math.PI * 2,
        speed: 0.35 + Math.random() * 0.8,
        amp: 0.006 + Math.random() * 0.012,
      };
      scene.add(mesh);
      shapes.push(mesh);
    }

    const starCount = isMobile ? 450 : 1400;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i++) {
      starPos[i] = (Math.random() - 0.5) * 210;
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.065,
        transparent: true,
        opacity: 0.5,
        sizeAttenuation: true,
      })
    );
    scene.add(stars);

    let rafId = null;
    let isRunning = false;

    const renderFrame = () => {
      mouse.tx += (mouse.x - mouse.tx) * 0.02;
      mouse.ty += (mouse.y - mouse.ty) * 0.02;

      torusKnot.rotation.x += 0.0014;
      torusKnot.rotation.y += 0.0028;
      torusKnot.rotation.x += mouse.ty * 0.008;
      torusKnot.rotation.y += mouse.tx * 0.008;

      stars.rotation.y += 0.0001;
      stars.rotation.x += 0.00006;

      const t = performance.now() * 0.001;
      shapes.forEach((s) => {
        const d = s.userData;
        s.rotation.x += d.rx;
        s.rotation.y += d.ry;
        s.position.y += Math.sin(t * d.speed + d.offset) * d.amp;
      });

      renderer.render(scene, camera);
    };

    const animate = () => {
      if (!isRunning) return;
      renderFrame();
      rafId = requestAnimationFrame(animate);
    };

    const start = () => {
      if (isRunning || prefersReducedMotion() || document.hidden) return;
      isRunning = true;
      animate();
    };

    const stop = () => {
      isRunning = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });

    reducedMotionQuery.addEventListener("change", () => {
      if (prefersReducedMotion()) {
        stop();
        canvas.style.display = "none";
      } else {
        canvas.style.display = "";
        start();
      }
    });

    window.addEventListener("resize", () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }, { passive: true });

    start();
  }

  /* ──────────────────────────────────────────
     2 ▸ CUSTOM CURSOR (fine pointer only)
     ────────────────────────────────────────── */
  function initCursor() {
    const dot = document.getElementById("cursorDot");
    const ring = document.getElementById("cursorRing");
    if (!dot || !ring) return;

    const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    let tracking = false;

    const setCursorMode = (enabled) => {
      document.body.classList.toggle("custom-cursor-active", enabled);
      dot.style.display = enabled ? "" : "none";
      ring.style.display = enabled ? "" : "none";
      if (!enabled) {
        dot.classList.remove("hovering");
        ring.classList.remove("hovering");
      }
    };

    const onMouseMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

      dot.style.left = `${e.clientX}px`;
      dot.style.top = `${e.clientY}px`;
      ring.style.left = `${e.clientX}px`;
      ring.style.top = `${e.clientY}px`;
    };

    const syncCursor = () => {
      const enabled = finePointerQuery.matches && !prefersReducedMotion();
      setCursorMode(enabled);
      if (enabled && !tracking) {
        tracking = true;
        document.addEventListener("mousemove", onMouseMove, { passive: true });
      } else if (!enabled && tracking) {
        tracking = false;
        document.removeEventListener("mousemove", onMouseMove);
      }
    };

    syncCursor();
    finePointerQuery.addEventListener("change", syncCursor);
    reducedMotionQuery.addEventListener("change", syncCursor);

    const interactiveSelector = "a, button, .project-card, .contact-card, .stat-card, .pipeline-node, input";
    document.addEventListener("mouseover", (e) => {
      if (!tracking) return;
      if (e.target.closest(interactiveSelector)) {
        dot.classList.add("hovering");
        ring.classList.add("hovering");
      }
    });
    document.addEventListener("mouseout", (e) => {
      if (!tracking) return;
      if (e.target.closest(interactiveSelector)) {
        dot.classList.remove("hovering");
        ring.classList.remove("hovering");
      }
    });
  }

  /* ──────────────────────────────────────────
     3 ▸ SCROLL PROGRESS BAR
     ────────────────────────────────────────── */
  function initScrollProgress() {
    const bar = document.getElementById("scrollProgress");
    if (!bar) return;

    window.addEventListener(
      "scroll",
      () => {
        const h = document.documentElement.scrollHeight - window.innerHeight;
        const pct = h > 0 ? Math.min((window.scrollY / h) * 100, 100) : 0;
        bar.style.width = `${pct}%`;
      },
      { passive: true }
    );
  }

  /* ──────────────────────────────────────────
     4 ▸ NAVIGATION
     ────────────────────────────────────────── */
  function initNavigation() {
    const nav = document.getElementById("navbar");
    const toggle = document.getElementById("navToggle");
    const links = document.getElementById("navLinks");
    const allLinks = document.querySelectorAll(".nav-link");
    if (!nav) return;

    window.addEventListener(
      "scroll",
      () => {
        const y = window.scrollY;
        scrollDir = y > lastScroll ? "down" : "up";
        const menuOpen = links && links.classList.contains("open");
        if (!menuOpen && y > 320 && scrollDir === "down") {
          nav.classList.add("hidden");
        } else {
          nav.classList.remove("hidden");
        }
        lastScroll = y;
      },
      { passive: true }
    );

    const sections = document.querySelectorAll("section[id]");
    window.addEventListener(
      "scroll",
      () => {
        let current = "home";
        sections.forEach((sec) => {
          if (window.scrollY >= sec.offsetTop - 220) {
            current = sec.id;
          }
        });
        allLinks.forEach((l) => {
          if (l.dataset.section) {
            l.classList.toggle("active", l.dataset.section === current);
          }
        });
      },
      { passive: true }
    );

    if (toggle && links) {
      const setMenuOpen = (open) => {
        toggle.classList.toggle("open", open);
        links.classList.toggle("open", open);
        document.body.classList.toggle("menu-open", open);
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        if (open) nav.classList.remove("hidden");
      };

      toggle.addEventListener("click", () => {
        setMenuOpen(!links.classList.contains("open"));
      });

      allLinks.forEach((l) => {
        l.addEventListener("click", () => setMenuOpen(false));
      });

      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && links.classList.contains("open")) {
          setMenuOpen(false);
          toggle.focus();
        }
      });
    }

    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const href = a.getAttribute("href");
        if (!href || href === "#") return;
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
        }
      });
    });
  }

  /* ──────────────────────────────────────────
     5 ▸ HERO FOCUS TEXT (TYPED.JS WITH FALLBACK)
     ────────────────────────────────────────── */
  function initTyped() {
    const el = document.querySelector(".typed-text");
    if (!el) return;

    if (prefersReducedMotion() || typeof Typed === "undefined") {
      el.textContent = "CI/CD, Deployment Automation & Cloud Infrastructure";
      return;
    }

    el.textContent = "";
    new Typed(".typed-text", {
      strings: [
        "CI/CD & Delivery Automation",
        "Release Engineering",
        "Cloud & Platform Engineering",
        "Software & Infrastructure",
      ],
      typeSpeed: 50,
      backSpeed: 30,
      backDelay: 2400,
      loop: true,
      showCursor: true,
      cursorChar: "|",
    });
  }

  /* ──────────────────────────────────────────
     6 ▸ GSAP SCROLL ANIMATIONS (REDUCED-MOTION SAFE)
     ────────────────────────────────────────── */
  function initScrollAnimations() {
    if (prefersReducedMotion() || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const heroTl = gsap.timeline({ delay: 0.15 });
    heroTl
      .from("#heroBadge", { y: 18, opacity: 0, duration: 0.55 })
      .from("#heroTitle", { y: 28, opacity: 0, duration: 0.7, ease: "power3.out" }, "-=0.25")
      .from("#heroRole", { y: 20, opacity: 0, duration: 0.55 }, "-=0.45")
      .from("#heroVisual", { x: 32, opacity: 0, duration: 0.75, ease: "power3.out" }, "-=0.6")
      .from("#heroDesc", { y: 18, opacity: 0, duration: 0.55 }, "-=0.45")
      .from("#heroActions .btn", { y: 16, opacity: 0, duration: 0.5, stagger: 0.1 }, "-=0.3");

    gsap.utils.toArray(".section-header").forEach((hdr) => {
      gsap.from(hdr.children, {
        scrollTrigger: { trigger: hdr, start: "top 90%", once: true },
        y: 24,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });
    });

    gsap.to("#timelineTrackFill", {
      height: "100%",
      ease: "none",
      scrollTrigger: {
        trigger: "#timeline",
        start: "top 75%",
        end: "bottom 75%",
        scrub: 0.6,
      },
    });

    gsap.utils.toArray(".timeline-item").forEach((item) => {
      gsap.from(item, {
        scrollTrigger: { trigger: item, start: "top 90%", once: true },
        y: 28,
        opacity: 0,
        duration: 0.6,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });
    });

    gsap.from(".tech-column", {
      scrollTrigger: { trigger: "#skills", start: "top 86%", once: true },
      y: 26,
      opacity: 0,
      duration: 0.55,
      stagger: 0.1,
      ease: "power2.out",
      clearProps: "transform,opacity",
    });

    gsap.from(".cred-card", {
      scrollTrigger: { trigger: "#certifications", start: "top 86%", once: true },
      y: 24,
      opacity: 0,
      duration: 0.55,
      stagger: 0.08,
      ease: "power2.out",
      clearProps: "transform,opacity",
    });

    gsap.from(".project-card", {
      scrollTrigger: { trigger: "#projectsGrid", start: "top 88%", once: true },
      y: 34,
      opacity: 0,
      duration: 0.6,
      stagger: 0.1,
      ease: "power2.out",
      clearProps: "transform,opacity",
    });
  }

  /* ──────────────────────────────────────────
     7 ▸ TOAST NOTIFICATIONS (SAFE DOM)
     ────────────────────────────────────────── */
  function showToast(msg, iconClass = "bi-info-circle-fill") {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = "toast";

    const icon = document.createElement("i");
    icon.className = `bi ${iconClass}`;
    icon.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.textContent = msg;

    toast.append(icon, text);
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("show"));

    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 350);
    }, 2800);
  }

  /* ──────────────────────────────────────────
     8 ▸ OPTIONAL UI SOUND CUES (MUTED BY DEFAULT)
     ────────────────────────────────────────── */
  let audioMuted = true;
  let audioCtx = null;

  function playHapticSound(freq = 520, type = "sine", duration = 0.045) {
    if (audioMuted) return;
    try {
      if (!audioCtx) {
        const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextCtor) return;
        audioCtx = new AudioContextCtor();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.03, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {}
  }

  function initSoundToggle() {
    const btn = document.getElementById("btnSoundToggle");
    if (!btn) return;

    btn.addEventListener("click", () => {
      audioMuted = !audioMuted;
      btn.setAttribute("aria-pressed", audioMuted ? "false" : "true");
      const icon = btn.querySelector("i");
      if (icon) {
        icon.className = audioMuted ? "bi bi-volume-mute-fill" : "bi bi-volume-up-fill";
        icon.style.color = audioMuted ? "" : "var(--accent-bright)";
      }
      showToast(audioMuted ? "UI sound cues muted" : "UI sound cues enabled", audioMuted ? "bi-volume-mute" : "bi-volume-up");
      if (!audioMuted) playHapticSound(760, "sine", 0.06);
    });
  }

  /* ──────────────────────────────────────────
     9 ▸ THEME SWITCHER
     ────────────────────────────────────────── */
  function initThemeSwitcher() {
    const desktopBtn = document.getElementById("btnThemeToggle");
    const mobileBtn = document.getElementById("btnThemeToggleMobile");

    const savedTheme = localStorage.getItem("vivek_theme") || "emerald";
    if (savedTheme === "cyber-cyan") {
      document.documentElement.setAttribute("data-theme", "cyber-cyan");
    }

    const toggleTheme = () => {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "cyber-cyan" ? "emerald" : "cyber-cyan";
      if (next === "cyber-cyan") {
        document.documentElement.setAttribute("data-theme", "cyber-cyan");
      } else {
        document.documentElement.removeAttribute("data-theme");
      }
      localStorage.setItem("vivek_theme", next);
      showToast(
        `Switched theme to ${next === "cyber-cyan" ? "Cyber Cyan" : "Emerald Void"}`,
        "bi-palette-fill"
      );
      playHapticSound(600, "triangle", 0.06);
    };

    if (desktopBtn) desktopBtn.addEventListener("click", toggleTheme);
    if (mobileBtn) mobileBtn.addEventListener("click", toggleTheme);
  }

  /* ──────────────────────────────────────────
     10 ▸ INTERACTIVE CI/CD & DELIVERY WORKFLOW
     ────────────────────────────────────────── */
  const workflowStages = {
    source: {
      step: "Stage 01 of 06",
      tabId: "tab-source",
      title: "Source Control",
      purpose: "Manage versioned source code, enforce branch protections, and review changes through merge requests before automated pipelines run.",
      tools: ["Git", "GitLab / GitHub", "Branch Protection", "Merge Requests"],
      commands: `# Create a feature or release branch from the main line
git checkout -b feature/update-config

# Stage, commit, and push for merge request review
git add .
git commit -m "chore: update service configuration"
git push -u origin feature/update-config`,
      failures: [
        "Merge conflicts after long-lived feature branches drift from main.",
        "Commits pushed directly to protected branches or missing required approvals.",
        "Unintended files or sensitive values accidentally staged in a commit.",
      ],
      troubleshoot: [
        "Rebase or merge latest base branch changes and re-verify conflict resolutions.",
        "Check repository branch protection rules and required pipeline checks.",
        "Verify .gitignore rules, commit history, and webhook/trigger configuration.",
      ],
    },
    build: {
      step: "Stage 02 of 06",
      tabId: "tab-build",
      title: "Build & Test",
      purpose: "Compile applications, resolve dependencies, and execute automated unit or integration checks in a reproducible CI runner environment.",
      tools: ["GitLab CI/CD", "Maven", "Gradle", "Automated Tests"],
      commands: `# Example Maven build and test invocation (illustrative)
mvn -B clean verify

# Example Gradle build and test invocation (illustrative)
./gradlew clean test build`,
      failures: [
        "Dependency resolution failures due to unreachable repositories or version mismatches.",
        "Flaky or failing unit/integration tests blocking downstream jobs.",
        "Runner image missing the expected JDK, Node.js, or build tool version.",
      ],
      troubleshoot: [
        "Inspect job logs for compiler errors, missing artifacts, or timeout messages.",
        "Reproduce the build command locally using the same runtime version and flags.",
        "Check CI cache configuration, proxy settings, and runner resource limits.",
      ],
    },
    security: {
      step: "Stage 03 of 06",
      tabId: "tab-security",
      title: "Security & Artifacts",
      purpose: "Run static analysis and vulnerability scanning, package deployable images or binaries, and store versioned artifacts in a central registry.",
      tools: ["Vulnerability Scanning", "SonarQube", "Docker", "JFrog Artifactory"],
      commands: `# Build and tag a container image (illustrative)
docker build -t registry.example.com/team/sample-app:1.0.0 .

# Scan the image before publishing to an artifact repository
trivy image --severity HIGH,CRITICAL registry.example.com/team/sample-app:1.0.0`,
      failures: [
        "High- or critical-severity dependency CVEs failing a quality or security gate.",
        "Expired registry credentials or insufficient permissions when pushing artifacts.",
        "Malformed Dockerfiles or oversized image layers causing slow uploads.",
      ],
      troubleshoot: [
        "Review scan reports to identify affected packages, base images, or fix versions.",
        "Validate CI/CD secret variables and registry authentication configuration.",
        "Check Dockerfile multi-stage builds and artifact tagging/retention rules.",
      ],
    },
    iac: {
      step: "Stage 04 of 06",
      tabId: "tab-iac",
      title: "Infrastructure Configuration",
      purpose: "Define environment configuration and Kubernetes deployment templates declaratively so changes can be reviewed, versioned, and repeated safely.",
      tools: ["Terraform", "Helm", "YAML Manifests", "Environment Values"],
      commands: `# Preview infrastructure changes before applying (illustrative)
terraform init
terraform plan

# Render and validate Helm templates locally (illustrative)
helm lint ./chart
helm template sample-release ./chart -f values-test.yaml`,
      failures: [
        "Terraform state lock conflicts or drift between declared code and actual resources.",
        "Invalid YAML indentation, missing Helm values, or schema mismatches.",
        "IAM or permission errors during plan/apply operations.",
      ],
      troubleshoot: [
        "Compare plan diffs carefully before approving any environment change.",
        "Run lint/validate checks and inspect rendered manifests for incorrect overrides.",
        "Verify remote backend locking status and role permissions for the target account.",
      ],
    },
    deploy: {
      step: "Stage 05 of 06",
      tabId: "tab-deploy",
      title: "Application Deployment",
      purpose: "Roll out versioned artifacts and configuration into target test environments using automated sequencing, startup checks, and repeatable scripts.",
      tools: ["Docker", "Kubernetes", "GitLab CI/CD", "Deployment Scripts"],
      commands: `# Deploy or update a Helm release in a test namespace (illustrative)
helm upgrade --install sample-app ./chart \
  --namespace test-env \
  --set image.tag=1.0.0 \
  --wait`,
      failures: [
        "ImagePullBackOff caused by missing tags or invalid registry pull secrets.",
        "CrashLoopBackOff due to missing environment variables or startup sequencing issues.",
        "Port mismatches, disk/memory limits, or unreachable dependent services.",
      ],
      troubleshoot: [
        "Check rollout status, pod/service events, and recent container or startup logs.",
        "Confirm ConfigMaps, secrets, and service dependencies are available in order.",
        "Rollback to the previous known-good release if verification fails.",
      ],
    },
    validate: {
      step: "Stage 06 of 06",
      tabId: "tab-validate",
      title: "Validation & Monitoring",
      purpose: "Verify that deployed services respond correctly after rollout using health endpoints, structured logs, metrics, and alert rules.",
      tools: ["Health Checks", "Application Logs", "Metrics", "Alerts"],
      commands: `# Verify a service health endpoint responds (illustrative)
curl -fsS https://test.example.com/health

# Check recent deployment rollout status (illustrative)
kubectl rollout status deployment/sample-app -n test-env`,
      failures: [
        "Readiness or liveness probes timing out during slow application startup.",
        "Elevated HTTP 5xx responses, latency spikes, or connection pool exhaustion.",
        "Missing log output or misconfigured alert thresholds delaying detection.",
      ],
      troubleshoot: [
        "Inspect application logs alongside upstream database or auth service health.",
        "Verify probe paths, startup delays, timeouts, and ingress routing rules.",
        "Confirm monitoring dashboards and alert routing are receiving expected signals.",
      ],
    },
  };

  function renderWorkflowList(container, items) {
    container.textContent = "";
    items.forEach((txt) => {
      const li = document.createElement("li");
      li.textContent = txt;
      container.appendChild(li);
    });
  }

  function initWorkflowInspector() {
    const tabs = Array.from(document.querySelectorAll(".pipeline-node"));
    const panel = document.getElementById("workflowPanel");
    if (!tabs.length || !panel) return;

    const stepEl = document.getElementById("inspectorStep");
    const titleEl = document.getElementById("inspectorTitle");
    const purposeEl = document.getElementById("inspectorPurpose");
    const toolsEl = document.getElementById("inspectorTools");
    const commandsEl = document.getElementById("inspectorCommands");
    const failuresEl = document.getElementById("inspectorFailures");
    const troubleshootEl = document.getElementById("inspectorTroubleshoot");

    const activateTab = (tab, moveFocus = false) => {
      const key = tab.dataset.node;
      const data = workflowStages[key];
      if (!data) return;

      tabs.forEach((t) => {
        const isSelected = t === tab;
        t.classList.toggle("active", isSelected);
        t.setAttribute("aria-selected", isSelected ? "true" : "false");
        t.setAttribute("tabindex", isSelected ? "0" : "-1");
      });

      panel.setAttribute("aria-labelledby", data.tabId);
      if (stepEl) stepEl.textContent = data.step;
      if (titleEl) titleEl.textContent = data.title;
      if (purposeEl) purposeEl.textContent = data.purpose;

      if (toolsEl) {
        toolsEl.textContent = "";
        data.tools.forEach((tool) => {
          const span = document.createElement("span");
          span.textContent = tool;
          toolsEl.appendChild(span);
        });
      }

      if (commandsEl) commandsEl.textContent = data.commands;
      if (failuresEl) renderWorkflowList(failuresEl, data.failures);
      if (troubleshootEl) renderWorkflowList(troubleshootEl, data.troubleshoot);

      if (moveFocus) tab.focus();
      playHapticSound(700, "sine", 0.035);
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activateTab(tab, false));
      tab.addEventListener("keydown", (e) => {
        let nextIndex = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          nextIndex = (index + 1) % tabs.length;
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          nextIndex = (index - 1 + tabs.length) % tabs.length;
        } else if (e.key === "Home") {
          nextIndex = 0;
        } else if (e.key === "End") {
          nextIndex = tabs.length - 1;
        }
        if (nextIndex !== null) {
          e.preventDefault();
          activateTab(tabs[nextIndex], true);
        }
      });
    });
  }

  /* ──────────────────────────────────────────
     11 ▸ PUBLIC GITHUB STATS
     ────────────────────────────────────────── */
  function initGitHubStats() {
    fetch("https://api.github.com/users/rimuru2725")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("GitHub API unavailable"))))
      .then((data) => {
        const reposEl = document.querySelector("#metricRepos .metric-value");
        const follEl = document.querySelector("#metricFollowers .metric-value");
        if (reposEl) reposEl.textContent = typeof data.public_repos === "number" ? String(data.public_repos) : "—";
        if (follEl) follEl.textContent = typeof data.followers === "number" ? String(data.followers) : "—";

        if (!data.repos_url) return;
        return fetch(`${data.repos_url}?per_page=100`)
          .then((r) => (r.ok ? r.json() : []))
          .then((repos) => {
            if (!Array.isArray(repos)) return;
            const langCount = {};
            repos.forEach((rp) => {
              if (!rp || !rp.language) return;
              langCount[rp.language] = (langCount[rp.language] || 0) + 1;
            });
            const topLangs = Object.keys(langCount)
              .sort((a, b) => langCount[b] - langCount[a])
              .slice(0, 3);
            const langEl = document.querySelector("#metricLanguages .metric-value");
            if (langEl) langEl.textContent = topLangs.length ? topLangs.join(", ") : "—";
          });
      })
      .catch(() => {
        /* Fail silently; dashes remain displayed */
      });
  }

  /* ──────────────────────────────────────────
     12 ▸ 3D TILT (DESKTOP + MOTION ALLOWED)
     ────────────────────────────────────────── */
  function initTiltEffects() {
    if (
      prefersReducedMotion() ||
      window.innerWidth <= 768 ||
      window.matchMedia("(hover: none)").matches
    ) {
      return;
    }

    const wrapper = document.getElementById("profileCard");
    if (wrapper) {
      const inner = wrapper.querySelector(".profile-card-inner");
      if (inner) {
        wrapper.addEventListener("mousemove", (e) => {
          const rect = wrapper.getBoundingClientRect();
          const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
          const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
          inner.style.transform = `rotateX(${(-dy * 6).toFixed(2)}deg) rotateY(${(dx * 6).toFixed(2)}deg)`;
        });
        wrapper.addEventListener("mouseleave", () => {
          inner.style.transform = "";
        });
      }
    }

    document.querySelectorAll(".project-card").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        card.style.transform = `perspective(800px) rotateX(${(-dy * 3).toFixed(2)}deg) rotateY(${(dx * 3).toFixed(2)}deg)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }

  /* ──────────────────────────────────────────
     13 ▸ PROJECT FILTER, SEARCH & SAFE DETAIL MODAL
     ────────────────────────────────────────── */
  const projectDetailsMap = {
    fitforge: {
      title: "FitForge",
      status: "Personal Project",
      isPrototype: false,
      tagline: "Full-stack fitness tracking application for workouts, health metrics, and nutrition planning.",
      imgAlt: "FitForge landing page screenshot",
      tags: ["Python", "Flask", "MongoDB", "Chart.js", "Bootstrap"],
      overview: "A full-stack web application built with Flask and MongoDB that brings workout logging, exercise history, daily biometric tracking, and nutrition planning into one interface.",
      features: [
        "Workout logging with dynamic exercise sets and searchable session history.",
        "Health metrics logging and interactive Chart.js trend visualizations.",
        "Workout suggestions fetched through an external exercise API.",
        "Nutrition planning workflows, recipe lookup, and user dashboards.",
      ],
      note: "",
      github: "https://github.com/rimuru2725/FitForge",
      demo: "",
    },
    healthguardian: {
      title: "HealthGuardian",
      status: "Educational Prototype",
      isPrototype: true,
      tagline: "Prototype exploring hospital lookup, SOS alert flows, first-aid content, and encrypted record management.",
      imgAlt: "HealthGuardian home screen screenshot",
      tags: ["Node.js", "Express", "SQLite", "OpenStreetMap / Leaflet", "Twilio", "CryptoJS"],
      overview: "An educational healthcare web prototype combining interactive mapping, step-by-step first-aid guides, a medical-record vault prototype, and an SOS SMS workflow.",
      features: [
        "Hospital locator built with OpenStreetMap and Leaflet mapping.",
        "Emergency SOS workflow prototype using Twilio (automatically falls back to mock mode when credentials are not configured).",
        "Interactive first-aid reference content and checklists.",
        "Medical-record management prototype using SQLite and CryptoJS encryption.",
      ],
      note: "Important: HealthGuardian is an educational prototype, not a verified emergency response system or medical diagnosis service.",
      github: "https://github.com/rimuru2725/HealthGuardian",
      demo: "",
    },
    ziplink: {
      title: "ZipLink",
      status: "Prototype",
      isPrototype: true,
      tagline: "Prototype exploring temporary, password-protected file sharing with browser-side encryption.",
      imgAlt: "ZipLink file upload interface screenshot",
      tags: ["Node.js", "Express", "Multer", "JavaScript", "Web Crypto API"],
      overview: "A web prototype built to explore temporary file-sharing concepts including expiry windows, password-protected download links, QR code access, and client-side AES-GCM encryption.",
      features: [
        "File uploads and downloads handled through Node.js, Express, and Multer.",
        "Temporary sharing links with configurable expiry and cleanup jobs.",
        "Optional password protection and QR-based access concepts.",
        "Browser-side AES-GCM encryption using the Web Crypto API.",
      ],
      note: "Note: ZipLink is a learning prototype exploring encrypted file sharing. It has not undergone an independent security audit and makes no production security guarantees.",
      github: "https://github.com/rimuru2725/ZipLink",
      demo: "",
    },
    splitease: {
      title: "SplitEase",
      status: "Personal Project",
      isPrototype: false,
      tagline: "Group expense tracker with custom splits, budget alerts, settlements, and recurring workflows.",
      imgAlt: "SplitEase spending analytics dashboard screenshot",
      tags: ["Next.js", "React", "TypeScript", "Tailwind CSS", "libSQL / Turso", "Zod", "JWT", "bcryptjs", "Recharts"],
      overview: "Reflects the newer Next.js application located inside the repository's splitease/ directory (the repository also contains an older Express/SQLite implementation). Designed to help groups track shared expenses and simplify repayments.",
      features: [
        "Group expense tracking with equal, percentage, fixed, and share-based custom splits.",
        "Budget limits with percentage threshold alerts and Recharts spending visualizations.",
        "Settlement path calculation and payment confirmation tracking.",
        "Recurring expense templates and CSV export validated with Zod and JWT auth.",
      ],
      note: "",
      github: "https://github.com/rimuru2725/SplitEase",
      demo: "https://split-ease-ruby.vercel.app/",
    },
  };

  function createProjectModalContent(data, imgSrc) {
    const grid = document.createElement("div");
    grid.className = "project-modal-grid";

    const imgWrap = document.createElement("div");
    imgWrap.className = "project-modal-img-wrap";
    const img = document.createElement("img");
    img.className = "project-modal-img";
    img.src = imgSrc;
    img.alt = data.imgAlt;
    imgWrap.appendChild(img);

    const content = document.createElement("div");

    const title = document.createElement("h2");
    title.id = "projectModalTitle";
    title.className = "project-modal-title";
    title.textContent = data.title;

    const badge = document.createElement("span");
    badge.className = `project-modal-badge${data.isPrototype ? " project-modal-badge--proto" : ""}`;
    badge.textContent = data.status;

    const tagline = document.createElement("p");
    tagline.className = "project-modal-tagline";
    tagline.textContent = data.tagline;

    const overviewSec = document.createElement("div");
    overviewSec.className = "project-modal-section";
    const overviewHeading = document.createElement("h4");
    overviewHeading.textContent = "Overview";
    const overviewText = document.createElement("p");
    overviewText.textContent = data.overview;
    overviewSec.append(overviewHeading, overviewText);

    const featuresSec = document.createElement("div");
    featuresSec.className = "project-modal-section";
    const featuresHeading = document.createElement("h4");
    featuresHeading.textContent = "Key Features";
    const list = document.createElement("ul");
    list.className = "project-modal-features";
    data.features.forEach((feat) => {
      const li = document.createElement("li");
      li.textContent = feat;
      list.appendChild(li);
    });
    featuresSec.append(featuresHeading, list);

    content.append(title, badge, tagline, overviewSec, featuresSec);

    if (data.note) {
      const note = document.createElement("p");
      note.className = "project-note";
      note.textContent = data.note;
      content.appendChild(note);
    }

    const tags = document.createElement("div");
    tags.className = "project-tags";
    data.tags.forEach((t) => {
      const span = document.createElement("span");
      span.textContent = t;
      tags.appendChild(span);
    });
    content.appendChild(tags);

    const actions = document.createElement("div");
    actions.className = "project-modal-actions";

    if (data.github) {
      const ghLink = document.createElement("a");
      ghLink.href = data.github;
      ghLink.target = "_blank";
      ghLink.rel = "noopener noreferrer";
      ghLink.className = "btn btn--primary";
      const ghIcon = document.createElement("i");
      ghIcon.className = "bi bi-github";
      ghIcon.setAttribute("aria-hidden", "true");
      const ghText = document.createElement("span");
      ghText.textContent = "View GitHub Repository";
      ghLink.append(ghIcon, ghText);
      actions.appendChild(ghLink);
    }

    if (data.demo) {
      const demoLink = document.createElement("a");
      demoLink.href = data.demo;
      demoLink.target = "_blank";
      demoLink.rel = "noopener noreferrer";
      demoLink.className = "btn btn--secondary";
      const demoIcon = document.createElement("i");
      demoIcon.className = "bi bi-box-arrow-up-right";
      demoIcon.setAttribute("aria-hidden", "true");
      const demoText = document.createElement("span");
      demoText.textContent = "Open Live Demo";
      demoLink.append(demoIcon, demoText);
      actions.appendChild(demoLink);
    }

    content.appendChild(actions);
    grid.append(imgWrap, content);
    return grid;
  }

  function initProjectTheater() {
    const filterBtns = document.querySelectorAll(".filter-btn");
    const searchInput = document.getElementById("projectSearchInput");
    const cards = document.querySelectorAll(".project-card");
    const emptyMsg = document.getElementById("noProjectsMsg");
    const modal = document.getElementById("projectModal");
    const modalContent = document.getElementById("projectModalContent");
    const modalClose = document.getElementById("projectModalClose");

    if (!cards.length) return;
    let lastFocusedEl = null;

    const filterProjects = () => {
      const activeFilter = document.querySelector(".filter-btn.active")?.dataset.filter || "all";
      const query = searchInput ? searchInput.value.toLowerCase().trim() : "";
      let visibleCount = 0;

      cards.forEach((card) => {
        const cat = card.dataset.category || "";
        const text = card.textContent.toLowerCase();
        const matchesCategory = activeFilter === "all" || cat === activeFilter;
        const matchesQuery = !query || text.includes(query);
        const show = matchesCategory && matchesQuery;
        card.style.display = show ? "" : "none";
        if (show) visibleCount++;
      });

      if (emptyMsg) emptyMsg.hidden = visibleCount > 0;
    };

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterBtns.forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-pressed", "true");
        filterProjects();
        playHapticSound(680, "sine", 0.03);
      });
    });

    if (searchInput) searchInput.addEventListener("input", filterProjects);

    const openModal = (id, triggerEl) => {
      const data = projectDetailsMap[id];
      if (!data || !modal || !modalContent) return;

      lastFocusedEl = triggerEl || document.activeElement;
      const cardImg = document.querySelector(`.project-card[data-id="${id}"] img`);
      const imgSrc = cardImg ? cardImg.currentSrc || cardImg.getAttribute("src") || "" : "";
      modalContent.textContent = "";
      modalContent.appendChild(createProjectModalContent(data, imgSrc));
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      if (modalClose) modalClose.focus();
      playHapticSound(540, "sine", 0.045);
    };

    const closeModal = () => {
      if (!modal || !modal.classList.contains("open")) return;
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
        lastFocusedEl.focus();
      }
    };

    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn-open-modal");
      if (btn) openModal(btn.dataset.id, btn);
    });

    if (modalClose) modalClose.addEventListener("click", closeModal);
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal && modal.classList.contains("open")) {
        closeModal();
      }
    });
  }

  /* ──────────────────────────────────────────
     14 ▸ COPY EMAIL ACTION
     ────────────────────────────────────────── */
  function copyEmailToClipboard() {
    const label = document.getElementById("copyEmailLabel");
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
      showToast(`Please copy manually: ${EMAIL_ADDRESS}`, "bi-info-circle-fill");
      return;
    }

    navigator.clipboard
      .writeText(EMAIL_ADDRESS)
      .then(() => {
        showToast("Email address copied to clipboard", "bi-check-circle-fill");
        playHapticSound(780, "sine", 0.04);
        if (label) {
          label.textContent = "Email Copied";
          setTimeout(() => {
            label.textContent = "Copy Email";
          }, 2200);
        }
      })
      .catch(() => {
        showToast(`Could not access clipboard. Email: ${EMAIL_ADDRESS}`, "bi-exclamation-triangle-fill");
      });
  }

  function initCopyEmail() {
    const copyBtn = document.getElementById("btnCopyEmail");
    if (copyBtn) copyBtn.addEventListener("click", copyEmailToClipboard);
  }

  /* ──────────────────────────────────────────
     14b ▸ CONTACT EMAIL MODAL (WEB3FORMS)
     ────────────────────────────────────────── */
  const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";

  function initContactModal() {
    const modal = document.getElementById("contactModal");
    const openBtn = document.getElementById("btnOpenContactModal");
    const closeBtn = document.getElementById("contactModalClose");
    const form = document.getElementById("contactForm");
    const statusBox = document.getElementById("contactFormStatus");
    const submitBtn = document.getElementById("contactSubmitBtn");
    const submitLabel = document.getElementById("contactSubmitLabel");
    const nameInput = document.getElementById("contactName");

    if (!modal || !form) return;

    let lastFocusedEl = null;
    let isSubmitting = false;

    const clearStatus = () => {
      if (!statusBox) return;
      statusBox.hidden = true;
      statusBox.textContent = "";
      statusBox.className = "contact-form-status";
    };

    const showStatus = (type, message, includeMailto = false) => {
      if (!statusBox) return;
      statusBox.textContent = "";
      statusBox.className = `contact-form-status contact-form-status--${type}`;

      const msgSpan = document.createElement("span");
      msgSpan.textContent = message;
      statusBox.appendChild(msgSpan);

      if (includeMailto) {
        const space = document.createTextNode(" ");
        const link = document.createElement("a");
        link.href = `mailto:${EMAIL_ADDRESS}`;
        link.textContent = `Email ${EMAIL_ADDRESS} directly`;
        statusBox.append(space, link);
      }

      statusBox.hidden = false;
    };

    const setSubmitting = (busy) => {
      isSubmitting = busy;
      if (!submitBtn || !submitLabel) return;
      submitBtn.disabled = busy;
      const icon = submitBtn.querySelector("i");
      if (icon) {
        icon.className = busy ? "bi bi-arrow-repeat icon-spin" : "bi bi-send-fill";
      }
      submitLabel.textContent = busy ? "Sending..." : "Send Message";
    };

    const openModal = (triggerEl) => {
      lastFocusedEl = triggerEl || document.activeElement;
      clearStatus();
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      setTimeout(() => nameInput && nameInput.focus(), 60);
      playHapticSound(520, "sine", 0.04);
    };

    const closeModal = () => {
      if (!modal.classList.contains("open")) return;
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
        lastFocusedEl.focus();
      }
    };

    if (openBtn) openBtn.addEventListener("click", () => openModal(openBtn));
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("open")) closeModal();
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (isSubmitting) return;
      clearStatus();

      const formData = new FormData(form);
      if (formData.get("botcheck")) {
        return; // Honeypot triggered — do not submit
      }

      const name = String(formData.get("name") || "").trim();
      const email = String(formData.get("email") || "").trim();
      const subject = String(formData.get("subject") || "").trim() || `Portfolio message from ${name}`;
      const message = String(formData.get("message") || "").trim();
      const accessKey = String(formData.get("access_key") || "").trim();

      if (!name) {
        showStatus("error", "Please enter your name.");
        nameInput && nameInput.focus();
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showStatus("error", "Please enter a valid email address.");
        document.getElementById("contactEmailInput")?.focus();
        return;
      }
      if (message.length < 10) {
        showStatus("error", "Please enter a message of at least 10 characters.");
        document.getElementById("contactMessage")?.focus();
        return;
      }

      setSubmitting(true);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      try {
        const response = await fetch(WEB3FORMS_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            access_key: accessKey,
            from_name: "Portfolio Contact Form",
            name,
            email,
            subject,
            message,
            replyto: email,
          }),
          signal: controller.signal,
        });

        let result = null;
        try {
          result = await response.json();
        } catch (_) {
          result = null;
        }

        if (response.ok && result && result.success === true) {
          form.reset();
          showStatus("success", "Message sent! Thanks for reaching out — Vivek will reply to your email.");
          showToast("Message sent successfully", "bi-check-circle-fill");
          playHapticSound(780, "sine", 0.05);
        } else {
          const reason = result && result.message ? result.message : `HTTP ${response.status}`;
          showStatus("error", `Message could not be sent (${reason}).`, true);
          showToast("Failed to send message", "bi-exclamation-triangle-fill");
        }
      } catch (err) {
        const msg =
          err && err.name === "AbortError"
            ? "Request timed out while contacting the mail service."
            : "Network error — could not reach the mail service.";
        showStatus("error", msg, true);
        showToast("Failed to send message", "bi-exclamation-triangle-fill");
      } finally {
        clearTimeout(timeoutId);
        setSubmitting(false);
      }
    });
  }

  /* ──────────────────────────────────────────
     15 ▸ LIGHTWEIGHT NAVIGATION COMMAND PALETTE
     ────────────────────────────────────────── */
  function initCommandPalette() {
    const palette = document.getElementById("cmdPalette");
    const input = document.getElementById("cmdInput");
    const results = document.getElementById("cmdResults");
    const btnOpen = document.getElementById("btnCmdPaletteToggle");
    if (!palette || !input || !results) return;

    const allItems = () => Array.from(results.querySelectorAll(".cmd-item"));
    const visibleItems = () => allItems().filter((it) => it.style.display !== "none");
    let lastFocusedEl = null;

    const setActiveItem = (item) => {
      allItems().forEach((it) => {
        const active = it === item;
        it.classList.toggle("active", active);
        it.setAttribute("aria-selected", active ? "true" : "false");
      });
    };

    const openCmd = () => {
      lastFocusedEl = document.activeElement;
      palette.classList.add("open");
      palette.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      input.value = "";
      allItems().forEach((it) => (it.style.display = ""));
      const first = visibleItems()[0];
      if (first) setActiveItem(first);
      setTimeout(() => input.focus(), 60);
      playHapticSound(500, "sine", 0.04);
    };

    const closeCmd = () => {
      if (!palette.classList.contains("open")) return;
      palette.classList.remove("open");
      palette.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
        lastFocusedEl.focus();
      }
    };

    const runAction = (item) => {
      const action = item.dataset.action;
      const target = item.dataset.target;
      closeCmd();

      if (action === "nav" && target) {
        const sec = document.querySelector(target);
        if (sec) sec.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
      } else if (action === "theme") {
        document.getElementById("btnThemeToggle")?.click();
      } else if (action === "contact-modal") {
        document.getElementById("btnOpenContactModal")?.click();
      } else if (action === "copy-email") {
        copyEmailToClipboard();
      } else if (action === "resume") {
        window.open(RESUME_URL, "_blank", "noopener,noreferrer");
      } else if (action === "github") {
        window.open(GITHUB_URL, "_blank", "noopener,noreferrer");
      }
    };

    if (btnOpen) btnOpen.addEventListener("click", openCmd);

    palette.addEventListener("click", (e) => {
      if (e.target === palette) closeCmd();
    });

    results.addEventListener("click", (e) => {
      const item = e.target.closest(".cmd-item");
      if (item) runAction(item);
    });

    input.addEventListener("input", () => {
      const q = input.value.toLowerCase().trim();
      allItems().forEach((it) => {
        it.style.display = it.textContent.toLowerCase().includes(q) ? "" : "none";
      });
      const first = visibleItems()[0];
      if (first) setActiveItem(first);
    });

    input.addEventListener("keydown", (e) => {
      const items = visibleItems();
      if (!items.length) return;
      const currentIdx = items.findIndex((it) => it.classList.contains("active"));

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveItem(items[(currentIdx + 1) % items.length]);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveItem(items[(currentIdx - 1 + items.length) % items.length]);
      } else if (e.key === "Enter") {
        e.preventDefault();
        const active = items[currentIdx >= 0 ? currentIdx : 0];
        if (active) runAction(active);
      }
    });

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        palette.classList.contains("open") ? closeCmd() : openCmd();
      } else if (e.key === "Escape" && palette.classList.contains("open")) {
        closeCmd();
      }
    });
  }

  /* ──────────────────────────────────────────
     16 ▸ FOOTER YEAR
     ────────────────────────────────────────── */
  function setFooterYear() {
    const el = document.getElementById("currentYear");
    if (el) el.textContent = String(new Date().getFullYear());
  }

  /* ──────────────────────────────────────────
     INIT
     ────────────────────────────────────────── */
  document.addEventListener("DOMContentLoaded", () => {
    initHeroScene();
    initCursor();
    initScrollProgress();
    initNavigation();
    initTyped();
    initScrollAnimations();
    initWorkflowInspector();
    initProjectTheater();
    initGitHubStats();
    initTiltEffects();
    initSoundToggle();
    initThemeSwitcher();
    initCopyEmail();
    initContactModal();
    initCommandPalette();
    setFooterYear();
  });
})();
