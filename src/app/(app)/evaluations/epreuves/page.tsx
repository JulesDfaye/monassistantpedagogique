"use client";
import { useCallback, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import DocumentViewerModal from "@/components/DocumentViewerModal";
import { LEVELS, SECTIONS, type EvaluationResource, type SectionValue } from "@/lib/evaluations";

export default function EpreuvesOfficielles() {
  const supabase = createSupabaseBrowserClient();
  const [section, setSection] = useState<SectionValue>("trimestre_1");
  const [level, setLevel] = useState("");
  const [items, setItems] = useState<EvaluationResource[]>([]);
  const [viewing, setViewing] = useState<EvaluationResource | null>(null);

  const charger = useCallback(async () => {
    let q = supabase
      .from("evaluation_resources")
      .select("id,title,description,section,kind,level,discipline,file_type,status,created_at")
      .eq("section", section).eq("status", "published")
      .order("created_at", { ascending: false });
    if (level) q = q.or(`level.eq.${level},level.is.null`);
    const { data } = await q;
    setItems((data ?? []) as EvaluationResource[]);
  }, [section, level, supabase]);

  useEffect(() => { charger(); }, [charger]);

  return (
    <div className="card">
      <h1 className="text-xl font-bold">Évaluations et épreuves</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        {SECTIONS.map(s => (
          <button key={s.value} onClick={() => setSection(s.value)}
            className={`rounded-full px-3 py-1 text-xs ${section === s.value ? "bg-brand-600 text-white" : "bg-slate-100"}`}>{s.label}</button>
        ))}
      </div>
      <select className="input mt-4 max-w-xs" value={level} onChange={e => setLevel(e.target.value)}>
        <option value="">Tous les niveaux</option>
        {LEVELS.map(l => <option key={l}>{l}</option>)}
      </select>
      <ul className="mt-4 divide-y divide-slate-100">
        {items.map(i => (
          <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-medium">{i.title}</p>
              {i.description && <p className="text-xs text-slate-600">{i.description}</p>}
              <p className="text-xs text-slate-500">{i.kind === "evaluation" ? "Évaluation" : "Épreuve"} · {i.level ?? "Tous niveaux"}{i.discipline ? ` · ${i.discipline}` : ""} · {i.file_type.toUpperCase()}</p>
            </div>
            <div className="flex gap-3 text-sm">
              <button className="btn" onClick={() => setViewing(i)}>Visualiser</button>
              <a className="self-center text-brand-700 underline" href={`/api/evaluations/${i.id}/file?download=1`}>Télécharger</a>
            </div>
          </li>
        ))}
        {!items.length && <li className="py-3 text-sm text-slate-500">Aucun document disponible dans cette section.</li>}
      </ul>
      {viewing && (
        <DocumentViewerModal open onClose={() => setViewing(null)} title={viewing.title}
          fileUrl={`/api/evaluations/${viewing.id}/file`} downloadUrl={`/api/evaluations/${viewing.id}/file?download=1`} fileType={viewing.file_type} />
      )}
    </div>
  );
}
