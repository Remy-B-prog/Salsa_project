# MovementForm

Implementation : `src/features/movements/components/MovementForm.tsx`

Test : `src/features/movements/components/MovementForm.test.tsx`

## Responsabilite

Affiche le formulaire de creation d'un mouvement avec nom, niveau, notes, maitrise et tag de mains facultatifs, schema et source video. Il est monte par la route `#/movements/new`.

## Props

| Prop        | Type                                                | Role                                          |
| ----------- | --------------------------------------------------- | --------------------------------------------- |
| `onSave`    | `(input: CreateMovementInput) => Promise<Movement>` | Cree la fiche via le depot de mouvements.     |
| `onCreated` | `(movement: Movement) => void`                      | Informe l'application qu'une fiche est creee. |

## Comportement

- Valide nom, niveau et notes avant d'appeler `onSave`.
- Propose un seul niveau de maitrise parmi les quatre valeurs autorisees, ou `Aucune valeur` ; sans choix, n'envoie pas de champ `mastery`.
- Propose un seul tag de mains parmi les trois libelles exacts ou `Aucune valeur` ; sans choix, n'envoie pas de champ `handTag`.
- Permet d'ajouter des descriptions libres sur 24 positions au maximum, affichees comme trois successions de `Temps 1` a `Temps 8` sous les titres `1er 8`, `2eme 8` et `3eme 8`, sans imposer de remplir tous les temps. Les lignes laissees vides ne sont pas envoyees au depot.
- Accepte une fiche sans media, un schema de huit images, une video externe `http` ou `https`, une video locale reconnue, ou un schema et une video.
- Affiche chaque erreur a cote de son champ, avec un message de schema indiquant le nombre d'images ajoutees.
- Conserve toutes les saisies si l'ecriture dans le depot echoue et affiche l'erreur de stockage.
- Apres l'enregistrement, met a jour la bibliotheque en memoire puis redirige vers `#/movements/:id`.

La fiche detaillee sera implementee dans la tache 008.
