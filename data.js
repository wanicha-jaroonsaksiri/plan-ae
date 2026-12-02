// Netlify Function: เก็บ/อ่านข้อมูลส่วนกลางของเว็บ Plan - AE (tasks / issues / brands)
// ใช้ Netlify Blobs ซึ่งมีให้ใช้ฟรีกับทุกไซต์บน Netlify อยู่แล้ว ไม่ต้องสมัครหรือใส่ค่าอะไรเพิ่ม
// เรียกใช้จากหน้าเว็บผ่าน /.netlify/functions/data?col=tasks|issues|brands(&id=...)
import { getStore } from "@netlify/blobs";

const ALLOWED = new Set(["tasks", "issues", "brands", "types"]);

export default async (req) => {
  const url = new URL(req.url);
  const col = url.searchParams.get("col");
  const id = url.searchParams.get("id");

  if (!ALLOWED.has(col)) {
    return Response.json({ error: "bad collection" }, { status: 400 });
  }
  const store = getStore(col);

  try {
    if (req.method === "GET") {
      const { blobs } = await store.list();
      const items = await Promise.all(
        blobs.map(async (b) => {
          const data = await store.get(b.key, { type: "json" });
          return data ? { id: b.key, ...data } : null;
        })
      );
      return Response.json(items.filter(Boolean));
    }

    if (req.method === "POST") {
      if (!id) return Response.json({ error: "missing id" }, { status: 400 });
      const body = await req.json();
      await store.setJSON(id, body);
      return Response.json({ id });
    }

    if (req.method === "PUT") {
      if (!id) return Response.json({ error: "missing id" }, { status: 400 });
      const patch = await req.json();
      const existing = (await store.get(id, { type: "json" })) || {};
      await store.setJSON(id, { ...existing, ...patch });
      return Response.json({ ok: true });
    }

    if (req.method === "DELETE") {
      if (!id) return Response.json({ error: "missing id" }, { status: 400 });
      await store.delete(id);
      return Response.json({ ok: true });
    }

    return Response.json({ error: "method not allowed" }, { status: 405 });
  } catch (err) {
    return Response.json({ error: String(err && err.message || err) }, { status: 500 });
  }
};

export const config = { path: "/.netlify/functions/data" };
