import test from 'node:test';
import assert from 'node:assert/strict';
import { createBattle } from '../src/game/battle/session.ts';
import { DEFAULT_BUILD } from '../src/game/vehicle/catalog.ts';
import { NEUTRAL } from '../src/game/core/simulation.ts';
import { durability } from '../src/game/battle/rules.ts';

test('session debris settles on ground without contacting or damaging a fighter and removes once', async () => {
  const battle = await createBattle({ ...DEFAULT_BUILD }, 'battle-debris-123', 'break-it');
  try {
    const state = battle.fighters[0].physics.state;
    // Fall through the front axle's location. Debris must ignore the toy, but land on ground.
    const body = battle.spawnDebris({ part: 'left-shell', position: { x: state.x, y: 0.8, z: state.z },
      rotation: { x: 0, y: 0, z: 0, w: 1 }, velocity: { x: 0, y: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 } });
    for (let i = 0; i < 90; i++) battle.tick(NEUTRAL);
    assert.ok(body.translation().y > 0.13 && body.translation().y < 0.17, 'debris should rest on the floor');
    let groundContact = false, fighterContact = false;
    battle.world.contactPairsWith(body.collider(0), other => {
      battle.world.contactPair(body.collider(0), other, manifold => {
        if (manifold.numSolverContacts() === 0) return;
        if (!other.parent()) groundContact = true;
        if (battle.fighters.some(f => f.physics.partForCollider(other.handle))) fighterContact = true;
      });
    });
    assert.equal(groundContact, true); assert.equal(fighterContact, false);
    assert.equal(battle.impactCount, 0); assert.ok(battle.fighters.every(f => durability(f.parts) === 1));
    const handle = body.handle;
    assert.equal(battle.removeDebris(body), true); assert.equal(battle.world.getRigidBody(handle), null);
    assert.equal(battle.removeDebris(body), false);
  } finally { battle.dispose(); }
});
