// =====================================================================
// Protected video links.
// The student area asks for a video; we check the student is enrolled and
// return a Bunny Stream embed URL that expires in 4 hours. Without this
// signature the video will not play, so links cannot be shared.
//
// Deploy:  supabase functions deploy lesson-media
// Secrets: supabase secrets set BUNNY_LIBRARY_ID=123456 BUNNY_TOKEN_KEY=xxxx
//          (Bunny → Stream → your library → Security → Token authentication key)
// =====================================================================
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (d: unknown, status = 200) =>
    new Response(JSON.stringify(d), { status, headers: { ...cors, "Content-Type": "application/json" } });

  // Who is asking? (uses the student's own login token, so RLS applies)
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: { user } } = await db.auth.getUser();
  if (!user) return json({ error: "Please sign in again." }, 401);

  const { data: enr } = await db.from("enrollments").select("email").eq("product", "breath-hold-7").maybeSingle();
  if (!enr) return json({ error: "No course on this account." }, 403);

  const { video } = await req.json().catch(() => ({}));
  if (!video || !/^[0-9a-f-]{36}$/i.test(video)) return json({ error: "Unknown video." }, 400);

  const lib = Deno.env.get("BUNNY_LIBRARY_ID")!;
  const key = Deno.env.get("BUNNY_TOKEN_KEY")!;
  const expires = Math.floor(Date.now() / 1000) + 4 * 3600;
  const token = await sha256(key + video + expires);
  return json({ url: `https://iframe.mediadelivery.net/embed/${lib}/${video}?token=${token}&expires=${expires}&preload=true&responsive=true` });
});
