#!/usr/bin/env bash
set -e
npm install pdfjs-dist mammoth dompurify
npm install -D @types/dompurify
echo "Dépendances installées. Exécutez ensuite supabase/migrations/013_evaluations.sql dans Supabase."
