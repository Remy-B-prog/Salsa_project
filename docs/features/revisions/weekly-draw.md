# Tirage hebdomadaire pondere

Implementation : `src/features/revisions/drawWeeklyMovements.ts`

Test : `src/features/revisions/drawWeeklyMovements.test.ts`

## Regles

`drawWeeklyMovementIds(movements, previousWeekIds, random)` retourne les identifiants d'au plus dix mouvements distincts. Le module ne lit ni n'ecrit la bibliotheque ; la memorisation de la proposition et son renouvellement selon le calendrier de Paris seront integres separement.

Les identifiants proposes la semaine precedente sont exclus avant le tirage. Un mouvement sans score enregistre utilise la valeur initiale `1`. Pour chaque mouvement encore eligible, `poids = 6 - score` : les scores `1` a `5` donnent des poids `5` a `1`, sans influence du niveau de salsa ni du tag de maitrise.

A chaque choix, un mouvement est selectionne avec la probabilite `poids / somme des poids des candidats restants`, puis retire des candidats. Si moins de dix candidats sont eligibles, ils sont tous proposes une seule fois ; s'il n'en reste aucun, la fonction retourne une liste vide. Un identifiant en double dans les donnees source ne peut pas etre propose deux fois.

La source aleatoire est injectable pour verifier les bornes du tirage avec des tests reproductibles. Elle doit retourner un nombre compris entre `0` inclus et `1` exclu.
