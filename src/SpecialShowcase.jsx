import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { api } from "./api";

export default function SpecialShowcase({ add, onQuickBuy }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/special-products", { auth: false })
      .then((data) => setItems(Array.isArray(data) ? data : []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !items.length) return null;

  return (
    <section className="wrap section">
      <div className="sectitle">
        <div>
          <span className="eyebrow">
            <Sparkles size={12} className="inline" /> Special Picks
          </span>
          <h2>হাতে বাছাই করা স্পেশাল</h2>
          <p className="mt-2 text-sm text-neutral-500">
            এই মুহূর্তের সবচেয়ে পছন্দের ২টি পণ্য
          </p>
        </div>
        <Link to="/products">Shop all products ↗</Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-6">
        {items.map((item) => {
          const p = item.product;
          if (!p) return null;
          const image =
            p.images?.[0] || "https://placehold.co/800x1000?text=Take+It+Easy";
          return (
            <article
              key={item._id}
              className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
              style={{ borderTopColor: item.accentColor, borderTopWidth: 4 }}
            >
              <Link
                to={`/product/${p.slug}`}
                className="absolute inset-0 z-10"
                aria-label={`View ${p.title}`}
              />
              <div className="relative aspect-[5/4] overflow-hidden bg-gradient-to-br from-stone-100 to-stone-50">
                <img
                  src={image}
                  alt={p.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <span
                  className="absolute left-3 top-3 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-md"
                  style={{ backgroundColor: item.accentColor }}
                >
                  {item.badge}
                </span>
              </div>
              <div className="relative z-20 p-5">
                <h3 className="text-lg font-extrabold text-stone-900 sm:text-xl">
                  {item.title || p.title}
                </h3>
                {item.subtitle && (
                  <p className="mt-1 line-clamp-2 text-sm text-stone-500">
                    {item.subtitle}
                  </p>
                )}
                <div className="mt-3 flex items-center justify-between">
                  <strong className="text-xl font-black text-stone-950">
                    ৳{Number(p.price).toLocaleString("en-BD")}
                  </strong>
                  <span className="text-xs font-bold uppercase text-orange-600">
                    {p.category || ""}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onQuickBuy && onQuickBuy(p);
                  }}
                  className="relative z-20 mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-2.5 text-sm font-bold text-white transition hover:from-orange-600 hover:to-orange-700"
                >
                  Quick Buy <ArrowUpRight size={16} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
