<script setup>
import { nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useAppStore } from "../stores/app.js";

const root = ref(null);
const canvas = ref(null);
const enabled = ref(false);
const app = useAppStore();

let THREE;
let scene;
let camera;
let renderer;
let particles;
let particleGeometry;
let particleMaterial;
let animationFrame = 0;
let resizeObserver;
let heroObserver;
let visibilityHandler;
let pointerMoveHandler;
let scrollHandler;
let scrollFrame = 0;
let themeStop;
let isDestroyed = false;
let isHeroVisible = true;
let loopRunning = false;
let frameCount = 0;
let frameTotal = 0;
let lastFrameTime = 0;
let particleBudget = 0;
let targetPointerX = 0;
let targetPointerY = 0;
let pointerX = 0;
let pointerY = 0;

function hasWebGL() {
  try {
    const testCanvas = document.createElement("canvas");
    return Boolean(window.WebGLRenderingContext && (testCanvas.getContext("webgl2") || testCanvas.getContext("webgl")));
  } catch {
    return false;
  }
}

function getParticleBudget() {
  if (window.innerWidth < 700) return 260;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;
  return cores >= 8 && memory >= 8 ? 900 : 480;
}

function createParticleField(count) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alpha = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const index = i * 3;
    positions[index] = (Math.random() - 0.5) * 12;
    positions[index + 1] = (Math.random() - 0.5) * 7;
    positions[index + 2] = (Math.random() - 0.5) * 7;
    sizes[i] = 0.7 + Math.random() * 2.1;
    alpha[i] = 0.18 + Math.random() * 0.7;
  }

  particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  particleGeometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  particleGeometry.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));

  particleMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: app.isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uColor: { value: new THREE.Color(app.isLight ? "#ff5a00" : "#ff6a22") },
      uOpacity: { value: app.isLight ? 0.78 : 0.72 },
      uGlow: { value: app.isLight ? 0 : 1 },
      uBurst: { value: 1 }
    },
    vertexShader: `
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uBurst;
      attribute float aSize;
      attribute float aAlpha;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        vec2 radial = normalize(p.xy + vec2(0.0001));
        p.xy += radial * uBurst * (0.42 + aSize * 0.12);
        p.z += uBurst * 0.08 * sin(p.x * 2.0 + uTime);
        p.y += sin(uTime * 0.13 + p.x * 1.2) * 0.16;
        p.x += cos(uTime * 0.1 + p.z * 0.8) * 0.12;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uPixelRatio * (34.0 / max(1.0, -mvPosition.z));
        gl_Position = projectionMatrix * mvPosition;
        vAlpha = aAlpha;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uGlow;
      varying float vAlpha;
      void main() {
        float distanceToCenter = distance(gl_PointCoord, vec2(0.5));
        float glow = 1.0 - smoothstep(0.0, 0.5, distanceToCenter);
        float disc = 1.0 - smoothstep(0.38, 0.5, distanceToCenter);
        float shape = mix(disc, glow, uGlow);
        if (shape < 0.01) discard;
        gl_FragColor = vec4(uColor, shape * vAlpha * uOpacity);
      }
    `
  });

  particles = new THREE.Points(particleGeometry, particleMaterial);
  particles.rotation.x = -0.12;
  particles.rotation.y = 0.15;
  scene.add(particles);
}

function rebuildParticleField(nextBudget) {
  if (!scene || nextBudget >= particleBudget) return;
  const currentBurst = particleMaterial?.uniforms.uBurst.value || 0;
  if (particles) scene.remove(particles);
  particleGeometry?.dispose();
  particleMaterial?.dispose();
  particleBudget = nextBudget;
  createParticleField(particleBudget);
  particleMaterial.uniforms.uBurst.value = currentBurst;
}

function resize() {
  if (!renderer || !camera) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  if (particleMaterial) particleMaterial.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
}

function updateTheme(isLight) {
  if (!particleMaterial || !THREE) return;
  particleMaterial.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
  particleMaterial.uniforms.uColor.value.set(isLight ? "#ff5a00" : "#ff6a22");
  particleMaterial.uniforms.uOpacity.value = isLight ? 0.78 : 0.72;
  particleMaterial.uniforms.uGlow.value = isLight ? 0 : 1;
  particleMaterial.needsUpdate = true;
}

function startLoop() {
  if (loopRunning || isDestroyed) return;
  loopRunning = true;
  animationFrame = requestAnimationFrame(render);
}

function stopLoop() {
  loopRunning = false;
  cancelAnimationFrame(animationFrame);
}

function render(time) {
  if (!loopRunning || isDestroyed) return;
  if (!renderer || !camera || !particles || !particleMaterial) {
    stopLoop();
    return;
  }
  if (isHeroVisible && !document.hidden) {
    const seconds = time * 0.001;
    const frameDelta = lastFrameTime ? time - lastFrameTime : 16;
    lastFrameTime = time;
    frameCount += 1;
    frameTotal += frameDelta;
    particleMaterial.uniforms.uTime.value = seconds;
    particleMaterial.uniforms.uBurst.value = Math.max(0, particleMaterial.uniforms.uBurst.value - 0.012);
    pointerX += (targetPointerX - pointerX) * 0.06;
    pointerY += (targetPointerY - pointerY) * 0.06;
    particles.rotation.x = -0.12 + pointerY * 0.055;
    particles.rotation.y += 0.00045 + pointerX * 0.00008;
    camera.position.x += (pointerX * 0.18 - camera.position.x) * 0.035;
    camera.position.y += (pointerY * 0.12 - camera.position.y) * 0.035;
    renderer.render(scene, camera);

    if (frameCount >= 45) {
      const averageFrame = frameTotal / frameCount;
      if (averageFrame > 27 && particleBudget > 260) rebuildParticleField(Math.max(260, Math.floor(particleBudget * 0.72)));
      frameCount = 0;
      frameTotal = 0;
    }
  }
  animationFrame = requestAnimationFrame(render);
}

function setHeroVisibility(visible) {
  isHeroVisible = visible;
  if (visible && !document.hidden) startLoop();
  else stopLoop();
}

onMounted(async () => {
  await nextTick();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || !hasWebGL() || !canvas.value) return;

  try {
    THREE = await import("three");
    if (isDestroyed) return;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 40);
    camera.position.z = 6;
    renderer = new THREE.WebGLRenderer({ canvas: canvas.value, alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setClearColor(0x000000, 0);
    particleBudget = getParticleBudget();
    createParticleField(particleBudget);
    resize();
    enabled.value = true;
    updateTheme(app.isLight);

    scrollHandler = () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        const currentHero = document.querySelector("#home");
        if (!currentHero || !root.value) return;
        const bottom = currentHero.getBoundingClientRect().bottom;
        const opacity = Math.min(1, Math.max(0, bottom / (window.innerHeight * 0.6)));
        root.value.style.setProperty("--scene-opacity", String(opacity * 0.9));
        setHeroVisibility(bottom > 0);
      });
    };
    window.addEventListener("scroll", scrollHandler, { passive: true });
    scrollHandler();
    const initialHero = document.querySelector("#home");
    if (initialHero && "IntersectionObserver" in window) {
      heroObserver = new IntersectionObserver(() => scrollHandler(), { threshold: 0 });
      heroObserver.observe(initialHero);
    }

    visibilityHandler = () => {
      if (document.hidden) stopLoop();
      else if (isHeroVisible) startLoop();
    };
    pointerMoveHandler = (event) => {
      targetPointerX = (event.clientX / window.innerWidth - 0.5) * 2;
      targetPointerY = (event.clientY / window.innerHeight - 0.5) * -2;
    };
    document.addEventListener("visibilitychange", visibilityHandler);
    document.addEventListener("pointermove", pointerMoveHandler, { passive: true });
    window.addEventListener("resize", resize, { passive: true });
    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(document.documentElement);
    }
    themeStop = watch(() => app.isLight, updateTheme);
    startLoop();
  } catch (error) {
    console.warn("[SceneCanvas] WebGL scene disabled; using CSS fallback.", error);
    enabled.value = false;
    stopLoop();
    particleGeometry?.dispose();
    particleMaterial?.dispose();
    renderer?.dispose();
  }
});

onUnmounted(() => {
  isDestroyed = true;
  stopLoop();
  themeStop?.();
  heroObserver?.disconnect();
  resizeObserver?.disconnect();
  if (visibilityHandler) document.removeEventListener("visibilitychange", visibilityHandler);
  if (pointerMoveHandler) document.removeEventListener("pointermove", pointerMoveHandler);
  if (scrollHandler) window.removeEventListener("scroll", scrollHandler);
  cancelAnimationFrame(scrollFrame);
  window.removeEventListener("resize", resize);
  particleGeometry?.dispose();
  particleMaterial?.dispose();
  renderer?.dispose();
});
</script>

<template>
  <div ref="root" class="scene-canvas-layer" :class="{ 'is-disabled': !enabled }" aria-hidden="true">
    <canvas ref="canvas" class="scene-canvas"></canvas>
  </div>
</template>
