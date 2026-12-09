import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLaunchMode } from '../src/app/launch.ts';

test('launch accepts each explicit mode with or without the search prefix', () => {
  for (const mode of ['practice', 'race', 'battle', 'garage'] as const) {
    assert.equal(parseLaunchMode(`?mode=${mode}`), mode);
    assert.equal(parseLaunchMode(`mode=${mode}`), mode);
  }
});

test('absent, empty and unknown choices leave the entry screen in control', () => {
  for (const search of ['', '?', '?review=1', '?mode', '?mode=', '?mode=unknown', '?mode=Race', '?mode=RACE', '?mode= race', '?mode=race+', '?mode=null', '?mode=practice/race', '?mode=race;mode=battle']) {
    assert.equal(parseLaunchMode(search), null, search);
  }
});

test('duplicate modes are rejected regardless of order, validity or equality', () => {
  for (const search of ['?mode=race&mode=battle', '?mode=battle&mode=race', '?mode=race&mode=race', '?mode=&mode=race', '?mode=race&mode', '?mode=unknown&mode=race', '?mode=race&review=1&mode=garage', '?mode=race&m%6fde=battle', '?m%6Fde=race&%6dode=race']) {
    assert.equal(parseLaunchMode(search), null, search);
  }
});

test('query encoding is decoded once while malformed or padded mode values stay invalid', () => {
  assert.equal(parseLaunchMode('?%6d%6f%64%65=%72%61%63%65'), 'race');
  assert.equal(parseLaunchMode('?mode=%67arage'), 'garage');
  for (const search of ['?mode=%2572ace', '?mode=%20race', '?mode=race%00', '?mode=race%0A', '?mode=%FF', '?mode=%', '?mode=race%26mode%3Dbattle', '?mode=race#battle']) {
    assert.equal(parseLaunchMode(search), null, search);
  }
});

test('unrelated and hostile query data cannot become a launch instruction', () => {
  const ignored = 'review=1&review=2&__proto__=race&constructor=battle&redirect=javascript%3Aalert(1)&payload=%3Cscript%3E&noise=%FF';
  assert.equal(parseLaunchMode(`?${ignored}`), null);
  assert.equal(parseLaunchMode(`?${ignored}&mode=battle`), 'battle');
  assert.equal(parseLaunchMode('?review=mode%3Dgarage&mode=practice&next=%3Fmode%3Dbattle'), 'practice');
  assert.equal(parseLaunchMode('?MODE=race&mode=garage&mode%00=battle'), 'garage');
  assert.equal(parseLaunchMode('?review=race&MODE=battle&mode%00=garage'), null);
});
