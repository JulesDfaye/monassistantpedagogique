# Visionneuse de documents MOHEBS

## Fichiers ajoutés ou remplacés
- `src/components/DocumentViewerModal.tsx` (nouveau)
- `src/app/api/mohebs/[id]/file/route.ts` (nouveau)
- `src/app/(app)/bibliotheque/mohebs/page.tsx` (remplacé)
- `scripts/installer-visionneuse.sh` (nouveau)

## Installation
1. Extraire ce ZIP à la racine du projet, en acceptant le remplacement de `bibliotheque/mohebs/page.tsx`.
2. `bash scripts/installer-visionneuse.sh` (installe pdfjs-dist, mammoth, dompurify).
3. `npm run build` puis `npm run dev`.
4. Se connecter, ouvrir Bibliothèque > MOHEBS, cliquer « Filtrer » puis « Visualiser ».

## Comportement
- PDF : rendu page par page avec PDF.js ; pagination, zoom, ajustement, impression, téléchargement.
- Word (.docx) : aperçu simplifié (mammoth + DOMPurify), sans mise en page exacte ; original téléchargeable.
- Texte : affichage brut lisible.
- Le fichier original n’est jamais modifié.
- Le fichier est servi par l’application, uniquement aux utilisateurs connectés, pour les ressources publiées.

## Limites connues
- Non testé dans un navigateur ni compilé : lancer `npm run build` avant déploiement.
- Un aperçu fidèle des .docx demanderait une conversion en PDF (service externe), non incluse.
- Les PDF numérisés très lourds peuvent se charger lentement sur mobile.
- La route `/api/mohebs/[id]/download` d’origine reste disponible (redirection vers URL signée).
