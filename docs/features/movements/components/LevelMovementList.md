# LevelMovementList

Implementation : `src/features/movements/components/LevelMovementList.tsx`

Test : `src/features/movements/components/LevelMovementList.test.tsx`

## Responsabilite

Affiche les mouvements d'un niveau dans la bibliotheque connectee. Le niveau est lu depuis la route `#/levels/:level`.

## Props

| Prop        | Type                        | Role                                         |
| ----------- | --------------------------- | -------------------------------------------- |
| `directory` | `FileSystemDirectoryHandle` | Dossier de bibliotheque actuellement ouvert. |

## Comportement

- Valide que le parametre de route est un niveau de 1 a 4, sinon retourne a la bibliotheque.
- Lit les fiches avec `FileSystemMovementRepository.listByLevel`.
- Affiche uniquement les noms des mouvements du niveau selectionne.
- Propose sur chaque page de niveau un filtre `Mains` avec `Tous` par defaut et les trois tags exacts. `Tous` inclut les fiches sans tag ; un tag selectionne ne garde que les mouvements du niveau qui le portent. Le filtre reste local a l'ecran et ne modifie pas `library.json`.
- Propose aussi `Maitrise` avec `Tous` et les quatre niveaux de maitrise exacts. Les fiches sans maitrise sont incluses dans `Tous` mais exclues quand une valeur est choisie. Les deux filtres se cumulent et remettre l'un sur `Tous` conserve le choix de l'autre.
- Si les filtres ne correspondent a aucun mouvement, affiche un etat vide distinct de celui d'un niveau sans mouvements ; le bouton `Afficher tous les mouvements` remet les deux filtres sur `Tous`.
- Chaque nom lie vers `#/movements/:id`, qui sera la fiche de mouvement de la tache 008.
- Affiche un etat vide et un lien `Ajouter un mouvement` vers `#/movements/new` lorsqu'aucune fiche n'est trouvee.
- Affiche une erreur de lecture sans masquer la navigation.
- Affiche le message de retour apres une suppression de fiche.
