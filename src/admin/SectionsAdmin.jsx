import React, { useEffect, useState } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import Swal from "sweetalert2";
import { api } from "../api";

export default function SectionsAdmin() {
  const [sections, setSections] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/admin/homepage/sections")
      .then((data) => setSections(Array.isArray(data) ? data : []))
      .catch((e) => Swal.fire("Error", e.message, "error"));
  }, []);

  const move = async (idx, dir) => {
    const to = idx + dir;
    if (to < 0 || to >= sections.length) return;
    const next = [...sections];
    [next[idx], next[to]] = [next[to], next[idx]];
    setSections(next);
    setBusy(true);
    try {
      await api("/admin/homepage/sections/reorder/bulk", {
        method: "PUT",
        body: JSON.stringify({ ids: next.map((s) => s._id) }),
      });
    } catch (e) {
      Swal.fire("Error", e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-6">
      <h1 className="mb-1 text-2xl font-extrabold">Homepage Sections</h1>
      <p className="mb-6 text-sm text-neutral-500">
        উপরে/নিচে সরিয়ে হোমপেজে সেকশনের ক্রম পরিবর্তন করুন।
      </p>

      <div className="space-y-2">
        {sections.length === 0 && (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-neutral-500">
            No sections found. Add from Homepage Sections page.
          </div>
        )}

        {sections.map((s, idx) => (
          <div
            key={s._id}
            className="flex items-center gap-3 rounded-lg border border-neutral-200 bg-white p-3"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
              {idx + 1}
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-bold truncate">{s.title || s.key}</p>
              <p className="text-xs text-neutral-500">
                {s.mode} · {s.active ? "Active" : "Inactive"}
              </p>
            </div>
            <button
              onClick={() => move(idx, -1)}
              disabled={idx === 0 || busy}
              className="rounded p-2 hover:bg-neutral-100 disabled:opacity-30"
            >
              <ChevronUp size={18} />
            </button>
            <button
              onClick={() => move(idx, 1)}
              disabled={idx === sections.length - 1 || busy}
              className="rounded p-2 hover:bg-neutral-100 disabled:opacity-30"
            >
              <ChevronDown size={18} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
