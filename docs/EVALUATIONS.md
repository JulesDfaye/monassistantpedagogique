# Section Évaluation

## Fichiers
- `supabase/migrations/013_evaluations.sql` : table, enums, RLS, bucket privé `evaluations-official`.
- `src/lib/evaluations.ts` : sections, niveaux, limite de 20 Mo.
- `src/components/DocumentViewerModal.tsx` : visionneuse (PDF.js ; aperçu Word simplifié).
- `src/app/api/evaluations/[id]/file/route.ts` : lecture ou téléchargement (`?download=1`).
- `src/app/(app)/administration/evaluations/page.tsx` : espace administrateur.
- `src/app/(app)/evaluations/epreuves/page.tsx` : espace enseignant.
- `src/app/(app)/layout.tsx` : menus mis à jour (REMPLACÉ : fusionner si personnalisé).

## Installation
1. Extraire le ZIP à la racine du projet.
2. `bash scripts/installer-evaluations.sh`
3. Exécuter `013_evaluations.sql` dans Supabase (SQL Editor).
4. `npm run build` puis `npm run dev`.

## Contrôle d'accès
- Administrateur (`super_admin`) : ajoute, masque/publie, supprime.
- Autres utilisateurs connectés : voient uniquement les documents publiés ; visualisation et téléchargement.
- Les pages `/administration/*` sont déjà réservées au super_admin par le middleware existant ; `/evaluations/*` est protégée par la règle `/evaluations`.

## Limites
- Non compilé ni testé dans un navigateur.
- Aperçu Word simplifié (pas de mise en page exacte).
- Formats acceptés : PDF et .docx (pas .doc).
- Les sections sont fixes (4 valeurs de l'enum) ; en ajouter exige une migration.
