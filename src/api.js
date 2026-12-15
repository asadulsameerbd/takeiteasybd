// client/src/api.js

const API_BASE = (
  import.meta.env.VITE_API_URL ||
  "https://take-it-easy-bd-server.vercel.app/api"
).replace(/\/+$/, "");

// ✅ API_BASE এক্সপোর্ট করা হলো (CSV Export-এর জন্য)
export { API_BASE };

// Admin ও Customer token আলাদা রাখা হয়েছে
function getToken(path = "") {
  try {
    // ✅ Admin রুটগুলো চেক করুন (uploads/image, uploads/images সহ)
    const isAdminRoute =
      path.startsWith("/admin") ||
      path.startsWith("/uploads/image") ||
      path.startsWith("/uploads/images");

    if (isAdminRoute) {
      const raw = localStorage.getItem("tie_auth");
      return raw ? JSON.parse(raw)?.adminToken || null : null;
    }

    const raw = localStorage.getItem("tie_customer");
    return raw ? JSON.parse(raw)?.token || null : null;
  } catch {
    return null;
  }
}

// Public catalogue data is safe to keep briefly in memory while navigating
// between routes. Never cache authenticated/customer/admin responses.
const PUBLIC_GET_CACHE_TTL = 20 * 1000;
const publicGetCache = new Map();
const publicGetInflight = new Map();

function canCachePublicGet(path, auth) {
  if (auth !== false) return false;
  return (
    path === "/products" ||
    path.startsWith("/products/") ||
    path === "/banners" ||
    path === "/homepage/sections" ||
    path === "/settings/delivery" ||
    path.startsWith("/pages/")
  );
}

function clearPublicGetCache() {
  publicGetCache.clear();
}

export async function api(path, options = {}) {
  const {
    method = "GET",
    body,
    auth = true,
    headers: extraHeaders = {},
  } = options;

  const safePath = path.startsWith("/") ? path : `/${path}`;
  const normalizedMethod = String(method).toUpperCase();
  const cacheable =
    normalizedMethod === "GET" && canCachePublicGet(safePath, auth);
  const cacheKey = `${normalizedMethod}:${safePath}`;

  if (cacheable) {
    const cached = publicGetCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const pending = publicGetInflight.get(cacheKey);
    if (pending) return pending;
  }

  const requestPromise = (async () => {
    const headers = { Accept: "application/json", ...extraHeaders };
    let finalBody;

    if (body !== undefined && body !== null) {
      if (body instanceof FormData) {
        finalBody = body;
      } else {
        headers["Content-Type"] = "application/json";
        finalBody = typeof body === "string" ? body : JSON.stringify(body);
      }
    }

    if (auth) {
      const token = getToken(safePath);
      if (token) headers.Authorization = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    let response;

    try {
      response = await fetch(`${API_BASE}${safePath}`, {
        method: normalizedMethod,
        headers,
        body: finalBody,
        cache: normalizedMethod === "GET" ? "default" : "no-store",
        signal: controller.signal,
      });
    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error("Request timed out. Please try again.");
      }
      throw new Error("Server connection failed. Please try again.");
    } finally {
      clearTimeout(timeoutId);
    }

    const responseText = await response.text();
    let data = null;

    try {
      data = responseText ? JSON.parse(responseText) : null;
    } catch {
      data = { message: responseText };
    }

    if (!response.ok) {
      if (response.status === 401 && safePath.startsWith("/admin")) {
        localStorage.removeItem("tie_auth");
      }
      throw new Error(data?.message || `Request failed (${response.status})`);
    }

    if (cacheable) {
      publicGetCache.set(cacheKey, {
        data,
        expiresAt: Date.now() + PUBLIC_GET_CACHE_TTL,
      });
    } else if (normalizedMethod !== "GET") {
      // A successful write may change public product/page/banner data.
      clearPublicGetCache();
    }

    return data;
  })();

  if (cacheable) {
    publicGetInflight.set(cacheKey, requestPromise);
    try {
      return await requestPromise;
    } finally {
      publicGetInflight.delete(cacheKey);
    }
  }

  return requestPromise;
}

export async function apiFetch(path) {
  return api(path, { method: "GET" });
}

export async function fileData(file, maxWidth = 1600, quality = 0.8) {
  if (!file) throw new Error("No file provided.");

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error("Failed to read file."));

    reader.onload = (event) => {
      const img = new Image();

      img.onerror = () => reject(new Error("Failed to load image."));

      img.onload = () => {
        try {
          let { width, height } = img;

          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");

          if (!ctx) throw new Error("Canvas is not supported.");

          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          resolve(canvas.toDataURL("image/jpeg", quality).split(",")[1]);
        } catch (error) {
          reject(error);
        }
      };

      img.src = event.target.result;
    };

    reader.readAsDataURL(file);
  });
}
