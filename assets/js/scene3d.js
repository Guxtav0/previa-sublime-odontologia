/* ==========================================================================
   Sublime Odontologia — 3 Objetos 3D Interativos em Three.js
   1. Hero: Dente Molar Esculpido em Porcelana (girável, troca de material, scroll)
   2. Tratamentos: Arco Dental + Alinhador Translúcido 3D (reage às abas clínicas)
   3. Consultório: Espelho Clínico Odontológico em Aço & Ouro (parallax no scroll)
   ========================================================================== */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function createStudioRenderer(canvas, container) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const resize = () => {
    const w = container.clientWidth || 400;
    const h = container.clientHeight || 400;
    renderer.setSize(w, h, false);
    return { w, h };
  };
  const { w, h } = resize();
  return { renderer, resize, w, h };
}

function addStudioLights(scene) {
  scene.add(new THREE.AmbientLight(0xfff5e4, 0.85));

  const key = new THREE.DirectionalLight(0xfff4df, 2.3);
  key.position.set(4, 5, 5);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xd8b874, 2.2);
  rim.position.set(-5, 3, -3);
  scene.add(rim);

  const fill = new THREE.PointLight(0xf3e4c6, 1.4, 18);
  fill.position.set(0, -3.5, 4);
  scene.add(fill);
}

/* Helper: Sculpt an organic anatomical molar tooth geometry */
function buildSculptedTooth(material) {
  const group = new THREE.Group();

  // Crown: high-res sphere sculpted into a 4-cusp anatomical molar crown
  const crownGeo = new THREE.SphereGeometry(1.05, 64, 48);
  const pos = crownGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Flatten slightly into molar proportions
    x *= 1.08;
    z *= 0.96;

    // Upper occlusal surface: 4 natural cusps + central fossa depression
    if (y > 0.15) {
      const cusp = Math.sin(x * 2.7) * Math.sin(z * 2.7);
      const r = Math.hypot(x, z);
      const fossa = Math.exp(-r * r * 3.4) * 0.24;
      y = y * 0.78 + Math.abs(cusp) * 0.2 - fossa + 0.14;
    } else {
      // Cervical taper toward the gumline
      const taper = 1 - Math.min(0.28, Math.abs(y) * 0.28);
      x *= taper;
      z *= taper;
      y *= 0.85;
    }
    pos.setXYZ(i, x, y + 0.42, z);
  }
  crownGeo.computeVertexNormals();
  const crown = new THREE.Mesh(crownGeo, material);
  group.add(crown);

  // Two sculpted curved roots
  const rootCurves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 0.05, 0.04),
      new THREE.Vector3(-0.44, -0.58, 0.06),
      new THREE.Vector3(-0.32, -1.22, -0.02)
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.34, 0.05, -0.04),
      new THREE.Vector3(0.45, -0.56, -0.05),
      new THREE.Vector3(0.36, -1.18, 0.04)
    ])
  ];

  rootCurves.forEach(curve => {
    const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.34, 24, false);
    const rPos = tubeGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const vx = rPos.getX(i);
      const vy = rPos.getY(i);
      const vz = rPos.getZ(i);
      const t = Math.min(1, Math.max(0, (0.08 - vy) / 1.32));
      const center = curve.getPoint(t);
      const scale = 1 - t * 0.74;
      rPos.setXYZ(
        i,
        center.x + (vx - center.x) * scale,
        vy,
        center.z + (vz - center.z) * scale
      );
    }
    tubeGeo.computeVertexNormals();
    const rootMesh = new THREE.Mesh(tubeGeo, material);
    group.add(rootMesh);
  });

  return group;
}

/* ==========================================================================
   OBJECT #1 — HERO: SCULPTED MOLAR + GOLD ORBITAL RINGS + MATERIAL SWITCHER
   ========================================================================== */
function initHeroTooth() {
  const container = document.getElementById('stage-tooth');
  const canvas = document.getElementById('canvas-tooth');
  if (!container || !canvas) return;

  const { renderer, resize, w, h } = createStudioRenderer(canvas, container);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
  camera.position.set(0, 0.1, 6.2);
  addStudioLights(scene);

  const materials = {
    porcelain: new THREE.MeshPhysicalMaterial({
      color: 0xfbf7ee,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.35,
      reflectivity: 0.9
    }),
    crystal: new THREE.MeshPhysicalMaterial({
      color: 0xe9dec8,
      roughness: 0.06,
      metalness: 0.05,
      transmission: 0.72,
      thickness: 1.4,
      ior: 1.48,
      clearcoat: 1.0,
      iridescence: 0.65,
      transparent: true,
      opacity: 0.92
    }),
    gold: new THREE.MeshPhysicalMaterial({
      color: 0xd8b874,
      roughness: 0.2,
      metalness: 0.92,
      clearcoat: 0.85,
      clearcoatRoughness: 0.15
    })
  };

  const rig = new THREE.Group();
  const tooth = buildSculptedTooth(materials.porcelain);
  tooth.scale.setScalar(1.06);
  rig.add(tooth);

  // Delicate champagne gold orbital precision rings
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xd4b878,
    metalness: 0.88,
    roughness: 0.25,
    transparent: true,
    opacity: 0.72
  });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.014, 16, 100), ringMat);
  ring1.rotation.set(1.18, 0.3, 0.2);
  rig.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.008, 12, 100), ringMat);
  ring2.rotation.set(-0.92, 0.5, 0.4);
  rig.add(ring2);

  scene.add(rig);

  // Material switcher buttons
  document.querySelectorAll('[data-tooth-mat]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.toothMat;
      if (!materials[key]) return;
      tooth.traverse(child => { if (child.isMesh) child.material = materials[key]; });
      document.querySelectorAll('[data-tooth-mat]').forEach(b => b.classList.toggle('is-active', b === btn));
    });
  });

  // Drag-to-spin & hover tilt
  let dragging = false, lastX = 0, lastY = 0;
  let rotY = 0.4, rotX = 0.12, targetRotY = 0.4, targetRotX = 0.12;

  container.addEventListener('pointerdown', e => {
    if (e.target.closest('.material-bar')) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener('pointermove', e => {
    if (dragging) {
      targetRotY += (e.clientX - lastX) * 0.012;
      targetRotX = Math.max(-0.7, Math.min(0.7, targetRotX + (e.clientY - lastY) * 0.009));
      lastX = e.clientX;
      lastY = e.clientY;
    } else if (window.matchMedia('(hover: hover)').matches) {
      const rect = container.getBoundingClientRect();
      if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        targetRotX = ny * 0.22;
        targetRotY += nx * 0.008;
      }
    }
  });
  window.addEventListener('pointerup', () => { dragging = false; });

  let visible = true;
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }, { threshold: 0.02 }).observe(container);
  window.addEventListener('resize', () => {
    const s = resize();
    camera.aspect = s.w / s.h;
    camera.updateProjectionMatrix();
  });

  const clock = new THREE.Clock();
  const animate = () => {
    requestAnimationFrame(animate);
    if (!visible) return;
    const t = clock.getElapsedTime();
    if (!dragging && !reducedMotion) targetRotY += 0.0045;
    const scrollBoost = Math.min(1.2, window.scrollY / 900);
    rotY += (targetRotY + scrollBoost * 0.9 - rotY) * 0.08;
    rotX += (targetRotX - rotX) * 0.08;

    tooth.rotation.y = rotY;
    tooth.rotation.x = rotX;
    tooth.position.y = reducedMotion ? 0 : Math.sin(t * 1.4) * 0.1;
    ring1.rotation.z = t * 0.22;
    ring2.rotation.z = -t * 0.16;

    renderer.render(scene, camera);
  };
  animate();
}

/* ==========================================================================
   OBJECT #2 — TREATMENTS: DENTAL ARCH + TRANSLUCENT ALIGNER SHELL (REACTIVE)
   ========================================================================== */
function initDentalArch() {
  const container = document.getElementById('stage-arch');
  const canvas = document.getElementById('canvas-arch');
  if (!container || !canvas) return;

  const { renderer, resize, w, h } = createStudioRenderer(canvas, container);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 100);
  camera.position.set(0, 1.5, 6.2);
  camera.lookAt(0, 0, 0);
  addStudioLights(scene);

  const archGroup = new THREE.Group();
  const teethMat = new THREE.MeshPhysicalMaterial({
    color: 0xfaf5eb,
    roughness: 0.16,
    metalness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1
  });

  // Parabolic dental arch of 10 sculpted smooth porcelain teeth
  const count = 10;
  for (let i = 0; i < count; i++) {
    const u = (i / (count - 1)) * 2 - 1; // -1 to 1
    const angle = u * 1.15;
    const x = Math.sin(angle) * 1.85;
    const z = Math.cos(angle) * 1.45 - 0.55;
    const isFront = Math.abs(u) < 0.35;

    const geo = new THREE.SphereGeometry(0.26, 28, 22);
    geo.scale(isFront ? 0.78 : 0.92, isFront ? 1.38 : 1.16, isFront ? 0.46 : 0.72);
    const mesh = new THREE.Mesh(geo, teethMat);
    mesh.position.set(x, 0, z);
    mesh.rotation.y = angle;
    archGroup.add(mesh);
  }

  // Translucent aligner shell hovering over the dental arch
  const archPts = [];
  for (let i = 0; i <= 24; i++) {
    const u = (i / 24) * 2 - 1;
    const a = u * 1.18;
    archPts.push(new THREE.Vector3(Math.sin(a) * 1.86, 0, Math.cos(a) * 1.46 - 0.55));
  }
  const archCurve = new THREE.CatmullRomCurve3(archPts);
  const alignerMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8d9b8,
    roughness: 0.08,
    metalness: 0.08,
    transmission: 0.78,
    transparent: true,
    opacity: 0.55,
    clearcoat: 1.0
  });
  const aligner = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 48, 0.34, 18, false), alignerMat);
  aligner.position.y = 0.52;
  archGroup.add(aligner);

  // Diagnostic scan ring (activates in 'diagnostico' mode)
  const scanRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.02, 12, 96),
    new THREE.MeshBasicMaterial({ color: 0xd4b878, transparent: true, opacity: 0.15 })
  );
  scanRing.rotation.x = Math.PI / 2;
  archGroup.add(scanRing);

  scene.add(archGroup);

  const presets = {
    reabilitacao: { camZ: 6.2, camY: 1.5, alignerY: 0.52, rotSpeed: 0.35, scan: false },
    diagnostico:  { camZ: 5.8, camY: 2.3, alignerY: 0.95, rotSpeed: 0.55, scan: true },
    estetica:     { camZ: 4.4, camY: 0.55, alignerY: 0.26, rotSpeed: 0.18, scan: false },
    manutencao:   { camZ: 6.0, camY: 1.1, alignerY: 0.14, rotSpeed: 0.25, scan: false }
  };
  let active = presets.reabilitacao;
  window.addEventListener('sublime:arch-mode', e => {
    const m = e.detail?.mode;
    if (presets[m]) active = presets[m];
  });

  let visible = true;
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }, { threshold: 0.02 }).observe(container);
  window.addEventListener('resize', () => {
    const s = resize();
    camera.aspect = s.w / s.h;
    camera.updateProjectionMatrix();
  });

  const clock = new THREE.Clock();
  const animate = () => {
    requestAnimationFrame(animate);
    if (!visible) return;
    const t = clock.getElapsedTime();

    camera.position.z += (active.camZ - camera.position.z) * 0.06;
    camera.position.y += (active.camY - camera.position.y) * 0.06;
    camera.lookAt(0, 0.08, 0);

    const floatY = reducedMotion ? 0 : Math.sin(t * 1.8) * 0.07;
    aligner.position.y += (active.alignerY + floatY - aligner.position.y) * 0.08;
    archGroup.rotation.y = reducedMotion ? 0.3 : Math.sin(t * active.rotSpeed) * 0.65;

    scanRing.material.opacity += ((active.scan ? 0.85 : 0.14) - scanRing.material.opacity) * 0.08;
    scanRing.position.y = active.scan ? Math.sin(t * 2.6) * 0.75 : -0.45;

    renderer.render(scene, camera);
  };
  animate();
}

/* ==========================================================================
   OBJECT #3 — CRAFT: BRUSHED-STEEL & GOLD DENTAL MIRROR INSTRUMENT
   ========================================================================== */
function initDentalMirror() {
  const container = document.getElementById('stage-mirror');
  const canvas = document.getElementById('canvas-mirror');
  if (!container || !canvas) return;

  const { renderer, resize, w, h } = createStudioRenderer(canvas, container);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, w / h, 0.1, 100);
  camera.position.set(0, 0.2, 5.4);
  addStudioLights(scene);

  const instrument = new THREE.Group();

  const steelMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9dce2,
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.6
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8b874,
    metalness: 0.94,
    roughness: 0.18,
    clearcoat: 0.9
  });
  const mirrorGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4eee0,
    emissive: 0x3b3120,
    emissiveIntensity: 0.45,
    metalness: 0.55,
    roughness: 0.08,
    clearcoat: 1.0,
    iridescence: 0.4
  });

  // Ergonomic handle
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.9, 28), steelMat);
  handle.rotation.z = Math.PI / 2;
  handle.position.x = -0.8;
  instrument.add(handle);

  // Decorative gold grip bands + seamless ferrule collar at handle tip (x = 0.65)
  [-1.65, -1.4, 0.35, 0.65].forEach((x, idx) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(idx === 3 ? 0.112 : 0.124, 0.024, 14, 32), goldMat);
    band.rotation.y = Math.PI / 2;
    band.position.x = x;
    instrument.add(band);
  });

  // Seamless tapered angled neck directly connected from ferrule to mirror head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.085, 1.28, 20), steelMat);
  neck.rotation.z = Math.PI / 2 - 0.18;
  neck.position.set(1.24, 0.11, 0);
  instrument.add(neck);

  // Circular mirror head with gold bezel
  const headGroup = new THREE.Group();
  headGroup.position.set(1.98, 0.24, 0);
  headGroup.rotation.set(0.52, -0.25, 0.2);

  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.52, 0.11, 44), goldMat);
  headGroup.add(bezel);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.125, 44), mirrorGlassMat);
  glass.position.y = 0.012;
  headGroup.add(glass);

  instrument.add(headGroup);
  instrument.position.x = -0.15;
  scene.add(instrument);

  let pointerX = 0, pointerY = 0;
  container.addEventListener('pointermove', e => {
    const r = container.getBoundingClientRect();
    pointerX = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointerY = ((e.clientY - r.top) / r.height) * 2 - 1;
  });

  let visible = true;
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }, { threshold: 0.02 }).observe(container);
  window.addEventListener('resize', () => {
    const s = resize();
    camera.aspect = s.w / s.h;
    camera.updateProjectionMatrix();
  });

  const clock = new THREE.Clock();
  const animate = () => {
    requestAnimationFrame(animate);
    if (!visible) return;
    const t = clock.getElapsedTime();
    const scrollPhase = (window.scrollY % 1200) / 1200;

    instrument.rotation.y += ((pointerX * 0.45 + Math.sin(t * 0.8) * 0.18) - instrument.rotation.y) * 0.07;
    instrument.rotation.x += ((pointerY * 0.25 + scrollPhase * 0.55) - instrument.rotation.x) * 0.07;
    instrument.position.y = reducedMotion ? 0 : Math.sin(t * 1.3) * 0.08;

    renderer.render(scene, camera);
  };
  animate();
}

// Initialize all 3 WebGL scenes gracefully
try {
  initHeroTooth();
  initDentalArch();
  initDentalMirror();
} catch (err) {
  console.warn('WebGL 3D fallback:', err);
}
