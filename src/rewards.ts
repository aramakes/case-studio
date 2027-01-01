import { recordPlay } from '../kit/profile.ts';

export const GAME_ID = 'case_studio';
export const SAVE_DESIGN_COIN_REWARD = 5;

/**
 * Awards coins when saving a brand-new design (or "Save as new").
 * `recordPlay()` delegates to `touch()` in `schemas/profile.ts`, which adds
 * `patch.coins` as a delta to `player.coins`; pass the reward delta directly.
 */
export async function awardDesignSave(
  asNew: boolean,
  wasExisting: boolean,
  record: typeof recordPlay = recordPlay,
): Promise<boolean> {
  if (!asNew && wasExisting) return false;
  await record(GAME_ID, { coins: SAVE_DESIGN_COIN_REWARD });
  return true;
}
