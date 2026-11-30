import type { Movement } from '../movements/model';
import { getRevisionScore } from './model';

export function drawWeeklyMovementIds(
  movements: readonly Movement[],
  previousWeekIds: readonly string[],
  random: () => number = Math.random,
): string[] {
  const excludedIds = new Set(previousWeekIds);
  const seenIds = new Set<string>();
  const candidates = movements.filter((movement) => {
    if (excludedIds.has(movement.id) || seenIds.has(movement.id)) {
      return false;
    }

    seenIds.add(movement.id);
    return true;
  });
  const selection: string[] = [];

  while (selection.length < 10 && candidates.length > 0) {
    const totalWeight = candidates.reduce((total, movement) => {
      return total + 6 - getRevisionScore(movement);
    }, 0);
    const roll = random();

    if (!Number.isFinite(roll) || roll < 0 || roll >= 1) {
      throw new RangeError('Le tirage aleatoire doit etre compris entre 0 inclus et 1 exclu.');
    }

    let cumulativeWeight = 0;
    const selectedIndex = candidates.findIndex((movement) => {
      cumulativeWeight += 6 - getRevisionScore(movement);
      return roll * totalWeight < cumulativeWeight;
    });
    const [selected] = candidates.splice(selectedIndex, 1);
    selection.push(selected.id);
  }

  return selection;
}
