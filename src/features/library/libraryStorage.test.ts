import { describe, expect, it } from 'vitest';
import {
  IMAGES_DIRECTORY_NAME,
  LIBRARY_BACKUP_FILE_NAME,
  LIBRARY_FILE_NAME,
  VIDEOS_DIRECTORY_NAME,
  initializeLibrary,
  openLibrary,
  writeLibrary,
  resumePendingMediaCleanups,
} from './libraryStorage';
import { createMemoryDirectory } from './test/createMemoryDirectory';

describe('library storage', () => {
  it('initializes the expected library structure', async () => {
    const directory = createMemoryDirectory();

    await initializeLibrary(directory.handle);

    expect(directory.hasDirectory(IMAGES_DIRECTORY_NAME)).toBe(true);
    expect(directory.hasDirectory(VIDEOS_DIRECTORY_NAME)).toBe(true);
    expect(JSON.parse(directory.readFile(LIBRARY_FILE_NAME) ?? '')).toEqual({
      version: 1,
      movements: [],
    });
    expect(JSON.parse(directory.readFile(LIBRARY_BACKUP_FILE_NAME) ?? '')).toEqual({
      version: 1,
      movements: [],
    });
  });

  it('opens an existing valid library', async () => {
    const directory = createMemoryDirectory();
    directory.writeFile(
      LIBRARY_FILE_NAME,
      JSON.stringify({ version: 1, movements: [{ id: 'move-1' }] }),
    );

    await expect(openLibrary(directory.handle)).resolves.toEqual({
      version: 1,
      movements: [{ id: 'move-1' }],
    });
  });

  it('rejects an invalid library file with an actionable error', async () => {
    const directory = createMemoryDirectory();
    directory.writeFile(LIBRARY_FILE_NAME, '{ not json');

    await expect(openLibrary(directory.handle)).rejects.toMatchObject({
      code: 'invalid-library',
    });
  });

  it('writes a backup before replacing the library file', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);

    await writeLibrary(directory.handle, { version: 1, movements: [{ id: 'move-2' }] });

    expect(JSON.parse(directory.readFile(LIBRARY_BACKUP_FILE_NAME) ?? '')).toEqual({
      version: 1,
      movements: [],
    });
    expect(JSON.parse(directory.readFile(LIBRARY_FILE_NAME) ?? '')).toEqual({
      version: 1,
      movements: [{ id: 'move-2' }],
    });
  });

  it('retries pending media cleanups when a library is opened', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const imagesDirectory = await directory.handle.getDirectoryHandle(IMAGES_DIRECTORY_NAME);
    const movementDirectory = await imagesDirectory.getDirectoryHandle('move-1', { create: true });
    await movementDirectory.getFileHandle('1.png', { create: true });
    await writeLibrary(directory.handle, {
      version: 1,
      movements: [],
      pendingMediaCleanups: [{ paths: ['images/move-1'] }],
    });

    await expect(resumePendingMediaCleanups(directory.handle)).resolves.toEqual({
      version: 1,
      movements: [],
    });
    expect(directory.hasDirectory('images/move-1')).toBe(false);
  });

  it('retains the weekly selection when retrying media cleanups', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    const images = await directory.handle.getDirectoryHandle(IMAGES_DIRECTORY_NAME);
    const movement = await images.getDirectoryHandle('move-1', { create: true });
    await movement.getFileHandle('1.png', { create: true });
    const weeklyRevisions = {
      current: { weekId: '2026-10-23', movementIds: ['move-1'] },
      previous: { weekId: '2026-10-16', movementIds: [] },
    };
    await writeLibrary(directory.handle, {
      version: 1,
      movements: [],
      weeklyRevisions,
      pendingMediaCleanups: [{ paths: ['images/move-1'] }],
    });

    await expect(resumePendingMediaCleanups(directory.handle)).resolves.toEqual({
      version: 1,
      movements: [],
      weeklyRevisions,
    });
    await expect(openLibrary(directory.handle)).resolves.toEqual({
      version: 1,
      movements: [],
      weeklyRevisions,
    });
  });

  it.each([
    { current: { weekId: '2026-10-22', movementIds: [] } },
    { current: { weekId: '2026-10-23', movementIds: ['move-1', 'move-1'] } },
    {
      current: { weekId: '2026-10-23', movementIds: [] },
      previous: { weekId: '2026-10-09', movementIds: [] },
    },
  ])('rejects an invalid saved weekly selection', async (weeklyRevisions) => {
    const directory = createMemoryDirectory();
    directory.writeFile(
      LIBRARY_FILE_NAME,
      JSON.stringify({ version: 1, movements: [], weeklyRevisions }),
    );

    await expect(openLibrary(directory.handle)).rejects.toMatchObject({ code: 'invalid-library' });
  });
});
