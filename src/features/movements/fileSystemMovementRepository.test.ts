import { describe, expect, it } from 'vitest';
import { initializeLibrary, openLibrary } from '../library/libraryStorage';
import { createMemoryDirectory } from '../library/test/createMemoryDirectory';
import { FileSystemMovementRepository } from './fileSystemMovementRepository';
import type { CreateMovementInput, HandTag, Level, MasteryLevel } from './model';

const schemaImages = Array.from(
  { length: 8 },
  (_, index) => new File([`image-${index + 1}`], `source-${index + 1}.png`, { type: 'image/png' }),
);

const invalidInputs: { name: string; input: CreateMovementInput; message: string }[] = [
  {
    name: 'does not accept an empty name',
    input: {
      name: ' ',
      level: 1,
      notes: 'Keep the timing.',
      video: { kind: 'external-url', url: 'https://example.com/video' },
    },
    message: 'Le nom du mouvement est obligatoire.',
  },
  {
    name: 'does not accept a level outside the allowed range',
    input: {
      name: 'Basic step',
      level: 5 as Level,
      notes: 'Keep the timing.',
      video: { kind: 'external-url', url: 'https://example.com/video' },
    },
    message: 'Le niveau doit etre compris entre 1 et 4.',
  },
  {
    name: 'does not accept empty notes',
    input: {
      name: 'Basic step',
      level: 1,
      notes: ' ',
      video: { kind: 'external-url', url: 'https://example.com/video' },
    },
    message: 'Les notes du mouvement sont obligatoires.',
  },
  {
    name: 'does not accept an incomplete schema',
    input: {
      name: 'Basic step',
      level: 1,
      notes: 'Keep the timing.',
      schemaImages: schemaImages.slice(0, 7),
    },
    message: 'Un schema doit contenir exactement huit images.',
  },
  {
    name: 'does not accept a schema containing a non-image file',
    input: {
      name: 'Basic step',
      level: 1,
      notes: 'Keep the timing.',
      schemaImages: [
        ...schemaImages.slice(0, 7),
        new File(['text'], 'notes.txt', { type: 'text/plain' }),
      ],
    },
    message: 'Chaque element du schema doit etre une image.',
  },
  {
    name: 'does not accept an invalid external video URL',
    input: {
      name: 'Basic step',
      level: 1,
      notes: 'Keep the timing.',
      video: { kind: 'external-url', url: 'ftp://example.com/video' },
    },
    message: 'L URL video doit utiliser http ou https.',
  },
  {
    name: 'does not accept a non-video local file',
    input: {
      name: 'Basic step',
      level: 1,
      notes: 'Keep the timing.',
      video: {
        kind: 'local-file',
        file: new File(['text'], 'notes.txt', { type: 'text/plain' }),
      },
    },
    message: 'Le fichier choisi doit etre une video.',
  },
  {
    name: 'does not accept an unknown mastery level',
    input: {
      name: 'Basic step',
      level: 1,
      notes: 'Keep the timing.',
      mastery: 'unknown' as MasteryLevel,
    },
    message: 'Le niveau de maitrise est invalide.',
  },
  {
    name: 'does not accept an unknown hand tag',
    input: {
      name: 'Basic step',
      level: 1,
      notes: 'Keep the timing.',
      handTag: 'unknown' as HandTag,
    },
    message: 'Le tag de mains est invalide.',
  },
  {
    name: 'does not accept a time outside the range 1 to 24',
    input: {
      name: 'Basic step',
      level: 1,
      notes: 'Keep the timing.',
      timeSteps: [{ time: 25, description: 'Too late' }],
    },
    message: 'Les temps du mouvement sont invalides.',
  },
  {
    name: 'does not accept a duplicate time',
    input: {
      name: 'Basic step',
      level: 1,
      notes: 'Keep the timing.',
      timeSteps: [
        { time: 1, description: 'Step forward' },
        { time: 1, description: 'Step back' },
      ],
    },
    message: 'Les temps du mouvement sont invalides.',
  },
  {
    name: 'does not accept an empty time description',
    input: {
      name: 'Basic step',
      level: 1,
      notes: 'Keep the timing.',
      timeSteps: [{ time: 1, description: '  ' }],
    },
    message: 'Les temps du mouvement sont invalides.',
  },
];

function createRepository(directory: FileSystemDirectoryHandle) {
  return new FileSystemMovementRepository(directory, {
    createId: () => 'cross-body-lead',
    createMediaId: () => 'updated-media',
    now: () => '2026-10-23T12:00:00.000Z',
  });
}

describe('file system movement repository', () => {
  it('creates a movement, copies its media, and persists relative paths', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);

    const movement = await repository.create({
      name: ' Cross body lead ',
      level: 2,
      notes: ' Guide the follower across the line. ',
      schemaImages,
      video: {
        kind: 'local-file',
        file: new File(['video'], 'demo.webm', { type: 'video/webm' }),
      },
    });

    expect(movement).toEqual({
      id: 'cross-body-lead',
      name: 'Cross body lead',
      level: 2,
      notes: 'Guide the follower across the line.',
      schemaImagePaths: [
        'images/cross-body-lead/1.png',
        'images/cross-body-lead/2.png',
        'images/cross-body-lead/3.png',
        'images/cross-body-lead/4.png',
        'images/cross-body-lead/5.png',
        'images/cross-body-lead/6.png',
        'images/cross-body-lead/7.png',
        'images/cross-body-lead/8.png',
      ],
      video: {
        kind: 'local-file',
        path: 'videos/cross-body-lead/video.webm',
        mimeType: 'video/webm',
      },
      createdAt: '2026-10-23T12:00:00.000Z',
    });
    expect(directory.readFile('images/cross-body-lead/1.png')).toBe('image-1');
    expect(directory.readFile('videos/cross-body-lead/video.webm')).toBe('video');
    await expect(openLibrary(directory.handle)).resolves.toEqual({
      version: 1,
      movements: [movement],
    });
  });

  it('keeps an external URL without writing a video file', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);

    const movement = await repository.create({
      name: 'Dile que no',
      level: 3,
      notes: 'Return to the open position.',
      video: { kind: 'external-url', url: 'https://example.com/dile-que-no' },
    });

    expect(movement.video).toEqual({
      kind: 'external-url',
      url: 'https://example.com/dile-que-no',
    });
    expect(directory.hasDirectory('videos/cross-body-lead')).toBe(false);
  });

  it('creates a movement with a local video and no schema', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);

    const movement = await repository.create({
      name: 'Enchufla',
      level: 2,
      notes: 'Keep the connection through the turn.',
      video: {
        kind: 'local-file',
        file: new File(['video'], 'enchufla.mp4', { type: 'video/mp4' }),
      },
    });

    expect(movement.schemaImagePaths).toEqual([]);
    expect(movement.video).toEqual({
      kind: 'local-file',
      path: 'videos/cross-body-lead/video.mp4',
      mimeType: 'video/mp4',
    });
    expect(directory.readFile('videos/cross-body-lead/video.mp4')).toBe('video');
  });

  it('creates a movement without visual media', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);

    const movement = await repository.create({
      name: 'Body movement',
      level: 1,
      notes: 'Practice the weight transfer.',
    });

    expect(movement).toEqual({
      id: 'cross-body-lead',
      name: 'Body movement',
      level: 1,
      notes: 'Practice the weight transfer.',
      schemaImagePaths: [],
      createdAt: '2026-10-23T12:00:00.000Z',
    });
    expect(directory.hasDirectory('images/cross-body-lead')).toBe(false);
    expect(directory.hasDirectory('videos/cross-body-lead')).toBe(false);
    await expect(repository.getById(movement.id)).resolves.toEqual(movement);
  });

  it('persists sparse descriptions in numeric time order independently of the schema', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);

    const movement = await repository.create({
      name: 'Inside turn',
      level: 2,
      notes: 'Keep the connection.',
      timeSteps: [
        { time: 18, description: ' Finish the turn. ' },
        { time: 1, description: ' Step forward. ' },
      ],
    });

    expect(movement.timeSteps).toEqual([
      { time: 1, description: 'Step forward.' },
      { time: 18, description: 'Finish the turn.' },
    ]);
    expect(movement.schemaImagePaths).toEqual([]);
    expect((await openLibrary(directory.handle)).movements).toEqual([movement]);
    await expect(repository.getById(movement.id)).resolves.toEqual(movement);
  });

  it('keeps descriptions for repeated counts distinct across three cycles', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);

    const movement = await repository.create({
      name: 'Three cycles',
      level: 2,
      notes: 'Repeat the count.',
      timeSteps: [
        { time: 17, description: 'Third count one.' },
        { time: 9, description: 'Second count one.' },
        { time: 1, description: 'First count one.' },
        { time: 24, description: 'Last count eight.' },
      ],
    });

    expect(movement.timeSteps).toEqual([
      { time: 1, description: 'First count one.' },
      { time: 9, description: 'Second count one.' },
      { time: 17, description: 'Third count one.' },
      { time: 24, description: 'Last count eight.' },
    ]);
    await expect(repository.getById(movement.id)).resolves.toEqual(movement);
    expect((await openLibrary(directory.handle)).movements).toEqual([movement]);

    const changed = await repository.update(movement.id, {
      name: movement.name,
      level: movement.level,
      notes: movement.notes,
      timeSteps: movement.timeSteps?.map((step) =>
        step.time === 9 ? { ...step, description: 'Second count one revised.' } : step,
      ),
    });

    expect(changed.timeSteps?.find((step) => step.time === 1)?.description).toBe(
      'First count one.',
    );
    expect(changed.timeSteps?.find((step) => step.time === 9)?.description).toBe(
      'Second count one revised.',
    );
  });

  it('updates and removes time descriptions without changing existing media or tags', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({
      name: 'Inside turn',
      level: 2,
      notes: 'Keep the connection.',
      mastery: 'à travailler',
      handTag: 'main en face',
      timeSteps: [{ time: 1, description: 'Prepare.' }],
      schemaImages,
    });
    const existingImages = movement.schemaImagePaths.map((path) => ({
      kind: 'existing' as const,
      path,
    }));

    const updated = await repository.update(movement.id, {
      name: movement.name,
      level: movement.level,
      notes: movement.notes,
      mastery: movement.mastery,
      handTag: movement.handTag,
      timeSteps: [
        { time: 18, description: 'Finish.' },
        { time: 1, description: 'Start.' },
      ],
      schemaImages: existingImages,
    });

    expect(updated.timeSteps).toEqual([
      { time: 1, description: 'Start.' },
      { time: 18, description: 'Finish.' },
    ]);
    expect(updated.mastery).toBe(movement.mastery);
    expect(updated.handTag).toBe(movement.handTag);
    expect(directory.readFile('images/cross-body-lead/1.png')).toBe('image-1');

    const cleared = await repository.update(movement.id, {
      name: movement.name,
      level: movement.level,
      notes: movement.notes,
      mastery: movement.mastery,
      handTag: movement.handTag,
      schemaImages: existingImages,
    });

    expect(cleared).not.toHaveProperty('timeSteps');
    expect(directory.readFile('images/cross-body-lead/1.png')).toBe('image-1');
    expect((await openLibrary(directory.handle)).movements).toEqual([cleared]);
  });

  it('keeps a legacy movement without time descriptions unchanged on update', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({ name: 'Basic step', level: 1, notes: 'Keep time.' });

    const updated = await repository.update(movement.id, {
      name: movement.name,
      level: movement.level,
      notes: 'Keep the rhythm.',
    });

    expect(updated).not.toHaveProperty('timeSteps');
    await expect(repository.getById(movement.id)).resolves.toEqual(updated);
  });

  it.each([
    { timeSteps: [{ time: 0, description: 'Too early' }] },
    { timeSteps: [{ time: 1.5, description: 'Between counts' }] },
    {
      timeSteps: [
        { time: 1, description: 'Ready' },
        { time: 1, description: 'Duplicate' },
      ],
    },
    { timeSteps: [{ time: 1, description: '' }] },
  ])('rejects invalid time descriptions on update and reading', async ({ timeSteps }) => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({ name: 'Basic step', level: 1, notes: 'Keep time.' });

    await expect(
      repository.update(movement.id, {
        name: movement.name,
        level: movement.level,
        notes: movement.notes,
        timeSteps,
      }),
    ).rejects.toThrow('Les temps du mouvement sont invalides.');
    expect((await openLibrary(directory.handle)).movements).toEqual([movement]);

    directory.writeFile(
      'library.json',
      JSON.stringify({ version: 1, movements: [{ ...movement, timeSteps }] }),
    );
    await expect(repository.getById(movement.id)).rejects.toThrow(
      'Les temps du mouvement sont invalides.',
    );
  });

  it('persists one mastery level and removes it without touching existing media', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);

    const movement = await repository.create({
      name: 'Inside turn',
      level: 2,
      notes: 'Keep the connection.',
      mastery: 'à travailler',
      schemaImages,
    });

    expect(movement.mastery).toBe('à travailler');
    expect((await openLibrary(directory.handle)).movements).toEqual([movement]);
    await expect(repository.getById(movement.id)).resolves.toEqual(movement);

    const updated = await repository.update(movement.id, {
      name: movement.name,
      level: movement.level,
      notes: movement.notes,
      mastery: 'maitrisé',
      schemaImages: movement.schemaImagePaths.map((path) => ({ kind: 'existing', path })),
    });

    expect(updated.mastery).toBe('maitrisé');
    expect(directory.readFile('images/cross-body-lead/1.png')).toBe('image-1');

    const cleared = await repository.update(movement.id, {
      name: movement.name,
      level: movement.level,
      notes: movement.notes,
      schemaImages: movement.schemaImagePaths.map((path) => ({ kind: 'existing', path })),
    });

    expect(cleared).not.toHaveProperty('mastery');
    expect((await openLibrary(directory.handle)).movements).toEqual([cleared]);
    expect(directory.readFile('images/cross-body-lead/1.png')).toBe('image-1');
  });

  it('keeps a legacy movement without mastery unchanged when it is read and updated', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({
      name: 'Basic step',
      level: 1,
      notes: 'Keep the rhythm.',
    });

    expect(movement).not.toHaveProperty('mastery');
    await expect(repository.getById(movement.id)).resolves.toEqual(movement);
    const updated = await repository.update(movement.id, {
      name: 'Basic step revisited',
      level: movement.level,
      notes: movement.notes,
    });

    expect(updated).not.toHaveProperty('mastery');
    expect((await openLibrary(directory.handle)).movements).toEqual([updated]);
  });

  it('rejects invalid mastery from stored movements and update inputs', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({
      name: 'Inside turn',
      level: 2,
      notes: 'Keep the connection.',
    });

    await expect(
      repository.update(movement.id, {
        name: movement.name,
        level: movement.level,
        notes: movement.notes,
        mastery: 'unknown' as MasteryLevel,
      }),
    ).rejects.toThrow('Le niveau de maitrise est invalide.');
    expect((await openLibrary(directory.handle)).movements).toEqual([movement]);

    directory.writeFile(
      'library.json',
      JSON.stringify({ version: 1, movements: [{ ...movement, mastery: 'unknown' }] }),
    );
    await expect(repository.getById(movement.id)).rejects.toThrow(
      'Le niveau de maitrise est invalide.',
    );
  });

  it('persists one hand tag and clears it without changing mastery or local media', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({
      name: 'Inside turn',
      level: 2,
      notes: 'Keep the connection.',
      mastery: 'à travailler',
      handTag: 'Main droite Main droite',
      schemaImages,
    });

    expect((await openLibrary(directory.handle)).movements).toEqual([movement]);
    await expect(repository.getById(movement.id)).resolves.toEqual(movement);

    const updated = await repository.update(movement.id, {
      name: movement.name,
      level: movement.level,
      notes: movement.notes,
      mastery: movement.mastery,
      handTag: 'main en face',
      schemaImages: movement.schemaImagePaths.map((path) => ({ kind: 'existing', path })),
    });

    expect(updated.handTag).toBe('main en face');
    expect(updated.mastery).toBe('à travailler');

    const cleared = await repository.update(movement.id, {
      name: movement.name,
      level: movement.level,
      notes: movement.notes,
      mastery: movement.mastery,
      schemaImages: movement.schemaImagePaths.map((path) => ({ kind: 'existing', path })),
    });

    expect(cleared).not.toHaveProperty('handTag');
    expect(cleared.mastery).toBe('à travailler');
    expect(directory.readFile('images/cross-body-lead/1.png')).toBe('image-1');
    expect((await openLibrary(directory.handle)).movements).toEqual([cleared]);
  });

  it('keeps legacy movements without a hand tag unchanged on update', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({
      name: 'Basic step',
      level: 1,
      notes: 'Keep the rhythm.',
    });

    const updated = await repository.update(movement.id, {
      name: movement.name,
      level: movement.level,
      notes: 'Keep the connection.',
    });

    expect(updated).not.toHaveProperty('handTag');
    await expect(repository.getById(movement.id)).resolves.toEqual(updated);
  });

  it('rejects invalid hand tags on update and when reading a stored movement', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({
      name: 'Inside turn',
      level: 2,
      notes: 'Keep the connection.',
    });

    await expect(
      repository.update(movement.id, {
        name: movement.name,
        level: movement.level,
        notes: movement.notes,
        handTag: 'unknown' as HandTag,
      }),
    ).rejects.toThrow('Le tag de mains est invalide.');
    expect((await openLibrary(directory.handle)).movements).toEqual([movement]);

    directory.writeFile(
      'library.json',
      JSON.stringify({ version: 1, movements: [{ ...movement, handTag: ['main en face'] }] }),
    );
    await expect(repository.getById(movement.id)).rejects.toThrow('Le tag de mains est invalide.');
  });

  it('retrieves a movement by id and lists movements by level', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({
      name: 'Inside turn',
      level: 2,
      notes: 'Prepare on counts one and two.',
      schemaImages,
    });

    await expect(repository.getById(movement.id)).resolves.toEqual(movement);
    await expect(repository.getById('missing')).resolves.toBeUndefined();
    await expect(repository.listByLevel(2)).resolves.toEqual([movement]);
    await expect(repository.listByLevel(1)).resolves.toEqual([]);
  });

  it('removes a movement and its local media', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({
      name: 'Cross body lead',
      level: 2,
      notes: 'Guide the follower across the line.',
      schemaImages,
      video: {
        kind: 'local-file',
        file: new File(['video'], 'demo.webm', { type: 'video/webm' }),
      },
    });

    await expect(repository.delete(movement.id)).resolves.toEqual({ cleanupPending: false });
    await expect(repository.getById(movement.id)).resolves.toBeUndefined();
    expect(directory.hasDirectory('images/cross-body-lead')).toBe(false);
    expect(directory.hasDirectory('videos/cross-body-lead')).toBe(false);
  });

  it('keeps a failed media cleanup pending while removing the movement', async () => {
    const directory = createMemoryDirectory({
      failRemoving: (path) => path === 'videos/cross-body-lead',
    });
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({
      name: 'Cross body lead',
      level: 2,
      notes: 'Guide the follower across the line.',
      video: {
        kind: 'local-file',
        file: new File(['video'], 'demo.webm', { type: 'video/webm' }),
      },
    });

    await expect(repository.delete(movement.id)).resolves.toEqual({ cleanupPending: true });
    await expect(repository.getById(movement.id)).resolves.toBeUndefined();
    await expect(openLibrary(directory.handle)).resolves.toMatchObject({
      pendingMediaCleanups: [{ paths: ['videos/cross-body-lead'] }],
    });
  });

  it('does not schedule local cleanup for an external video', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({
      name: 'Dile que no',
      level: 3,
      notes: 'Return to the open position.',
      video: { kind: 'external-url', url: 'https://example.com/dile-que-no' },
    });

    await expect(repository.delete(movement.id)).resolves.toEqual({ cleanupPending: false });
    await expect(openLibrary(directory.handle)).resolves.toEqual({ version: 1, movements: [] });
  });

  it('updates a movement while retaining unchanged media and replacing only changed media', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({
      name: 'Cross body lead',
      level: 2,
      notes: 'Guide the follower across the line.',
      schemaImages,
      video: {
        kind: 'local-file',
        file: new File(['old video'], 'demo.webm', { type: 'video/webm' }),
      },
    });
    const replacementImage = new File(['replacement image'], 'replacement.jpg', {
      type: 'image/jpeg',
    });
    const replacementVideo = new File(['replacement video'], 'replacement.mp4', {
      type: 'video/mp4',
    });

    const updatedMovement = await repository.update(movement.id, {
      name: 'Cross body lead with turn',
      level: 3,
      notes: 'Guide the follower, then turn.',
      schemaImages: [
        ...movement.schemaImagePaths
          .slice(0, 7)
          .map((path) => ({ kind: 'existing' as const, path })),
        { kind: 'new', file: replacementImage },
      ],
      video: { kind: 'local-file', file: replacementVideo },
    });

    expect(updatedMovement).toMatchObject({
      id: movement.id,
      name: 'Cross body lead with turn',
      level: 3,
      notes: 'Guide the follower, then turn.',
      schemaImagePaths: [
        ...movement.schemaImagePaths.slice(0, 7),
        'images/cross-body-lead/updated-media-8.jpg',
      ],
      video: {
        kind: 'local-file',
        path: 'videos/cross-body-lead/video-updated-media.mp4',
        mimeType: 'video/mp4',
      },
      createdAt: movement.createdAt,
    });
    expect(directory.readFile('images/cross-body-lead/1.png')).toBe('image-1');
    expect(directory.readFile('images/cross-body-lead/8.png')).toBeUndefined();
    expect(directory.readFile('images/cross-body-lead/updated-media-8.jpg')).toBe(
      'replacement image',
    );
    expect(directory.readFile('videos/cross-body-lead/video.webm')).toBeUndefined();
    expect(directory.readFile('videos/cross-body-lead/video-updated-media.mp4')).toBe(
      'replacement video',
    );
    await expect(repository.getById(movement.id)).resolves.toEqual(updatedMovement);
  });

  it('keeps failed replacement cleanup pending after persisting the update', async () => {
    const directory = createMemoryDirectory({
      failRemoving: (path) => path === 'images/cross-body-lead/8.png',
    });
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({
      name: 'Cross body lead',
      level: 2,
      notes: 'Guide the follower across the line.',
      schemaImages,
    });

    await repository.update(movement.id, {
      name: movement.name,
      level: movement.level,
      notes: movement.notes,
      schemaImages: [
        ...movement.schemaImagePaths
          .slice(0, 7)
          .map((path) => ({ kind: 'existing' as const, path })),
        {
          kind: 'new',
          file: new File(['replacement image'], 'replacement.jpg', { type: 'image/jpeg' }),
        },
      ],
    });

    expect(directory.readFile('images/cross-body-lead/8.png')).toBe('image-8');
    await expect(openLibrary(directory.handle)).resolves.toMatchObject({
      pendingMediaCleanups: [{ paths: ['images/cross-body-lead/8.png'] }],
    });
  });

  it('removes all visual media when a movement is updated without them', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({
      name: 'Cross body lead',
      level: 2,
      notes: 'Guide the follower across the line.',
      schemaImages,
      video: {
        kind: 'local-file',
        file: new File(['video'], 'demo.webm', { type: 'video/webm' }),
      },
    });

    const updatedMovement = await repository.update(movement.id, {
      name: movement.name,
      level: movement.level,
      notes: movement.notes,
    });

    expect(updatedMovement.schemaImagePaths).toEqual([]);
    expect(updatedMovement.video).toBeUndefined();
    expect(directory.readFile('images/cross-body-lead/1.png')).toBeUndefined();
    expect(directory.readFile('videos/cross-body-lead/video.webm')).toBeUndefined();
    await expect(repository.getById(movement.id)).resolves.toEqual(updatedMovement);
  });

  it('rejects an update that references media from another movement', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);
    const movement = await repository.create({
      name: 'Cross body lead',
      level: 2,
      notes: 'Guide the follower across the line.',
      video: { kind: 'external-url', url: 'https://example.com/video' },
    });

    await expect(
      repository.update(movement.id, {
        name: movement.name,
        level: movement.level,
        notes: movement.notes,
        schemaImages: [],
        video: {
          kind: 'local-file',
          path: 'videos/another-movement/video.mp4',
          mimeType: 'video/mp4',
        },
      }),
    ).rejects.toThrow('La video locale existante est invalide.');
  });

  it.each(invalidInputs)('$name', async ({ input, message }) => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const repository = createRepository(directory.handle);

    await expect(repository.create(input)).rejects.toThrow(message);
  });
});
