import { PROJECTS } from "./projects-data.js";

document.addEventListener("DOMContentLoaded", () => {
    const body = document.body;
    const html = document.documentElement;
    const themeToggle = document.querySelector("#theme-toggle");
    const menuToggle = document.querySelector("#menu-toggle");
    const nav = document.querySelector(".site-navbar");
    const navLinks = document.querySelector(".site-navbar .nav-links");
    const navItems = document.querySelectorAll(".site-navbar .nav-links li");
    const backToTop = document.querySelector("#backToTop");
    const filterItems = document.querySelectorAll(".portfolio .nav button");
    const portfolioGrid = document.querySelector("#portfolio-grid");
    const portfolio3dWrap = document.querySelector("#portfolio-3d-wrap");
    const portfolio3dStage = document.querySelector("#portfolio-3d-stage");
    const portfolio3dCanvas = document.querySelector("#portfolio-3d-canvas");
    const portfolioPrevBtn = document.querySelector("#portfolio-prev");
    const portfolioNextBtn = document.querySelector("#portfolio-next");
    const portfolioLiveRegion = document.querySelector("#portfolio-3d-live");
    const modal = document.querySelector("#project-modal");
    const modalImage = document.querySelector("#modal-image");
    const modalType = document.querySelector("#modal-type");
    const modalTitle = document.querySelector("#modal-title");
    const modalDescription = document.querySelector("#modal-description");
    const modalTech = document.querySelector("#modal-tech");
    const modalDemo = document.querySelector("#modal-demo");
    const modalGithub = document.querySelector("#modal-github");
    const introOverlay = document.querySelector("#site-intro");
    const introSkipBtn = document.querySelector("#intro-skip");
    const hasGSAP = typeof window.gsap !== "undefined";
    const hasScrollTrigger = typeof window.ScrollTrigger !== "undefined";
    const hasLenis = typeof window.Lenis !== "undefined";
    let lastFocusedElement = null;
    let lenis = null;
    let portfolio3D = null;
    let projectCards = [];

    if (hasGSAP && hasScrollTrigger) {
        window.gsap.registerPlugin(window.ScrollTrigger);
    }

    const savedTheme = localStorage.getItem("cv-theme");
    if (savedTheme === "light") {
        body.classList.add("light-mode");
    }

    function updateThemeButtonIcon(animate = false) {
        const icon = themeToggle?.querySelector("i");
        if (!icon) return;
        icon.className = body.classList.contains("light-mode")
            ? "fa-solid fa-sun"
            : "fa-solid fa-moon";

        if (animate && hasGSAP && !reducedMotion.matches) {
            window.gsap.fromTo(
                icon,
                { rotation: -90, scale: 0.65, opacity: 0 },
                { rotation: 0, scale: 1, opacity: 1, duration: 0.35, ease: "power2.out" }
            );
        }
    }

    function setMenuState(isOpen) {
        navLinks?.classList.toggle("mobile-active", isOpen);
        menuToggle?.classList.toggle("is-open", isOpen);
        menuToggle?.setAttribute("aria-expanded", String(isOpen));
        body.classList.toggle("nav-open", isOpen);
        if (isOpen) {
            lenis?.stop();
        } else if (!modal?.classList.contains("is-open") && !html.classList.contains("intro-pending")) {
            lenis?.start();
        }
    }

    function updateHeaderState() {
        nav?.classList.toggle("scrolled", window.scrollY > 20);
        if (!backToTop) return;
        backToTop.classList.toggle("is-visible", window.scrollY > 300);
    }

    function updateScrollSpy() {
        const sections = document.querySelectorAll("header[id], section[id], footer[id]");
        const scrollPos = window.scrollY + 140;

        sections.forEach((section) => {
            const top = section.offsetTop;
            const bottom = top + section.offsetHeight;
            const id = section.getAttribute("id");

            if (scrollPos >= top && scrollPos <= bottom) {
                navItems.forEach((item) => item.classList.remove("active"));
                document
                    .querySelector(`.site-navbar .nav-links a[href="#${id}"]`)
                    ?.parentElement
                    ?.classList.add("active");
            }
        });
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function setupScrollMotion() {
        const progress = document.querySelector(".scroll-progress");
        const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (progress) {
            const ratio = lenis
                ? lenis.progress
                : (scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0);
            progress.style.transform = `scaleX(${ratio})`;
        }
    }

    function setupRevealObserver() {
        const revealItems = document.querySelectorAll(".reveal-item");
        const progressBars = document.querySelectorAll(".skills .prog span");

        progressBars.forEach((bar) => {
            const width = bar.style.width || bar.dataset.progress || "0%";
            bar.style.setProperty("--progress-width", width);
            bar.style.width = "";
        });

        if (reducedMotion.matches || !("IntersectionObserver" in window)) {
            revealItems.forEach((element) => element.classList.add("reveal-visible"));
            document.querySelector(".skills")?.classList.add("skills-animated");
            return;
        }

        const observer = new IntersectionObserver((entries, currentObserver) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("reveal-visible");
                if (entry.target.classList.contains("skills")) {
                    entry.target.classList.add("skills-animated");
                }
                currentObserver.unobserve(entry.target);
            });
        }, { threshold: 0.14, rootMargin: "0px 0px -40px 0px" });

        revealItems.forEach((element) => observer.observe(element));
    }

    function setupProfileMotion() {
        const wrapper = document.querySelector(".me .img-wrapper");
        if (!wrapper || reducedMotion.matches || !window.matchMedia("(hover: hover)").matches) return;

        wrapper.addEventListener("pointermove", (event) => {
            const bounds = wrapper.getBoundingClientRect();
            const x = (event.clientX - bounds.left) / bounds.width - 0.5;
            const y = (event.clientY - bounds.top) / bounds.height - 0.5;
            wrapper.style.setProperty("--pointer-x", `${x * 12}px`);
            wrapper.style.setProperty("--pointer-y", `${y * 12}px`);
        });

        wrapper.addEventListener("pointerleave", () => {
            wrapper.style.setProperty("--pointer-x", "0px");
            wrapper.style.setProperty("--pointer-y", "0px");
        });
    }

    function setupInteractiveMotion() {
        if (reducedMotion.matches || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

        document.querySelectorAll(".proto-img .box").forEach((card) => {
            card.addEventListener("pointermove", (event) => {
                const bounds = card.getBoundingClientRect();
                const x = (event.clientX - bounds.left) / bounds.width;
                const y = (event.clientY - bounds.top) / bounds.height;
                card.style.setProperty("--tilt-x", `${(x - 0.5) * 5}deg`);
                card.style.setProperty("--tilt-y", `${(0.5 - y) * 5}deg`);
                card.style.setProperty("--shine-x", `${x * 100}%`);
                card.style.setProperty("--shine-y", `${y * 100}%`);
            });

            card.addEventListener("pointerleave", () => {
                card.style.setProperty("--tilt-x", "0deg");
                card.style.setProperty("--tilt-y", "0deg");
            });
        });

        document.querySelectorAll(".d-btn .btn-primary, .d-btn .btn-secondary, .nav-cta").forEach((button) => {
            button.addEventListener("pointermove", (event) => {
                const bounds = button.getBoundingClientRect();
                const x = event.clientX - bounds.left - bounds.width / 2;
                const y = event.clientY - bounds.top - bounds.height / 2;
                button.style.setProperty("--mag-x", `${x * 0.08}px`);
                button.style.setProperty("--mag-y", `${y * 0.08}px`);
            });

            button.addEventListener("pointerleave", () => {
                button.style.setProperty("--mag-x", "0px");
                button.style.setProperty("--mag-y", "0px");
            });
        });
    }

    function setExternalLink(link, href, fallbackLabel) {
        if (!link) return;
        const hasValidHref = href && href !== "#";
        link.href = hasValidHref ? href : "#";
        link.classList.toggle("is-disabled", !hasValidHref);
        link.textContent = hasValidHref ? link.dataset.defaultLabel : fallbackLabel;
    }

    function openProjectModal(projectOrCard) {
        if (!modal || !modalImage) return;
        const isElement = projectOrCard instanceof HTMLElement;
        const image = isElement ? projectOrCard.querySelector("img") : null;
        const project = isElement
            ? {
                image: image?.getAttribute("src") || "",
                alt: image?.getAttribute("alt") || `${projectOrCard.dataset.title} preview`,
                type: projectOrCard.dataset.type || "Project",
                title: projectOrCard.dataset.title || "Project Details",
                description: projectOrCard.dataset.description || "",
                tech: projectOrCard.dataset.tech || "",
                demo: projectOrCard.dataset.demo || "#",
                github: projectOrCard.dataset.github || "#"
            }
            : projectOrCard;

        lastFocusedElement = document.activeElement;

        modalImage.src = project.image || "";
        modalImage.alt = project.alt || `${project.title} preview`;
        modalType.textContent = project.type || "Project";
        modalTitle.textContent = project.title || "Project Details";
        modalDescription.textContent = project.description || "";
        modalTech.textContent = project.tech || "";
        setExternalLink(modalDemo, project.demo, "Demo Soon");
        setExternalLink(modalGithub, project.github, "GitHub Soon");

        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
        body.classList.add("modal-open");
        lenis?.stop();
        modal.querySelector("[data-close-modal]")?.focus();
    }

    function renderPortfolioGrid() {
        if (!portfolioGrid) return;
        portfolioGrid.innerHTML = "";

        PROJECTS.forEach((project) => {
            const box = document.createElement("div");
            box.className = "box";
            box.dataset.id = project.id;
            box.dataset.category = project.category;
            box.dataset.title = project.title;
            box.dataset.type = project.type;
            box.dataset.description = project.description;
            box.dataset.tech = project.tech;
            box.dataset.demo = project.demo;
            box.dataset.github = project.github;

            const img = document.createElement("img");
            img.src = project.image;
            img.alt = project.alt;
            img.loading = "lazy";

            const trigger = document.createElement("button");
            trigger.className = "project-trigger";
            trigger.type = "button";
            trigger.setAttribute("aria-label", `View ${project.title} details`);

            const titleSpan = document.createElement("span");
            titleSpan.textContent = project.shortTitle || project.title;

            const ctaSmall = document.createElement("small");
            ctaSmall.textContent = "View Case Study";

            trigger.append(titleSpan, ctaSmall);
            trigger.addEventListener("click", () => openProjectModal(project));
            trigger.addEventListener("focus", () => {
                portfolio3D?.focusProject(project.id);
            });

            box.append(img, trigger);
            portfolioGrid.appendChild(box);
        });

        projectCards = Array.from(portfolioGrid.querySelectorAll(".box"));
    }

    async function setupPortfolio3D() {
        if (
            reducedMotion.matches ||
            !portfolio3dWrap ||
            !portfolio3dStage ||
            !portfolio3dCanvas
        ) {
            return;
        }

        try {
            const { Portfolio3DGallery, isWebGLAvailable } = await import("./portfolio-3d.js");
            if (!isWebGLAvailable()) return;

            portfolio3dWrap.hidden = false;
            portfolioGrid?.classList.add("is-3d-sr");

            portfolio3D = new Portfolio3DGallery({
                stage: portfolio3dStage,
                canvas: portfolio3dCanvas,
                projects: PROJECTS,
                prevBtn: portfolioPrevBtn,
                nextBtn: portfolioNextBtn,
                liveRegion: portfolioLiveRegion,
                onSelectProject: (project) => openProjectModal(project)
            });
        } catch (err) {
            // Fallback cleanly to standard grid if Three.js fails to load
            portfolio3dWrap.hidden = true;
            portfolioGrid?.classList.remove("is-3d-sr");
        }
    }

    function closeProjectModal() {
        if (!modal) return;
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
        body.classList.remove("modal-open");
        if (!body.classList.contains("nav-open") && !html.classList.contains("intro-pending")) {
            lenis?.start();
        }
        lastFocusedElement?.focus();
    }

    function setupLenis() {
        if (reducedMotion.matches || !hasLenis) return;

        lenis = new window.Lenis({
            duration: 1.05,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
            touchMultiplier: 1.2
        });

        lenis.on("scroll", () => {
            if (hasScrollTrigger) {
                window.ScrollTrigger.update();
            }
            updateHeaderState();
            updateScrollSpy();
            setupScrollMotion();
        });

        if (hasGSAP) {
            window.gsap.ticker.add((time) => {
                lenis?.raf(time * 1000);
            });
            window.gsap.ticker.lagSmoothing(0);
        } else {
            const raf = (time) => {
                lenis?.raf(time);
                requestAnimationFrame(raf);
            };
            requestAnimationFrame(raf);
        }

        if (html.classList.contains("intro-pending")) {
            lenis.stop();
        }
    }

    function setupIntro() {
        if (!html.classList.contains("intro-pending") || !introOverlay) {
            html.classList.remove("intro-pending");
            return;
        }

        let introDone = false;
        let introTimeline = null;
        let failsafeTimer = null;

        const cleanupIntro = () => {
            if (introDone) return;
            introDone = true;
            if (failsafeTimer) {
                clearTimeout(failsafeTimer);
            }
            try {
                sessionStorage.setItem("cv-intro-seen", "1");
            } catch (e) { }
            html.classList.remove("intro-pending");
            introOverlay.style.display = "none";
            if (!body.classList.contains("nav-open") && !modal?.classList.contains("is-open")) {
                lenis?.start();
            }
        };

        const skipIntro = () => {
            if (introDone) return;
            introTimeline?.kill();
            if (hasGSAP) {
                window.gsap.to(introOverlay, {
                    opacity: 0,
                    duration: 0.3,
                    ease: "power2.out",
                    onComplete: cleanupIntro
                });
            } else {
                cleanupIntro();
            }
        };

        introSkipBtn?.addEventListener("click", skipIntro);
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && html.classList.contains("intro-pending")) {
                skipIntro();
            }
        });

        // Hard failsafe so content is never blocked if animation stalls
        failsafeTimer = setTimeout(cleanupIntro, 2100);

        if (!hasGSAP || reducedMotion.matches) {
            cleanupIntro();
            return;
        }

        const brand = introOverlay.querySelector(".site-intro__brand");
        const line = introOverlay.querySelector(".site-intro__line span");

        introTimeline = window.gsap.timeline({
            onComplete: cleanupIntro
        });

        introTimeline
            .from(brand, {
                y: 18,
                opacity: 0,
                duration: 0.4,
                ease: "power3.out"
            })
            .to(line, {
                scaleX: 1,
                duration: 0.5,
                ease: "power2.inOut"
            }, "-=0.15")
            .to(introOverlay, {
                yPercent: -100,
                opacity: 0,
                duration: 0.45,
                ease: "power3.inOut"
            }, "+=0.15");
    }

    updateThemeButtonIcon(false);
    modalDemo?.setAttribute("data-default-label", modalDemo.textContent);
    modalGithub?.setAttribute("data-default-label", modalGithub.textContent);

    themeToggle?.addEventListener("click", () => {
        const toggleTheme = () => {
            body.classList.toggle("light-mode");
            localStorage.setItem("cv-theme", body.classList.contains("light-mode") ? "light" : "dark");
            updateThemeButtonIcon(true);
            portfolio3D?.updateTheme(body.classList.contains("light-mode"));
        };

        if (document.startViewTransition && !reducedMotion.matches) {
            document.startViewTransition(toggleTheme);
        } else {
            toggleTheme();
        }
    });

    menuToggle?.addEventListener("click", () => {
        setMenuState(!navLinks?.classList.contains("mobile-active"));
    });

    document.querySelectorAll(".site-navbar .nav-links a").forEach((link) => {
        link.addEventListener("click", () => setMenuState(false));
    });

    filterItems.forEach((item) => {
        item.addEventListener("click", () => {
            const filter = item.dataset.filter;
            filterItems.forEach((filterItem) => filterItem.classList.remove("active"));
            item.classList.add("active");

            projectCards.forEach((card) => {
                const shouldShow = filter === "all" || card.dataset.category === filter;
                card.classList.toggle("is-hidden", !shouldShow);
            });
        });
    });

    modal?.addEventListener("click", (event) => {
        if (event.target.closest("[data-close-modal]")) {
            closeProjectModal();
        }
    });

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener("click", (event) => {
            const targetId = anchor.getAttribute("href");
            if (!targetId || targetId === "#") return;
            const target = document.querySelector(targetId);
            if (!target) return;

            event.preventDefault();
            setMenuState(false);

            if (lenis) {
                lenis.scrollTo(targetId === "#home" ? 0 : target, {
                    offset: targetId === "#home" ? 0 : -88,
                    duration: 0.8
                });
            } else {
                target.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth" });
            }
        });
    });

    backToTop?.addEventListener("click", () => {
        if (lenis) {
            lenis.scrollTo(0, { duration: 0.8 });
        } else {
            window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
        }
    });

    window.addEventListener("scroll", () => {
        updateHeaderState();
        updateScrollSpy();
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth >= 992) {
            setMenuState(false);
        }
        updateScrollSpy();
    });

    document.addEventListener("keyup", (event) => {
        if (event.key === "Escape") {
            setMenuState(false);
            closeProjectModal();
        }
    });

    renderPortfolioGrid();

    document.querySelectorAll("section, .srv, .box, .contact, .info-items, .footer-bottom").forEach((element, index) => {
        element.classList.add("reveal-item");
        element.style.setProperty("--reveal-delay", `${(index % 8) * 80}ms`);
    });

    if (!document.querySelector(".scroll-progress")) {
        const progress = document.createElement("div");
        progress.className = "scroll-progress";
        progress.setAttribute("aria-hidden", "true");
        document.body.prepend(progress);
    }

    setupLenis();
    setupIntro();
    setupPortfolio3D();
    updateHeaderState();
    updateScrollSpy();
    setupRevealObserver();
    setupProfileMotion();
    setupInteractiveMotion();
    setupScrollMotion();
    window.addEventListener("scroll", setupScrollMotion, { passive: true });
    window.addEventListener("resize", setupScrollMotion, { passive: true });
});
