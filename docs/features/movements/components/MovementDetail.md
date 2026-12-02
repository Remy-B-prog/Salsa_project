# MovementDetail

Implementation : `src/features/movements/components/MovementDetail.tsx`

Test : `src/features/movements/components/MovementDetail.test.tsx`

## Responsabilite

Charge et affiche la fiche associee a la route `#/movements/:movementId`.

## Props

| Prop             | Type                                              | Role                                            |
| ---------------- | ------------------------------------------------- | ----------------------------------------------- |
| `getMovement`    | `(id: string) => Promise<Movement \| undefined>`  | Charge la fiche depuis le depot de mouvements.  |
| `loadMedia`      | `(path: string) => Promise<string>`               | Fournit une URL de lecture pour un media local. |
| `deleteMovement` | `(id: string) => Promise<MovementDeletionResult>` | Supprime la fiche et ses medias locaux.         |

## Comportement

- Affiche le nom, le niveau et les notes de la fiche chargee, ainsi que la maitrise lorsqu'elle est renseignee, dans une etiquette arrondie non cliquable sans titre visible. Sa couleur progresse de l'orange (`A apprendre`) au vert (`maitrisé`).
- Affiche le tag de mains lorsqu'il existe dans une etiquette neutre a cote de la maitrise. Aucune etiquette n'apparait pour un champ absent.
- Affiche uniquement les descriptions renseignees dans leur ordre, jusqu'a 24 positions, regroupees sous `1er 8`, `2eme 8` et `3eme 8`. Les libelles `Temps 1` a `Temps 8` recommencent dans chaque groupe. Un groupe vide n'affiche pas de titre. La section reste distincte du schema en huit images.
- Delegue le schema a `SchemaViewer` et la video a `MovementVideo`.
- Distingue une fiche introuvable d'une erreur de lecture, avec un retour vers la bibliotheque.
- Ne manipule pas directement le systeme de fichiers : les acces sont injectes par la route applicative.
- Propose un lien vers `#/movements/:movementId/edit` pour modifier la fiche.
- Propose une modale de confirmation avant une suppression definitive.
- La fiche ne propose pas de notation ; celle-ci sera disponible sur la page `Revisions` dediee.
- Lorsqu'elle est ouverte depuis la proposition hebdomadaire, le lien retour et la destination apres suppression pointent vers `#/revisions`.
- Revient vers le niveau du mouvement apres suppression et indique lorsqu'un nettoyage de medias reste a reprendre.
