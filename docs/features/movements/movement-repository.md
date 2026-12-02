# Movement repository

`src/features/movements/` contient le modele de mouvement, ses validations et l'adaptateur de persistance dans une bibliotheque locale.

## Modele persiste

Un mouvement enregistre contient son identifiant, son nom, son niveau de 1 a 4, ses notes, la date de creation et ses supports visuels :

- `mastery` est facultatif et prend exactement l'une des valeurs `A apprendre`, `à travailler`, `à perfectionner` ou `maitrisé` ;
- `handTag` est facultatif et prend exactement l'une des valeurs `Main droite Main droite`, `Main gauche Main gauche` ou `main en face` ;
- `timeSteps` est facultatif et contient au plus 24 descriptions `{ time, description }` pour des positions internes distinctes de 1 a 24, affichees en trois cycles de `Temps 1` a `Temps 8` ;
- `revisionScore` est un entier cache entre `1` et `5` ; son absence sur une ancienne fiche equivaut a `1` ;
- `lastReviewedWeek` est facultatif et contient la date du vendredi qui ouvre la derniere semaine d'appreciation dans `Europe/Paris` ;
- `schemaImagePaths` est vide ou contient huit chemins d'images ordonnees ;
- `video` est soit une URL externe `http` ou `https`, soit le chemin et le type MIME d'un fichier video local.

Le type `CreateMovementInput` accepte des objets `File` pour les medias a importer. Le type `Movement`, ecrit dans `library.json`, ne contient jamais ces fichiers : seulement leurs chemins relatifs.

## Validations

`validateCreateMovement` refuse :

- un nom ou des notes vides ;
- un niveau en dehors de 1 a 4 ;
- une valeur de maitrise inconnue ;
- un tag de mains inconnu ;
- une position hors de 1 a 24, dupliquee ou avec une description vide ;
- un score de revision hors de `1` a `5` ou un identifiant de semaine qui n'est pas la date d'un vendredi valide ;
- un schema qui ne contient pas exactement huit images ;
- une URL video qui n'utilise pas `http` ou `https` ;
- un fichier local dont le type MIME ne commence pas par `video/`.

Le schema et la video sont facultatifs. Une fiche peut etre enregistree sans media local ni URL externe.

`parseMovement` applique ces regles aux fiches lues depuis `library.json` avant de les retourner a l'interface.

L'absence de `mastery` est valide, y compris pour les fiches existantes. Aucun niveau n'est attribue automatiquement ; une modification qui efface la maitrise omet la propriete dans `library.json`. Changer uniquement la maitrise conserve les references et fichiers medias existants.

L'absence de `handTag` est egalement valide pour les fiches existantes : aucune valeur n'est ajoutee par defaut. Le choix ou l'effacement d'un tag de mains ne modifie ni la maitrise ni les medias conserves.

L'absence de `timeSteps` est valide pour les fiches existantes. Seules les descriptions remplies sont enregistrees, triees par numero de temps ; des temps intermediaires peuvent rester absents. Les descriptions sont independantes du schema facultatif en huit images et leur modification ne touche pas aux medias.

Le numero `time` stocke reste la position absolue, afin que les trois `Temps 1` puissent conserver des descriptions distinctes. Le libelle affiche recommence a `Temps 1` apres chaque huitieme position et les groupes renseignes sont identifies par `1er 8`, `2eme 8` et `3eme 8`. Les anciennes positions 1 a 18 n'ont pas besoin de migration.

## Depot local

`FileSystemMovementRepository` implemente :

- `create(input)` : valide, copie les medias et ajoute la fiche a `library.json` ;
- `getById(id)` : lit une fiche valide par identifiant ;
- `listByLevel(level)` : lit les fiches d'un niveau.
- `delete(id)` : retire la fiche, puis nettoie ses medias locaux.
- `update(id, input)` : conserve les medias existants, copie les remplacements et met a jour la fiche.

Les huit images sont copiees vers `images/<movement-id>/1.<extension>` a `8.<extension>`. Une video locale est copiee vers `videos/<movement-id>/video.<extension>`. Les chemins stockes dans `library.json` sont relatifs au dossier de bibliotheque.

Une URL externe est ecrite comme texte et aucun fichier n'est cree ni telecharge pour elle. L'ecriture de la fiche passe par `writeLibrary`, qui maintient `library.backup.json` avant de remplacer le fichier principal.

## Modification

`UpdateMovementInput` represente les images conservees avec `{ kind: 'existing', path }` et les imports par `{ kind: 'new', file }`. Une video locale existante conserve son chemin, tandis qu'un nouveau fichier video est fourni par `file`.

Les nouveaux fichiers utilisent un identifiant unique et sont copies avant l'ecriture de `library.json`. Une fois la fiche ecrite, les anciens chemins locaux devenus inutilises sont ajoutes a `pendingMediaCleanups` puis supprimes. Un echec de nettoyage laisse la fiche mise a jour et est repris lors de la prochaine connexion. Un echec de copie ou d'ecriture nettoie au mieux les nouveaux fichiers sans modifier les anciennes references.

Le depot refuse les chemins de medias conserves qui ne sont pas deja references par la fiche modifiee.

`update(id, input)` conserve les champs caches `revisionScore` et `lastReviewedWeek` lors d'une modification de fiche. Le depot de notation et le calendrier sont documentes dans [la fonctionnalite revisions](../revisions/README.md).

## Suppression

La fiche est d'abord retiree de `library.json`. Ses dossiers locaux sont ensuite ajoutes a un nettoyage en attente puis supprimes. Si ce nettoyage echoue, `delete` retourne `cleanupPending: true` : la fiche reste supprimee et le nettoyage est repris a la prochaine connexion de la bibliotheque.

Une fiche avec seulement une URL externe ne declenche aucune suppression de media local.

## Tests

`src/features/movements/fileSystemMovementRepository.test.ts` couvre la copie des medias, la persistence des chemins relatifs, la video externe, les recherches, la suppression, la reprise de nettoyage, les mises a jour et les rejets de validation.

Le formulaire de creation avec schema est documente dans [components/MovementForm.md](components/MovementForm.md).

Le formulaire de modification est documente dans [components/MovementEditForm.md](components/MovementEditForm.md).

Il peut ne fournir aucun media, ou fournir un schema, une video externe, une video locale ou un schema et une video. La selection de video est documentee dans [components/VideoSourceEditor.md](components/VideoSourceEditor.md).

```bash
npm run test
```
