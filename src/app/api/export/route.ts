import { getViewer } from "@/lib/auth/viewer";
import { EXPORT_TABLES, buildExportPayload, exportFilename, type ExportTable } from "@/lib/export-data";
import type { ServerClient } from "@/lib/supabase/server";

const PAGE = 1000;

/** Every row the signed-in person may read (row level security decides), page by page. */
async function fetchAll(supabase: ServerClient, table: ExportTable): Promise<unknown[]> {
  const rows: unknown[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`Could not load ${table}: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

/** A JSON copy of her records, made on request. Nothing is kept server-side. */
export async function GET() {
  const viewer = await getViewer().catch(() => null);
  if (!viewer) {
    return Response.json({ error: "Please sign in first." }, { status: 401 });
  }

  try {
    const loaded = await Promise.all(
      EXPORT_TABLES.map(async (table) => [table, await fetchAll(viewer.supabase, table)] as const),
    );
    const payload = buildExportPayload({
      userId: viewer.userId,
      exportedAt: new Date().toISOString(),
      sections: Object.fromEntries(loaded),
    });
    return new Response(JSON.stringify(payload), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="${exportFilename(new Date())}"`,
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    console.error("[bloomfit] data export", error instanceof Error ? error.message : error);
    return Response.json(
      { error: "Your copy could not be made just now. Please try again in a moment." },
      { status: 500 },
    );
  }
}
