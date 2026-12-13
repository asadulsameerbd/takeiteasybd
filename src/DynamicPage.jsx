import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "./api";

const DEFAULT_TITLE = "Take It Easy";

/* meta description manage helper */
function setMetaDescription(content) {
  if (!content) return;

  let meta = document.querySelector('meta[name="description"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute("name", "description");
    document.head.appendChild(meta);
  }
  meta.setAttribute("content", content);
}

export default function DynamicPage() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  /* ------------------------------------------------------- */
  /* Fetch page data                                         */
  /* ------------------------------------------------------- */
  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError("");
    setPage(null);

    api(`/store-pages/${slug}`, { auth: false })
      .then((d) => {
        if (cancelled) return;
        setPage(d);

        // ✅ Title + Description
        document.title = d.metaTitle || d.title || DEFAULT_TITLE;
        setMetaDescription(d.metaDescription);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e.message || "Page not found");
        document.title = "Page not found · " + DEFAULT_TITLE;
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  /* ------------------------------------------------------- */
  /* Inject custom CSS (with proper cleanup)                 */
  /* ------------------------------------------------------- */
  useEffect(() => {
    if (!page?._id || !page?.customCss) return;

    const styleId = `page-css-${page._id}`;
    let styleEl = document.getElementById(styleId);

    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = page.customCss;

    return () => {
      document.getElementById(styleId)?.remove();
    };
  }, [page?._id, page?.customCss]);

  /* ------------------------------------------------------- */
  /* Scroll to top on slug change                            */
  /* ------------------------------------------------------- */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [slug]);

  /* ------------------------------------------------------- */
  /* Render                                                  */
  /* ------------------------------------------------------- */
  if (loading) {
    return (
      <main className="wrap page mx-auto w-full max-w-[1100px] px-4 py-16 text-center sm:px-6">
        <p className="text-sm text-neutral-500">Loading page...</p>
      </main>
    );
  }

  if (error || !page) {
    return (
      <main className="wrap page mx-auto w-full max-w-[1100px] px-4 py-16 text-center sm:px-6">
        <h1 className="text-2xl font-extrabold text-stone-900 sm:text-3xl">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          {error || "The page you are looking for does not exist."}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600"
        >
          ← Back to home
        </Link>
      </main>
    );
  }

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
