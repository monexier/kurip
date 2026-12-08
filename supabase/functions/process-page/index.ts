// POST /functions/v1/process-page
//   { "page_id": "<uuid>" }   read an uploaded page photo
//   { "text": "..." }         save a quick typed note (from the widget or app)
// Reads the page with Claude, stores items with their position on the photo, then
// researches items in the background and attaches links.
import Anthropic from "@anthropic-ai/sdk";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readPage, researchItem, splitQuickNote } from "../_shared/claude.ts";

const anthropic = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY") });

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function researchPage(db: SupabaseClient, pageId: string) {
  const { data: items } = await db
    .from("items")
    .select("id, kind, text, research_status")
    .eq("page_id", pageId)
    .eq("research_status", "pending")
    .order("position");
  const { data: all } = await db.from("items").select("text").eq("page_id", pageId);
  const context = (all ?? []).map((i) => `- ${i.text}`).join("\n");
  await Promise.all(
    (items ?? []).map(async (item) => {
      try {
        const r = await researchItem(anthropic, item, context);
        await db.from("items").update({ research: r.summary, links: r.links, research_status: "ready" }).eq("id", item.id);
      } catch (e) {
        console.error("research failed", item.id, e);
        await db.from("items").update({ research_status: "error" }).eq("id", item.id);
      }
    }),
  );
  await db.from("pages").update({ status: "ready" }).eq("id", pageId);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const auth = req.headers.get("Authorization");
  if (!auth) return json({ error: "Not signed in" }, 401);

  // Act as the signed-in user so row-level security applies.
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });
  const { data: userData } = await db.auth.getUser(auth.replace(/^Bearer /, ""));
  if (!userData.user) return json({ error: "Not signed in" }, 401);

  const body = await req.json().catch(() => ({}));

  try {
    // Quick typed note
    if (typeof body.text === "string" && body.text.trim()) {
      const text = body.text.trim().slice(0, 4000);
      const { data: page, error } = await db
        .from("pages")
        .insert({ source: "quick", raw_text: text, title: text.slice(0, 40), status: "reading" })
        .select()
        .single();
      if (error) throw error;
      let split;
      try {
        split = await splitQuickNote(anthropic, text);
      } catch {
        split = { title: text.slice(0, 40), items: [{ kind: "idea" as const, text, needs_research: false }] };
      }
      await db.from("items").insert(
        split.items.map((it, i) => ({
          page_id: page.id,
          position: i,
          kind: it.kind,
          text: it.text,
          research_status: it.needs_research ? "pending" : "none",
        })),
      );
      const needs = split.items.some((i) => i.needs_research);
      await db.from("pages").update({ title: split.title, status: needs ? "researching" : "ready" }).eq("id", page.id);
      if (needs) EdgeRuntime.waitUntil(researchPage(db, page.id));
      return json({ page_id: page.id });
    }

    // Scanned page
    const pageId = body.page_id;
    if (typeof pageId !== "string") return json({ error: "page_id or text required" }, 400);
    const { data: page, error } = await db.from("pages").select("*").eq("id", pageId).single();
    if (error || !page?.image_path) return json({ error: "Page not found" }, 404);

    await db.from("pages").update({ status: "reading", error: null }).eq("id", pageId);
    const { data: file, error: dlErr } = await db.storage.from("pages").download(page.image_path);
    if (dlErr || !file) throw dlErr ?? new Error("Image missing");
    const bytes = new Uint8Array(await file.arrayBuffer());

    const reading = await readPage(anthropic, {
      base64: toBase64(bytes),
      mediaType: page.image_path.endsWith(".png") ? "image/png" : "image/jpeg",
      width: page.image_width,
      height: page.image_height,
    });

    const clamp = (v: number, max: number) => Math.max(0, Math.min(Math.round(v), max));
    await db.from("items").delete().eq("page_id", pageId); // re-processing replaces items
    if (reading.items.length) {
      await db.from("items").insert(
        reading.items.map((it, i) => ({
          page_id: pageId,
          position: i,
          kind: it.kind,
          text: it.text,
          done: it.done,
          box_x: clamp(it.box_x, page.image_width),
          box_y: clamp(it.box_y, page.image_height),
          box_w: clamp(it.box_w, page.image_width),
          box_h: clamp(it.box_h, page.image_height),
          research_status: it.needs_research ? "pending" : "none",
        })),
      );
    }
    const needs = reading.items.some((i) => i.needs_research);
    await db
      .from("pages")
      .update({
        title: reading.title,
        raw_text: reading.raw_text,
        page_number: reading.page_number ?? page.page_number,
        page_date: reading.page_date && /^\d{4}-\d{2}-\d{2}$/.test(reading.page_date) ? reading.page_date : page.page_date,
        status: needs ? "researching" : "ready",
      })
      .eq("id", pageId);
    if (needs) EdgeRuntime.waitUntil(researchPage(db, pageId));
    return json({ page_id: pageId, items: reading.items.length });
  } catch (e) {
    console.error(e);
    const message = e instanceof Error ? e.message : String(e);
    if (typeof body.page_id === "string") {
      await db.from("pages").update({ status: "error", error: message }).eq("id", body.page_id);
    }
    return json({ error: message }, 500);
  }
});
