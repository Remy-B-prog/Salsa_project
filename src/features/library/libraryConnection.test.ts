import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLibraryFromPicker, requestReadWritePermission } from './libraryConnection';
import * as libraryHandleStore from './libraryHandleStore';
import { createMemoryDirectory } from './test/createMemoryDirectory';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function createDirectoryWithPermission(
  currentPermission: PermissionState,
  requestedPermission: PermissionState = currentPermission,
): {
  directory: FileSystemDirectoryHandle;
  queryPermission: ReturnType<typeof vi.fn>;
  requestPermission: ReturnType<typeof vi.fn>;
} {
  const queryPermission = vi.fn().mockResolvedValue(currentPermission);
  const requestPermission = vi.fn().mockResolvedValue(requestedPermission);

  return {
    directory: {
      kind: 'directory',
      name: 'library',
      queryPermission,
      requestPermission,
    } as unknown as FileSystemDirectoryHandle,
    queryPermission,
    requestPermission,
  };
}

describe('library connection', () => {
  it('connects even when saving the optional directory handle never completes', async () => {
    const directory = createMemoryDirectory();
    Object.assign(directory.handle, { queryPermission: vi.fn().mockResolvedValue('granted') });
    vi.stubGlobal('showDirectoryPicker', vi.fn().mockResolvedValue(directory.handle));
    vi.spyOn(libraryHandleStore, 'saveLibraryDirectory').mockImplementation(
      () => new Promise(() => {}),
    );

    const connection = await createLibraryFromPicker();

    expect(connection.library.movements).toEqual([]);
    expect(directory.readFile('library.json')).toBeDefined();
  });

  it('uses an existing read-write permission without prompting again', async () => {
    const connection = createDirectoryWithPermission('granted');

    await requestReadWritePermission(connection.directory);

    expect(connection.queryPermission).toHaveBeenCalledWith({ mode: 'readwrite' });
    expect(connection.requestPermission).not.toHaveBeenCalled();
  });

  it('requests permission when access has not been granted yet', async () => {
    const connection = createDirectoryWithPermission('prompt', 'granted');

    await requestReadWritePermission(connection.directory);

    expect(connection.requestPermission).toHaveBeenCalledWith({ mode: 'readwrite' });
  });

  it('returns an actionable error when permission is refused', async () => {
    const connection = createDirectoryWithPermission('denied');

    await expect(requestReadWritePermission(connection.directory)).rejects.toMatchObject({
      code: 'permission-denied',
    });
  });
});
