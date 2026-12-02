# TimeStepsEditor

Implementation : `src/features/movements/components/TimeStepsEditor.tsx`

## Responsabilite

Edite les descriptions textuelles de 24 positions au maximum, avec des libelles visibles `Temps 1` a `Temps 8` repetes trois fois, independamment des images du schema.

## Props

| Prop       | Type                                  | Role                                      |
| ---------- | ------------------------------------- | ----------------------------------------- |
| `value`    | `MovementTimeStep[]`                  | Lignes affichees et deja renseignees.     |
| `onChange` | `(steps: MovementTimeStep[]) => void` | Met a jour les lignes dans le formulaire. |

## Comportement

- Les positions libres peuvent etre ajoutees dans n'importe quel ordre jusqu'a 24 ; un meme numero interne ne peut etre ajoute deux fois, meme quand son libelle visible se repete.
- L'editeur ne montre aucun titre de serie. Pour l'accessibilite, les champs portant un meme libelle visible se distinguent par leur position interne dans leur nom accessible.
- Chaque description peut etre corrigee ou retiree. Les formulaires n'envoient pas les lignes dont le texte reste vide.
- Les anciennes fiches sans `timeSteps` affichent un editeur vide ; aucune ligne n'est ajoutee automatiquement.
