"use client";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import DocumentViewerModal, { type ViewerFileType } from "@/components/DocumentViewerModal";

const LANGUES = [["wolof","Wolof"],["pulaar","Pulaar"],["seereer","Seereer"],["joola","Joola"],["mandinka","Mandinka"],["sooninke","Sooninke"]] as const;
const ETAPES: Record<string, string> = {
  emergence_l1: "CI/CP · Émergence en L1",
  transition_l1_l2: "CE · Transition L1 → L2",
  consolidation_bilingue: "CM · Consolidation bilingue",
};
const ONGLETS = [["fiche_preparation","Fiches de préparation"],["guide_referentiel","Guides & Référentiels"]];

type Resource = { id: string; title: string; language: string; level: string; stage: string; file_type: ViewerFileType };

export default function BibliothequeMohebs() {
  const supabase = createSupabaseBrowserClient();
  const [onglet, setOnglet] = useState("fiche_preparation");
  const [langue, setLangue] = useState("");
  const [niveau, setNiveau] = useState("");
  const [resources, setResources] = useState<Resource[]>([]);
  const [viewing, setViewing] = useState<Resource | null>(null);

  async function charger(type = onglet) {
    let query = supabase
      .from("mohebs_resources")
      .select("id,title,language,level,stage,file_type")
      .eq("status", "published")
      .eq("resource_type", type)
      .order("created_at", { ascending: false });
    if (langue) query = query.eq("language", langue);
    if (niveau) query = query.eq("level", niveau);
    const { data } = await query;
    setResources((data ?? []) as Resource[]);
  }

  function changerOnglet(v: string) { setOnglet(v); charger(v); }

  return (
    <div className="card">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">Dossier MOHEBS</h1>
        <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-medium text-brand-700">Bilingue L1/L2</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {ONGLETS.map(([v, l]) => (
          <button key={v} className={`rounded-full px-3 py-1 text-xs ${onglet === v ? "bg-brand-600 text-white" : "bg-slate-100"}`} onClick={() => changerOnglet(v)}>{l}</button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <select className="input max-w-xs" value={langue} onChange={e => setLangue(e.target.value)}>
          <option value="">Toutes les langues</option>
          {LANGUES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select className="input max-w-xs" value={niveau} onChange={e => setNiveau(e.target.value)}>
          <option value="">Tous les niveaux</option>
          {["CI","CP","CE1","CE2","CM1","CM2"].map(n => <option key={n}>{n}</option>)}
        </select>
        <button className="btn" onClick={() => charger()}>Filtrer</button>
      </div>

      <ul className="mt-4 divide-y divide-slate-100">
        {resources.map(r => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-medium">{r.title}</p>
              <p className="text-xs text-slate-500">{r.language} · {r.level} · {ETAPES[r.stage]} · {r.file_type.toUpperCase()}</p>
            </div>
            <div className="flex gap-3 text-sm">
              <button className="btn" onClick={() => setViewing(r)}>Visualiser</button>
              <a className="text-brand-700 underline self-center" href={`/api/mohebs/${r.id}/file?download=1`}>Télécharger</a>
            </div>
          </li>
        ))}
        {!resources.length && <li className="py-3 text-sm text-slate-500">Aucune ressource. Utilisez « Filtrer » pour afficher la liste.</li>}
      </ul>

      {viewing && (
        <DocumentViewerModal
          open
          onClose={() => setViewing(null)}
          title={viewing.title}
          fileUrl={`/api/mohebs/${viewing.id}/file`}
          downloadUrl={`/api/mohebs/${viewing.id}/file?download=1`}
          fileType={viewing.file_type}
        />
      )}
    </div>
  );
}
