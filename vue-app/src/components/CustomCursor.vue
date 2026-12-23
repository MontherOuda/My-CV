<script setup>
import { onMounted, onUnmounted, ref } from "vue";

const cursor = ref(null);
const ambient = ref(null);
const sparks = ref(null);
const touchRipple = ref(null);

const MAX_SPARKS = 130;
const FIRE_COLORS = [
  { core: "#fff3c4", glow: "#ff7a18" },
  { core: "#ffd166", glow: "#ff4900" },
  { core: "#ff9b58", glow: "#ff3300" },
  { core: "#ff6a22", glow: "#d92600" }
];

let frame = 0;
let lastTime = 0;
let lastX = 0;
let lastY = 0;
let targetX = 0;
let targetY = 0;
let ringX = 0;
let ringY = 0;
let moveEnergy = 0;
let active = false;
let enabled = false;
let isTouchMode = false;
let sparkCooldown = 0;
let lastPointerTime = 0;
let listeners = [];
let hasPositioned = false;

function setPosition(element, x, y, extra = "") {
  if (!element) return;
  element.style.transform = `translate3d(${x}px, ${y}px, 0)${extra}`;
}

function setCursorVisibility(visible) {
  cursor.value?.classList.toggle("is-visible", visible);
  ambient.value?.classList.toggle("is-visible", visible);
  document.documentElement.classList.toggle("has-custom-cursor", visible);
}

function spawnSpark(x, y, vx, vy, speed, force = false) {
  const container = sparks.value;
  if (!container) return;
  if (!force && (speed < 0.25 || sparkCooldown > 0)) return;
  if (container.childElementCount >= MAX_SPARKS) {
    container.firstElementChild?.remove();
  }

  const palette = FIRE_COLORS[Math.floor(Math.random() * FIRE_COLORS.length)];
  const spark = document.createElement("i");
  spark.style.left = `${x}px`;
  spark.style.top = `${y}px`;

  // Trail slightly opposite to cursor motion + upward fire ember drift
  const spread = force ? Math.PI * 2 : 1.7;
  const baseAngle = force ? Math.random() * Math.PI * 2 : Math.atan2(-vy, -vx) + (Math.random() - 0.5) * spread;
  const power = force
    ? 22 + Math.random() * 48
    : 12 + Math.random() * Math.min(46, speed * 14);
  const dx = Math.cos(baseAngle) * power;
  const dy = Math.sin(baseAngle) * power - (10 + Math.random() * 20);
  const duration = Math.round(380 + Math.random() * 300);
  const size = force ? 2 + Math.random() * 3.2 : 1.6 + Math.random() * Math.min(3.2, 1.4 + speed * 0.55);

  spark.style.setProperty("--spark-x", `${dx.toFixed(1)}px`);
  spark.style.setProperty("--spark-y", `${dy.toFixed(1)}px`);
  spark.style.setProperty("--spark-size", `${size.toFixed(2)}px`);
  spark.style.setProperty("--spark-color", palette.core);
  spark.style.setProperty("--spark-glow", palette.glow);
  spark.style.setProperty("--spark-duration", `${duration}ms`);

  container.appendChild(spark);
  window.setTimeout(() => spark.remove(), duration + 40);
}

function emitTouchEffect(x, y) {
  if (touchRipple.value) {
    touchRipple.value.style.left = `${x}px`;
    touchRipple.value.style.top = `${y}px`;
    touchRipple.value.classList.remove("is-visible");
    // Restart ripple animation cleanly
    void touchRipple.value.offsetWidth;
    touchRipple.value.classList.add("is-visible");
  }
  const count = 12;
  for (let i = 0; i < count; i += 1) {
    spawnSpark(x, y, 0, 0, 2.2, true);
  }
}

function onPointerDown(event) {
  if (event.pointerType === "touch") {
    isTouchMode = true;
    setCursorVisibility(false);
    emitTouchEffect(event.clientX, event.clientY);
    return;
  }

  isTouchMode = false;
  if (!enabled) return;

  targetX = event.clientX;
  targetY = event.clientY;
  if (!hasPositioned) {
    ringX = targetX;
    ringY = targetY;
    hasPositioned = true;
  }
  setCursorVisibility(true);

  // Rich radial fire spark burst on click
  const burstCount = 20;
  for (let index = 0; index < burstCount; index += 1) {
    spawnSpark(event.clientX, event.clientY, 0, 0, 3.6 + Math.random() * 2, true);
  }
  cursor.value?.classList.add("is-pressing");
  window.setTimeout(() => cursor.value?.classList.remove("is-pressing"), 200);
}

function animate(time) {
  if (!enabled) return;
  const delta = Math.min(32, time - lastTime || 16);
  lastTime = time;

  ringX += (targetX - ringX) * 0.18;
  ringY += (targetY - ringY) * 0.18;
  moveEnergy = Math.max(0, moveEnergy - delta * 0.0022);

  if (!isTouchMode && hasPositioned) {
    setPosition(cursor.value, ringX, ringY);
    const glowScale = (1 + moveEnergy * 0.32).toFixed(3);
    setPosition(ambient.value, targetX, targetY, ` scale(${glowScale})`);
    ambient.value?.style.setProperty("--glow-intensity", (0.65 + moveEnergy * 0.35).toFixed(2));
  }

  sparkCooldown = Math.max(0, sparkCooldown - delta);
  frame = requestAnimationFrame(animate);
}

function onPointerMove(event) {
  if (event.pointerType === "touch") {
    isTouchMode = true;
    setCursorVisibility(false);
    return;
  }

  isTouchMode = false;
  targetX = event.clientX;
  targetY = event.clientY;

  if (!hasPositioned) {
    lastX = targetX;
    lastY = targetY;
    ringX = targetX;
    ringY = targetY;
    lastPointerTime = event.timeStamp;
    hasPositioned = true;
    setCursorVisibility(true);
    return;
  }

  const dx = targetX - lastX;
  const dy = targetY - lastY;
  const elapsed = Math.max(1, event.timeStamp - (lastPointerTime || event.timeStamp));
  const speed = Math.sqrt(dx * dx + dy * dy) / elapsed;
  lastX = targetX;
  lastY = targetY;
  lastPointerTime = event.timeStamp;

  moveEnergy = Math.min(1, Math.max(moveEnergy, speed * 0.45));
  cursor.value?.style.setProperty("--cursor-speed", Math.min(2, speed).toFixed(2));
  setCursorVisibility(true);

  // More sparks the faster the cursor moves
  if (speed >= 0.16 && sparkCooldown <= 0) {
    const count = Math.min(8, Math.max(2, Math.round(1.5 + speed * 2)));
    for (let i = 0; i < count; i += 1) {
      const t = count > 1 ? i / count : 0;
      const sx = targetX - dx * t;
      const sy = targetY - dy * t;
      spawnSpark(sx, sy, dx, dy, speed, true);
    }
    sparkCooldown = Math.max(10, 52 - speed * 18);
  }
}

function onPointerLeaveWindow() {
  setCursorVisibility(false);
}

function onPointerOver(event) {
  if (isTouchMode) return;
  if (event.target.closest?.("a, button, .box, .srv, [data-cursor='interactive']")) active = true;
  cursor.value?.classList.toggle("is-active", active);
}

function onPointerOut(event) {
  if (isTouchMode) return;
  if (event.target.closest?.("a, button, .box, .srv, [data-cursor='interactive']")) active = false;
  cursor.value?.classList.toggle("is-active", active);
}

function onTouchStart(event) {
  const point = event.touches?.[0];
  if (!point) return;
  isTouchMode = true;
  setCursorVisibility(false);
  emitTouchEffect(point.clientX, point.clientY);
}

onMounted(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) return;

  const supportsFine =
    window.matchMedia("(any-pointer: fine)").matches || navigator.maxTouchPoints === 0;

  if (supportsFine) {
    enabled = true;
    listeners = [
      [document, "pointermove", onPointerMove, { passive: true }],
      [document, "pointerover", onPointerOver, { passive: true }],
      [document, "pointerout", onPointerOut, { passive: true }],
      [document, "pointerdown", onPointerDown, { passive: true }],
      [document, "mouseleave", onPointerLeaveWindow, { passive: true }],
      [window, "blur", onPointerLeaveWindow, { passive: true }]
    ];
    frame = requestAnimationFrame(animate);
  } else {
    isTouchMode = true;
    listeners = [[document, "touchstart", onTouchStart, { passive: true }]];
  }

  listeners.forEach(([target, event, handler, options]) =>
    target.addEventListener(event, handler, options)
  );
});

onUnmounted(() => {
  cancelAnimationFrame(frame);
  listeners.forEach(([target, event, handler, options]) =>
    target.removeEventListener(event, handler, options)
  );
  setCursorVisibility(false);
});
</script>

<template>
  <div ref="ambient" class="cursor-ambient" aria-hidden="true"></div>
  <div ref="sparks" class="cursor-sparks" aria-hidden="true"></div>
  <div ref="touchRipple" class="cursor-touch-ripple" aria-hidden="true"></div>
  <div ref="cursor" class="custom-cursor" aria-hidden="true">
    <span class="custom-cursor__dot"></span>
    <span class="custom-cursor__ring"></span>
  </div>
</template>
