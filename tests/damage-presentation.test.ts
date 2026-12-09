import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createVandi } from '../src/game/vehicle/model.ts';
import { createDamagePresentation } from '../src/game/render/damage.ts';

test('fracture strokes follow shell rotation/detachment and restore without changing another toy', () => {
  const model = createVandi(undefined, { textures: false }), sibling = createVandi(undefined, { textures: false });
  const view = createDamagePresentation(model), shell = model.parts.get('left-shell')!;
  const crack = shell.getObjectByName('shell-fracture-detail') as THREE.LineSegments;
  view.update({ 'left-shell': { current: 30, max: 100 } }); assert.equal(crack.visible, true); assert.ok(crack.geometry.drawRange.count > 0);
  assert.equal(sibling.root.getObjectByName('shell-fracture-detail'), undefined);
  model.update(.7, 0, null); const position = crack.getWorldPosition(new THREE.Vector3());
  shell.userData.detached = true; const debris = new THREE.Group(); model.root.add(debris); debris.attach(shell); debris.position.x = 1;
  assert.ok(crack.getWorldPosition(new THREE.Vector3()).x > position.x + .9);
  view.update({ 'left-shell': { current: 100, max: 100 } }); assert.equal(crack.visible, false);
  view.dispose(); model.dispose(); sibling.dispose();
});
test('damage adapter handles material arrays and restores source color/roughness at full health', () => {
  const model = createVandi(undefined, { textures: false }), shell = model.parts.get('left-shell')!;
  const mesh = shell.children.find(object => object instanceof THREE.Mesh) as THREE.Mesh;
  const original = mesh.material as THREE.MeshStandardMaterial, color = original.color.clone(), roughness = original.roughness;
  const basic = new THREE.MeshBasicMaterial(); mesh.material = [original, basic];
  const view = createDamagePresentation(model); view.update({ 'left-shell': { current: 10, max: 100 } });
  assert.ok(original.emissiveIntensity > 0); assert.equal(basic.color.getHex(), 0xffffff);
  view.update({ 'left-shell': { current: 100, max: 100 } }); assert.ok(original.color.equals(color)); assert.equal(original.roughness, roughness);
  view.dispose(); model.dispose();
});
