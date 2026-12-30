// Caricamento dei modelli GLB in public/assets/models (una sola volta per file).
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), cache = new Map();
const BASE = (import.meta.env?.BASE_URL ?? '/') + 'assets/models/';
export const loadModel = name => {
  if (!cache.has(name)) cache.set(name, loader.loadAsync(BASE + name + '.glb'));
  return cache.get(name);
};
