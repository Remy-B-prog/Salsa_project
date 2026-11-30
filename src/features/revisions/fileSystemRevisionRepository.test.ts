import { describe, expect, it, vi } from 'vitest';
import { initializeLibrary, openLibrary } from '../library/libraryStorage';
import { createMemoryDirectory } from '../library/test/createMemoryDirectory';
import { FileSystemMovementRepository } from '../movements/fileSystemMovementRepository';
import { FileSystemRevisionRepository } from './fileSystemRevisionRepository';
import { getRevisionScore, type RevisionScore } from './model';

function createMovementRepository(directory: FileSystemDirectoryHandle) {
  return new FileSystemMovementRepository(directory, {
    createId: () => 'cross-body-lead',
    createMediaId: () => 'updated-media',
    now: () => '2026-10-23T12:00:00.000Z',
  });
}

describe('file system revision repository', () => {
  it('rates a legacy movement once per Paris revision week and replaces its score', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const movements = createMovementRepository(directory.handle);
    const imageFiles = Array.from(
      { length: 8 },
      (_, index) => new File(['image'], `${index + 1}.png`, { type: 'image/png' }),
    );
    const movement = await movements.create({
      name: 'Cross body lead',
      level: 2,
      notes: 'Keep the connection.',
      mastery: 'à travailler',
      handTag: 'main en face',
      timeSteps: [{ time: 1, description: 'Step forward.' }],
      schemaImages: imageFiles,
    });
    expect(getRevisionScore(movement)).toBe(1);
    let now = '2026-10-23T15:59:00.000Z'; // 17:59 in Paris, still the previous week.
    const revisions = new FileSystemRevisionRepository(directory.handle, { now: () => now });

    const firstRating = await revisions.rate(movement.id, 5);
    expect(firstRating).toMatchObject({ revisionScore: 5, lastReviewedWeek: '2026-10-16' });
    expect(getRevisionScore(firstRating)).toBe(5);
    await expect(revisions.rate(movement.id, 3)).rejects.toMatchObject({
      code: 'already-reviewed',
    });

    now = '2026-10-23T16:00:00.000Z'; // Friday 18:00 in Paris.
    const secondRating = await revisions.rate(movement.id, 1);
    expect(secondRating).toMatchObject({ revisionScore: 1, lastReviewedWeek: '2026-10-23' });
    expect(secondRating.name).toBe(movement.name);
    expect(secondRating.notes).toBe(movement.notes);
    expect(secondRating.mastery).toBe(movement.mastery);
    expect(secondRating.handTag).toBe(movement.handTag);
    expect(secondRating.timeSteps).toEqual(movement.timeSteps);
    expect(secondRating.schemaImagePaths).toEqual(movement.schemaImagePaths);
    expect(directory.readFile('images/cross-body-lead/1.png')).toBe('image');

    const edited = await movements.update(movement.id, {
      name: 'Cross body lead revisited',
      level: movement.level,
      notes: movement.notes,
      mastery: movement.mastery,
      handTag: movement.handTag,
      timeSteps: movement.timeSteps,
      schemaImages: movement.schemaImagePaths.map((path) => ({ kind: 'existing', path })),
    });
    expect(edited.revisionScore).toBe(1);
    expect(edited.lastReviewedWeek).toBe('2026-10-23');
    await expect(revisions.rate(movement.id, 4)).rejects.toMatchObject({
      code: 'already-reviewed',
    });
    await expect(movements.getById(movement.id)).resolves.toEqual(edited);
    expect((await openLibrary(directory.handle)).movements).toEqual([edited]);
  });

  it.each([0, 1.5, 6, '2'])(
    'refuses an invalid rating without changing the movement',
    async (rating) => {
      const directory = createMemoryDirectory();
      await initializeLibrary(directory.handle);
      const movements = createMovementRepository(directory.handle);
      const movement = await movements.create({
        name: 'Basic step',
        level: 1,
        notes: 'Keep time.',
      });
      const revisions = new FileSystemRevisionRepository(directory.handle);

      await expect(revisions.rate(movement.id, rating as RevisionScore)).rejects.toThrow(
        'La note doit etre comprise entre 1 et 5.',
      );
      await expect(movements.getById(movement.id)).resolves.toEqual(movement);
    },
  );

  it('does not lock a rating when writing fails and permits a retry', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const movements = createMovementRepository(directory.handle);
    const movement = await movements.create({ name: 'Basic step', level: 1, notes: 'Keep time.' });
    const revisions = new FileSystemRevisionRepository(directory.handle);
    const getFileHandle = directory.handle.getFileHandle.bind(directory.handle);
    const failure = vi
      .spyOn(directory.handle, 'getFileHandle')
      .mockImplementation(async (name, options) => {
        if (name === 'library.json' && options?.create) {
          throw new Error('Ecriture impossible.');
        }

        return getFileHandle(name, options);
      });

    await expect(revisions.rate(movement.id, 4)).rejects.toThrow('Ecriture impossible.');
    failure.mockRestore();
    await expect(movements.getById(movement.id)).resolves.toEqual(movement);
    await expect(revisions.rate(movement.id, 4)).resolves.toMatchObject({ revisionScore: 4 });
  });

  it('rejects invalid stored scores and week identifiers', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const movements = createMovementRepository(directory.handle);
    const movement = await movements.create({ name: 'Basic step', level: 1, notes: 'Keep time.' });

    directory.writeFile(
      'library.json',
      JSON.stringify({ version: 1, movements: [{ ...movement, revisionScore: 6 }] }),
    );
    await expect(movements.getById(movement.id)).rejects.toThrow(
      'Le score de revision est invalide.',
    );

    directory.writeFile(
      'library.json',
      JSON.stringify({ version: 1, movements: [{ ...movement, lastReviewedWeek: '2026-10-22' }] }),
    );
    await expect(movements.getById(movement.id)).rejects.toThrow(
      'La derniere semaine de revision est invalide.',
    );
  });
});
