# RevisionPage

Implementation : `src/features/revisions/components/RevisionPage.tsx`

Test : `src/features/revisions/components/RevisionPage.test.tsx`

## Responsabilite

Affiche la route `#/revisions` pour la bibliotheque connectee, avec la proposition hebdomadaire conservee dans le dossier local et la notation sur cette meme page.

## Comportement

- Charge la proposition par `loadProposal` et affiche au plus dix mouvements distincts. Chaque nom ouvre la fiche avec un retour vers `Revisions` ; la notation est deleguee a `RevisionRating` et enregistree par `rateMovement`.
- Une appreciation reussie actualise la fiche dans la liste sans changer les mouvements proposes pour la semaine.
- Differencie une bibliotheque vide, une semaine sans candidat eligible et des fiches proposees puis supprimees. Une erreur de chargement n'empeche pas le retour a la bibliotheque.
- Controle la periode `Europe/Paris` tant que la page reste ouverte et recharge la proposition si une nouvelle semaine commence ; un retour sur l'onglet declenche aussi cette verification.
- N'affiche ni le score cache ni un historique des appreciations.
