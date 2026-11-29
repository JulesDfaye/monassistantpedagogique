import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain; charset=utf-8",
};

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });

  const { data: resource } = await supabase
    .from("mohebs_resources")
    .select("file_path,title,file_type")
    .eq("id", params.id)
    .eq("status", "published")
    .single();
  if (!resource) return NextResponse.json({ error: "Ressource introuvable." }, { status: 404 });

  const { data: blob, error } = await supabase.storage.from("mohebs-official").download(resource.file_path);
  if (error || !blob) return NextResponse.json({ error: "Fichier indisponible." }, { status: 404 });

  const asDownload = new URL(request.url).searchParams.get("download") === "1";
  const safeName = `${resource.title}`.replace(/[^\w\-. ]+/g, "_").slice(0, 120) || "document";
  const filename = `${safeName}.${resource.file_type}`;

  return new NextResponse(await blob.arrayBuffer(), {
    headers: {
      "Content-Type": TYPES[resource.file_type] ?? "application/octet-stream",
      "Content-Disposition": `${asDownload ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
