import {
  openLibrary,
  writeLibrary,
  type WeeklyRevisionSelection,
  type WeeklyRevisions,
} from '../library/libraryStorage';
import type { Movement } from '../movements/model';
import { parseMovement } from '../movements/validation';
import { drawWeeklyMovementIds } from './drawWeeklyMovements';
import { getPreviousRevisionWeekId, getRevisionWeekId } from './revisionWeek';

export type WeeklyProposal = {
  weekId: string;
  movements: Movement[];
  totalMovements: number;
  selectedCount: number;
};

type WeeklyRevisionOptions = {
  now?: () => Date;
  random?: () => number;
};

export class FileSystemWeeklyRevisionRepository {
  private readonly now: () => Date;
  private readonly random: () => number;

  constructor(
    private readonly directory: FileSystemDirectoryHandle,
    options: WeeklyRevisionOptions = {},
  ) {
    this.now = options.now ?? (() => new Date());
    this.random = options.random ?? Math.random;
  }

  async getProposal(): Promise<WeeklyProposal> {
    const library = await openLibrary(this.directory);
    const movements = library.movements.map(parseMovement);
    const weekId = getRevisionWeekId(this.now());
    const savedSelection = library.weeklyRevisions?.current;

    if (savedSelection?.weekId === weekId) {
      return proposalFor(savedSelection, movements);
    }

    const previousWeekId = getPreviousRevisionWeekId(weekId);
    const previous = savedSelection?.weekId === previousWeekId ? savedSelection : undefined;
    const current: WeeklyRevisionSelection = {
      weekId,
      movementIds: drawWeeklyMovementIds(movements, previous?.movementIds ?? [], this.random),
    };
    const weeklyRevisions: WeeklyRevisions = {
      current,
      ...(previous ? { previous } : {}),
    };

    await writeLibrary(this.directory, { ...library, weeklyRevisions });
    return proposalFor(current, movements);
  }
}

function proposalFor(selection: WeeklyRevisionSelection, movements: Movement[]): WeeklyProposal {
  const byId = new Map(movements.map((movement) => [movement.id, movement]));

  return {
    weekId: selection.weekId,
    movements: selection.movementIds.flatMap((id) => {
      const movement = byId.get(id);
      return movement ? [movement] : [];
    }),
    totalMovements: movements.length,
    selectedCount: selection.movementIds.length,
  };
}
