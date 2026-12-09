import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

// Reuse the actual component source, not a second incompatible toy definition.
const root = fileURLToPath(new URL('../', import.meta.url));
const scratchRoot = path.join(root, 'tools');
const compiled = await fs.mkdtemp(path.join(scratchRoot, '.toy-export-'));
const threeURL = pathToFileURL(path.join(root, 'node_modules/three/build/three.module.js')).href;
class FileReaderForExport {
  result = null; onloadend = null; onerror = null;
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(value => { this.result = value; this.onloadend?.(); }).catch(error => this.onerror?.(error)); }
  readAsDataURL(blob) { blob.arrayBuffer().then(value => { this.result = `data:${blob.type};base64,${Buffer.from(value).toString('base64')}`; this.onloadend?.(); }).catch(error => this.onerror?.(error)); }
}
globalThis.FileReader = FileReaderForExport;

const crcTable = Array.from({ length: 256 }, (_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; return c >>> 0; });
function crc32(bytes) { let c = 0xffffffff; for (const byte of bytes) c = crcTable[(c ^ byte) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; }
function chunk(kind, data) { const type = Buffer.from(kind), out = Buffer.alloc(data.length + 12); out.writeUInt32BE(data.length); type.copy(out, 4); data.copy(out, 8); out.writeUInt32BE(crc32(Buffer.concat([type, data])), data.length + 8); return out; }
function bakePNG(kind, width, height) {
  const pixels = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const u = x / width, v = y / height, noise = ((Math.imul(x + 101, 374761393) ^ Math.imul(y + 71, 668265263)) >>> 0) % 1000 / 1000;
    let rgb;
    if (kind === 'shell') { const band = Math.pow(Math.max(0, Math.sin(u * Math.PI * 6 + .3)), 7), grain = Math.sin(u * 770 + Math.sin(v * 39) * .7) * 2; rgb = [36 + band * 41 + noise * 10 + grain, 32 + band * 42 + noise * 9 + grain, 22 + band * 10 + noise * 6]; }
    else if (kind === 'wood') { const grain = Math.sin(u * 107 + Math.sin(v * 14) * 1.1) * 9 + Math.sin(u * 389 + v * 7) * 3 + noise * 9; rgb = [143 + grain, 106 + grain * .85, 67 + grain * .6]; }
    else { const braid = Math.sin((u * 19 + v * 5) * Math.PI * 2) * 13 + noise * 10; rgb = [184 + braid, 156 + braid, 104 + braid * .8]; }
    const offset = y * (width * 4 + 1) + 1 + x * 4;
    for (let c = 0; c < 3; c++) pixels[offset + c] = Math.max(0, Math.min(255, Math.round(rgb[c]))); pixels[offset + 3] = 255;
  }
  const header = Buffer.alloc(13); header.writeUInt32BE(width); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header), chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]);
}
function withBakedTextures(arrayBuffer) {
  const source = Buffer.from(arrayBuffer), jsonLength = source.readUInt32LE(12), json = JSON.parse(source.subarray(20, 20 + jsonLength).toString().trim());
  const binHeader = 20 + jsonLength, bin = source.subarray(binHeader + 8, binHeader + 8 + source.readUInt32LE(binHeader));
  const chunks = [bin]; let byteLength = bin.length; json.images = []; json.textures = [];
  json.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }];
  for (const [name, kind, width, height] of [['ShellSkin','shell',512,256], ['Wood','wood',256,512], ['Fibre','fibre',256,256]]) {
    const png = bakePNG(kind, width, height), padding = (4 - byteLength % 4) % 4; if (padding) { chunks.push(Buffer.alloc(padding)); byteLength += padding; }
    const view = json.bufferViews.length; json.bufferViews.push({ buffer: 0, byteOffset: byteLength, byteLength: png.length }); chunks.push(png); byteLength += png.length;
    const image = json.images.length; json.images.push({ name, bufferView: view, mimeType: 'image/png' }); const texture = json.textures.length; json.textures.push({ sampler: 0, source: image });
    for (const material of json.materials) if (material.name === name) { material.pbrMetallicRoughness.baseColorFactor = [1,1,1,1]; material.pbrMetallicRoughness.baseColorTexture = { index: texture }; material.pbrMetallicRoughness.metallicFactor = 0; }
  }
  json.buffers[0].byteLength = byteLength;
  json.asset.extras = { assetId: 'nungu-original-v1', units: 'metres', forward: '-Z', wheelAxis: 'X', source: 'tools/export-toy.mjs', status: 'production-candidate' };
  const text = Buffer.from(JSON.stringify(json)), paddedJSON = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]), binary = Buffer.concat([...chunks, Buffer.alloc((4 - byteLength % 4) % 4)]);
  const header = Buffer.alloc(20); header.writeUInt32LE(0x46546c67); header.writeUInt32LE(2,4); header.writeUInt32LE(28 + paddedJSON.length + binary.length,8); header.writeUInt32LE(paddedJSON.length,12); header.writeUInt32LE(0x4e4f534a,16);
  const binaryHeader = Buffer.alloc(8); binaryHeader.writeUInt32LE(binary.length); binaryHeader.writeUInt32LE(0x004e4942,4);
  return Buffer.concat([header, paddedJSON, binaryHeader, binary]);
}
try {
  for (const name of ['catalog','parts','model']) {
    const source = await fs.readFile(path.join(root, `src/game/vehicle/${name}.ts`), 'utf8');
    let output = stripTypeScriptTypes(source);
    for (const dependency of ['catalog','parts']) for (const suffix of ['', '.ts']) output = output.replaceAll(`from './${dependency}${suffix}'`, `from './${dependency}.mjs'`);
    output = output.replace(/from ['"]three['"]/g, `from '${threeURL}'`); await fs.writeFile(path.join(compiled, `${name}.mjs`), output);
  }
  const { createVandi } = await import(pathToFileURL(path.join(compiled, 'model.mjs')).href);
  const { DEFAULT_BUILD } = await import(pathToFileURL(path.join(compiled, 'catalog.mjs')).href);
  const toy = createVandi({ ...DEFAULT_BUILD }, { textures: false, proceduralOnly: true }); toy.root.updateMatrixWorld(true);
  toy.root.userData = { assetId: 'nungu-original-v1', build: DEFAULT_BUILD };
  const bytes = withBakedTextures(await new GLTFExporter().parseAsync(toy.root, { binary: true, onlyVisible: false, trs: true }));
  const directory = path.join(root, 'public/assets/toy'); await fs.mkdir(directory, { recursive: true }); await fs.writeFile(path.join(directory, 'original-v1.glb'), bytes);
  const manifest = { id: 'nungu-original-v1', file: 'original-v1.glb', bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), source: 'tools/export-toy.mjs', geometrySource: 'src/game/vehicle/model.ts', provenance: 'Original project geometry and algorithmically baked textures. No reference photographs redistributed.', license: 'Project-owned source; Three.js MIT notices retained in dependencies.', status: 'Production candidate, proportions and traditional fastening pending review.', units: 'metres', forward: '-Z', wheelAxis: 'X', build: DEFAULT_BUILD };
  await fs.writeFile(path.join(directory, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n'); toy.dispose(); console.log(JSON.stringify(manifest, null, 2));
} finally {
  if (!path.resolve(compiled).startsWith(path.resolve(scratchRoot) + path.sep) || !path.basename(compiled).startsWith('.toy-export-')) throw new Error('Temporary export directory escaped its intended root.');
  await fs.rm(compiled, { recursive: true, force: true });
}
