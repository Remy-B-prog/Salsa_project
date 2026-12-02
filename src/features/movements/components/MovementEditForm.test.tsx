import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Movement } from '../model';
import { MovementEditForm } from './MovementEditForm';

const movement: Movement = {
  id: 'cross-body-lead',
  name: 'Cross body lead',
  level: 2,
  notes: 'Guide the follower across the line.',
  schemaImagePaths: Array.from(
    { length: 8 },
    (_, index) => `images/cross-body-lead/${index + 1}.png`,
  ),
  video: { kind: 'external-url', url: 'https://example.com/cross-body-lead' },
  createdAt: '2026-10-23T12:00:00.000Z',
};

function renderForm(initialMovement = movement) {
  const onSave = vi.fn().mockResolvedValue(initialMovement);
  const onUpdated = vi.fn();

  render(
    <MemoryRouter initialEntries={[`/movements/${initialMovement.id}/edit`]}>
      <Routes>
        <Route
          path="/movements/:movementId/edit"
          element={
            <MovementEditForm
              getMovement={vi.fn().mockResolvedValue(initialMovement)}
              onSave={onSave}
              onUpdated={onUpdated}
            />
          }
        />
      </Routes>
    </MemoryRouter>,
  );

  return { onSave, onUpdated };
}

describe('MovementEditForm', () => {
  afterEach(cleanup);

  it('pre-fills the movement and retains its existing media on save', async () => {
    const { onSave, onUpdated } = renderForm();

    expect(await screen.findByDisplayValue('Cross body lead')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Guide the follower across the line.')).toBeInTheDocument();
    expect(screen.getByLabelText('Lien externe')).toBeChecked();
    expect(screen.getByDisplayValue('https://example.com/cross-body-lead')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nom'), {
      target: { value: 'Cross body lead with turn' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(movement.id, {
        name: 'Cross body lead with turn',
        level: 2,
        notes: movement.notes,
        schemaImages: movement.schemaImagePaths.map((path) => ({ kind: 'existing', path })),
        video: movement.video,
      });
    });
    expect(onUpdated).toHaveBeenCalledWith(movement);
  });

  it('pre-fills an existing mastery and allows clearing it without changing the media', async () => {
    const { onSave } = renderForm({ ...movement, mastery: 'A apprendre' });

    expect(await screen.findByLabelText('Maitrise')).toHaveValue('A apprendre');
    fireEvent.change(screen.getByLabelText('Maitrise'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        movement.id,
        expect.objectContaining({ video: movement.video }),
      );
    });
    expect(onSave.mock.calls[0][1]).not.toHaveProperty('mastery');
  });

  it('lets a legacy movement acquire one mastery level', async () => {
    const { onSave } = renderForm({ ...movement, schemaImagePaths: [] });

    expect(await screen.findByLabelText('Maitrise')).toHaveValue('');
    fireEvent.change(screen.getByLabelText('Maitrise'), { target: { value: 'maitrisé' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        movement.id,
        expect.objectContaining({ mastery: 'maitrisé' }),
      );
    });
  });

  it('pre-fills a hand tag and lets it be removed while retaining mastery and media', async () => {
    const initialMovement: Movement = {
      ...movement,
      mastery: 'à perfectionner',
      handTag: 'Main droite Main droite',
    };
    const { onSave } = renderForm(initialMovement);

    expect(await screen.findByLabelText('Mains')).toHaveValue('Main droite Main droite');
    fireEvent.change(screen.getByLabelText('Mains'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        movement.id,
        expect.objectContaining({ mastery: 'à perfectionner', video: movement.video }),
      );
    });
    expect(onSave.mock.calls[0][1]).not.toHaveProperty('handTag');
  });

  it('lets a legacy movement acquire a hand tag', async () => {
    const { onSave } = renderForm({ ...movement, schemaImagePaths: [] });

    expect(await screen.findByLabelText('Mains')).toHaveValue('');
    fireEvent.change(screen.getByLabelText('Mains'), { target: { value: 'main en face' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        movement.id,
        expect.objectContaining({ handTag: 'main en face' }),
      );
    });
  });

  it('edits and removes time descriptions without changing media, notes or tags', async () => {
    const initialMovement: Movement = {
      ...movement,
      mastery: 'à travailler',
      handTag: 'main en face',
      timeSteps: [
        { time: 1, description: 'Prepare.' },
        { time: 18, description: 'Finish.' },
      ],
    };
    const { onSave } = renderForm(initialMovement);

    expect(await screen.findByLabelText('Temps 1')).toHaveValue('Prepare.');
    expect(screen.getByLabelText('Temps 2 (position 18)')).toHaveValue('Finish.');
    fireEvent.change(screen.getByLabelText('Temps 1'), { target: { value: 'Step forward.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Retirer le temps 2 (position 18)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter un temps' }));
    fireEvent.change(screen.getByLabelText('Temps 2'), { target: { value: 'Step back.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(movement.id, {
        name: movement.name,
        level: movement.level,
        notes: movement.notes,
        mastery: 'à travailler',
        handTag: 'main en face',
        timeSteps: [
          { time: 1, description: 'Step forward.' },
          { time: 2, description: 'Step back.' },
        ],
        schemaImages: movement.schemaImagePaths.map((path) => ({ kind: 'existing', path })),
        video: movement.video,
      });
    });
  });

  it('can clear the last description without adding a default to an existing movement', async () => {
    const { onSave } = renderForm({
      ...movement,
      schemaImagePaths: [],
      timeSteps: [{ time: 18, description: 'Finish.' }],
    });

    expect(await screen.findByLabelText('Temps 2 (position 18)')).toHaveValue('Finish.');
    fireEvent.click(screen.getByRole('button', { name: 'Retirer le temps 2 (position 18)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave.mock.calls[0][1]).not.toHaveProperty('timeSteps');
  });

  it('edits the second visible Temps 1 without changing the first', async () => {
    const { onSave } = renderForm({
      ...movement,
      schemaImagePaths: [],
      video: undefined,
      timeSteps: [
        { time: 1, description: 'First cycle.' },
        { time: 9, description: 'Second cycle.' },
      ],
    });

    expect(await screen.findByRole('textbox', { name: 'Temps 1' })).toHaveValue('First cycle.');
    expect(screen.getAllByRole('heading', { level: 3 }).map((item) => item.textContent)).toEqual([
      '1er 8',
      '2eme 8',
    ]);
    const groups = screen.getByLabelText('Temps a ajouter').querySelectorAll('optgroup');
    expect(Array.from(groups, (group) => group.label)).toEqual(['1er 8', '2eme 8', '3eme 8']);
    const secondCycle = screen.getByRole('textbox', { name: 'Temps 1 (position 9)' });
    expect(secondCycle).toHaveValue('Second cycle.');
    fireEvent.change(secondCycle, { target: { value: 'Second cycle revised.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        movement.id,
        expect.objectContaining({
          timeSteps: [
            { time: 1, description: 'First cycle.' },
            { time: 9, description: 'Second cycle revised.' },
          ],
        }),
      );
    });
  });

  it('stops offering new positions after three cycles of eight have been added', async () => {
    renderForm({
      ...movement,
      schemaImagePaths: [],
      timeSteps: Array.from({ length: 23 }, (_, index) => ({
        time: index + 1,
        description: `Step ${index + 1}`,
      })),
    });

    expect(await screen.findByRole('textbox', { name: 'Temps 1' })).toBeInTheDocument();
    expect(screen.getByLabelText('Temps a ajouter')).toHaveValue('24');
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter un temps' }));

    expect(screen.getByLabelText('Temps 8 (position 24)')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ajouter un temps' })).not.toBeInTheDocument();
  });

  it('replaces selected schema images and a local video', async () => {
    const localMovement: Movement = {
      ...movement,
      video: {
        kind: 'local-file',
        path: 'videos/cross-body-lead/video.webm',
        mimeType: 'video/webm',
      },
    };
    const { onSave } = renderForm(localMovement);
    const replacementImage = new File(['image'], 'replacement.jpg', { type: 'image/jpeg' });
    const replacementVideo = new File(['video'], 'replacement.mp4', { type: 'video/mp4' });

    expect(await screen.findByText('Video locale actuelle')).toBeInTheDocument();
    fireEvent.change(screen.getAllByLabelText('Remplacer')[0], {
      target: { files: [replacementImage] },
    });
    fireEvent.change(screen.getByLabelText('Remplacer la video'), {
      target: { files: [replacementVideo] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(localMovement.id, {
        name: localMovement.name,
        level: localMovement.level,
        notes: localMovement.notes,
        schemaImages: [
          { kind: 'new', file: replacementImage },
          ...localMovement.schemaImagePaths.slice(1).map((path) => ({ kind: 'existing', path })),
        ],
        video: { kind: 'local-file', file: replacementVideo },
      });
    });
  });

  it('requires all eight images when adding a schema', async () => {
    const { onSave } = renderForm({ ...movement, schemaImagePaths: [], video: undefined });

    expect(await screen.findByRole('button', { name: 'Ajouter un schema' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter un schema' }));
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    expect(
      await screen.findByText('Un schema doit contenir exactement huit images.'),
    ).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('saves after removing the last visual medium', async () => {
    const mediaOnlyMovement: Movement = { ...movement, schemaImagePaths: [] };
    const { onSave } = renderForm(mediaOnlyMovement);

    expect(await screen.findByLabelText('Lien externe')).toBeChecked();
    fireEvent.click(screen.getByLabelText('Aucune video'));
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(mediaOnlyMovement.id, {
        name: mediaOnlyMovement.name,
        level: mediaOnlyMovement.level,
        notes: mediaOnlyMovement.notes,
        schemaImages: [],
      });
    });
  });

  it('keeps entered values when saving fails', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('Ecriture impossible.'));

    render(
      <MemoryRouter initialEntries={[`/movements/${movement.id}/edit`]}>
        <Routes>
          <Route
            path="/movements/:movementId/edit"
            element={
              <MovementEditForm
                getMovement={vi.fn().mockResolvedValue(movement)}
                onSave={onSave}
                onUpdated={vi.fn()}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByDisplayValue('Cross body lead')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Nom'), { target: { value: 'Changed name' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Ecriture impossible.');
    expect(screen.getByDisplayValue('Changed name')).toBeInTheDocument();
  });
});
