import { openLibrary, writeLibrary } from '../library/libraryStorage';
import type { Movement } from '../movements/model';
import { parseMovement, MovementValidationError } from '../movements/validation';
import { isRevisionScore, type RevisionScore } from './model';
import { getRevisionWeekId } from './revisionWeek';

type RevisionRepositoryOptions = {
  now?: () => string;
};

export class FileSystemRevisionRepository {
  private readonly now: () => string;

  constructor(
    private readonly directory: FileSystemDirectoryHandle,
    options: RevisionRepositoryOptions = {},
  ) {
    this.now = options.now ?? (() => new Date().toISOString());
  }

  async rate(id: string, rating: RevisionScore): Promise<Movement> {
    if (!isRevisionScore(rating)) {
      throw new MovementValidationError('La note doit etre comprise entre 1 et 5.');
    }

    const library = await openLibrary(this.directory);
    const movements = library.movements.map(parseMovement);
    const movement = movements.find((item) => item.id === id);

    if (!movement) {
      throw new RevisionRepositoryError('not-found', 'Le mouvement a noter est introuvable.');
    }

    const weekId = getRevisionWeekId(new Date(this.now()));

    if (movement.lastReviewedWeek === weekId) {
      throw new RevisionRepositoryError(
        'already-reviewed',
        'Ce mouvement a deja ete evalue cette semaine.',
      );
    }

    const ratedMovement: Movement = {
      ...movement,
      revisionScore: rating,
      lastReviewedWeek: weekId,
    };
    await writeLibrary(this.directory, {
      ...library,
      movements: movements.map((item) => (item.id === id ? ratedMovement : item)),
    });

    return ratedMovement;
  }
}

export class RevisionRepositoryError extends Error {
  constructor(
    public readonly code: 'not-found' | 'already-reviewed',
    message: string,
  ) {
    super(message);
    this.name = 'RevisionRepositoryError';
  }
}
