import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getPlayer, putPlayer, recordPlay } from '../kit/profile.ts';
import { emptyPlayer, playerErrors } from '../schemas/profile.ts';
import { GAME_ID, SAVE_DESIGN_COIN_REWARD, awardDesignSave } from './rewards.ts';

const mainSource = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), 'main.ts'),
  'utf8',
);

describe('awardDesignSave', () => {
  beforeEach(async () => {
    // kit/profile.ts uses its in-memory fallback store in Node (no indexedDB).
    await putPlayer({ ...emptyPlayer(), coins: 20 });
  });

  it('awards exactly +5 coins (not 2*coins + 5) for a new design with existing balance', async () => {
    const awarded = await awardDesignSave(false, false);
    const player = await getPlayer();

    expect(awarded).toBe(true);
    expect(player.coins).toBe(20 + SAVE_DESIGN_COIN_REWARD);
    expect(player.coins).not.toBe(2 * 20 + SAVE_DESIGN_COIN_REWARD);
    expect(player.games[GAME_ID]?.plays).toBe(1);
    expect(playerErrors(player)).toEqual([]);
  });

  it('awards +5 coins on Save as new for an existing design', async () => {
    const awarded = await awardDesignSave(true, true);
    const player = await getPlayer();

    expect(awarded).toBe(true);
    expect(player.coins).toBe(25);
    expect(player.games[GAME_ID]?.plays).toBe(1);
  });

  it('awards +5 per consecutive new save without compounding', async () => {
    await awardDesignSave(false, false);
    await awardDesignSave(true, true);
    const player = await getPlayer();

    expect(player.coins).toBe(30);
    expect(player.games[GAME_ID]?.plays).toBe(2);
    expect(playerErrors(player)).toEqual([]);
  });

  it('skips coin award and play bump when updating an existing design', async () => {
    const recordSpy = vi.fn<typeof recordPlay>(recordPlay);
    const awarded = await awardDesignSave(false, true, recordSpy);
    const player = await getPlayer();

    expect(awarded).toBe(false);
    expect(recordSpy).not.toHaveBeenCalled();
    expect(player.coins).toBe(20);
    expect(player.games[GAME_ID]).toBeUndefined();
  });

  it('passes only the coin delta to recordPlay', async () => {
    const recordSpy = vi.fn<typeof recordPlay>(recordPlay);
    await awardDesignSave(true, false, recordSpy);

    expect(recordSpy).toHaveBeenCalledTimes(1);
    expect(recordSpy).toHaveBeenCalledWith(GAME_ID, { coins: SAVE_DESIGN_COIN_REWARD });
  });
});

describe('src/main.ts saveDesign reward wiring', () => {
  it('routes saveDesign through awardDesignSave without reading player.coins', () => {
    expect(mainSource).toContain('await awardDesignSave(asNew, wasExisting);');
    expect(mainSource).not.toMatch(/\bgetPlayer\b/);
    expect(mainSource).not.toMatch(/recordPlay\s*\([^)]*coins/);
    expect(mainSource).toContain('recordPlay(GAME_ID)');
  });
});
