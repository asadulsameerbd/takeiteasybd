import React, { useEffect, useState } from "react";
import { Plus, Trash2, Pencil, X, Save } from "lucide-react";
import Swal from "sweetalert2";
import { api } from "../api";

export default function PagesAdmin() {
  const [pages, setPages] = useState([]);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () =>
    api("/admin/store-pages")
      .then((d) => setPages(Array.isArray(d) ? d : []))
      .catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const remove = async (id) => {
    const ok = await Swal.fire({
      title: "Delete page?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
    });
    if (!ok.isConfirmed) return;
    await api(`/admin/store-pages/${id}`, { method: "DELETE" });
    load();
  };

  const save = async (data, id) => {
    setBusy(true);
    try {
      if (id) {
        await api(`/admin/store-pages/${id}`, {
          method: "PUT",
          body: JSON.stringify(data),
        });
      } else {
        await api("/admin/store-pages", {
          method: "POST",
          body: JSON.stringify(data),
        });
      }
      setEditing(null);
      load();
    } catch (e) {
      Swal.fire("Error", e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Custom Pages</h1>
          <p className="text-sm text-neutral-500">
            HTML/CSS সহ নতুন পেজ তৈরি করুন। নেভবারে অটো যুক্ত হবে।
          </p>
        </div>
        <button
          onClick={() =>
            setEditing({
              title: "",
              slug: "",
              content: "<h2>Welcome</h2>",
              customCss: "",
              published: true,
              showInNav: true,
              navOrder: 0,
            })
          }
          className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 font-bold text-white hover:bg-orange-600"
        >
          <Plus size={16} /> New Page
        </button>
      </div>

      <div className="space-y-2">
        {pages.length === 0 && (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-neutral-500">
            No custom pages yet.
          </div>
        )}

        {pages.map((p) => (
          <div
            key={p._id}
            className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-200 bg-white p-3"
          >
            <div className="flex-1 min-w-0">
              <p className="font-bold truncate">{p.title}</p>
              <p className="text-xs text-neutral-500 truncate">
                /page/{p.slug} · {p.published ? "Published" : "Draft"} · Nav #
                {p.navOrder}
              </p>
            </div>
            <button
              onClick={() => setEditing(p)}
              className="rounded p-1.5 hover:bg-neutral-100"
            >
              <Pencil size={16} />
            </button>
            <button
              onClick={() => remove(p._id)}
              className="rounded p-1.5 text-red-600 hover:bg-red-50"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>

      {editing && (
        <PageEditDialog
          initial={editing}
          busy={busy}
          onSave={(d) => save(d, editing._id)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function PageEditDialog({ initial, onSave, onClose, busy }) {
  const [f, setF] = useState({
    title: initial.title || "",
    slug: initial.slug || "",
    content: initial.content || "",
    customCss: initial.customCss || "",
    published: initial.published ?? true,
    showInNav: initial.showInNav ?? true,
    navOrder: initial.navOrder ?? 0,
  });

  const slugify = (s) =>
    s
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white">
        <div className="flex items-center justify-between border-b p-4">
          <h3 className="text-lg font-bold">
            {initial._id ? "Edit" : "New"} Page
          </h3>
          <button onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="font-bold">Title</span>
              <input
                value={f.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setF({
                    ...f,
                    title,
                    slug: initial._id ? f.slug : slugify(title),
                  });
                }}
                className="mt-1 w-full rounded border p-2"
              />
            </label>
            <label className="block text-sm">
              <span className="font-bold">Slug</span>
              <input
                value={f.slug}
                onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })}
                className="mt-1 w-full rounded border p-2 font-mono text-xs"
              />
            </label>
          </div>

          <label className="block text-sm">
            <span className="font-bold">HTML Content</span>
            <textarea
              value={f.content}
              onChange={(e) => setF({ ...f, content: e.target.value })}
              className="mt-1 h-40 w-full rounded border p-2 font-mono text-xs"
              placeholder="<h2>Hello</h2>"
            />
          </label>

          <label className="block text-sm">
            <span className="font-bold">Custom CSS</span>
            <textarea
              value={f.customCss}
              onChange={(e) => setF({ ...f, customCss: e.target.value })}
              className="mt-1 h-32 w-full rounded border p-2 font-mono text-xs"
              placeholder=".my-class { color: red; }"
            />
          </label>

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={f.published}
                onChange={(e) => setF({ ...f, published: e.target.checked })}
              />
              Published
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={f.showInNav}
                onChange={(e) => setF({ ...f, showInNav: e.target.checked })}
              />
              Show in Navbar
            </label>
            <label className="flex items-center gap-2 text-sm">
              Nav Order:
              <input
                type="number"
                value={f.navOrder}
                onChange={(e) =>
                  setF({ ...f, navOrder: Number(e.target.value) })
                }
                className="w-16 rounded border p-1"
              />
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t p-4">
          <button onClick={onClose} className="rounded border px-4 py-2">
            Cancel
          </button>
          <button
            onClick={() => onSave(f)}
            disabled={busy || !f.title || !f.slug}
            className="flex items-center gap-2 rounded bg-orange-500 px-4 py-2 font-bold text-white disabled:opacity-40"
          >
            <Save size={16} /> {busy ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
