import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Movement } from '../model';
import { MovementDetail } from './MovementDetail';

const schemaPaths = Array.from(
  { length: 8 },
  (_, index) => `images/cross-body-lead/${index + 1}.png`,
);

const movement: Movement = {
  id: 'cross-body-lead',
  name: 'Cross body lead',
  level: 2,
  notes: 'Guide the follower across the line.',
  schemaImagePaths: schemaPaths,
  createdAt: '2026-10-23T12:00:00.000Z',
};

function renderDetail(
  loadedMovement: Movement,
  loadMedia = vi.fn(async (path: string) => `blob:${path}`),
  deleteMovement = vi.fn().mockResolvedValue({ cleanupPending: false }),
  fromRevisions = false,
) {
  const getMovement = vi.fn().mockResolvedValue(loadedMovement);

  render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: '/movements/cross-body-lead',
          state: fromRevisions ? { fromRevisions: true } : null,
        },
      ]}
    >
      <Routes>
        <Route
          path="/movements/:movementId"
          element={
            <MovementDetail
              getMovement={getMovement}
              loadMedia={loadMedia}
              deleteMovement={deleteMovement}
            />
          }
        />
        <Route path="/revisions" element={<p>Revisions page</p>} />
      </Routes>
    </MemoryRouter>,
  );

  return { getMovement, loadMedia, deleteMovement };
}

function stubObjectUrlApi(): void {
  class TestUrl extends URL {
    static revokeObjectURL = vi.fn();
  }

  vi.stubGlobal('URL', TestUrl);
}

describe('MovementDetail', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('shows the movement information and its schema in time order', async () => {
    stubObjectUrlApi();
    const { loadMedia } = renderDetail(movement);

    expect(await screen.findByRole('heading', { name: 'Cross body lead' })).toBeInTheDocument();
    expect(screen.getByText('Guide the follower across the line.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Noter/ })).not.toBeInTheDocument();
    const images = await screen.findAllByRole('img');

    expect(images.map((image) => image.getAttribute('alt'))).toEqual([
      'Temps 1',
      'Temps 2',
      'Temps 3',
      'Temps 4',
      'Temps 5',
      'Temps 6',
      'Temps 7',
      'Temps 8',
    ]);
    expect(loadMedia).toHaveBeenNthCalledWith(1, schemaPaths[0]);
    expect(loadMedia).toHaveBeenNthCalledWith(8, schemaPaths[7]);
    expect(screen.getByRole('button', { name: 'Agrandir l image du temps 1' })).toHaveClass(
      'schema-image-button',
    );
  });

  it('shows mastery only when the movement has a value', async () => {
    renderDetail({ ...movement, mastery: 'à travailler', schemaImagePaths: [] });

    const tag = await screen.findByText('à travailler');
    expect(tag).toHaveClass('mastery-tag');
    expect(screen.queryByRole('heading', { name: 'Maitrise' })).not.toBeInTheDocument();

    cleanup();
    renderDetail({ ...movement, schemaImagePaths: [] });

    expect(await screen.findByRole('heading', { name: 'Cross body lead' })).toBeInTheDocument();
    expect(screen.queryByTitle('Maitrise')).not.toBeInTheDocument();
  });

  it('shows the hand tag alongside mastery only when it is present', async () => {
    renderDetail({
      ...movement,
      mastery: 'à travailler',
      handTag: 'Main droite Main droite',
      schemaImagePaths: [],
    });

    expect(await screen.findByTitle('Mains')).toHaveTextContent('Main droite Main droite');
    expect(screen.getByTitle('Maitrise')).toHaveTextContent('à travailler');

    cleanup();
    renderDetail({ ...movement, schemaImagePaths: [] });

    expect(await screen.findByRole('heading', { name: 'Cross body lead' })).toBeInTheDocument();
    expect(screen.queryByTitle('Mains')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Maitrise')).not.toBeInTheDocument();
  });

  it('shows only described times in numeric order independently of the eight-image schema', async () => {
    renderDetail({
      ...movement,
      schemaImagePaths: [],
      timeSteps: [
        { time: 1, description: 'Pied droit devant.' },
        { time: 18, description: 'Pied droit derriere.' },
      ],
    });

    const title = await screen.findByRole('heading', { name: 'Description temps par temps' });
    const section = title.closest('section');
    expect(section).not.toBeNull();
    const entries = within(section as HTMLElement).getAllByRole('listitem');
    expect(entries.map((item) => item.textContent)).toEqual([
      'Temps 1Pied droit devant.',
      'Temps 2Pied droit derriere.',
    ]);
    expect(
      within(section as HTMLElement)
        .getAllByRole('heading', { level: 3 })
        .map((item) => item.textContent),
    ).toEqual(['1er 8', '3eme 8']);
    expect(screen.queryByRole('heading', { name: 'Schema' })).not.toBeInTheDocument();

    cleanup();
    renderDetail({ ...movement, schemaImagePaths: [] });
    expect(await screen.findByRole('heading', { name: 'Cross body lead' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Description temps par temps' }),
    ).not.toBeInTheDocument();
  });

  it('groups repeating visible count labels under the matching series indicators', async () => {
    renderDetail({
      ...movement,
      schemaImagePaths: [],
      timeSteps: [
        { time: 1, description: 'First one.' },
        { time: 8, description: 'First eight.' },
        { time: 9, description: 'Second one.' },
        { time: 16, description: 'Second eight.' },
        { time: 17, description: 'Third one.' },
        { time: 24, description: 'Third eight.' },
      ],
    });

    const section = (
      await screen.findByRole('heading', { name: 'Description temps par temps' })
    ).closest('section');
    const entries = within(section as HTMLElement).getAllByRole('listitem');
    expect(
      within(section as HTMLElement)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(['1er 8', '2eme 8', '3eme 8']);
    expect(entries.map((item) => item.querySelector('strong')?.textContent)).toEqual([
      'Temps 1',
      'Temps 8',
      'Temps 1',
      'Temps 8',
      'Temps 1',
      'Temps 8',
    ]);
    expect(screen.queryByText('Temps 9')).not.toBeInTheDocument();
    expect(screen.queryByText('Temps 17')).not.toBeInTheDocument();
  });

  it('opens a schema image in an accessible lightbox and restores focus when it closes', async () => {
    stubObjectUrlApi();
    renderDetail(movement);

    const opener = await screen.findByRole('button', { name: 'Agrandir l image du temps 1' });
    fireEvent.click(opener);

    const dialog = screen.getByRole('dialog', { name: 'Schema - temps 1' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByRole('img', { name: 'Temps 1' })).toHaveAttribute(
      'src',
      'blob:images/cross-body-lead/1.png',
    );
    expect(screen.getByRole('button', { name: 'Fermer l image' })).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(opener).toHaveFocus();
    });
  });

  it('closes the image lightbox with its button or its backdrop', async () => {
    stubObjectUrlApi();
    renderDetail(movement);

    const opener = await screen.findByRole('button', { name: 'Agrandir l image du temps 1' });
    fireEvent.click(opener);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer l image' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    fireEvent.click(opener);
    const dialog = screen.getByRole('dialog');
    fireEvent.mouseDown(dialog.parentElement as HTMLElement);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('uses the native video player for a local video', async () => {
    stubObjectUrlApi();
    const loadMedia = vi.fn(async (path: string) => `blob:${path}`);
    renderDetail(
      {
        ...movement,
        schemaImagePaths: [],
        video: {
          kind: 'local-file',
          path: 'videos/cross-body-lead/video.webm',
          mimeType: 'video/webm',
        },
      },
      loadMedia,
    );

    expect(await screen.findByText('Video')).toBeInTheDocument();
    expect(
      await screen.findByText('Votre navigateur ne peut pas lire cette video.'),
    ).toBeInTheDocument();
    expect(document.querySelector('video')).toHaveAttribute(
      'src',
      'blob:videos/cross-body-lead/video.webm',
    );
  });

  it('embeds an external video without loading a local file', async () => {
    const loadMedia = vi.fn();
    renderDetail(
      {
        ...movement,
        schemaImagePaths: [],
        video: { kind: 'external-url', url: 'https://example.com/cross-body-lead' },
      },
      loadMedia,
    );

    expect(await screen.findByTitle('Video du mouvement')).toHaveAttribute(
      'src',
      'https://example.com/cross-body-lead',
    );
    expect(loadMedia).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: 'a standard video',
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      embeddedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    },
    {
      name: 'a Short',
      url: 'https://www.youtube.com/shorts/dQw4w9WgXcQ',
      embeddedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    },
  ])('converts $name to its embedded player URL', async ({ url, embeddedUrl }) => {
    renderDetail({
      ...movement,
      schemaImagePaths: [],
      video: { kind: 'external-url', url },
    });

    expect(await screen.findByTitle('Video du mouvement')).toHaveAttribute('src', embeddedUrl);
  });

  it('keeps the movement visible when an image or local video is unavailable', async () => {
    stubObjectUrlApi();
    const loadMedia = vi.fn(async (path: string) => {
      if (path.endsWith('2.png') || path.endsWith('video.webm')) {
        throw new Error('Media missing');
      }

      return `blob:${path}`;
    });
    renderDetail(
      {
        ...movement,
        video: {
          kind: 'local-file',
          path: 'videos/cross-body-lead/video.webm',
          mimeType: 'video/webm',
        },
      },
      loadMedia,
    );

    expect(await screen.findByText('Image du temps 2 indisponible.')).toBeInTheDocument();
    expect(await screen.findByText('Video indisponible.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cross body lead' })).toBeInTheDocument();
    expect(screen.getByText('Guide the follower across the line.')).toBeInTheDocument();
  });

  it('requires confirmation before deleting the movement', async () => {
    const deleteMovement = vi.fn().mockResolvedValue({ cleanupPending: false });
    renderDetail({ ...movement, schemaImagePaths: [] }, undefined, deleteMovement);

    const deleteButton = await screen.findByRole('button', { name: 'Supprimer le mouvement' });
    expect(deleteMovement).not.toHaveBeenCalled();

    fireEvent.click(deleteButton);

    expect(screen.getByRole('dialog')).toHaveTextContent('Supprimer « Cross body lead » ?');
    expect(deleteMovement).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Supprimer definitivement' }));
    expect(deleteMovement).toHaveBeenCalledWith('cross-body-lead');
  });

  it('returns to the revisions page when opened from a weekly proposal', async () => {
    const deleteMovement = vi.fn().mockResolvedValue({ cleanupPending: false });
    renderDetail({ ...movement, schemaImagePaths: [] }, undefined, deleteMovement, true);

    expect(await screen.findByRole('link', { name: 'Revisions' })).toHaveAttribute(
      'href',
      '/revisions',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer le mouvement' }));
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer definitivement' }));

    expect(await screen.findByText('Revisions page')).toBeInTheDocument();
    expect(deleteMovement).toHaveBeenCalledWith(movement.id);
  });

  it('keeps the detail visible when deletion fails', async () => {
    const deleteMovement = vi.fn().mockRejectedValue(new Error('Suppression impossible.'));
    renderDetail({ ...movement, schemaImagePaths: [] }, undefined, deleteMovement);

    fireEvent.click(await screen.findByRole('button', { name: 'Supprimer le mouvement' }));
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer definitivement' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Suppression impossible.');
    expect(screen.getByRole('heading', { name: 'Cross body lead' })).toBeInTheDocument();
  });
});
