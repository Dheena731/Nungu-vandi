import { DEFAULT_BUILD } from './catalog.ts';
import { GRIP, JOINT, mountsForBuild } from './parts.ts';

type Node = { name?: string; translation?: number[]; rotation?: number[]; scale?: number[]; matrix?: number[]; children?: number[] };
export interface ToyDocument {
  asset: { version: string; extras: { assetId: string; units: string; forward: string; wheelAxis: string } };
  nodes: Node[]; buffers: { byteLength: number; uri?: string }[];
  bufferViews: { buffer: number; byteOffset?: number; byteLength: number }[];
  images: { uri?: string; bufferView?: number; mimeType?: string }[];
  scene?: number; scenes: { nodes: number[] }[];
}
const close = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((v, i) => Number.isFinite(v) && Math.abs(v - b[i]) < 1e-5);
export function validateToyDocument(value: unknown): ToyDocument {
  const doc = value as ToyDocument;
  if (!doc?.asset || doc.asset.version !== '2.0' || !Array.isArray(doc.nodes) || !Array.isArray(doc.bufferViews) || !Array.isArray(doc.buffers) || !Array.isArray(doc.images)) throw new Error('Invalid toy glTF structure.');
  const meta = doc.asset.extras;
  if (meta?.assetId !== 'nungu-original-v1' || meta.units !== 'metres' || meta.forward !== '-Z' || meta.wheelAxis !== 'X') throw new Error('Toy axes, scale or identity do not match the runtime contract.');
  const roots = doc.scenes?.[doc.scene ?? 0]?.nodes;
  if (!Array.isArray(roots) || roots.length !== 1 || !doc.nodes[roots[0]]) throw new Error('Toy must have one assembly root.');
  const root = doc.nodes[roots[0]];
  if (root.matrix || !close(root.translation ?? [0,0,0], [0,0,0]) || !close(root.scale ?? [1,1,1], [1,1,1]) || !close(root.rotation ?? [0,0,0,1], [0,0,0,1])) throw new Error('Toy assembly root must preserve metre scale and origin.');
  for (const mount of mountsForBuild(DEFAULT_BUILD)) {
    const matches = doc.nodes.filter(node => node.name === mount.id);
    if (matches.length !== 1) throw new Error(`Expected one ${mount.id} node.`);
    const node = matches[0];
    if (node.matrix || !root.children?.includes(doc.nodes.indexOf(node)) || !close(node.translation ?? [0,0,0], mount.position) || !close(node.scale ?? [1,1,1], [1,1,1]) || !close(node.rotation ?? [0,0,0,1], [0,0,0,1])) throw new Error(`Invalid ${mount.id} pivot transform.`);
  }
  const sockets = doc.nodes.map((node, i) => node.name === 'GripSocket' ? i : -1).filter(i => i >= 0);
  const guide = doc.nodes.find(node => node.name === 'guide-rod')!;
  if (sockets.length !== 1 || !guide.children?.includes(sockets[0]) || !close(doc.nodes[sockets[0]].translation ?? [0,0,0], GRIP.map((v, i) => v - JOINT[i]))) throw new Error('GripSocket must be parented to the guide at the authored hand point.');
  if (doc.buffers.length !== 1 || doc.buffers[0].uri || !Number.isSafeInteger(doc.buffers[0].byteLength) || doc.buffers[0].byteLength <= 0) throw new Error('Toy must use one embedded binary buffer.');
  for (const view of doc.bufferViews) {
    const offset = view.byteOffset ?? 0;
    if (view.buffer !== 0 || !Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(view.byteLength) || view.byteLength <= 0 || offset + view.byteLength > doc.buffers[0].byteLength) throw new Error('Toy buffer view is out of bounds.');
  }
  if (doc.images.length < 3 || doc.images.some(image => image.uri || image.mimeType !== 'image/png' || !Number.isInteger(image.bufferView) || !doc.bufferViews[image.bufferView!])) throw new Error('Toy material images must be embedded PNGs.');
  return doc;
}
export function readToyGLB(bytes: Uint8Array): ToyDocument {
  if (bytes.length < 28 || bytes.byteLength > 8_000_000) throw new Error('Invalid toy asset size.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2 || view.getUint32(8, true) !== bytes.byteLength) throw new Error('Invalid GLB header.');
  const length = view.getUint32(12, true), binOffset = 20 + length;
  if (length % 4 || view.getUint32(16, true) !== 0x4e4f534a || binOffset + 8 > bytes.length) throw new Error('Invalid GLB JSON chunk.');
  const binaryLength = view.getUint32(binOffset, true);
  if (view.getUint32(binOffset + 4, true) !== 0x004e4942 || binOffset + 8 + binaryLength !== bytes.length) throw new Error('Invalid GLB binary chunk.');
  const doc = validateToyDocument(JSON.parse(new TextDecoder().decode(bytes.subarray(20, binOffset)).trim()));
  if (doc.buffers[0].byteLength > binaryLength) throw new Error('Declared toy buffer exceeds its binary chunk.');
  return doc;
}
