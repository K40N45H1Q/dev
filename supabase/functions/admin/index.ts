const url = Deno.env.get("SUPABASE_URL")!;
const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
const headers = { apikey: secret, Authorization: `Bearer ${secret}`, "Content-Type": "application/json" };
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type" };
const json = (o: unknown) => Response.json(o, { headers: cors });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const { cmd, login, password } = await req.json();
  if (cmd === "first") {
    const list = await (await fetch(`${url}/auth/v1/admin/users?per_page=1000`, { headers })).json();
    const target = list.users?.find((u: any) => u.email === `${login}@root.local` &&
      (u.user_metadata?.must_change || !u.last_sign_in_at));
    if (!target) return json({ ok: false });
    const r = await fetch(`${url}/auth/v1/admin/users/${target.id}`, { method: "PUT", headers,
      body: JSON.stringify({ password, user_metadata: { must_change: false } }) });
    return json({ ok: r.ok });
  }
  const me = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: anon, Authorization: req.headers.get("Authorization") ?? "" } });
  const user = await me.json().catch(() => ({}));
  if (user.email !== "root@root.local") return json({ ok: false, status: 403 });
  if (cmd === "users") {
    const list = await (await fetch(`${url}/auth/v1/admin/users?per_page=1000`, { headers })).json();
    return json({ ok: true, users: (list.users ?? []).map((u: any) =>
      u.email.replace("@root.local", "")) });
  }
  if (cmd === "new") {
    const r = await fetch(`${url}/auth/v1/admin/users`, { method: "POST", headers,
      body: JSON.stringify({ email: `${login}@root.local`, password, email_confirm: true,
        user_metadata: { must_change: true } }) });
    return json({ ok: r.ok, status: r.status });
  }
  if (cmd === "del") {
    const list = await (await fetch(`${url}/auth/v1/admin/users?per_page=1000`, { headers })).json();
    const target = list.users?.find((u: any) => u.email === `${login}@root.local`);
    if (!target) return json({ ok: false, status: 404 });
    const r = await fetch(`${url}/auth/v1/admin/users/${target.id}`, { method: "DELETE", headers });
    return json({ ok: r.ok, status: r.status });
  }
  return json({ ok: false, status: 400 });
});
