import React, { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Pencil,
  X,
  Save,
} from "lucide-react";
import Swal from "sweetalert2";
import { api } from "../api"; // ✅ ../api (এক ধাপ উপরে)

export default function SpecialProductsAdmin() {
  const [items, setItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () =>
    Promise.all([
      api("/admin/special-products"),
      api("/products", { auth: false }),
    ]).then(([s, p]) => {
      setItems(Array.isArray(s) ? s : []);
      setProducts(Array.isArray(p) ? p : []);
    });

  useEffect(() => {
    load().catch((e) => Swal.fire("Error", e.message, "error"));
  }, []);

  const reorder = async (idx, dir) => {
    const to = idx + dir;
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    [next[idx], next[to]] = [next[to], next[idx]];
    setItems(next);
    try {
      await api("/admin/special-products/reorder/bulk", {
        method: "PUT",
        body: JSON.stringify({ ids: next.map((i) => i._id) }),
      });
    } catch (e) {
      Swal.fire("Error", e.message, "error");
    }
  };

  const remove = async (id) => {
    const ok = await Swal.fire({
      title: "Delete special product?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
    });
    if (!ok.isConfirmed) return;
    await api(`/admin/special-products/${id}`, { method: "DELETE" });
    load();
  };

  const save = async (data, id) => {
    setBusy(true);
    try {
      if (id) {
        await api(`/admin/special-products/${id}`, {
          method: "PUT",
          body: JSON.stringify(data),
        });
      } else {
        await api("/admin/special-products", {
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

  const canAdd = items.length < 2;

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Special Products</h1>
          <p className="text-sm text-neutral-500">
            হোমপেজে ২টি স্পেশাল কার্ড দেখাবে। সর্বোচ্চ ২টি।
          </p>
        </div>
        <button
          disabled={!canAdd}
          onClick={() =>
            setEditing({
              productId: "",
              title: "",
              subtitle: "",
              badge: "SPECIAL",
              accentColor: "#F54900",
            })
          }
          className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 font-bold text-white transition hover:bg-orange-600 disabled:opacity-40"
        >
          <Plus size={16} /> Add Special
        </button>
      </div>

      <div className="space-y-3">
        {items.length === 0 && (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-neutral-500">
            No special products yet. Add up to 2.
          </div>
        )}

        {items.map((it, idx) => (
          <div
            key={it._id}
            className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3"
          >
            <img
              src={it.product?.images?.[0] || "https://placehold.co/80x80"}
              alt=""
              className="h-16 w-16 rounded object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="font-bold truncate">
                {it.title || it.product?.title}
              </p>
              <p className="text-xs text-neutral-500 truncate">
                {it.badge} · {it.product?.title}
              </p>
            </div>
            <button
              onClick={() => reorder(idx, -1)}
              disabled={idx === 0}
              className="rounded p-1.5 hover:bg-neutral-100 disabled:opacity-30"
            >
              <ChevronUp size={16} />
            </button>
            <button
              onClick={() => reorder(idx, 1)}
              disabled={idx === items.length - 1}
              className="rounded p-1.5 hover:bg-neutral-100 disabled:opacity-30"
            >
              <ChevronDown size={16} />
            </button>
            <button
              onClick={() => setEditing({ ...it, productId: it.product?._id })}
              className="rounded p-1.5 hover:bg-neutral-100"
            >
              <Pencil size={16} />
            </button>
            <button
              onClick={() => remove(it._id)}
              className="rounded p-1.5 text-red-600 hover:bg-red-50"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>

      {editing && (
        <EditDialog
          initial={editing}
          products={products}
          busy={busy}
          onSave={(data) => save(data, editing._id)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function EditDialog({ initial, products, onSave, onClose, busy }) {
  const [f, setF] = useState({
    productId: initial.productId || "",
    title: initial.title || "",
    subtitle: initial.subtitle || "",
    badge: initial.badge || "SPECIAL",
    accentColor: initial.accentColor || "#F54900",
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold">
            {initial._id ? "Edit" : "Add"} Special Product
          </h3>
          <button onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3">
          <label className="block text-sm">
            <span className="font-bold">Product</span>
            <select
              value={f.productId}
              onChange={(e) => setF({ ...f, productId: e.target.value })}
              className="mt-1 w-full rounded border p-2"
              disabled={!!initial._id}
            >
              <option value="">— Select —</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm">
            <span className="font-bold">Title</span>
            <input
              value={f.title}
              onChange={(e) => setF({ ...f, title: e.target.value })}
              className="mt-1 w-full rounded border p-2"
              placeholder="Custom title (optional)"
            />
          </label>

          <label className="block text-sm">
            <span className="font-bold">Subtitle</span>
            <textarea
              value={f.subtitle}
              onChange={(e) => setF({ ...f, subtitle: e.target.value })}
              className="mt-1 w-full rounded border p-2"
              rows={2}
              placeholder="Short description"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="font-bold">Badge</span>
              <input
                value={f.badge}
                onChange={(e) => setF({ ...f, badge: e.target.value })}
                className="mt-1 w-full rounded border p-2"
              />
            </label>
            <label className="block text-sm">
              <span className="font-bold">Accent Color</span>
              <input
                type="color"
                value={f.accentColor}
                onChange={(e) => setF({ ...f, accentColor: e.target.value })}
                className="mt-1 h-10 w-full rounded border"
              />
            </label>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded border px-4 py-2">
            Cancel
          </button>
          <button
            onClick={() => onSave(f)}
            disabled={busy || !f.productId}
            className="flex items-center gap-2 rounded bg-orange-500 px-4 py-2 font-bold text-white disabled:opacity-40"
          >
            <Save size={16} /> {busy ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
