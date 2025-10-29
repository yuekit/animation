import * as THREE from 'https://unpkg.com/three@0.159.0/build/three.module.js';
import { OrbitControls } from 'https://unpkg.com/three@0.159.0/examples/jsm/controls/OrbitControls.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = null;
scene.fog = new THREE.FogExp2(0x04060d, 0.12);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 2.4, 5.5);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 1.5;
controls.maxDistance = 14;
controls.maxPolarAngle = Math.PI * 0.96;
controls.target.set(0, 0.4, 0);
controls.update();

const ambient = new THREE.AmbientLight(0xf4f1de, 0.5);
scene.add(ambient);

const keyLight = new THREE.PointLight(0xffd27f, 1.1, 18, 2);
keyLight.position.set(5, 6, 6);
scene.add(keyLight);

const rimLight = new THREE.PointLight(0x8db3ff, 1.2, 22, 2.4);
rimLight.position.set(-6, -4, -3);
scene.add(rimLight);

const fibonacciGroup = new THREE.Group();
scene.add(fibonacciGroup);

const starField = createStarField();
scene.add(starField);

const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const countInput = document.getElementById('count');
const countLabel = document.getElementById('count-value');
const resetButton = document.getElementById('reset');
const rendererSize = new THREE.Vector2();

function createStarField() {
  const geometry = new THREE.BufferGeometry();
  const stars = 600;
  const positions = new Float32Array(stars * 3);
  for (let i = 0; i < stars; i += 1) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(THREE.MathUtils.randFloatSpread(2));
    const radius = THREE.MathUtils.randFloat(18, 26);
    const x = radius * Math.sin(phi) * Math.cos(theta);
    const y = radius * Math.sin(phi) * Math.sin(theta);
    const z = radius * Math.cos(phi);
    positions.set([x, y, z], i * 3);
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    size: 0.05,
    transparent: true,
    opacity: 0.65,
    color: new THREE.Color(0x9ec5ff),
  });
  return new THREE.Points(geometry, material);
}

function fibonacciSequence(n) {
  if (n <= 0) return [];
  if (n === 1) return [1];
  const sequence = [1, 1];
  while (sequence.length < n) {
    const len = sequence.length;
    sequence.push(sequence[len - 1] + sequence[len - 2]);
  }
  return sequence.slice(0, n);
}

function buildFibonacciStructure(count) {
  disposeChildren(fibonacciGroup);

  const fib = fibonacciSequence(count);
  const maxValue = fib[fib.length - 1];

  const sphereGeometry = new THREE.IcosahedronGeometry(0.12, 2);
  const sphereMaterial = new THREE.MeshStandardMaterial({
    color: 0xfdf7e3,
    emissive: 0xc48b1a,
    emissiveIntensity: 0.4,
    roughness: 0.32,
    metalness: 0.15,
  });

  const instanced = new THREE.InstancedMesh(sphereGeometry, sphereMaterial, count);
  instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const colorArray = [];
  const linePositions = [];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < count; i += 1) {
    const term = fib[i];
    const t = count > 1 ? i / (count - 1) : 0;
    const angle = i * goldenAngle;
    const radius = THREE.MathUtils.lerp(0.3, 3.6, term / maxValue);
    const y = THREE.MathUtils.lerp(-2.2, 2.2, t);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    dummy.position.set(x, y, z);
    const scale = THREE.MathUtils.lerp(0.4, 1.65, term / maxValue);
    dummy.scale.setScalar(scale);
    dummy.lookAt(x * 1.15, y + 0.2, z * 1.15);
    dummy.updateMatrix();
    instanced.setMatrixAt(i, dummy.matrix);

    color.setHSL(0.12 + 0.38 * t, 0.7, 0.55 + 0.15 * (term / maxValue));
    colorArray.push(color.r, color.g, color.b);

    linePositions.push(x, y, z);
  }

  instanced.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(colorArray), 3);
  instanced.castShadow = true;
  instanced.receiveShadow = true;
  fibonacciGroup.add(instanced);

  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  const lineMaterial = new THREE.LineBasicMaterial({
    color: 0xf5a524,
    transparent: true,
    opacity: 0.5,
  });
  const line = new THREE.Line(lineGeometry, lineMaterial);
  fibonacciGroup.add(line);

  const glowGeometry = new THREE.BufferGeometry();
  glowGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  const glowMaterial = new THREE.PointsMaterial({
    size: 0.16,
    transparent: true,
    opacity: 0.65,
    color: 0xfff2c6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowPoints = new THREE.Points(glowGeometry, glowMaterial);
  fibonacciGroup.add(glowPoints);
}

function disposeChildren(group) {
  group.children.forEach((child) => {
    if (child.geometry) {
      child.geometry.dispose();
    }
    if (child.material) {
      if (Array.isArray(child.material)) {
        child.material.forEach((mat) => mat.dispose());
      } else {
        child.material.dispose();
      }
    }
  });
  group.clear();
}

function resizeRenderer() {
  const parent = canvas.parentElement;
  if (!parent) return;
  const width = parent.clientWidth;
  const height = parent.clientHeight;
  if (width === 0 || height === 0) {
    return;
  }
  renderer.getSize(rendererSize);
  if (rendererSize.width !== width || rendererSize.height !== height) {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
}

function animate() {
  requestAnimationFrame(animate);
  resizeRenderer();
  fibonacciGroup.rotation.y += 0.0035;
  fibonacciGroup.rotation.x = Math.sin(Date.now() * 0.0002) * 0.08;
  starField.rotation.y += 0.0008;
  controls.update();
  renderer.render(scene, camera);
}

function onCountChange(event) {
  const value = Number(event.target.value);
  countLabel.textContent = value;
  buildFibonacciStructure(value);
}

function resetCamera() {
  camera.position.set(0, 2.4, 5.5);
  controls.target.set(0, 0.4, 0);
  controls.update();
}

function fitRendererToCanvas() {
  resizeRenderer();
}

fitRendererToCanvas();
buildFibonacciStructure(Number(countInput.value));

countInput.addEventListener('input', onCountChange);
resetButton.addEventListener('click', () => {
  resetCamera();
  buildFibonacciStructure(Number(countInput.value));
});

window.addEventListener('resize', () => {
  fitRendererToCanvas();
});

animate();
