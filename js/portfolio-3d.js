import * as THREE from "three";

export function isWebGLAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch (e) {
    return false;
  }
}

const CARD_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CARD_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uZoom;
  uniform float uRadius;
  uniform float uAspect;
  uniform float uHover;
  uniform float uOpacity;
  uniform vec3 uAccent;
  varying vec2 vUv;

  float roundedBoxSDF(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  void main() {
    vec2 centered = (vUv - 0.5) * vec2(uAspect, 1.0);
    vec2 halfSize = vec2(uAspect * 0.5, 0.5);
    float dist = roundedBoxSDF(centered, halfSize, uRadius);

    float edgeSmooth = 0.008;
    float alpha = 1.0 - smoothstep(-edgeSmooth, edgeSmooth, dist);
    if (alpha < 0.01) discard;

    vec2 zoomedUv = (vUv - 0.5) / uZoom + 0.5;
    vec4 tex = texture2D(uTexture, clamp(zoomedUv, 0.0, 1.0));

    // Subtle dark gradient at bottom so card feels framed
    float bottomShade = smoothstep(0.45, 0.0, vUv.y) * 0.22;
    vec3 color = mix(tex.rgb, tex.rgb * (1.0 - bottomShade), 1.0);

    // Subtle accent rim glow on hover / active
    float borderMask = smoothstep(-0.022, -0.002, dist) * alpha;
    color = mix(color, uAccent, borderMask * (0.18 + 0.55 * uHover));

    gl_FragColor = vec4(color, alpha * uOpacity);
  }
`;

function createCurvedCardGeometry(width, height, segments = 24, curveDepth = 0.14) {
  const geom = new THREE.PlaneGeometry(width, height, segments, 1);
  const pos = geom.attributes.position;
  const halfW = width * 0.5;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const normX = x / halfW; // -1 .. 1
    // Gentle concave curve wrapping along the arc
    const zOffset = (1 - normX * normX) * -curveDepth;
    pos.setZ(i, zOffset);
  }

  geom.computeVertexNormals();
  return geom;
}

function createTitleTexture(title, isLight) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '700 38px "Poppins", "Inter", sans-serif';
  ctx.fillStyle = isLight ? "#0f172a" : "#f9fafb";
  ctx.fillText(title, canvas.width / 2, canvas.height / 2, canvas.width - 40);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createBadgeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");

  const w = 360;
  const h = 58;
  const x = (canvas.width - w) / 2;
  const y = (canvas.height - h) / 2;
  const r = h / 2;

  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = "rgba(10, 14, 23, 0.88)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#FF4900";
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '700 24px "Poppins", "Inter", sans-serif';
  ctx.fillStyle = "#FF4900";
  ctx.fillText("VIEW CASE STUDY", canvas.width / 2, canvas.height / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export class Portfolio3DGallery {
  constructor({
    stage,
    canvas,
    projects,
    prevBtn,
    nextBtn,
    liveRegion,
    onSelectProject
  }) {
    this.stage = stage;
    this.canvas = canvas;
    this.allProjects = projects;
    this.activeProjects = [...projects];
    this.prevBtn = prevBtn;
    this.nextBtn = nextBtn;
    this.liveRegion = liveRegion;
    this.onSelectProject = onSelectProject;

    this.isLight = document.body.classList.contains("light-mode");
    this.isVisible = true;
    this.isRunning = false;
    this.rafId = null;
    this.destroyed = false;

    this.currentIndex = Math.min(2, Math.max(0, Math.floor((projects.length - 1) / 2)));
    this.targetIndex = this.currentIndex;
    this.velocity = 0;

    this.isDragging = false;
    this.dragStartX = 0;
    this.dragLastX = 0;
    this.dragTotalDist = 0;
    this.activePointerId = null;
    this.wheelSnapTimer = null;

    this.pointerNDC = new THREE.Vector2(-99, -99);
    this.hoveredCard = null;
    this.lastAnnouncedId = null;

    this.cards = [];
    this.textures = new Map();

    this.initScene();
    this.buildCards(this.activeProjects);
    this.bindEvents();
    this.handleResize();
    this.start();
  }

  initScene() {
    this.scene = new THREE.Scene();

    const width = this.stage.clientWidth || 900;
    const height = this.stage.clientHeight || 520;
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    this.camera.position.set(0, 0.25, 5.4);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.raycaster = new THREE.Raycaster();
    this.textureLoader = new THREE.TextureLoader();
    this.arcGroup = new THREE.Group();
    this.scene.add(this.arcGroup);

    this.cardGeometry = createCurvedCardGeometry(2.6, 1.95, 24, 0.12);
    this.titleGeometry = new THREE.PlaneGeometry(2.35, 0.39);
    this.badgeGeometry = new THREE.PlaneGeometry(1.45, 0.27);
    this.badgeTexture = createBadgeTexture();

    this.updateTheme(this.isLight);
  }

  getTexture(src) {
    if (this.textures.has(src)) {
      return this.textures.get(src);
    }
    const tex = this.textureLoader.load(src);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this.textures.set(src, tex);
    return tex;
  }

  buildCards(projects) {
    // Clear previous cards cleanly
    this.cards.forEach((item) => {
      this.arcGroup.remove(item.group);
      item.cardMat.dispose();
      item.titleMat.dispose();
      item.titleTex.dispose();
      item.badgeMat.dispose();
    });
    this.cards = [];
    this.hoveredCard = null;

    const accentColor = new THREE.Color("#FF4900");

    projects.forEach((project, idx) => {
      const group = new THREE.Group();

      const cardMat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX_SHADER,
        fragmentShader: CARD_FRAGMENT_SHADER,
        transparent: true,
        uniforms: {
          uTexture: { value: this.getTexture(project.image) },
          uZoom: { value: 1.0 },
          uRadius: { value: 0.085 },
          uAspect: { value: 2.6 / 1.95 },
          uHover: { value: 0.0 },
          uOpacity: { value: 1.0 },
          uAccent: { value: accentColor }
        }
      });

      const cardMesh = new THREE.Mesh(this.cardGeometry, cardMat);
      cardMesh.userData.cardIndex = idx;
      group.add(cardMesh);

      const titleTex = createTitleTexture(project.title, this.isLight);
      const titleMat = new THREE.MeshBasicMaterial({
        map: titleTex,
        transparent: true,
        depthWrite: false
      });
      const titleMesh = new THREE.Mesh(this.titleGeometry, titleMat);
      titleMesh.position.set(0, -1.24, 0.04);
      group.add(titleMesh);

      const badgeMat = new THREE.MeshBasicMaterial({
        map: this.badgeTexture,
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      const badgeMesh = new THREE.Mesh(this.badgeGeometry, badgeMat);
      badgeMesh.position.set(0, -0.68, 0.08);
      group.add(badgeMesh);

      this.arcGroup.add(group);

      this.cards.push({
        project,
        index: idx,
        group,
        cardMesh,
        cardMat,
        titleMesh,
        titleMat,
        titleTex,
        badgeMesh,
        badgeMat,
        hoverAmount: 0
      });
    });

    const maxIdx = Math.max(0, this.cards.length - 1);
    const defaultIdx = Math.min(maxIdx, Math.floor(maxIdx / 2));
    this.currentIndex = defaultIdx;
    this.targetIndex = defaultIdx;
    this.announceActiveCard();
  }

  updateTheme(isLight) {
    this.isLight = isLight;
    this.cards.forEach((item) => {
      const nextTex = createTitleTexture(item.project.title, isLight);
      item.titleTex.dispose();
      item.titleTex = nextTex;
      item.titleMat.map = nextTex;
      item.titleMat.needsUpdate = true;
    });
  }

  clampTarget(val) {
    const max = Math.max(0, this.cards.length - 1);
    return Math.min(max, Math.max(0, val));
  }

  stepBy(delta) {
    const isRTL = document.documentElement.dir === "rtl";
    const step = isRTL ? -delta : delta;
    this.targetIndex = this.clampTarget(Math.round(this.targetIndex) + step);
  }

  focusProject(projectId) {
    const idx = this.cards.findIndex((c) => c.project.id === projectId);
    if (idx >= 0) {
      this.targetIndex = idx;
    }
  }

  announceActiveCard() {
    if (!this.cards.length || !this.liveRegion) return;
    const nearest = Math.round(this.clampTarget(this.targetIndex));
    const active = this.cards[nearest];
    if (active && active.project.id !== this.lastAnnouncedId) {
      this.lastAnnouncedId = active.project.id;
      this.liveRegion.textContent = `${active.project.title} (${nearest + 1} of ${this.cards.length})`;
    }
  }

  bindEvents() {
    this.onPointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      this.isDragging = true;
      this.activePointerId = e.pointerId;
      this.dragStartX = e.clientX;
      this.dragLastX = e.clientX;
      this.dragTotalDist = 0;
      this.velocity = 0;
      this.stage.classList.add("is-dragging");
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch (err) { }
    };

    this.onPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (!this.isDragging) return;
      const dx = e.clientX - this.dragLastX;
      this.dragLastX = e.clientX;
      this.dragTotalDist += Math.abs(dx);

      const isRTL = document.documentElement.dir === "rtl";
      const dirSign = isRTL ? 1 : -1;
      const sensitivity = window.innerWidth < 768 ? 0.0055 : 0.0042;
      const deltaIdx = dx * sensitivity * dirSign;

      this.targetIndex = this.clampTarget(this.targetIndex + deltaIdx);
      this.velocity = deltaIdx * 0.85;
    };

    this.onPointerUp = (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.stage.classList.remove("is-dragging");
      try {
        this.canvas.releasePointerCapture(this.activePointerId);
      } catch (err) { }

      if (this.dragTotalDist < 6) {
        // Treat as click, not drag
        const rect = this.canvas.getBoundingClientRect();
        this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.pointerNDC, this.camera);
        const hits = this.raycaster.intersectObjects(this.cards.map((c) => c.cardMesh));
        if (hits.length > 0) {
          const hitIdx = hits[0].object.userData.cardIndex;
          const hitCard = this.cards[hitIdx];
          if (hitCard) {
            this.targetIndex = hitIdx;
            this.onSelectProject?.(hitCard.project);
          }
        }
      } else {
        // Apply inertia then snap to nearest card
        const projected = this.targetIndex + this.velocity * 6;
        this.targetIndex = this.clampTarget(Math.round(projected));
        this.announceActiveCard();
      }
      this.velocity = 0;
    };

    this.onPointerLeave = () => {
      this.pointerNDC.set(-99, -99);
      this.hoveredCard = null;
      this.stage.style.cursor = "";
    };

    // Never trap vertical page scroll: only respond to horizontal wheel or Shift+Wheel
    this.onWheel = (e) => {
      const isHorizontalIntent = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
      if (!isHorizontalIntent) return;

      e.preventDefault();
      const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const isRTL = document.documentElement.dir === "rtl";
      const dirSign = isRTL ? -1 : 1;
      this.targetIndex = this.clampTarget(this.targetIndex + rawDelta * 0.0025 * dirSign);

      clearTimeout(this.wheelSnapTimer);
      this.wheelSnapTimer = setTimeout(() => {
        this.targetIndex = this.clampTarget(Math.round(this.targetIndex));
        this.announceActiveCard();
      }, 140);
    };

    this.onKeyDown = (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        this.stepBy(1);
        this.announceActiveCard();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        this.stepBy(-1);
        this.announceActiveCard();
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const activeIdx = Math.round(this.clampTarget(this.targetIndex));
        const activeCard = this.cards[activeIdx];
        if (activeCard) {
          this.onSelectProject?.(activeCard.project);
        }
      }
    };

    this.onPrevClick = () => {
      this.stepBy(-1);
      this.announceActiveCard();
    };

    this.onNextClick = () => {
      this.stepBy(1);
      this.announceActiveCard();
    };

    this.handleResize = () => {
      if (this.destroyed) return;
      const width = this.stage.clientWidth || 900;
      const height = this.stage.clientHeight || 520;
      const aspect = width / height;

      this.camera.aspect = aspect;
      // Responsive distance so mobile & desktop frame the center card cleanly
      if (width < 640) {
        this.camera.position.set(0, 0.18, 6.7);
      } else if (width < 992) {
        this.camera.position.set(0, 0.22, 5.9);
      } else {
        this.camera.position.set(0, 0.25, 5.3);
      }
      this.camera.updateProjectionMatrix();

      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(width, height, false);
    };

    this.canvas.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointercancel", this.onPointerUp);
    this.canvas.addEventListener("pointerleave", this.onPointerLeave);
    this.stage.addEventListener("wheel", this.onWheel, { passive: false });
    this.stage.addEventListener("keydown", this.onKeyDown);
    this.prevBtn?.addEventListener("click", this.onPrevClick);
    this.nextBtn?.addEventListener("click", this.onNextClick);
    window.addEventListener("resize", this.handleResize);

    // Pause rendering when gallery leaves viewport
    if ("IntersectionObserver" in window) {
      this.observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          this.isVisible = Boolean(entry?.isIntersecting);
          if (this.isVisible) {
            this.start();
          } else {
            this.stop();
          }
        },
        { threshold: 0.05 }
      );
      this.observer.observe(this.stage);
    }
  }

  updateHover() {
    if (this.isDragging || this.pointerNDC.x < -2 || !this.cards.length) {
      this.hoveredCard = null;
      return;
    }
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.cards.map((c) => c.cardMesh));
    if (hits.length > 0) {
      const idx = hits[0].object.userData.cardIndex;
      this.hoveredCard = this.cards[idx] || null;
      this.stage.style.cursor = "pointer";
    } else {
      this.hoveredCard = null;
      this.stage.style.cursor = "grab";
    }
  }

  renderFrame() {
    if (!this.isRunning || this.destroyed) return;

    // Smooth inertia follow
    this.currentIndex += (this.targetIndex - this.currentIndex) * 0.1;
    if (Math.abs(this.targetIndex - this.currentIndex) < 0.0005) {
      this.currentIndex = this.targetIndex;
    }

    this.updateHover();

    const isRTL = document.documentElement.dir === "rtl";
    const dirSign = isRTL ? -1 : 1;
    const arcRadius = 6.2;
    const angleStep = 0.48;

    this.cards.forEach((item) => {
      const offset = (item.index - this.currentIndex) * dirSign;
      const theta = offset * angleStep;

      const targetHover = this.hoveredCard === item ? 1 : 0;
      item.hoverAmount += (targetHover - item.hoverAmount) * 0.14;

      const x = Math.sin(theta) * arcRadius;
      const z = Math.cos(theta) * arcRadius - arcRadius;
      const liftY = item.hoverAmount * 0.14;

      // Focus attenuation for distant side cards
      const distFactor = Math.min(1, Math.abs(offset) / 2.6);
      const baseScale = 1 - distFactor * 0.12;
      const scale = baseScale + item.hoverAmount * 0.06;

      item.group.position.set(x, liftY, z);
      item.group.rotation.y = -theta * 0.85;
      item.group.scale.setScalar(scale);

      item.cardMat.uniforms.uHover.value = item.hoverAmount;
      item.cardMat.uniforms.uZoom.value = 1 + item.hoverAmount * 0.07;
      item.cardMat.uniforms.uOpacity.value = Math.max(0.45, 1 - distFactor * 0.35);

      item.titleMat.opacity = Math.max(0.35, 1 - distFactor * 0.45);
      item.badgeMat.opacity = item.hoverAmount;
      item.badgeMesh.position.y = -0.72 + item.hoverAmount * 0.06;
    });

    this.renderer.render(this.scene, this.camera);
    this.rafId = requestAnimationFrame(() => this.renderFrame());
  }

  start() {
    if (this.isRunning || !this.isVisible || this.destroyed) return;
    this.isRunning = true;
    this.rafId = requestAnimationFrame(() => this.renderFrame());
  }

  stop() {
    this.isRunning = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  destroy() {
    this.destroyed = true;
    this.stop();
    this.observer?.disconnect();
    clearTimeout(this.wheelSnapTimer);

    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("pointercancel", this.onPointerUp);
    this.canvas.removeEventListener("pointerleave", this.onPointerLeave);
    this.stage.removeEventListener("wheel", this.onWheel);
    this.stage.removeEventListener("keydown", this.onKeyDown);
    this.prevBtn?.removeEventListener("click", this.onPrevClick);
    this.nextBtn?.removeEventListener("click", this.onNextClick);
    window.removeEventListener("resize", this.handleResize);

    this.cards.forEach((item) => {
      item.cardMat.dispose();
      item.titleMat.dispose();
      item.titleTex.dispose();
      item.badgeMat.dispose();
    });
    this.textures.forEach((tex) => tex.dispose());
    this.cardGeometry.dispose();
    this.titleGeometry.dispose();
    this.badgeGeometry.dispose();
    this.badgeTexture.dispose();
    this.renderer.dispose();
  }
}
