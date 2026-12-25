import * as THREE from 'three';
import { GLTFLoader } from './vendor/three/addons/loaders/GLTFLoader.js';
import { headAssets } from './head-assets.js';

const arena = globalThis.SlapArena;

function startThree() {
  const renderer = new THREE.WebGLRenderer({
    canvas: arena.canvas, alpha: true, antialias: true
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, .1, 100);
  camera.position.set(0, .08, 8);
  camera.lookAt(0, .08, 0);
  scene.add(new THREE.HemisphereLight(0xfff2dc, 0x8f9db3, 2.0));
  const key = new THREE.DirectionalLight(0xffe3bd, 2.3);
  key.position.set(-3, 5, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffb772, 1.3);
  rim.position.set(3, 2, -3);
  scene.add(rim);
  const character = new THREE.Group();
  scene.add(character);
  const loader = new GLTFLoader();
  const cache = new Map();
  let shown = -1;
  let active = null;

  function polygonMesh(faces) {
    const positions = [], colors = [];
    const colorCache = new Map();
    for (const face of faces) {
      let color = colorCache.get(face.col);
      if (!color) {
        color = new THREE.Color(face.col);
        colorCache.set(face.col, color);
      }
      for (const [x, y, z] of face.p) {
        positions.push(x, -y, z);
        colors.push(color.r, color.g, color.b);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      vertexColors: true, flatShading: true, side: THREE.DoubleSide,
      roughness: .88
    }));
  }

  function normalizeHead(model) {
    // GLB heads face +Z and use +Y as up. Fit to the arena's head bounds.
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    if (size.y < 1e-6) throw new Error('Head has zero height');
    const center = box.getCenter(new THREE.Vector3());
    const holder = new THREE.Group();
    const factor = 2.43 / size.y;
    model.position.sub(center);
    holder.add(model);
    holder.scale.setScalar(factor);
    holder.position.set(0, .435, .1);
    return holder;
  }

  function makeCharacter(index) {
    const group = new THREE.Group();
    const faces = globalThis.SLAP_MESHES[index].faces;
    const asset = headAssets[arena.cast[index].short];
    const url = typeof asset === 'string' ? asset : asset?.url;
    if (!url) {
      group.add(polygonMesh(faces));
      return group;
    }
    // Keep the jacket and neck while the replacement head loads.
    const fallback = polygonMesh(faces);
    group.add(fallback);
    loader.load(url, gltf => {
      try {
        const head = asset?.aligned ? gltf.scene : normalizeHead(gltf.scene);
        const body = polygonMesh(faces.filter(f => {
          const y = f.p.reduce((s,p) => s+p[1],0)/3;
          const z = f.p.reduce((s,p) => s+p[2],0)/3;
          const skin = ['#d99b73','#dca080','#c78d66','#dca27e','#d9a080','#d99e7b','#d9a587'][index];
          return y > .88 || (f.col === skin && y > .60 && z < .38);
        }));
        group.remove(fallback);
        fallback.geometry.dispose();
        fallback.material.dispose();
        group.add(body, head);
        if (asset?.keepHair) {
          const hairColor = ['#e5b750','#292623','#e2dfd5','#a48b71','#42352b','#66584a','#a29b8e'][index];
          group.add(polygonMesh(faces.filter(f => f.col === hairColor &&
            f.p.reduce((s,p) => s+p[1],0)/3 < -1.0).map(f => ({...f, col: index === 0 ? '#c5b59a' : f.col}))));
        }
      } catch (error) {
        console.warn('Invalid GLB head; keeping polygon character.', error);
      }
    }, undefined, error => console.warn('Could not load GLB; keeping polygon character.', error));
    return group;
  }

  function resize() {
    const width = arena.canvas.clientWidth, height = arena.canvas.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    const viewHeight = Math.max(4.25, 3.5 / aspect);
    camera.left = -viewHeight * aspect / 2;
    camera.right = viewHeight * aspect / 2;
    camera.top = viewHeight / 2;
    camera.bottom = -viewHeight / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  new ResizeObserver(resize).observe(arena.canvas);
  resize();

  function render(time) {
    if (shown !== arena.selected) {
      shown = arena.selected;
      if (active) character.remove(active);
      if (!cache.has(shown)) cache.set(shown, makeCharacter(shown));
      active = cache.get(shown);
      character.add(active);
    }
    const age = time - arena.hitAt;
    const kick = age >= 0 && age < 700 ? Math.sin(age * .032) * Math.exp(-age / 220) : 0;
    character.rotation.set(-.025 + kick * .35, .10 * Math.sin(time * .00065) + kick * 1.05, -kick * .27);
    renderer.render(scene, camera);
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}

try {
  startThree();
} catch (error) {
  console.warn('WebGL unavailable. Using the polygon canvas renderer.', error);
  arena.startCanvasFallback();
}
