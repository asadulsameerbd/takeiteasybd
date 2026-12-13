import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "./api";

export default function DynamicPage() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api(`/store-pages/${slug}`, { auth: false })
      .then((d) => {
        setPage(d);
        if (d.metaTitle) document.title = d.metaTitle;
      })
      .catch((e) => setError(e.message || "Page not found"))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!page?.customCss) return;
    const styleId = `page-css-${page._id}`;
    if (document.getElementById(styleId)) return;
    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = page.customCss;
    document.head.appendChild(style);
    return () => document.getElementById(styleId)?.remove();
  }, [page?._id, page?.customCss]);

  if (loading) return <div className="py-16 text-center">Loading page...</div>;
  if (error)
    return (
      <main className="wrap page py-16 text-center">
        <h1 className="text-2xl font-bold">Page not found</h1>
        <Link to="/" className="mt-4 inline-block text-orange-600 font-bold">
          ← Back to home
        </Link>
      </main>
    );

  return (
    <main className="wrap page mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-extrabold text-stone-900 sm:text-4xl">
        {page.title}
      </h1>
      <div
        className="dynamic-page-content mt-6"
        dangerouslySetInnerHTML={{ __html: page.content || "" }}
      />
    </main>
  );
}
