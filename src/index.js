import { DurableObject } from "cloudflare:workers";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

// The Worker: checks the optional password, then hands API calls to the list.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);

    if (env.PASSWORD && request.headers.get("X-Password") !== env.PASSWORD) {
      return json({ error: "password required" }, 401);
    }
    const stub = env.LIST.get(env.LIST.idFromName("main"));
    return stub.fetch(request);
  },
};

// One Durable Object holds the whole list, so every leader sees the same data
// and two people tapping at once can't overwrite each other.
export class AttendanceList extends DurableObject {
  async fetch(request) {
    const { pathname } = new URL(request.url);
    const method = request.method;
    const kids = (await this.ctx.storage.get("kids")) || {};
    const save = () => this.ctx.storage.put("kids", kids);
    const list = () =>
      json(
        Object.values(kids).sort((a, b) =>
          a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
        )
      );

    let body = {};
    if (method === "POST" || method === "PATCH") {
      try { body = await request.json(); } catch { body = {}; }
    }

    const clean = (n) => String(n || "").trim().replace(/\s+/g, " ").slice(0, 60);
    const key = (n) => clean(n).toLowerCase();
    const taken = (n, exceptId) =>
      Object.values(kids).some((k) => k.id !== exceptId && key(k.name) === key(n));
    const dup = () => json({ error: "duplicate" }, 409);

    if (pathname === "/api/kids" && method === "GET") return list();

    if (pathname === "/api/kids" && method === "POST") {
      const name = clean(body.name);
      if (!name) return json({ error: "name required" }, 400);
      if (taken(name)) return dup();
      const id = crypto.randomUUID();
      kids[id] = { id, name, status: "", ride: false };
      await save();
      return list();
    }

    if (pathname === "/api/reset" && method === "POST") {
      for (const k of Object.values(kids)) { k.status = ""; k.ride = false; }
      await save();
      return list();
    }

    const m = pathname.match(/^\/api\/kids\/([\w-]+)$/);
    if (m) {
      const kid = kids[m[1]];
      if (method === "DELETE") {
        delete kids[m[1]];
        await save();
        return list();
      }
      if (!kid) return list();
      if (method === "PATCH") {
        if (typeof body.name === "string") {
          const name = clean(body.name);
          if (name) {
            if (taken(name, kid.id)) return dup();
            kid.name = name;
          }
        }
        if (["", "yes", "no"].includes(body.status)) kid.status = body.status;
        if (typeof body.ride === "boolean") kid.ride = body.ride;
        await save();
        return list();
      }
    }
    return json({ error: "not found" }, 404);
  }
}
