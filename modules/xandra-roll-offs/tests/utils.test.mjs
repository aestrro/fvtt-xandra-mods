import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { canControlParticipant, getControlledParticipants, parseRollCommand } from '../scripts/utils.mjs';

describe('parseRollCommand', () => {
  it('accepts /roll and /r with a formula', () => {
    assert.equal(parseRollCommand('/roll 1d20'), '1d20');
    assert.equal(parseRollCommand('/R 2d6'), '2d6');
  });

  it('ignores unrelated slash commands and incomplete rolls', () => {
    assert.equal(parseRollCommand('/ready'), null);
    assert.equal(parseRollCommand('/rolltable goblins'), null);
    assert.equal(parseRollCommand('/r'), null);
  });
});

it('returns all controlled actor IDs for players and GMs, with legacy user-ID support', () => {
  const user = { id: 'u1', isGM: false };
  globalThis.game = { user, actors: new Map(['a1', 'a2', 'a3'].map((id) => [id, {
    id, testUserPermission: (candidate, permission) => candidate.id === 'u1' && permission === 'OWNER' && id !== 'a3',
  }])) };
  const active = { participantType: 'actor', participants: ['a1', 'a2', 'a3', 'deleted'] };
  assert.deepEqual(getControlledParticipants(active), ['a1', 'a2']);
  assert.deepEqual(getControlledParticipants(active, { isGM: true }), active.participants);
  assert.equal(canControlParticipant(active, 'deleted'), false);
  assert.deepEqual(getControlledParticipants({ participants: ['u1', 'u2'] }), ['u1']);
});
