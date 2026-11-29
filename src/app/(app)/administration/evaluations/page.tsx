"use client";
import { useCallback, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import DocumentViewerModal from "@/components/DocumentViewerModal";
import { KINDS, LEVELS, MAX_FILE_BYTES, SECTIONS, type EvaluationResource, type SectionValue } from "@/lib/evaluations";

export default function AdminEvaluations() {
  const supabase = createSupabaseBrowserClient();
  const [section, setSection] = useState<SectionValue>("trimestre_1");
  const [items, setItems] = useState<EvaluationResource[]>([]);
  const [viewing, setViewing] = useState<EvaluationResource | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", kind: "epreuve", level: "", discipline: "", file: null as File | null });

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from("evaluation_resources")
      .select("id,title,description,section,kind,level,discipline,file_type,status,created_at")
      .eq("section", section)
      .neq("status", "archived")
      .order("created_at", { ascending: false });
    setItems((data ?? []) as EvaluationResource[]);
  }, [section, supabase]);

  useEffect(() => { charger(); }, [charger]);

  async function televerser(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const file = form.file;
    if (!file) return setMessage("Sélectionnez un fichier PDF ou Word (.docx).");
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "pdf" && ext !== "docx") return setMessage("Format non accepté : PDF ou .docx uniquement.");
    if (file.size > MAX_FILE_BYTES) return setMessage("Fichier trop volumineux (20 Mo maximum).");
    setBusy(true);
    const { data: { user } } = await supabase.auth.getUser();
    const safe = file.name.replace(/[^\w.\-]+/g, "_");
    const path = `${section}/${Date.now()}-${safe}`;
    const up = await supabase.storage.from("evaluations-official").upload(path, file, { contentType: file.type || undefined });
    if (up.error) { setBusy(false); return setMessage(up.error.message); }
    const { error } = await supabase.from("evaluation_resources").insert({
      title: form.title, description: form.description || null, section, kind: form.kind,
      level: form.level || null, discipline: form.discipline || null,
      file_path: path, file_type: ext, file_size: file.size, uploaded_by: user?.id ?? null, status: "published",
    });
    if (error) {
      await supabase.storage.from("evaluations-official").remove([path]);
      setBusy(false);
      return setMessage(error.message);
    }
    setBusy(false);
    setMessage("Document publié.");
    setForm({ title: "", description: "", kind: "epreuve", level: "", discipline: "", file: null });
    (document.getElementById("eval-file") as HTMLInputElement | null)?.value && ((document.getElementById("eval-file") as HTMLInputElement).value = "");
    charger();
  }

  async function supprimer(item: EvaluationResource) {
    if (!confirm(`Supprimer définitivement « ${item.title} » ?`)) return;
    const { data } = await supabase.from("evaluation_resources").select("file_path").eq("id", item.id).single();
    const { error } = await supabase.from("evaluation_resources").delete().eq("id", item.id);
    if (error) return setMessage(error.message);
    if (data?.file_path) await supabase.storage.from("evaluations-official").remove([data.file_path]);
    charger();
  }

  async function basculer(item: EvaluationResource) {
    await supabase.from("evaluation_resources").update({ status: item.status === "published" ? "draft" : "published" }).eq("id", item.id);
    charger();
  }

  return (
    <div className="space-y-4">
      <div className="card">
        <h1 className="text-xl font-bold">Évaluation</h1>
        <p className="mt-1 text-sm text-slate-600">Chargez les évaluations et épreuves (PDF ou Word). Les enseignants peuvent les visualiser et les télécharger.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {SECTIONS.map(s => (
            <button key={s.value} onClick={() => setSection(s.value)}
              className={`rounded-full px-3 py-1 text-xs ${section === s.value ? "bg-brand-600 text-white" : "bg-slate-100"}`}>{s.label}</button>
          ))}
        </div>
      </div>

      <form onSubmit={televerser} className="card space-y-3">
        <h2 className="font-semibold">Ajouter dans « {SECTIONS.find(s => s.value === section)?.label} »</h2>
        <input className="input" placeholder="Titre" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
        <textarea className="input" placeholder="Description (facultatif)" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
        <div className="grid gap-3 md:grid-cols-3">
          <select className="input" value={form.kind} onChange={e => setForm({ ...form, kind: e.target.value })}>
            {KINDS.map(k => <option key={k.value} value={k.value}>{k.label}</option>)}
          </select>
          <select className="input" value={form.level} onChange={e => setForm({ ...form, level: e.target.value })}>
            <option value="">Tous niveaux</option>
            {LEVELS.map(l => <option key={l}>{l}</option>)}
          </select>
          <input className="input" placeholder="Discipline (facultatif)" value={form.discipline} onChange={e => setForm({ ...form, discipline: e.target.value })} />
        </div>
        <input id="eval-file" type="file" accept=".pdf,.docx" onChange={e => setForm({ ...form, file: e.target.files?.[0] ?? null })} />
        <button className="btn" type="submit" disabled={busy}>{busy ? "Envoi…" : "Téléverser et publier"}</button>
        {message && <p className="text-sm text-slate-600">{message}</p>}
      </form>

      <div className="card">
        <ul className="divide-y divide-slate-100">
          {items.map(i => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{i.title}</p>
                <p className="text-xs text-slate-500">
                  {i.kind === "evaluation" ? "Évaluation" : "Épreuve"} · {i.level ?? "Tous niveaux"}{i.discipline ? ` · ${i.discipline}` : ""} · {i.file_type.toUpperCase()} · {i.status === "published" ? "Publié" : "Masqué"}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-sm">
                <button className="btn" onClick={() => setViewing(i)}>Visualiser</button>
                <a className="self-center text-brand-700 underline" href={`/api/evaluations/${i.id}/file?download=1`}>Télécharger</a>
                <button className="underline" onClick={() => basculer(i)}>{i.status === "published" ? "Masquer" : "Publier"}</button>
                <button className="text-red-600 underline" onClick={() => supprimer(i)}>Supprimer</button>
              </div>
            </li>
          ))}
          {!items.length && <li className="py-3 text-sm text-slate-500">Aucun document dans cette section.</li>}
        </ul>
      </div>

      {viewing && (
        <DocumentViewerModal open onClose={() => setViewing(null)} title={viewing.title}
          fileUrl={`/api/evaluations/${viewing.id}/file`} downloadUrl={`/api/evaluations/${viewing.id}/file?download=1`} fileType={viewing.file_type} />
      )}
    </div>
  );
}
