<script setup>
import { nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useAppStore } from "../../stores/app.js";
import logoSvg from "../../assets/logo.svg?raw";

const sectionRef = ref(null);
const canvasRef = ref(null);
const logoLayerRef = ref(null);
const webglReady = ref(false);
const app = useAppStore();

let THREE;
let scene;
let camera;
let renderer;
let systemGroup;
let sunCoronaMesh;
let sunFlareRing;
let planets = [];
let starPoints;
let starMaterial;
let beltPoints;
let orbitLines = [];
let shootingStar;
let shootingState = { active: false, timer: 2.5, progress: 0, start: null, dir: null };
let disposables = [];
let rafId = 0;
let observer;
let themeStop;
let isDestroyed = false;
let isVisible = false;
let isRunning = false;
let targetX = 0;
let targetY = 0;
let currentX = 0;
let currentY = 0;
let startTime = 0;

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}

function track(resource) {
  if (resource) disposables.push(resource);
  return resource;
}

function createPlanetTexture(baseHex, bandHex, accentHex, style = "gas") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.5, bandHex);
  grad.addColorStop(1, baseHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (style === "gas") {
    for (let y = 8; y < canvas.height; y += 12) {
      ctx.fillStyle = y % 24 === 0 ? accentHex : baseHex;
      ctx.globalAlpha = 0.28 + Math.random() * 0.22;
      ctx.fillRect(0, y, canvas.width, 4 + Math.random() * 6);
    }
    ctx.globalAlpha = 1;
  } else {
    for (let i = 0; i < 28; i += 1) {
      const cx = Math.random() * canvas.width;
      const cy = Math.random() * canvas.height;
      const r = 3 + Math.random() * 14;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? accentHex : bandHex;
      ctx.globalAlpha = 0.22 + Math.random() * 0.28;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return track(tex);
}

function createOrbitLoop(radiusX, radiusZ, tiltX, tiltZ, color, opacity) {
  const segments = 128;
  const pts = [];
  for (let i = 0; i < segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radiusX, 0, Math.sin(a) * radiusZ));
  }
  const geom = track(new THREE.BufferGeometry().setFromPoints(pts));
  const mat = track(
    new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false
    })
  );
  const loop = new THREE.LineLoop(geom, mat);
  loop.rotation.set(tiltX, 0, tiltZ);
  return loop;
}

function buildScene() {
  const isLight = app.isLight;

  systemGroup = new THREE.Group();
  systemGroup.rotation.x = 0.28;
  scene.add(systemGroup);

  // Lighting: the centered logo acts as the Sun illuminating every planet
  const sunLight = new THREE.PointLight(0xff9b42, isLight ? 16 : 42, 26, 1.3);
  sunLight.position.set(0, 0, 0.3);
  const ambientLight = new THREE.AmbientLight(isLight ? 0xffffff : 0x26324d, isLight ? 0.9 : 0.72);
  const rimLight = new THREE.DirectionalLight(0x8bb8ff, isLight ? 0.4 : 0.6);
  rimLight.position.set(-5, 4, -3);
  scene.add(sunLight, ambientLight, rimLight);

  // Solar corona shader behind the logo
  const coronaGeom = track(new THREE.PlaneGeometry(5.6, 5.6));
  const coronaMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: isLight ? 0.55 : 1.0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float d = length(p);
          float angle = atan(p.y, p.x);

          // Animated solar rays
          float rays = 0.5 + 0.5 * sin(angle * 10.0 + uTime * 0.8);
          float rays2 = 0.5 + 0.5 * sin(angle * 18.0 - uTime * 1.15);
          float flare = mix(rays, rays2, 0.45) * 0.18 * smoothstep(0.95, 0.15, d);

          float core = exp(-d * d * 8.0);
          float mid = exp(-d * 3.1) * 0.72;
          float outer = smoothstep(0.98, 0.12, d) * flare;

          vec3 cCore = vec3(1.0, 0.92, 0.68);
          vec3 cMid = vec3(1.0, 0.42, 0.08);
          vec3 cOuter = vec3(0.92, 0.22, 0.02);

          vec3 col = cOuter * (mid + outer) + cMid * mid * 0.9 + cCore * core;
          float alpha = clamp((core * 0.95 + mid * 0.55 + outer) * uIntensity, 0.0, 1.0);
          alpha *= smoothstep(1.0, 0.68, d);
          gl_FragColor = vec4(col, alpha);
        }
      `
    })
  );
  sunCoronaMesh = new THREE.Mesh(coronaGeom, coronaMat);
  sunCoronaMesh.position.z = -0.35;
  systemGroup.add(sunCoronaMesh);

  // Thin shimmering flare ring around the Sun emblem
  const flareRingGeom = track(new THREE.TorusGeometry(1.12, 0.014, 16, 100));
  const flareRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffb35c,
      transparent: true,
      opacity: isLight ? 0.55 : 0.7
    })
  );
  sunFlareRing = new THREE.Mesh(flareRingGeom, flareRingMat);
  sunFlareRing.rotation.x = 1.25;
  systemGroup.add(sunFlareRing);

  // Five distinct planets orbiting the centered Sun
  const planetDefs = [
    {
      name: "Mercury",
      radius: 0.13,
      rx: 1.72,
      rz: 1.32,
      speed: 0.62,
      angle: 0.6,
      tiltX: 0.14,
      tiltZ: 0.08,
      colors: ["#8d7b6d", "#c2ad9a", "#5f5248"],
      style: "rock",
      spin: 0.022
    },
    {
      name: "Ember",
      radius: 0.2,
      rx: 2.32,
      rz: 1.78,
      speed: 0.42,
      angle: 2.4,
      tiltX: -0.1,
      tiltZ: -0.06,
      colors: ["#b83a00", "#ff7722", "#ffd166"],
      style: "rock",
      emissive: 0xff4900,
      emissiveIntensity: 0.28,
      spin: 0.016
    },
    {
      name: "Terra",
      radius: 0.24,
      rx: 3.02,
      rz: 2.34,
      speed: 0.29,
      angle: 4.1,
      tiltX: 0.08,
      tiltZ: 0.11,
      colors: ["#133b7a", "#2674c4", "#55d6ff"],
      style: "rock",
      atmosphere: 0x55b8ff,
      hasMoon: true,
      spin: 0.018
    },
    {
      name: "Saturn",
      radius: 0.31,
      rx: 3.85,
      rz: 2.95,
      speed: 0.19,
      angle: 1.3,
      tiltX: -0.06,
      tiltZ: -0.12,
      colors: ["#b88b52", "#e8c88d", "#8d6738"],
      style: "gas",
      hasRing: true,
      spin: 0.014
    },
    {
      name: "Neptune",
      radius: 0.22,
      rx: 4.62,
      rz: 3.45,
      speed: 0.13,
      angle: 5.2,
      tiltX: 0.12,
      tiltZ: -0.08,
      colors: ["#1f2a6d", "#3c5cd9", "#94a9ff"],
      style: "gas",
      atmosphere: 0x7aa2ff,
      spin: 0.015
    }
  ];

  orbitLines = [];
  planets = planetDefs.map((def) => {
    const orbitColor = isLight ? 0x64748b : 0xff9b58;
    const orbitLine = createOrbitLoop(def.rx, def.rz, def.tiltX, def.tiltZ, orbitColor, isLight ? 0.25 : 0.18);
    systemGroup.add(orbitLine);
    orbitLines.push(orbitLine);

    const orbitPivot = new THREE.Group();
    orbitPivot.rotation.set(def.tiltX, 0, def.tiltZ);
    systemGroup.add(orbitPivot);

    const planetHolder = new THREE.Group();
    orbitPivot.add(planetHolder);

    const tex = createPlanetTexture(def.colors[0], def.colors[1], def.colors[2], def.style);
    const geom = track(new THREE.SphereGeometry(def.radius, 32, 24));
    const mat = track(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: def.style === "gas" ? 0.65 : 0.78,
        metalness: 0.08,
        emissive: def.emissive || 0x000000,
        emissiveIntensity: def.emissiveIntensity || 0
      })
    );
    const mesh = new THREE.Mesh(geom, mat);
    planetHolder.add(mesh);

    // Optional soft atmospheric halo
    if (def.atmosphere) {
      const atmoGeom = track(new THREE.SphereGeometry(def.radius * 1.18, 24, 18));
      const atmoMat = track(
        new THREE.MeshBasicMaterial({
          color: def.atmosphere,
          transparent: true,
          opacity: 0.18,
          side: THREE.BackSide,
          depthWrite: false
        })
      );
      planetHolder.add(new THREE.Mesh(atmoGeom, atmoMat));
    }

    // Saturn-like tilted ring
    if (def.hasRing) {
      const ringGeom = track(new THREE.RingGeometry(def.radius * 1.38, def.radius * 2.15, 64));
      const ringMat = track(
        new THREE.MeshBasicMaterial({
          color: 0xe6c894,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: isLight ? 0.52 : 0.62,
          depthWrite: false
        })
      );
      const ringMesh = new THREE.Mesh(ringGeom, ringMat);
      ringMesh.rotation.x = Math.PI * 0.44;
      ringMesh.rotation.y = 0.25;
      planetHolder.add(ringMesh);
    }

    // Orbiting Moon for Terra
    let moonPivot = null;
    if (def.hasMoon) {
      moonPivot = new THREE.Group();
      const moonGeom = track(new THREE.SphereGeometry(0.062, 16, 12));
      const moonMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xd9dfe8,
          roughness: 0.9,
          metalness: 0.05
        })
      );
      const moon = new THREE.Mesh(moonGeom, moonMat);
      moon.position.x = def.radius + 0.18;
      moonPivot.add(moon);
      planetHolder.add(moonPivot);
    }

    return { def, mesh, planetHolder, moonPivot };
  });

  // Asteroid / golden ember belt between Terra and Saturn
  const beltCount = window.innerWidth < 700 ? 110 : 210;
  const beltPos = new Float32Array(beltCount * 3);
  for (let i = 0; i < beltCount; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const r = 3.36 + (Math.random() - 0.5) * 0.34;
    beltPos[i * 3] = Math.cos(a) * r;
    beltPos[i * 3 + 1] = (Math.random() - 0.5) * 0.14;
    beltPos[i * 3 + 2] = Math.sin(a) * (r * 0.77);
  }
  const beltGeom = track(new THREE.BufferGeometry());
  beltGeom.setAttribute("position", new THREE.BufferAttribute(beltPos, 3));
  const beltMat = track(
    new THREE.PointsMaterial({
      color: isLight ? 0x64748b : 0xffc98b,
      size: 0.036,
      transparent: true,
      opacity: isLight ? 0.5 : 0.62,
      depthWrite: false
    })
  );
  beltPoints = new THREE.Points(beltGeom, beltMat);
  systemGroup.add(beltPoints);

  // Twinkling multi-colored starfield
  const starCount = window.innerWidth < 700 ? 280 : 560;
  const starPos = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starPhases = new Float32Array(starCount);

  const starPalette = isLight
    ? [new THREE.Color(0x64748b), new THREE.Color(0xe65c00), new THREE.Color(0x334155)]
    : [new THREE.Color(0xffffff), new THREE.Color(0xffe0b2), new THREE.Color(0xaecbff)];

  for (let i = 0; i < starCount; i += 1) {
    starPos[i * 3] = (Math.random() - 0.5) * 20;
    starPos[i * 3 + 1] = (Math.random() - 0.5) * 11;
    starPos[i * 3 + 2] = -2 - Math.random() * 10;

    const c = starPalette[i % starPalette.length];
    starColors[i * 3] = c.r;
    starColors[i * 3 + 1] = c.g;
    starColors[i * 3 + 2] = c.b;

    starSizes[i] = 1.2 + Math.random() * 2.8;
    starPhases[i] = Math.random() * Math.PI * 2;
  }

  const starGeom = track(new THREE.BufferGeometry());
  starGeom.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeom.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
  starGeom.setAttribute("aSize", new THREE.BufferAttribute(starSizes, 1));
  starGeom.setAttribute("aPhase", new THREE.BufferAttribute(starPhases, 1));

  starMaterial = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uOpacity: { value: isLight ? 0.55 : 0.92 }
      },
      vertexShader: `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute float aSize;
        attribute float aPhase;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vColor = color;
          vTwinkle = 0.45 + 0.55 * sin(uTime * 1.9 + aPhase);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (1.0 + 0.25 * vTwinkle);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          float alpha = smoothstep(0.5, 0.05, d) * vTwinkle * uOpacity;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(vColor, alpha);
        }
      `
    })
  );
  starPoints = new THREE.Points(starGeom, starMaterial);
  scene.add(starPoints);

  // Subtle shooting star streak
  const shootGeom = track(new THREE.BufferGeometry());
  shootGeom.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array([0, 0, 0, -1.1, 0.35, 0]), 3)
  );
  const shootMat = track(
    new THREE.LineBasicMaterial({
      color: isLight ? 0xff5a00 : 0xffe6b8,
      transparent: true,
      opacity: 0,
      depthWrite: false
    })
  );
  shootingStar = new THREE.Line(shootGeom, shootMat);
  shootingStar.visible = false;
  scene.add(shootingStar);
}

function updateThemeColors(isLight) {
  if (!THREE || !systemGroup) return;

  if (sunCoronaMesh) {
    sunCoronaMesh.material.uniforms.uIntensity.value = isLight ? 0.55 : 1.0;
    sunCoronaMesh.material.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    sunCoronaMesh.material.needsUpdate = true;
  }

  orbitLines.forEach((line) => {
    line.material.color.setHex(isLight ? 0x64748b : 0xff9b58);
    line.material.opacity = isLight ? 0.25 : 0.18;
  });

  if (beltPoints) {
    beltPoints.material.color.setHex(isLight ? 0x64748b : 0xffc98b);
    beltPoints.material.opacity = isLight ? 0.5 : 0.62;
  }

  if (starMaterial) {
    starMaterial.uniforms.uOpacity.value = isLight ? 0.55 : 0.92;
    starMaterial.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    starMaterial.needsUpdate = true;
  }
}

function handleResize() {
  if (!renderer || !camera || !sectionRef.value) return;
  const rect = sectionRef.value.getBoundingClientRect();
  const width = Math.max(320, rect.width);
  const height = Math.max(380, rect.height);
  camera.aspect = width / height;
  camera.position.z = width < 640 ? 9.6 : width < 992 ? 8.1 : 7.1;
  camera.updateProjectionMatrix();

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height, false);
  if (starMaterial) starMaterial.uniforms.uPixelRatio.value = dpr;
}

function onPointerMove(event) {
  if (!sectionRef.value) return;
  const rect = sectionRef.value.getBoundingClientRect();
  const nx = (event.clientX - rect.left) / rect.width - 0.5;
  const ny = (event.clientY - rect.top) / rect.height - 0.5;
  targetX = Math.max(-1, Math.min(1, nx * 2));
  targetY = Math.max(-1, Math.min(1, ny * 2));
}

function onPointerLeave() {
  targetX = 0;
  targetY = 0;
}

function render(now) {
  if (!isRunning || isDestroyed) return;
  if (!startTime) startTime = now;
  const t = (now - startTime) * 0.001;

  currentX += (targetX - currentX) * 0.055;
  currentY += (targetY - currentY) * 0.055;

  if (systemGroup) {
    systemGroup.rotation.y = currentX * 0.24;
    systemGroup.rotation.x = 0.28 + currentY * 0.16;
  }

  if (logoLayerRef.value) {
    const tiltY = (currentX * 14).toFixed(2);
    const tiltX = (-currentY * 12).toFixed(2);
    const floatY = (Math.sin(t * 1.15) * 6).toFixed(2);
    logoLayerRef.value.style.transform = `translate3d(0, ${floatY}px, 40px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
  }

  if (sunCoronaMesh) {
    sunCoronaMesh.material.uniforms.uTime.value = t;
    sunCoronaMesh.rotation.z = t * 0.04;
  }

  if (sunFlareRing) {
    sunFlareRing.rotation.z = t * 0.22;
    sunFlareRing.rotation.y = Math.sin(t * 0.3) * 0.18;
  }

  // Orbit planets smoothly around the centered Sun logo
  planets.forEach(({ def, mesh, planetHolder, moonPivot }) => {
    const a = def.angle + t * def.speed;
    planetHolder.position.set(Math.cos(a) * def.rx, 0, Math.sin(a) * def.rz);
    mesh.rotation.y += def.spin;
    if (moonPivot) {
      moonPivot.rotation.y = t * 1.6;
    }
  });

  if (beltPoints) {
    beltPoints.rotation.y = t * 0.045;
  }

  if (starMaterial) {
    starMaterial.uniforms.uTime.value = t;
  }
  if (starPoints) {
    starPoints.rotation.y = t * 0.008;
  }

  // Occasional shooting star across the sky
  if (shootingStar) {
    if (!shootingState.active) {
      shootingState.timer -= 0.016;
      if (shootingState.timer <= 0) {
        shootingState.active = true;
        shootingState.progress = 0;
        shootingState.start = new THREE.Vector3(-4 - Math.random() * 2, 2.2 + Math.random() * 1.4, -3.5);
        shootingState.dir = new THREE.Vector3(7.5, -2.5, 0);
        shootingStar.visible = true;
      }
    } else {
      shootingState.progress += 0.024;
      const p = shootingState.progress;
      shootingStar.position.copy(shootingState.start).addScaledVector(shootingState.dir, p);
      shootingStar.material.opacity = Math.sin(Math.min(1, p) * Math.PI) * 0.85;
      if (p >= 1) {
        shootingState.active = false;
        shootingState.timer = 4.5 + Math.random() * 5;
        shootingStar.visible = false;
      }
    }
  }

  renderer.render(scene, camera);
  rafId = requestAnimationFrame(render);
}

function startLoop() {
  if (isRunning || !isVisible || isDestroyed || !renderer) return;
  isRunning = true;
  rafId = requestAnimationFrame(render);
}

function stopLoop() {
  isRunning = false;
  cancelAnimationFrame(rafId);
}

onMounted(async () => {
  await nextTick();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || !hasWebGL() || !canvasRef.value || !sectionRef.value) return;

  try {
    THREE = await import("three");
    if (isDestroyed) return;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);
    camera.position.z = 7.1;

    renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.value,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance"
    });
    renderer.setClearColor(0x000000, 0);

    buildScene();
    handleResize();
    webglReady.value = true;

    window.addEventListener("resize", handleResize, { passive: true });
    sectionRef.value.addEventListener("pointermove", onPointerMove, { passive: true });
    sectionRef.value.addEventListener("pointerleave", onPointerLeave, { passive: true });
    themeStop = watch(() => app.isLight, updateThemeColors);

    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        ([entry]) => {
          isVisible = Boolean(entry?.isIntersecting);
          if (isVisible) startLoop();
          else stopLoop();
        },
        { threshold: 0.05 }
      );
      observer.observe(sectionRef.value);
    } else {
      isVisible = true;
      startLoop();
    }
  } catch (err) {
    console.warn("[LogoShowcase3D] WebGL disabled; showing static logo.", err);
    webglReady.value = false;
  }
});

onUnmounted(() => {
  isDestroyed = true;
  stopLoop();
  themeStop?.();
  observer?.disconnect();
  window.removeEventListener("resize", handleResize);
  sectionRef.value?.removeEventListener("pointermove", onPointerMove);
  sectionRef.value?.removeEventListener("pointerleave", onPointerLeave);
  disposables.forEach((item) => item?.dispose?.());
  disposables = [];
  renderer?.dispose();
});
</script>

<template>
  <section
    ref="sectionRef"
    class="logo-showcase-3d"
    aria-label="Monther Owda 3D solar system brand centerpiece"
  >
    <canvas
      ref="canvasRef"
      class="logo-showcase-3d__canvas"
      :class="{ 'is-ready': webglReady }"
      aria-hidden="true"
    ></canvas>

    <div class="logo-showcase-3d__center">
      <div class="logo-showcase-3d__fallback-rings" :class="{ 'is-hidden': webglReady }" aria-hidden="true">
        <span></span>
        <span></span>
      </div>
      <div ref="logoLayerRef" class="logo-showcase-3d__mark">
        <div class="logo-showcase-3d__logo" v-html="logoSvg"></div>
      </div>
      <p class="logo-showcase-3d__caption">
        <span>MONTHER OWDA</span>
        <small>Crafted Code • Interactive 3D Web</small>
      </p>
    </div>
  </section>
</template>
