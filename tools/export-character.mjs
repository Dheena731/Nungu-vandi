import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

// Export the same editable source used by the game, without a second rig definition.
// Run: node tools/export-character.mjs
const root = fileURLToPath(new URL('../', import.meta.url));
const scratchRoot = path.join(root, 'tools');
const compiled = await fs.mkdtemp(path.join(scratchRoot, '.character-export-'));
const previousFileReader = globalThis.FileReader;
class FileReaderForExport {
  result = null; onloadend = null; onerror = null;
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(value => { this.result = value; this.onloadend?.(); }).catch(error => this.onerror?.(error)); }
  readAsDataURL(blob) { blob.arrayBuffer().then(value => { this.result = `data:${blob.type};base64,${Buffer.from(value).toString('base64')}`; this.onloadend?.(); }).catch(error => this.onerror?.(error)); }
}
globalThis.FileReader = FileReaderForExport;
let rig;
try {
  const source = await fs.readFile(path.join(root, 'src/game/render/adult-rig.ts'), 'utf8');
  const sourceSHA256 = createHash('sha256').update(source).digest('hex');
  const threeURL = pathToFileURL(path.join(root, 'node_modules/three/build/three.module.js')).href;
  const output = stripTypeScriptTypes(source).replace(/from ['"]three['"]/g, `from '${threeURL}'`);
  const modulePath = path.join(compiled, 'adult-rig.mjs'); await fs.writeFile(modulePath, output);
  const { createAdultRig } = await import(pathToFileURL(modulePath).href);
  rig = createAdultRig(); rig.resetPose();
  rig.root.userData = {
    ...rig.root.userData, assetId: 'nungu-vandi-original-adult-candidate', units: 'metres', up: '+Y', forward: '-Z',
    source: 'src/game/render/adult-rig.ts', sourceSHA256, exporter: 'tools/export-character.mjs', authoredAnimationClips: 0,
  };
  const arrayBuffer = await new GLTFExporter().parseAsync(rig.root, { binary: true, onlyVisible: false, trs: true, animations: [] });
  if (!(arrayBuffer instanceof ArrayBuffer)) throw new Error('Character export did not produce a binary GLB.');
  const bytes = Buffer.from(arrayBuffer), directory = path.join(root, 'public/assets/character');
  const manifestPath = path.join(directory, 'manifest.json');
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  if (manifest.id !== 'nungu-vandi-original-adult-candidate' || manifest.source !== 'src/game/render/adult-rig.ts') throw new Error('Character manifest identity does not match its source.');
  manifest.runtimeExport = 'adult-v1.glb'; manifest.bytes = bytes.length;
  manifest.sha256 = createHash('sha256').update(bytes).digest('hex'); manifest.exporterSource = 'tools/export-character.mjs';
  manifest.sourceSHA256 = sourceSHA256;
  manifest.exporterSHA256 = createHash('sha256').update(await fs.readFile(fileURLToPath(import.meta.url))).digest('hex');
  if (manifest.storyVariants?.source === 'src/game/render/story-rig.ts') {
    manifest.storyVariants.sourceSHA256 = createHash('sha256').update(await fs.readFile(path.join(root, manifest.storyVariants.source))).digest('hex');
  }
  manifest.runtimeExportUsed = false;
  manifest.runtimeFormat = 'Source-generated THREE.SkinnedMesh in gameplay; matching binary glTF 2.0 export preserves skin, joints, weights and embedded materials for editing/handoff.';
  manifest.authoredAnimationClips = 0;
  manifest.limitations = manifest.limitations.map(line => line.startsWith('Grip IK, foot contact,')
    ? 'Runtime poses, grip IK and foot-contact logic are code-generated and require continuing browser review; no authored animation clips are supplied.' : line);
  await fs.writeFile(path.join(directory, manifest.runtimeExport), bytes);
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  console.log(JSON.stringify({ runtimeExport: manifest.runtimeExport, bytes: manifest.bytes, sha256: manifest.sha256, joints: rig.skeleton.bones.length, authoredAnimationClips: 0, runtimeExportUsed: false }, null, 2));
} finally {
  rig?.dispose();
  if (previousFileReader === undefined) delete globalThis.FileReader; else globalThis.FileReader = previousFileReader;
  // Only remove the exact task-created temporary directory inside tools/.
  if (!path.resolve(compiled).startsWith(path.resolve(scratchRoot) + path.sep) || !path.basename(compiled).startsWith('.character-export-')) throw new Error('Temporary character export directory escaped its intended root.');
  await fs.rm(compiled, { recursive: true, force: true });
}
