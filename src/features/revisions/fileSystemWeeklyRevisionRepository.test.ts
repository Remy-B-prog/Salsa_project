import { describe, expect, it, vi } from 'vitest';
import { initializeLibrary, openLibrary, writeLibrary } from '../library/libraryStorage';
import { createMemoryDirectory } from '../library/test/createMemoryDirectory';
import { FileSystemMovementRepository } from '../movements/fileSystemMovementRepository';
import type { Movement } from '../movements/model';
import { FileSystemRevisionRepository } from './fileSystemRevisionRepository';
import { FileSystemWeeklyRevisionRepository } from './fileSystemWeeklyRevisionRepository';

function movement(id: string): Movement {
  return {
    id,
    name: id,
    level: 1,
    notes: 'Keep the rhythm.',
    schemaImagePaths: [],
    createdAt: '2026-10-23T12:00:00.000Z',
  };
}

async function createLibrary(count: number) {
  const directory = createMemoryDirectory();
  await initializeLibrary(directory.handle);
  await writeLibrary(directory.handle, {
    version: 1,
    movements: Array.from({ length: count }, (_, index) => movement(`move-${index + 1}`)),
  });
  return directory;
}

describe('weekly revision repository', () => {
  it('keeps ten proposals stable through reconnecting and rating, then excludes them for one week', async () => {
    const directory = await createLibrary(15);
    let now = new Date('2026-01-09T17:00:00.000Z');
    const options = { now: () => now, random: () => 0 };
    const repository = new FileSystemWeeklyRevisionRepository(directory.handle, options);

    const first = await repository.getProposal();
    expect(first.weekId).toBe('2026-01-09');
    expect(first.totalMovements).toBe(15);
    expect(first.movements.map(({ id }) => id)).toEqual(
      Array.from({ length: 10 }, (_, index) => `move-${index + 1}`),
    );
    const saved = directory.readFile('library.json');
    expect(
      await new FileSystemWeeklyRevisionRepository(directory.handle, options).getProposal(),
    ).toEqual(first);
    expect(directory.readFile('library.json')).toBe(saved);

    await new FileSystemRevisionRepository(directory.handle, {
      now: () => now.toISOString(),
    }).rate('move-1', 5);
    const afterRating = await repository.getProposal();
    expect(afterRating.movements.map(({ id }) => id)).toEqual(first.movements.map(({ id }) => id));
    expect(afterRating.movements[0].revisionScore).toBe(5);

    now = new Date('2026-01-16T17:00:00.000Z');
    const second = await repository.getProposal();
    expect(second.movements.map(({ id }) => id)).toEqual([
      'move-11',
      'move-12',
      'move-13',
      'move-14',
      'move-15',
    ]);
    expect((await openLibrary(directory.handle)).weeklyRevisions).toEqual({
      current: { weekId: '2026-01-16', movementIds: second.movements.map(({ id }) => id) },
      previous: { weekId: '2026-01-09', movementIds: first.movements.map(({ id }) => id) },
    });

    now = new Date('2026-01-23T17:00:00.000Z');
    const third = await repository.getProposal();
    expect(third.movements.map(({ id }) => id)).toEqual(first.movements.map(({ id }) => id));
  });

  it('persists an empty week and lets all movements return the following week', async () => {
    const directory = await createLibrary(10);
    let now = new Date('2026-01-09T17:00:00.000Z');
    const repository = new FileSystemWeeklyRevisionRepository(directory.handle, {
      now: () => now,
      random: () => 0,
    });

    expect((await repository.getProposal()).movements).toHaveLength(10);
    now = new Date('2026-01-16T17:00:00.000Z');
    expect((await repository.getProposal()).movements).toEqual([]);
    expect((await openLibrary(directory.handle)).weeklyRevisions?.current.movementIds).toEqual([]);
    now = new Date('2026-01-23T17:00:00.000Z');
    expect((await repository.getProposal()).movements).toHaveLength(10);
  });

  it('does not exclude a selection older than the immediately preceding week', async () => {
    const directory = await createLibrary(1);
    let now = new Date('2026-01-09T17:00:00.000Z');
    const repository = new FileSystemWeeklyRevisionRepository(directory.handle, {
      now: () => now,
      random: () => 0,
    });

    await repository.getProposal();
    now = new Date('2026-01-23T17:00:00.000Z');
    expect((await repository.getProposal()).movements.map(({ id }) => id)).toEqual(['move-1']);
    expect((await openLibrary(directory.handle)).weeklyRevisions?.previous).toBeUndefined();
  });

  it('does not replace removed movements or add newly created ones during the current week', async () => {
    const directory = await createLibrary(2);
    let now = new Date('2026-01-09T17:00:00.000Z');
    const repository = new FileSystemWeeklyRevisionRepository(directory.handle, {
      now: () => now,
      random: () => 0,
    });
    const movements = new FileSystemMovementRepository(directory.handle, {
      createId: () => 'new-move',
    });
    const first = await repository.getProposal();

    await movements.delete('move-1');
    await movements.create({ name: 'new-move', level: 1, notes: 'A new movement.' });
    await movements.update('move-2', {
      name: 'move-2 updated',
      level: 1,
      notes: 'Still here.',
    });

    const sameWeek = await repository.getProposal();
    expect(sameWeek.movements.map(({ id }) => id)).toEqual(['move-2']);
    expect(sameWeek.movements[0].name).toBe('move-2 updated');
    expect(sameWeek.totalMovements).toBe(2);
    expect((await openLibrary(directory.handle)).weeklyRevisions?.current.movementIds).toEqual(
      first.movements.map(({ id }) => id),
    );

    now = new Date('2026-01-16T17:00:00.000Z');
    expect((await repository.getProposal()).movements.map(({ id }) => id)).toEqual(['new-move']);
  });

  it('keeps each library independent and retries after a failed write', async () => {
    const firstDirectory = await createLibrary(1);
    const secondDirectory = await createLibrary(2);
    const options = { now: () => new Date('2026-01-09T17:00:00.000Z'), random: () => 0 };
    const first = new FileSystemWeeklyRevisionRepository(firstDirectory.handle, options);
    const second = new FileSystemWeeklyRevisionRepository(secondDirectory.handle, options);
    const getFileHandle = firstDirectory.handle.getFileHandle.bind(firstDirectory.handle);
    const failure = vi
      .spyOn(firstDirectory.handle, 'getFileHandle')
      .mockImplementation(async (name, fileOptions) => {
        if (name === 'library.json' && fileOptions?.create) {
          throw new Error('Ecriture impossible.');
        }
        return getFileHandle(name, fileOptions);
      });

    await expect(first.getProposal()).rejects.toThrow('Ecriture impossible.');
    failure.mockRestore();
    expect((await openLibrary(firstDirectory.handle)).weeklyRevisions).toBeUndefined();
    expect((await first.getProposal()).movements).toHaveLength(1);
    expect((await second.getProposal()).movements).toHaveLength(2);
    expect(
      (await openLibrary(secondDirectory.handle)).weeklyRevisions?.current.movementIds,
    ).toEqual(['move-1', 'move-2']);
  });

  it('follows the Paris Friday boundary before and after daylight-saving time', async () => {
    const directory = await createLibrary(1);
    let now = new Date('2026-04-03T15:59:00.000Z');
    const repository = new FileSystemWeeklyRevisionRepository(directory.handle, {
      now: () => now,
      random: () => 0,
    });

    expect((await repository.getProposal()).weekId).toBe('2026-03-27');
    now = new Date('2026-04-03T16:00:00.000Z');
    const next = await repository.getProposal();
    expect(next.weekId).toBe('2026-04-03');
    expect(next.movements).toEqual([]);
  });
});
