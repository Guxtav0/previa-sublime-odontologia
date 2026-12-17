/* ==========================================================================
   Sublime Odontologia — Oryzo.ai / Lusion-style Fixed Full-Viewport 3D Journey
   Carrega o modelo realista .glb gerado no Tripo3D com iluminação PBR de estúdio
   (RoomEnvironment) e faz o modelo passear suavemente por todas as seções no scroll.
   ========================================================================== */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('oryzo-canvas');
const loaderBadge = document.getElementById('model-loader');

if (canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();

  // Studio PBR environment for realistic ceramic & gold reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 7.2);

  // Sculpted warm studio lighting matching Sublime Odontologia's espresso & gold palette
  const amb = new THREE.AmbientLight(0xfff6e8, 0.45);
  scene.add(amb);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.2);
  keyLight.position.set(4.5, 5.5, 5.5);
  scene.add(keyLight);

  const goldRim = new THREE.DirectionalLight(0xd8b874, 2.6);
  goldRim.position.set(-5.0, 2.5, -3.5);
  scene.add(goldRim);

  const underFill = new THREE.PointLight(0xe5d6ae, 1.1, 16);
  underFill.position.set(0, -3.5, 3.2);
  scene.add(underFill);

  // Rig holding the loaded GLB model
  const rig = new THREE.Group();
  const modelPivot = new THREE.Group();
  rig.add(modelPivot);
  scene.add(rig);

  // Subtle gold orbital ring around the model (scales with focus)
  const haloMat = new THREE.MeshStandardMaterial({
    color: 0xd4b878,
    metalness: 0.9,
    roughness: 0.22,
    transparent: true,
    opacity: 0.42
  });
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.01, 14, 100), haloMat);
  haloRing.rotation.set(1.22, 0.24, 0.15);
  rig.add(haloRing);

  // Responsive scroll journey keyframes (Oryzo.ai style)
  const getKeyframes = () => {
    const mobile = window.innerWidth < 1024;
    if (mobile) {
      return [
        { x: 0,    y: -0.78, z: 0,    rx: 0.12, ry: 0.35,  rz: 0.04,  s: 0.82, opacity: 1 },    // 0: Hero
        { x: 0.65, y: 0.95,  z: -0.8, rx: 0.26, ry: 1.9,   rz: -0.1,  s: 0.52, opacity: 0.32 }, // 1: Tratamentos
        { x: -0.7, y: 1.15,  z: -1.2, rx: 0.14, ry: 3.2,   rz: 0.12,  s: 0.46, opacity: 0.24 }, // 2: Galeria
        { x: 0.55, y: 0.9,   z: -0.8, rx: -0.18,ry: 4.7,   rz: -0.08, s: 0.54, opacity: 0.32 }, // 3: Método
        { x: 0,    y: 0.65,  z: -0.6, rx: 0.08, ry: 6.28,  rz: 0,     s: 0.68, opacity: 0.48 }  // 4: Contato
      ];
    }
    return [
      { x: 1.72,  y: -0.06, z: 0,    rx: 0.12, ry: 0.35,  rz: 0.05,  s: 1.02, opacity: 1 },    // 0: Hero (Right spotlight)
      { x: 1.82,  y: -0.06, z: 0.35, rx: 0.24, ry: 2.05,  rz: -0.08, s: 1.08, opacity: 1 },    // 1: Tratamentos (Close-up crown)
      { x: -2.55, y: 1.05,  z: -1.2, rx: 0.16, ry: 3.45,  rz: -0.18, s: 0.56, opacity: 0.52 }, // 2: Galeria (Subtle sculptural emblem top-left)
      { x: -1.78, y: -0.08, z: 0.25, rx: -0.18,ry: 4.85,  rz: 0.12,  s: 1.06, opacity: 1 },    // 3: Método (Left side showing precision root)
      { x: 1.82,  y: -0.04, z: 0.05, rx: 0.08, ry: 6.55,  rz: 0.02,  s: 1.00, opacity: 0.92 }  // 4: Contato (Grand finale)
    ];
  };

  let keyframes = getKeyframes();
  const state = { ...keyframes[0] };

  // Interactive specialty focus offset (when hovering/clicking treatment items)
  const focusOffset = { rx: 0, ry: 0, z: 0 };
  const focusTargets = {
    reabilitacao: { rx: 0,     ry: 0,     z: 0 },
    diagnostico:  { rx: 0.38,  ry: 0.85,  z: 0.45 },
    estetica:     { rx: -0.18, ry: -0.65, z: 0.72 },
    manutencao:   { rx: 0.14,  ry: 1.35,  z: 0.2 }
  };
  let activeFocus = focusTargets.reabilitacao;
  window.addEventListener('sublime:arch-mode', e => {
    const m = e.detail?.mode;
    if (focusTargets[m]) activeFocus = focusTargets[m];
  });

  // Load CC0 realistic molar GLB model
  const gltfLoader = new GLTFLoader();
  gltfLoader.load(
    './assets/models/sublime-molar.glb',
    gltf => {
      const root = gltf.scene;
      // Normalize bounding box to height ~2.6 units centered at origin
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const normScale = 2.65 / maxDim;

      root.scale.setScalar(normScale);
      root.position.set(-center.x * normScale, -center.y * normScale, -center.z * normScale);

      // Enhance PBR material sheen cleanly
      root.traverse(obj => {
        if (obj.isMesh && obj.material) {
          obj.material.envMapIntensity = 1.15;
          obj.material.needsUpdate = true;
        }
      });

      modelPivot.add(root);
      if (loaderBadge) loaderBadge.hidden = true;
    },
    undefined,
    err => {
      console.warn('Erro ao carregar GLB:', err);
      if (loaderBadge) loaderBadge.textContent = 'Modelo 3D indisponível';
    }
  );

  // Scroll interpolation across the 5 sections
  const sections = [...document.querySelectorAll('main > section')];
  const computeScrollTarget = () => {
    if (!sections.length) return keyframes[0];
    const vh = window.innerHeight || 900;
    const scrollMid = window.scrollY + vh * 0.5;

    // Find which two section centers we are between
    const centers = sections.map(s => s.offsetTop + s.offsetHeight * 0.5);
    if (scrollMid <= centers[0]) return keyframes[0];
    if (scrollMid >= centers[centers.length - 1]) return keyframes[keyframes.length - 1];

    for (let i = 0; i < centers.length - 1; i++) {
      if (scrollMid >= centers[i] && scrollMid <= centers[i + 1]) {
        const rawT = (scrollMid - centers[i]) / Math.max(1, centers[i + 1] - centers[i]);
        // Smoothstep easing for cinematic Oryzo glide
        const t = rawT * rawT * (3 - 2 * rawT);
        const a = keyframes[i];
        const b = keyframes[Math.min(i + 1, keyframes.length - 1)];
        return {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          z: a.z + (b.z - a.z) * t,
          rx: a.rx + (b.rx - a.rx) * t,
          ry: a.ry + (b.ry - a.ry) * t,
          rz: a.rz + (b.rz - a.rz) * t,
          s: a.s + (b.s - a.s) * t,
          opacity: a.opacity + (b.opacity - a.opacity) * t
        };
      }
    }
    return keyframes[0];
  };

  // Subtle pointer parallax + drag spin
  let ptrX = 0, ptrY = 0;
  let dragSpin = 0;
  let isDragging = false, lastDragX = 0;

  window.addEventListener('pointermove', e => {
    ptrX = (e.clientX / window.innerWidth) * 2 - 1;
    ptrY = (e.clientY / window.innerHeight) * 2 - 1;
    if (isDragging) {
      dragSpin += (e.clientX - lastDragX) * 0.01;
      lastDragX = e.clientX;
    }
  }, { passive: true });

  const heroDragZone = document.getElementById('hero-drag-zone');
  if (heroDragZone) {
    heroDragZone.addEventListener('pointerdown', e => {
      isDragging = true;
      lastDragX = e.clientX;
    });
    window.addEventListener('pointerup', () => { isDragging = false; });
  }

  window.addEventListener('resize', () => {
    keyframes = getKeyframes();
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  const clock = new THREE.Clock();
  const lerp = (a, b, f) => a + (b - a) * f;

  const animate = () => {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    const target = computeScrollTarget();

    // Smooth inertia (Lusion/Oryzo signature damped glide)
    const damp = reducedMotion ? 0.25 : 0.065;
    state.x = lerp(state.x, target.x, damp);
    state.y = lerp(state.y, target.y, damp);
    state.z = lerp(state.z, target.z, damp);
    state.rx = lerp(state.rx, target.rx, damp);
    state.ry = lerp(state.ry, target.ry, damp);
    state.rz = lerp(state.rz, target.rz, damp);
    state.s = lerp(state.s, target.s, damp);
    state.opacity = lerp(state.opacity, target.opacity, damp);

    focusOffset.rx = lerp(focusOffset.rx, activeFocus.rx, 0.07);
    focusOffset.ry = lerp(focusOffset.ry, activeFocus.ry, 0.07);
    focusOffset.z = lerp(focusOffset.z, activeFocus.z, 0.07);

    const idleFloat = reducedMotion ? 0 : Math.sin(t * 1.35) * 0.08;
    const idleSpin = reducedMotion ? 0 : t * 0.24;

    rig.position.set(state.x, state.y + idleFloat, state.z + focusOffset.z);
    rig.scale.setScalar(state.s);

    modelPivot.rotation.x = state.rx + focusOffset.rx + ptrY * 0.14;
    modelPivot.rotation.y = state.ry + focusOffset.ry + idleSpin + dragSpin + ptrX * 0.22;
    modelPivot.rotation.z = state.rz;

    haloRing.rotation.z = t * 0.18;
    haloRing.rotation.y = state.ry * 0.35;

    canvas.style.opacity = String(state.opacity.toFixed(3));

    renderer.render(scene, camera);
  };
  animate();
}
