"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type ViewerFileType = "pdf" | "docx" | "txt";
type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  fileUrl: string;
  downloadUrl: string;
  fileType: ViewerFileType;
};

const MIN_SCALE = 0.4;
const MAX_SCALE = 4;

export default function DocumentViewerModal({ open, onClose, title, fileUrl, downloadUrl, fileType }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pdfRef = useRef<any>(null);
  const renderTaskRef = useRef<any>(null);
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(1);
  const [scale, setScale] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [text, setText] = useState<string | null>(null);

  const fitWidth = useCallback(async () => {
    if (!pdfRef.current || !containerRef.current) return;
    const p = await pdfRef.current.getPage(page);
    const base = p.getViewport({ scale: 1 });
    const available = containerRef.current.clientWidth - 24;
    setScale(Math.min(MAX_SCALE, Math.max(MIN_SCALE, available / base.width)));
  }, [page]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError(null); setHtml(null); setText(null); setNumPages(0); setPage(1); setLoading(true);
    pdfRef.current = null;

    async function load() {
      try {
        if (fileType === "pdf") {
          const pdfjs: any = await import("pdfjs-dist");
          pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
          const doc = await pdfjs.getDocument({ url: fileUrl, withCredentials: true }).promise;
          if (cancelled) return;
          pdfRef.current = doc;
          setNumPages(doc.numPages);
          const first = await doc.getPage(1);
          const base = first.getViewport({ scale: 1 });
          const available = (containerRef.current?.clientWidth ?? 800) - 24;
          setScale(Math.min(MAX_SCALE, Math.max(MIN_SCALE, available / base.width)));
        } else {
          const res = await fetch(fileUrl, { credentials: "include" });
          if (!res.ok) throw new Error("Fichier indisponible.");
          if (fileType === "txt") {
            setText(await res.text());
          } else {
            const mammoth: any = await import("mammoth/mammoth.browser");
            const DOMPurify: any = (await import("dompurify")).default;
            const result = await mammoth.convertToHtml({ arrayBuffer: await res.arrayBuffer() });
            setHtml(DOMPurify.sanitize(result.value));
          }
        }
      } catch (e: any) {
        if (!cancelled) setError(e?.message ?? "Impossible d’ouvrir ce document.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [open, fileUrl, fileType]);

  useEffect(() => {
    if (!open || fileType !== "pdf" || !pdfRef.current || !canvasRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const p = await pdfRef.current.getPage(page);
        if (cancelled) return;
        const dpr = window.devicePixelRatio || 1;
        const viewport = p.getViewport({ scale });
        const canvas = canvasRef.current!;
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        const ctx = canvas.getContext("2d")!;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderTaskRef.current?.cancel();
        renderTaskRef.current = p.render({ canvasContext: ctx, viewport });
        await renderTaskRef.current.promise;
      } catch (e: any) {
        if (e?.name !== "RenderingCancelledException") setError("Erreur d’affichage de la page.");
      }
    })();
    return () => { cancelled = true; };
  }, [open, fileType, page, scale, numPages]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (fileType === "pdf" && e.key === "ArrowRight") setPage(p => Math.min(numPages, p + 1));
      if (fileType === "pdf" && e.key === "ArrowLeft") setPage(p => Math.max(1, p - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, fileType, numPages]);

  async function imprimer() {
    if (fileType === "pdf") {
      const res = await fetch(fileUrl, { credentials: "include" });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const iframe = document.createElement("iframe");
      iframe.style.display = "none";
      iframe.src = url;
      iframe.onload = () => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => { URL.revokeObjectURL(url); iframe.remove(); }, 60000);
      };
      document.body.appendChild(iframe);
    } else {
      window.print();
    }
  }

  if (!open) return null;
  const btn = "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100 disabled:opacity-40";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-900/80" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex flex-wrap items-center gap-2 bg-white px-3 py-2 shadow">
        <p className="mr-auto max-w-[50%] truncate text-sm font-semibold">{title}</p>
        {fileType === "pdf" && (
          <>
            <button className={btn} disabled={page <= 1} onClick={() => setPage(p => p - 1)} aria-label="Page précédente">‹</button>
            <span className="text-sm">Page {numPages ? page : 0} sur {numPages}</span>
            <button className={btn} disabled={page >= numPages} onClick={() => setPage(p => p + 1)} aria-label="Page suivante">›</button>
            <button className={btn} onClick={() => setScale(s => Math.max(MIN_SCALE, +(s - 0.15).toFixed(2)))} aria-label="Zoom arrière">−</button>
            <span className="w-12 text-center text-sm">{Math.round(scale * 100)} %</span>
            <button className={btn} onClick={() => setScale(s => Math.min(MAX_SCALE, +(s + 0.15).toFixed(2)))} aria-label="Zoom avant">+</button>
            <button className={btn} onClick={fitWidth}>Ajuster</button>
          </>
        )}
        <button className={btn} onClick={imprimer}>Imprimer</button>
        <a className={btn} href={downloadUrl}>Télécharger</a>
        <button className={btn} onClick={onClose}>Fermer</button>
      </div>

      <div ref={containerRef} className="flex-1 overflow-auto p-3">
        {loading && <p className="text-center text-sm text-white">Chargement du document…</p>}
        {error && (
          <div className="mx-auto max-w-md rounded-lg bg-white p-4 text-center text-sm">
            <p className="text-red-600">{error}</p>
            <a className="mt-3 inline-block underline" href={downloadUrl}>Télécharger le fichier original</a>
          </div>
        )}
        {!error && fileType === "pdf" && (
          <div className="mx-auto w-fit bg-white shadow-lg"><canvas ref={canvasRef} /></div>
        )}
        {!error && fileType === "docx" && html && (
          <div className="mx-auto max-w-3xl rounded bg-white p-8 text-sm leading-relaxed shadow-lg [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:p-1 [&_p]:my-2"
               dangerouslySetInnerHTML={{ __html: html }} />
        )}
        {!error && fileType === "docx" && html && (
          <p className="mt-3 text-center text-xs text-slate-200">
            Aperçu simplifié : la mise en page exacte du Word n’est pas reproduite. Téléchargez l’original pour la retrouver.
          </p>
        )}
        {!error && fileType === "txt" && text !== null && (
          <pre className="mx-auto max-w-3xl whitespace-pre-wrap rounded bg-white p-6 text-sm shadow-lg">{text}</pre>
        )}
      </div>
    </div>
  );
}
