import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useParams,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ShoppingBag,
  Menu,
  X,
  Trash2,
  Plus,
  Search,
  LogOut,
  UserRound,
  Pencil,
  Image as ImageIcon,
  Package,
  PackageCheck,
  Truck,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Phone,
  MapPin,
  CreditCard,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  Wallet,
  AlertCircle,
  Check,
  Tag,
  Percent,
  Bell,
  Download,
  Calendar,
  Eye,
  EyeOff,
} from "lucide-react";
import "./styles.css";
import MetaPixel from "./MetaPixel";
import pixel from "./lib/pixel";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Swal from "sweetalert2";
import { api, apiFetch, fileData, API_BASE } from "./api";
import { useAuth } from "./context/AuthContext";
import { broadcastOrderChange, orderChannel } from "./lib/orderChannel";
import logo from "./assets/logo.jpeg";
import logobgl from "./assets/logobgl.png";
const favicon = "/favicon.png";

import bkashLogo from "./assets/bkash.png";
import nagadLogo from "./assets/nagad.svg";
import rocketLogo from "./assets/rocket.webp";

const C = createContext(null);

const money = (n) => `৳${Number(n || 0).toLocaleString("en-BD")}`;

const msg = (title, icon = "success") =>
  Swal.fire({
    title,
    icon,
    confirmButtonColor: "#F54900",
  });

/* ============================================================ */
/* ✅ Zone helpers — ২টা zone: Inside Dhaka / Outside Dhaka     */
/* ============================================================ */
const ZONE_LABELS = {
  dhaka: "Inside Dhaka",
  outside: "Outside Dhaka",
};

function detectDeliveryZone(city, address = "") {
  const text = `${city || ""} ${address || ""}`.toLowerCase();

  const dhakaKeywords = [
    "dhaka",
    "ঢাকা",
    "dhanmondi",
    "ধানমন্ডি",
    "mirpur",
    "মিরপুর",
    "uttara",
    "উত্তরা",
    "gulshan",
    "গুলশান",
    "banani",
    "বনানী",
    "motijheel",
    "মতিঝিল",
    "gazipur",
    "গাজীপুর",
    "narayanganj",
    "নারায়ণগঞ্জ",
    "tongi",
    "টঙ্গী",
    "keraniganj",
    "কেরানীগঞ্জ",
    "tejgaon",
    "তেজগাঁও",
    "mohammadpur",
    "মোহাম্মদপুর",
    "badda",
    "বাড্ডা",
    "khilgaon",
    "খিলগাঁও",
    "ashulia",
    "আশুলিয়া",
    "savar",
    "সাভার",
  ];

  if (dhakaKeywords.some((k) => text.includes(k))) return "dhaka";
  return "outside";
}

function normalizeDeliveryCharges(raw) {
  if (!raw || typeof raw !== "object") {
    return { dhaka: 0, outside: 0 };
  }
  return {
    dhaka: Math.max(0, Number(raw.dhaka ?? 0)),
    outside: Math.max(0, Number(raw.outside ?? 0)),
  };
}

/* ============================================================ */
/* Helper: sizeStock normalize                                  */
/* ============================================================ */
function normalizeSizeStock(raw) {
  if (!raw) return {};
  if (raw instanceof Map) return Object.fromEntries(raw);
  if (typeof raw === "object") return raw;
  return {};
}

function getSizeStock(product, size) {
  const stock = normalizeSizeStock(product.sizeStock);
  if (stock[size] !== undefined) return Number(stock[size]);
  return Number(product.stock || 0);
}

function isSizeAvailable(product, size) {
  return getSizeStock(product, size) > 0;
}

function isProductOutOfStock(p) {
  if (!p) return true;

  const stockObj = normalizeSizeStock(p.sizeStock);
  const sizeKeys = Object.keys(stockObj);

  if (sizeKeys.length > 0) {
    const total = sizeKeys.reduce(
      (sum, key) => sum + Number(stockObj[key] || 0),
      0,
    );
    return total <= 0;
  }

  return Number(p.stock || 0) <= 0;
}

function isProductHidden(p) {
  return p?.active === false;
}

/* ============================================================ */
/* Unified Query Keys                                           */
/* ============================================================ */
const orderKeys = {
  all: ["orders"],
  mine: (userId) => ["orders", "mine", userId ? String(userId) : "guest"],
  adminList: ["admin-orders"],
  newOrders: ["new-orders"],
};
/* ============================================================ */
/* Reusable Loaders                                             */
/* ============================================================ */
function Loader({ text = "Loading", fullScreen = false }) {
  return (
    <div
      className={
        fullScreen
          ? "flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-[#faf9f6]"
          : "flex w-full flex-col items-center justify-center gap-4 py-16"
      }
    >
      <div className="tie-loader">
        <div className="tie-loader-ring" />
        <div className="tie-loader-dots">
          <span />
          <span />
          <span />
        </div>
      </div>
      <p className="tie-loader-text">
        <strong>Take It Easy</strong> · {text}...
      </p>
    </div>
  );
}

function InlineLoader({ dark = false }) {
  return <span className={`tie-inline-loader ${dark ? "dark" : ""}`} />;
}

/* Hind Siliguri Font */
function FontSetup() {
  useEffect(() => {
    const fontId = "hind-siliguri-font";
    let fontLink = document.getElementById(fontId);

    if (!fontLink) {
      fontLink = document.createElement("link");
      fontLink.id = fontId;
      fontLink.rel = "stylesheet";
      fontLink.href =
        "https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@300;400;500;600;700&display=swap";

      document.head.appendChild(fontLink);
    }

    document.documentElement.style.fontFamily = "'Hind Siliguri', sans-serif";
    document.body.style.fontFamily = "'Hind Siliguri', sans-serif";

    const styleId = "hind-class-style";
    if (!document.getElementById(styleId)) {
      const style = document.createElement("style");
      style.id = styleId;
      style.textContent =
        '.hind { font-family: "Hind Siliguri", sans-serif !important; }';
      document.head.appendChild(style);
    }
  }, []);

  return null;
}

/* Shopping Cart */
function useCart() {
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("tie_cart") || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("tie_cart", JSON.stringify(cart));
  }, [cart]);

  const add = (p, size = "", notify = true) => {
    const available = size ? getSizeStock(p, size) : Number(p.stock || 0);

    if (available <= 0) {
      if (notify) {
        msg(size ? `${size} সাইজ স্টক আউট।` : "এই পণ্যটি স্টক আউট।", "warning");
      }
      return;
    }

    const productZones = normalizeDeliveryCharges(p.deliveryCharges);

    setCart((old) => {
      const key = p._id + ":" + size;
      const found = old.find((i) => i.key === key);

      return found
        ? old.map((i) =>
            i.key === key ? { ...i, quantity: i.quantity + 1 } : i,
          )
        : [
            ...old,
            {
              key,
              productId: p._id,
              title: p.title,
              image: p.images?.[0] || "",
              price: p.price,
              quantity: 1,
              size,
              deliveryCharges: productZones,
            },
          ];
    });

    if (notify) {
      pixel.addToCart(p, 1, size);
    }

    if (notify) {
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "কার্টে যোগ হয়েছে!",
        text: `${p.title}${size ? ` (${size})` : ""} কার্টে যোগ করা হয়েছে।`,
        showConfirmButton: false,
        timer: 3200,
        timerProgressBar: true,
        background: "#111111",
        color: "#FFFFFF",
        iconColor: "#8BC34A",
        customClass: {
          popup: "tie-cart-toast",
          title: "tie-cart-toast-title hind",
          htmlContainer: "tie-cart-toast-text hind",
          timerProgressBar: "tie-cart-toast-progress",
        },
      });
    }
  };

  const update = (key, q) =>
    setCart((old) =>
      old.map((i) =>
        i.key === key ? { ...i, quantity: Math.max(1, Number(q) || 1) } : i,
      ),
    );

  const remove = (key) => {
    const itemToRemove = cart.find((i) => i.key === key);
    if (itemToRemove) {
      pixel.removeFromCart(itemToRemove);
    }
    setCart((old) => old.filter((i) => i.key !== key));
  };

  return {
    cart,
    setCart,
    add,
    update,
    remove,
    count: cart.reduce((s, i) => s + i.quantity, 0),
    total: cart.reduce((s, i) => s + i.price * i.quantity, 0),
  };
}

/* Header */
function Header() {
  const { count } = useContext(C);
  const { customer, logoutCustomer } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  function handleLogout() {
    queryClient.removeQueries({ queryKey: ["orders"] });
    logoutCustomer();
  }

  return (
    <header className="header">
      <div className="wrap head">
        <Link className="" to="/">
          <img className="w-20" src={logo} alt="Take It Easy Logo" />
        </Link>

        <button
          className="menu"
          onClick={() => setOpen(!open)}
          aria-label="Toggle navigation"
        >
          {open ? <X /> : <Menu />}
        </button>

        <nav className={open ? "nav open" : "nav"}>
          <Link to="/" onClick={() => setOpen(false)}>
            Home
          </Link>
          <Link to="/products" onClick={() => setOpen(false)}>
            Shop all
          </Link>

          <Link to="/contact" onClick={() => setOpen(false)}>
            Contact
          </Link>
          <Link to="/track-order" onClick={() => setOpen(false)}>
            Track order
          </Link>
        </nav>

        <div className="actions">
          {customer?.user ? (
            <>
              <Link to="/profile" title="Profile">
                <UserRound size={18} />
              </Link>

              <button onClick={handleLogout} title="Log out">
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <Link to="/login">Log in</Link>
          )}

          <Link className="bag rounded-xl" to="/cart">
            <ShoppingBag size={17} />
            <span className="hind">কার্ট</span> <b>{count}</b>
          </Link>
        </div>
      </div>
    </header>
  );
}

/* Footer */
function Footer() {
  return (
    <footer className="w-full bg-[#111111] text-white">
      <div className="mx-auto w-full max-w-[1380px] px-5 py-10 sm:px-8 lg:px-10">
        <div className="flex w-full flex-col gap-8 md:flex-row md:items-center md:justify-between md:gap-6">
          <div className="flex min-w-0 flex-col items-start md:flex-1">
            <Link
              to="/"
              aria-label="Take It Easy Home"
              className="inline-flex items-center"
            >
              <img
                src={favicon}
                alt="Take It Easy Logo"
                className="block h-auto w-[80px] object-contain sm:w-[90px]"
              />
            </Link>

            <p className="mt-3 max-w-[280px] text-xs leading-6 text-white/70 sm:text-sm">
              Good clothes. No complicated feelings.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-col items-start gap-4 text-sm font-medium sm:flex-row sm:items-center sm:gap-8 md:shrink-0"
          >
            <Link
              to="/products"
              className="whitespace-nowrap transition-colors hover:text-orange-400"
            >
              Shop all
            </Link>

            <Link
              to="/contact"
              className="whitespace-nowrap transition-colors hover:text-orange-400"
            >
              Contact
            </Link>

            <Link
              to="/track-order"
              className="whitespace-nowrap transition-colors hover:text-orange-400"
            >
              Track order
            </Link>
          </nav>
        </div>

        <div className="mt-10 flex w-full flex-col-reverse items-start justify-between gap-6 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:gap-4">
          <small className="m-0 text-xs leading-5 text-white/60 sm:text-sm">
            © {new Date().getFullYear()} Take It Easy. All rights reserved.
          </small>

          <div className="m-0 text-xs leading-5 text-white/60 sm:text-sm">
            Built by{" "}
            <a
              href="https://webbuzzbd.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#9BFB47" }}
              className="!text-[#9BFB47] font-semibold transition-colors duration-200 hover:!text-[#B5FF7A]"
            >
              Webbuzz BD
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

function Layout() {
  return (
    <>
      <Header />
      <Outlet />
      <Footer />
    </>
  );
}

/* ============================================================ */
/* Discount helper                                              */
/* ============================================================ */
function getDiscountInfo(p) {
  const price = Number(p.price) || 0;
  const compare = Number(p.compareAtPrice) || 0;
  const custom = Number(p.discountPercent) || 0;

  if (custom > 0 && custom < 100) {
    const original = Math.round(price / (1 - custom / 100));
    return {
      percent: Math.round(custom),
      original: Math.max(original, price),
      source: "custom",
    };
  }

  if (compare > price && price > 0) {
    const percent = Math.round((1 - price / compare) * 100);
    return { percent, original: compare, source: "auto" };
  }

  return { percent: 0, original: 0, source: "none" };
}

/* ============================================================ */
/* Product Card                                                 */
/* ============================================================ */
function Card({ p, add, onQuickBuy }) {
  const isOutOfStock = isProductOutOfStock(p);
  const discount = getDiscountInfo(p);
  const hasSale = discount.percent > 0;

  const handleQuickBuy = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    onQuickBuy?.(p);
  };

  return (
    <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-200/70 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-stone-300 hover:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.15)]">
      {/* পুরো কার্ড ক্লিকেবল — Link overlay */}
      <Link
        to={`/product/${p.slug}`}
        className="absolute inset-0 z-10"
        aria-label={`View ${p.title}`}
      />

      {/* Image area */}
      <div className="relative aspect-[4/5] overflow-hidden bg-gradient-to-br from-stone-100 to-stone-50">
        <img
          src={
            p.images?.[0] || "https://placehold.co/600x750?text=Take+It+Easy"
          }
          alt={p.title}
          loading="lazy"
          className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
            isOutOfStock ? "opacity-60 grayscale" : ""
          }`}
        />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

        {isOutOfStock ? (
          <span className="absolute left-2 top-2 z-20 max-w-[calc(100%-1rem)] rounded-full bg-stone-900 px-2.5 py-1 text-[9px] font-extrabold uppercase leading-tight tracking-wide text-white shadow-lg sm:left-3 sm:top-3 sm:text-[10px]">
            Stock Out
          </span>
        ) : (
          hasSale && (
            <span className="absolute left-2 top-2 z-20 max-w-[calc(100%-1rem)] rounded-full bg-gradient-to-r from-orange-500 to-red-500 px-2.5 py-1 text-[9px] font-extrabold leading-tight text-white shadow-lg sm:left-3 sm:top-3 sm:text-[10px] sm:tracking-wide">
              Save ৳
              {Math.max(
                0,
                discount.original - Number(p.price || 0),
              ).toLocaleString("en-BD")}
            </span>
          )
        )}

        {hasSale && (
          <span className="absolute right-2 top-2 z-20 rounded-full bg-white/95 px-2 py-1 text-[9px] font-extrabold text-orange-600 shadow-sm backdrop-blur sm:right-3 sm:top-3 sm:text-[10px]">
            {discount.percent}% OFF
          </span>
        )}

        <span className="pointer-events-none absolute bottom-3 right-3 z-20 hidden h-10 w-10 translate-y-2 place-items-center rounded-full bg-white text-stone-900 opacity-0 shadow-lg transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:grid">
          <ArrowUpRight size={18} aria-hidden="true" />
        </span>
      </div>

      {/* Content */}
      <div className="relative z-20 flex flex-1 flex-col p-3 sm:p-4 lg:p-5">
        {p.category && (
          <p className="mb-1.5 truncate text-[9px] font-bold uppercase tracking-wider text-stone-500 sm:mb-2 sm:text-[10px] sm:tracking-[0.16em]">
            {p.category}
          </p>
        )}

        <h3 className="line-clamp-2 min-h-[2.5rem] break-words text-[13px] font-semibold leading-5 text-stone-900 transition-colors group-hover:text-orange-700 sm:min-h-[3rem] sm:text-base sm:leading-6 lg:text-[17px]">
          {p.title}
        </h3>

        <div className="mt-2 flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-1 sm:mt-3 sm:gap-x-2">
          <strong className="text-base font-extrabold leading-tight tracking-tight text-stone-950 sm:text-lg">
            {money(p.price)}
          </strong>

          {hasSale && (
            <del className="text-[11px] font-medium text-stone-400 sm:text-sm">
              {money(discount.original)}
            </del>
          )}
        </div>

        {isOutOfStock ? (
          <button
            type="button"
            disabled
            aria-label="স্টক শেষ"
            className="relative z-20 mt-3 flex min-h-10 w-full items-center justify-center gap-1 rounded-xl border border-stone-200 bg-stone-100 px-2 py-2 text-[11px] font-semibold leading-none text-stone-400 sm:mt-5 sm:min-h-11 sm:gap-2 sm:px-3 sm:py-3 sm:text-sm"
          >
            <XCircle size={14} className="hidden shrink-0 sm:block" />
            <span className="hind whitespace-nowrap">স্টক শেষ</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleQuickBuy}
            aria-label={`Buy now: ${p.title}`}
            className="relative z-20 mt-3 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-stone-900 to-stone-800 px-2 py-2 text-[11px] font-bold leading-none text-white shadow-sm transition-all duration-200 hover:from-orange-500 hover:to-orange-600 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 active:scale-[0.98] sm:mt-5 sm:min-h-11 sm:gap-2 sm:px-3 sm:py-3 sm:text-sm"
          >
            <ShoppingBag
              size={14}
              className="hidden shrink-0 sm:block"
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">Buy Now</span>
            <ArrowUpRight
              size={14}
              aria-hidden="true"
              className="hidden shrink-0 sm:block"
            />
          </button>
        )}
      </div>
    </article>
  );
}

/* ============================================================ */
/* Quick Buy Modal                                              */
/* ============================================================ */
function QuickBuyModal({ product, add, onClose }) {
  const p = product;
  const navigate = useNavigate(); // ✅ SPA navigation

  const images = p.images?.length
    ? p.images
    : ["https://placehold.co/600x750?text=Take+It+Easy"];

  const sizes = p.sizes || [];
  const firstAvailable =
    sizes.find((s) => isSizeAvailable(p, s)) || sizes[0] || "";

  const [selectedSize, setSelectedSize] = useState(firstAvailable);
  const [quantity, setQuantity] = useState(1);
  const [activeImg, setActiveImg] = useState(0);

  const discount = getDiscountInfo(p);
  const isOutOfStock = isProductOutOfStock(p);

  const sizeStock = selectedSize
    ? getSizeStock(p, selectedSize)
    : Number(p.stock || 0);

  const maxQty = Math.max(1, sizeStock);
  const unitPrice = Number(p.price || 0);
  const lineTotal = unitPrice * quantity;

  useEffect(() => {
    if (quantity > maxQty) setQuantity(maxQty);
  }, [maxQty, quantity]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const handleBuy = () => {
    if (sizes.length && !selectedSize) {
      msg("Please select a size.", "warning");
      return;
    }
    if (sizes.length && !isSizeAvailable(p, selectedSize)) {
      msg(`${selectedSize} সাইজ স্টক আউট।`, "warning");
      return;
    }

    // ✅ cart-এ add (toast/pixel ছাড়া — duplicate এড়াতে)
    for (let i = 0; i < quantity; i++) {
      add(p, selectedSize, false);
    }

    // ✅ pixel AddToCart একবার fire (সঠিক quantity সহ)
    pixel.addToCart(p, quantity, selectedSize);

    onClose();

    // ✅ সরাসরি checkout-এ navigate
    navigate("/checkout");
  };

  const handleViewDetails = () => {
    onClose();
    navigate(`/product/${p.slug}`); // ✅ SPA navigation
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick buy"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[90vh] sm:flex-row sm:rounded-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-stone-700 shadow-md backdrop-blur transition hover:bg-stone-100 hover:text-stone-900"
        >
          <X size={18} />
        </button>

        <div className="relative flex w-full shrink-0 items-center justify-center bg-gradient-to-br from-stone-100 to-stone-50 p-4 sm:w-2/5 sm:p-6">
          <div className="relative aspect-[4/5] w-full max-w-[280px] overflow-hidden rounded-xl bg-white shadow-sm sm:max-w-none">
            <img
              src={images[activeImg]}
              alt={p.title}
              className="h-full w-full object-cover"
            />
            {discount.percent > 0 && (
              <span className="absolute left-2 top-2 rounded-full bg-orange-600 px-2 py-1 text-[10px] font-extrabold text-white shadow">
                {discount.percent}% OFF
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-white/80 px-2 py-1.5 backdrop-blur">
              {images.slice(0, 5).map((src, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImg(i)}
                  aria-label={`Image ${i + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    activeImg === i
                      ? "w-5 bg-orange-500"
                      : "w-2 bg-stone-300 hover:bg-stone-400"
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 sm:p-6">
          {p.category && (
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-orange-600">
              {p.category}
            </p>
          )}

          <h2 className="mt-1 break-words text-lg font-extrabold leading-snug text-stone-900 sm:text-xl">
            {p.title}
          </h2>

          <div className="mt-2 flex flex-wrap items-baseline gap-2">
            <span className="text-xl font-black text-stone-950 sm:text-2xl">
              {money(unitPrice)}
            </span>
            {discount.percent > 0 && (
              <del className="text-sm text-stone-400">
                {money(discount.original)}
              </del>
            )}
          </div>

          {sizes.length > 0 && (
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <b className="text-sm text-stone-900">Size</b>
                <span className="text-[11px] text-stone-500">
                  {selectedSize
                    ? `Stock: ${getSizeStock(p, selectedSize)}`
                    : "Select a size"}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const out = getSizeStock(p, s) <= 0;
                  const active = s === selectedSize;
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={out}
                      onClick={() => setSelectedSize(s)}
                      className={`min-w-11 rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                        active
                          ? "border-stone-900 bg-stone-900 text-white"
                          : "border-stone-300 bg-white text-stone-800 hover:border-stone-900"
                      } ${out ? "cursor-not-allowed opacity-40 line-through" : ""}`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-4">
            <b className="mb-2 block text-sm text-stone-900">Quantity</b>
            <div className="inline-flex h-11 items-center overflow-hidden rounded-lg border border-stone-300">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="h-full w-11 text-lg font-medium transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-30"
              >
                −
              </button>
              <span className="flex h-full min-w-12 items-center justify-center border-x border-stone-300 px-3 text-sm font-bold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                disabled={quantity >= maxQty}
                aria-label="Increase quantity"
                className="h-full w-11 text-lg font-medium transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-30"
              >
                +
              </button>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-dashed border-stone-200 pt-3">
            <span className="text-sm text-stone-500">Subtotal</span>
            <span className="text-lg font-black text-orange-600 tabular-nums">
              {money(lineTotal)}
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleBuy}
              disabled={isOutOfStock || (sizes.length > 0 && !selectedSize)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:from-orange-600 hover:to-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag size={17} />
              Buy Now · {money(lineTotal)}
            </button>

            <button
              type="button"
              onClick={handleViewDetails}
              className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-bold text-stone-800 transition hover:border-stone-900 hover:bg-stone-50"
            >
              View full details
              <ArrowUpRight size={15} />
            </button>
          </div>

          {p.description && (
            <p className="mt-4 line-clamp-3 text-xs leading-6 text-stone-500">
              {p.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/* Page Heading */
function Heading({ tag, title, desc }) {
  return (
    <div className="pagehead">
      <span
        className={`eyebrow ${/[\u0980-\u09FF]/.test(String(tag || "")) ? "hind" : ""}`}
      >
        {tag}
      </span>
      <h1 className={/[\u0980-\u09FF]/.test(String(title || "")) ? "hind" : ""}>
        {title}
      </h1>
      {desc && <p>{desc}</p>}
    </div>
  );
}

/* ============================================================ */
/* 🔥 NEW: Top Selling Section Component                        */
/* ============================================================ */
function TopSellingSection({ products, add, onQuickBuy }) {
  if (!products || products.length === 0) return null;

  return (
    <section className="wrap section py-8">
      <div className="mb-6 flex flex-col items-center justify-center text-center">
        <h2 className="text-2xl font-extrabold text-neutral-900 sm:text-3xl">
          Top Selling Products
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
        {products.slice(0, 4).map((p) => {
          const discount = getDiscountInfo(p);
          const isOutOfStock = isProductOutOfStock(p);

          return (
            <article
              key={p._id}
              className="group relative flex items-center overflow-hidden rounded-xl border border-neutral-200 bg-white p-4 shadow-sm transition-all hover:border-orange-200 hover:shadow-md"
            >
              {/* Best Selling Badge */}
              <span className="absolute right-0 top-0 rounded-bl-lg bg-red-600 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white">
                <TrendingUp size={12} className="mr-1 inline" />
                Best Selling
              </span>

              {/* Image */}
              <div className="h-28 w-24 shrink-0 overflow-hidden rounded-lg bg-stone-50 p-2 sm:h-32 sm:w-28">
                <img
                  src={p.images?.[0] || "https://placehold.co/200x200"}
                  alt={p.title}
                  className="h-full w-full object-contain"
                />
              </div>

              {/* Details */}
              <div className="ml-4 flex min-w-0 flex-1 flex-col justify-center">
                <Link to={`/product/${p.slug}`} className="hover:underline">
                  <h3 className="line-clamp-2 text-sm font-bold text-neutral-900 sm:text-base">
                    {p.title}
                  </h3>
                </Link>

                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="text-lg font-black text-orange-600 sm:text-xl">
                    {money(p.price)}
                  </span>
                  {discount.percent > 0 && (
                    <del className="text-sm text-neutral-400">
                      {money(discount.original)}
                    </del>
                  )}
                </div>

                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      if (isOutOfStock) return;
                      onQuickBuy(p);
                    }}
                    disabled={isOutOfStock}
                    className="flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-xs font-bold text-neutral-700 transition hover:border-orange-500 hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ShoppingBag size={14} />
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      if (isOutOfStock) return;
                      onQuickBuy(p);
                    }}
                    disabled={isOutOfStock}
                    className="flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-md bg-orange-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ShoppingBag size={14} />
                    Buy Now
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ============================================================ */
/* Home Page                                                    */
/* ============================================================ */
function Home() {
  const { add } = useContext(C);
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [products, setProducts] = useState([]);
  const [banners, setBanners] = useState([]);
  const [sections, setSections] = useState([]);
  const [slide, setSlide] = useState(0);
  const [loading, setLoading] = useState(true);
  const [quickBuyProduct, setQuickBuyProduct] = useState(null);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const [bannerImageLoaded, setBannerImageLoaded] = useState(false);
  const [bannerFading, setBannerFading] = useState(false);

  const bannerTimeoutRef = React.useRef(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api("/products", { auth: false }),
      api("/banners", { auth: false }),
      api("/homepage/sections", { auth: false }).catch(() => []),
    ])
      .then(([p, b, s]) => {
        setProducts(Array.isArray(p) ? p : []);
        setBanners(Array.isArray(b) ? b : []);
        setSections(Array.isArray(s) ? s : []);
      })
      .catch((e) => msg(e.message, "error"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (banners.length < 2) return;

    const id = setInterval(() => {
      goToSlide((slide + 1) % banners.length);
    }, 5000);

    return () => clearInterval(id);
  }, [banners.length, slide]);

  function goToSlide(nextIndex) {
    if (nextIndex === slide) return;

    setBannerFading(true);

    if (bannerTimeoutRef.current) clearTimeout(bannerTimeoutRef.current);

    bannerTimeoutRef.current = setTimeout(() => {
      setSlide(nextIndex);
      setBannerImageLoaded(false);
    }, 250);

    setTimeout(() => setBannerFading(false), 600);
  }

  useEffect(() => {
    return () => {
      if (bannerTimeoutRef.current) clearTimeout(bannerTimeoutRef.current);
    };
  }, []);

  const b = banners[slide];

  const hasTitle = Boolean(b?.title && b.title.trim());
  const hasSubtitle = Boolean(b?.subtitle && b.subtitle.trim());
  const hasEyebrow = Boolean(b?.eyebrow && b.eyebrow.trim());
  const hasButtonText = Boolean(b?.buttonText && b.buttonText.trim());

  // 🔥 Top Selling Section Filter
  const topSellingSection = sections.find(
    (s) => s.key === "top-selling" || s.key === "best-selling",
  );
  const topSellingProducts = topSellingSection
    ? topSellingSection.products
    : [];

  // 🔥 Other Sections (Excluding Top Selling to avoid duplicate rendering)
  const otherSections = sections.filter(
    (s) => s.key !== "top-selling" && s.key !== "best-selling",
  );

  return (
    <main>
      <section className="wrap hero">
        <div
          className="heroimg relative overflow-hidden"
          style={
            b && bannerImageLoaded
              ? {
                  backgroundImage: `linear-gradient(90deg,#000b,#0001),url("${b.imageUrl}")`,
                }
              : {
                  backgroundImage: "linear-gradient(90deg,#000b,#0001)",
                  backgroundColor: "#1c1917",
                }
          }
        >
          <div
            className={`pointer-events-none absolute inset-0  bg-black transition-opacity duration-500 ${
              bannerFading ? "opacity-60" : "opacity-0"
            }`}
          />

          <div
            className={`herotext relative  transition-all duration-700 ease-out ${
              bannerFading
                ? "translate-y-2 opacity-0"
                : "translate-y-0 opacity-100"
            }`}
          >
            {hasEyebrow && <span className="eyebrow">{b.eyebrow}</span>}
            {hasTitle && <h1>{b.title}</h1>}
            {hasSubtitle && <p>{b.subtitle}</p>}

            <Link className="btn orange" to={b?.buttonLink || "/products"}>
              {hasButtonText ? b.buttonText : "Shop collection"}{" "}
              <ArrowUpRight />
            </Link>
          </div>

          {b && !bannerImageLoaded && (
            <div className="absolute inset-0 z-10 flex items-center justify-center">
              <Loader text="Loading banner" />
            </div>
          )}

          {b?.imageUrl && (
            <img
              key={b.imageUrl}
              src={b.imageUrl}
              alt={b.title || "Banner"}
              className="pointer-events-none absolute h-0 w-0 opacity-0"
              onLoad={() => setBannerImageLoaded(true)}
              onError={() => setBannerImageLoaded(true)}
              aria-hidden="true"
            />
          )}

          {banners.length > 1 && (
            <>
              <div className="slides relative ">
                <button
                  aria-label="Previous banner"
                  onClick={() =>
                    goToSlide((slide + banners.length - 1) % banners.length)
                  }
                >
                  ‹
                </button>
                <button
                  aria-label="Next banner"
                  onClick={() => goToSlide((slide + 1) % banners.length)}
                >
                  ›
                </button>
              </div>

              <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 sm:bottom-6">
                {banners.map((_, i) => {
                  const isActive = i === slide;

                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => goToSlide(i)}
                      aria-label={`Go to banner ${i + 1}`}
                      aria-current={isActive ? "true" : undefined}
                      className={`h-2 rounded-full transition-all duration-500 ease-out ${
                        isActive
                          ? "w-8 bg-white shadow-md"
                          : "w-2 bg-white/50 hover:bg-white/80"
                      }`}
                    />
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>

      {/* ✅ সার্চ সেকশন (গ্যাপ কমানো হয়েছে) */}
      <section
        className="wrap tie-home-search"
        style={{ padding: "20px 0 0px", marginBottom: "-10px" }}
      >
        <form onSubmit={handleSearch} className="search-container">
          <div className="search-box">
            <svg
              className="search-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              type="text"
              placeholder="Search for products, categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
            <button type="submit" className="search-button">
              Search
            </button>
          </div>
        </form>
      </section>

      {loading ? (
        <section className="wrap section">
          <Loader text="Please Wait Some Time.." />
        </section>
      ) : (
        <>
          {/* 🔥 Top Selling Section */}
          <TopSellingSection
            products={topSellingProducts}
            add={add}
            onQuickBuy={(prod) => setQuickBuyProduct(prod)}
          />

          {/* Other Sections */}
          {otherSections.length > 0 ? (
            otherSections.map((sec) => {
              const secProducts = sec.products.filter(
                (p) => !isProductOutOfStock(p),
              );
              if (!secProducts.length) return null;

              return (
                <section key={sec._id} className="wrap section">
                  <div className="sectitle">
                    <div>
                      {sec.eyebrow && (
                        <span className="eyebrow">{sec.eyebrow}</span>
                      )}
                      <h2>{sec.title || sec.key}</h2>
                      {sec.subtitle && (
                        <p className="mt-2 text-sm text-neutral-500">
                          {sec.subtitle}
                        </p>
                      )}
                    </div>

                    <Link to="/products">Shop all products ↗</Link>
                  </div>

                  <div className="grid">
                    {secProducts.map((p) => (
                      <Card
                        key={p._id}
                        p={p}
                        add={add}
                        onQuickBuy={(prod) => setQuickBuyProduct(prod)}
                      />
                    ))}
                  </div>
                </section>
              );
            })
          ) : (
            <section className="wrap section">
              <div className="empty">
                No homepage sections configured. Please add from admin panel.
              </div>
            </section>
          )}
        </>
      )}

      {quickBuyProduct && (
        <QuickBuyModal
          product={quickBuyProduct}
          add={add}
          onClose={() => setQuickBuyProduct(null)}
        />
      )}
    </main>
  );
}

/* ============================================================ */
/* Products List Page (সব প্রোডাক্ট + ফিল্টার + সার্চ)         */
/* ============================================================ */
function Products() {
  const { add } = useContext(C);
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(10000);
  const [visible, setVisible] = useState(12);
  const [showFilters, setShowFilters] = useState(false);
  const [quickBuyProduct, setQuickBuyProduct] = useState(null);

  // ✅ URL-এর q পরিবর্তন হলে আপডেট
  useEffect(() => {
    setSearchQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setLoading(true);
    api("/products", { auth: false })
      .then((data) => setProducts(Array.isArray(data) ? data : []))
      .catch((e) => msg(e.message, "error"))
      .finally(() => setLoading(false));
  }, []);

  // ✅ ক্যাটাগরি লিস্ট
  const categories = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ["All", ...Array.from(set)];
  }, [products]);

  // ✅ প্রাইস সিলিং
  const priceCeiling = useMemo(() => {
    const max = products.reduce((m, p) => Math.max(m, Number(p.price || 0)), 0);
    return Math.max(1000, Math.ceil(max / 100) * 100);
  }, [products]);

  // ✅ ফিল্টার করা প্রোডাক্ট
  const filtered = useMemo(() => {
    let list = products;

    // সার্চ
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          String(p.title || "")
            .toLowerCase()
            .includes(q) ||
          String(p.description || "")
            .toLowerCase()
            .includes(q) ||
          String(p.category || "")
            .toLowerCase()
            .includes(q),
      );
    }

    // ক্যাটাগরি
    if (selectedCategory !== "All") {
      list = list.filter((p) => p.category === selectedCategory);
    }

    // প্রাইস
    list = list.filter((p) => {
      const price = Number(p.price || 0);
      return price >= minPrice && price <= maxPrice;
    });

    return list;
  }, [products, searchQuery, selectedCategory, minPrice, maxPrice]);

  const resetFilters = () => {
    setSelectedCategory("All");
    setMinPrice(0);
    setMaxPrice(priceCeiling);
    setVisible(12);
  };

  const handleSearch = (e) => {
    e.preventDefault();
  };

  return (
    <main className="wrap page mx-auto w-full max-w-[1380px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <Heading
        tag="SHOP ALL"
        title="All products."
        desc="Browse our entire collection of everyday essentials."
      />

      {/* সার্চ বার */}
      <form onSubmit={handleSearch} className="mx-auto mt-6 w-full max-w-2xl">
        <div className="relative flex items-center">
          <Search size={18} className="absolute left-3.5 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisible(12);
            }}
            placeholder="Search products, categories..."
            className="min-h-12 w-full rounded-xl border border-neutral-200 bg-white pl-11 pr-4 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
          />
        </div>
      </form>

      <div className="mt-8 flex flex-col gap-6 lg:flex-row">
        {/* ফিল্টার সাইডবার (ডেস্কটপ) */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <FilterBox
            categories={categories}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            minPrice={minPrice}
            maxPrice={maxPrice}
            setMinPrice={setMinPrice}
            setMaxPrice={setMaxPrice}
            priceCeiling={priceCeiling}
            resetFilters={resetFilters}
            setVisible={setVisible}
          />
        </aside>

        {/* প্রোডাক্ট গ্রিড */}
        <div className="min-w-0 flex-1">
          {/* মোবাইল ফিল্টার টগল + রেজাল্ট কাউন্ট */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm text-neutral-500">
              <b className="text-neutral-900">{filtered.length}</b> products
              found
            </p>

            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-bold text-neutral-700 lg:hidden"
            >
              <Menu size={14} /> Filters
            </button>
          </div>

          {/* মোবাইল ফিল্টার প্যানেল */}
          {showFilters && (
            <div className="mb-4 rounded-2xl border border-neutral-200 bg-white p-4 lg:hidden">
              <FilterBox
                categories={categories}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                minPrice={minPrice}
                maxPrice={maxPrice}
                setMinPrice={setMinPrice}
                setMaxPrice={setMaxPrice}
                priceCeiling={priceCeiling}
                resetFilters={resetFilters}
                setVisible={setVisible}
              />
            </div>
          )}

          {loading ? (
            <Loader text="Loading products" />
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-12 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-orange-500">
                <ShoppingBag size={26} />
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-neutral-900">
                No products found
              </h3>
              <p className="mt-1 text-sm text-neutral-500">
                Try changing your search or filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                {filtered.slice(0, visible).map((p) => (
                  <Card
                    key={p._id}
                    p={p}
                    add={add}
                    onQuickBuy={(prod) => setQuickBuyProduct(prod)}
                  />
                ))}
              </div>

              {visible < filtered.length && (
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisible((v) => v + 12)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-6 py-2.5 text-sm font-bold text-neutral-800 transition hover:border-orange-400 hover:text-orange-600"
                  >
                    Load more <ChevronDown size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {quickBuyProduct && (
        <QuickBuyModal
          product={quickBuyProduct}
          add={add}
          onClose={() => setQuickBuyProduct(null)}
        />
      )}
    </main>
  );
}

/* Reusable Filter Box Component */
function FilterBox({
  categories,
  selectedCategory,
  setSelectedCategory,
  minPrice,
  maxPrice,
  setMinPrice,
  setMaxPrice,
  priceCeiling,
  resetFilters,
  setVisible,
}) {
  return (
    <div className="w-full">
      <div className="border-b border-neutral-100 pb-5">
        <h4 className="mb-3 text-sm font-extrabold text-neutral-900">
          Category
        </h4>
        <div className="space-y-1">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => {
                setSelectedCategory(category);
                setVisible(12);
              }}
              className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-all duration-200 ${
                selectedCategory === category
                  ? "bg-orange-50 font-bold text-orange-700 shadow-sm ring-1 ring-orange-100"
                  : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
              }`}
            >
              <span className="min-w-0 break-words">{category}</span>
              {selectedCategory === category && (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orange-500 text-[10px] text-white">
                  ✓
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="border-b border-neutral-100 py-5">
        <h4 className="mb-3 text-sm font-extrabold text-neutral-900">
          Price Range
        </h4>

        <div className="mb-5 flex items-center justify-between gap-2">
          <span className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-bold text-neutral-700">
            ৳{minPrice}
          </span>
          <span className="text-[10px] font-bold uppercase text-neutral-400">
            to
          </span>
          <span className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-bold text-neutral-700">
            ৳{maxPrice}
          </span>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-xs font-semibold text-neutral-500">
              Minimum price
            </label>
            <input
              type="range"
              min="0"
              max={priceCeiling}
              step="50"
              value={Math.min(minPrice, priceCeiling)}
              onChange={(e) => {
                const value = Number(e.target.value);
                setMinPrice(value);
                if (value > maxPrice) setMaxPrice(value);
                setVisible(12);
              }}
              className="w-full cursor-pointer accent-orange-500"
            />
          </div>
          <div>
            <label className="mb-2 block text-xs font-semibold text-neutral-500">
              Maximum price
            </label>
            <input
              type="range"
              min="0"
              max={priceCeiling}
              step="50"
              value={Math.max(Math.min(maxPrice, priceCeiling), minPrice)}
              onChange={(e) => {
                const value = Number(e.target.value);
                setMaxPrice(value);
                if (value < minPrice) setMinPrice(value);
                setVisible(12);
              }}
              className="w-full cursor-pointer accent-orange-500"
            />
          </div>
        </div>

        <div className="mt-2 flex justify-between text-[10px] font-bold text-neutral-400">
          <span>৳0</span>
          <span>৳{priceCeiling}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="mt-5 flex min-h-11 w-full items-center justify-center rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-bold transition-all duration-200 hover:border-orange-400 hover:bg-orange-50 hover:text-orange-700 active:scale-95"
      >
        Reset filters
      </button>
    </div>
  );
}

/* ============================================================ */
/* Product Details Page                                         */
/* ============================================================ */
function Product() {
  const { slug } = useParams();
  const { add } = useContext(C);
  const { customer } = useAuth();

  const [data, setData] = useState(null);
  const [size, setSize] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);

  const trackedProductIdRef = useRef(null);

  useEffect(() => {
    setLoading(true);
    api("/products/" + slug, { auth: false })
      .then((d) => {
        setData(d);
        const sizes = d.product.sizes || [];
        const firstAvailable = sizes.find((s) => isSizeAvailable(d.product, s));
        setSize(firstAvailable || sizes[0] || "");
        setActiveImage(0);

        const myReview = d.reviews.find(
          (r) =>
            r.user === customer?.user?.id || r.user === customer?.user?._id,
        );
        if (myReview) {
          setRating(myReview.rating);
          setComment(myReview.comment);
        } else {
          setRating(5);
          setComment("");
        }
      })
      .catch((e) => msg(e.message, "error"))
      .finally(() => setLoading(false));
  }, [slug, customer]);

  useEffect(() => {
    if (!data?.product) return;
    if (trackedProductIdRef.current === data.product._id) return;
    trackedProductIdRef.current = data.product._id;

    const id = setTimeout(() => {
      pixel.viewContent(data.product);
    }, 300);

    return () => clearTimeout(id);
  }, [data?.product?._id]);

  if (loading || !data) {
    return (
      <main className="wrap page">
        <Loader text="Loading product" />
      </main>
    );
  }

  const p = data.product;
  const isOutOfStock = isProductOutOfStock(p);
  const discount = getDiscountInfo(p);

  const images = p.images?.length
    ? p.images
    : ["https://placehold.co/800x900?text=Take+It+Easy"];

  const selectedImage = Math.min(activeImage, images.length - 1);

  const deliveryCharges = normalizeDeliveryCharges(p.deliveryCharges);
  const hasCustomDelivery =
    deliveryCharges.dhaka > 0 || deliveryCharges.outside > 0;

  const myReview = data.reviews.find(
    (r) => r.user === customer?.user?.id || r.user === customer?.user?._id,
  );

  async function review(e) {
    e.preventDefault();

    try {
      await api(`/products/${p._id}/reviews`, {
        method: "POST",
        body: JSON.stringify({ rating, comment }),
      });

      const updatedData = await api("/products/" + slug, { auth: false });
      setData(updatedData);

      msg(myReview ? "Review updated!" : "Review saved.");
    } catch (e) {
      msg(e.message, "error");
    }
  }

  return (
    <main className="wrap page mx-auto w-full max-w-[1380px] px-4 py-5 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <p className="crumb mb-5 break-words text-sm text-neutral-500 sm:mb-8">
        <Link to="/" className="transition hover:text-orange-600">
          Home
        </Link>{" "}
        /{" "}
        <Link to="/products" className="transition hover:text-orange-600">
          Shop
        </Link>{" "}
        / <span className="text-neutral-800">{p.title}</span>
      </p>

      <div className="flex w-full flex-col items-start gap-7 sm:gap-9 xl:grid xl:grid-cols-2 xl:gap-12">
        <div className="w-full min-w-0">
          <div className="w-full">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#f5f3ef] sm:rounded-2xl">
              <img
                key={images[selectedImage]}
                src={images[selectedImage]}
                alt={p.title}
                className={`h-full w-full object-contain transition-opacity duration-200 ${
                  isOutOfStock ? "opacity-70" : ""
                }`}
              />

              {images.length > 1 && (
                <span className="absolute bottom-3 right-3 rounded-full bg-black/65 px-3 py-1.5 text-xs font-medium text-white">
                  {selectedImage + 1} / {images.length}
                </span>
              )}

              {isOutOfStock && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/25 backdrop-blur-[1px]">
                  <span className="rotate-[-8deg] rounded-lg bg-stone-900 px-5 py-2.5 text-base font-black uppercase tracking-widest text-white shadow-xl sm:text-lg">
                    Stock Out
                  </span>
                </div>
              )}
            </div>
            {/* Product Details - Image Pagination */}
            {images.length > 1 && (
              <div className="mt-4 flex items-center justify-center gap-2">
                {images.map((_, i) => (
                  <button
                    key={`pagination-${i}`}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    aria-label={`Go to product image ${i + 1}`}
                    aria-current={selectedImage === i ? "true" : undefined}
                    className={`h-2 rounded-full transition-all duration-300 ease-in-out ${
                      selectedImage === i
                        ? "w-8 bg-orange-500"
                        : "w-2 bg-neutral-300 hover:bg-orange-400"
                    }`}
                  />
                ))}
              </div>
            )}
            <div className="mt-3 flex gap-2.5 overflow-x-auto pb-2 sm:mt-4 sm:gap-3">
              {images.map((src, i) => (
                <button
                  type="button"
                  key={`${src}-${i}`}
                  onClick={() => setActiveImage(i)}
                  aria-label={`View product image ${i + 1}`}
                  aria-pressed={selectedImage === i}
                  className={`relative h-[76px] w-[64px] shrink-0 overflow-hidden rounded-lg border-2 bg-[#f5f3ef] transition-all duration-200 sm:h-24 sm:w-20 ${
                    selectedImage === i
                      ? "border-orange-500 opacity-100 ring-1 ring-orange-500"
                      : "border-transparent opacity-70 hover:border-neutral-300 hover:opacity-100"
                  }`}
                >
                  <img
                    src={src}
                    alt={`${p.title} thumbnail ${i + 1}`}
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="w-full min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow">{p.category}</span>

            {isOutOfStock && (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-red-700">
                <XCircle size={11} /> Stock Out
              </span>
            )}
          </div>

          <h1 className="mt-2 break-words text-2xl font-semibold leading-tight text-neutral-900 sm:text-3xl xl:text-4xl">
            {p.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl font-bold text-neutral-900 sm:text-3xl">
              {money(p.price)}

              {discount.percent > 0 && (
                <del className="text-lg font-normal text-neutral-400 sm:text-xl">
                  {money(discount.original)}
                </del>
              )}
            </h2>

            {discount.percent > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-orange-700">
                <Percent size={11} /> {discount.percent}% off
              </span>
            )}
          </div>

          {hasCustomDelivery && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {deliveryCharges.dhaka > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                  <Truck size={12} /> ঢাকায় ৳{deliveryCharges.dhaka}
                </span>
              )}
              {deliveryCharges.outside > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-bold text-violet-700 ring-1 ring-violet-200">
                  <Truck size={12} /> ঢাকার বাইরে ৳{deliveryCharges.outside}
                </span>
              )}
            </div>
          )}

          <p className="description mt-4 whitespace-pre-line break-words text-sm leading-7 text-neutral-600 sm:text-base">
            {p.description}
          </p>

          {p.material && (
            <p className="mt-4 text-sm text-neutral-700 sm:text-base">
              <b>Material:</b> {p.material}
            </p>
          )}

          {p.gsm && (
            <p className="mt-2 text-sm text-neutral-700 sm:text-base">
              <b>Weight:</b> {p.gsm}
            </p>
          )}

          {p.sizes?.length > 0 && (
            <div className="sizes mt-6">
              <b className="mb-3 block text-sm text-neutral-900 sm:text-base">
                Choose size
              </b>

              <div className="flex flex-wrap gap-2">
                {p.sizes.map((s) => {
                  const available = getSizeStock(p, s);
                  const sizeOut = available <= 0;

                  return (
                    <button
                      type="button"
                      key={s}
                      disabled={sizeOut || isOutOfStock}
                      title={
                        sizeOut
                          ? `${s} — Stock out`
                          : `${s} — ${available} in stock`
                      }
                      aria-pressed={s === size}
                      onClick={() => {
                        if (sizeOut || isOutOfStock) return;
                        setSize(s);
                      }}
                      className={`min-w-12 rounded-lg border px-4 py-2.5 text-sm font-medium transition ${
                        s === size && !sizeOut
                          ? "selected border-neutral-900 bg-neutral-900 text-white"
                          : "border-neutral-300 bg-white text-neutral-800 hover:border-neutral-900"
                      } ${
                        sizeOut || isOutOfStock
                          ? "cursor-not-allowed opacity-40 line-through"
                          : ""
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="buyrow mt-6 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:mt-8">
            {isOutOfStock ? (
              <>
                <button
                  type="button"
                  disabled
                  className="flex min-h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-neutral-100 px-4 py-3 text-sm font-bold text-neutral-400"
                >
                  <XCircle size={16} />
                  <span>স্টক শেষ</span>
                </button>

                <Link
                  to="/products"
                  className="btn dark flex min-w-0 items-center justify-center gap-2"
                >
                  <span>অন্য পণ্য দেখুন</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn orange flex min-w-0 items-center justify-center gap-2"
                  onClick={() => {
                    if (p.sizes?.length && !size) {
                      return msg("Please select a size.", "warning");
                    }

                    if (p.sizes?.length && !isSizeAvailable(p, size)) {
                      return msg(`${size} সাইজ স্টক আউট।`, "warning");
                    }

                    add(p, size);
                  }}
                >
                  <span className="hind text-sm">কার্টে যোগ করুন</span>
                  <ShoppingBag className="h-4 w-4 shrink-0" />
                </button>

                <button
                  type="button"
                  className="btn dark flex min-w-0 items-center justify-center gap-2"
                  onClick={() => {
                    if (p.sizes?.length && !size) {
                      return msg("Please select a size.", "warning");
                    }

                    if (p.sizes?.length && !isSizeAvailable(p, size)) {
                      return msg(`${size} সাইজ স্টক আউট।`, "warning");
                    }

                    pixel.addToCart(p, 1, size);

                    add(p, size, false);
                    location.href = "/checkout";
                  }}
                >
                  <span>Buy now</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              </>
            )}
          </div>

          <section className="reviews mt-9 border-t border-neutral-200 pt-6 sm:mt-12 sm:pt-8">
            <h2 className="text-xl font-semibold text-neutral-900 sm:text-2xl">
              Customer reviews ({data.reviews.length})
            </h2>

            <div className="mt-5 space-y-4">
              {data.reviews.map((r) => {
                const isOwnReview =
                  r.user === customer?.user?.id ||
                  r.user === customer?.user?._id;

                return (
                  <article
                    className={`review rounded-xl border p-4 sm:p-5 ${
                      isOwnReview
                        ? "border-orange-300 bg-orange-50/50"
                        : "border-neutral-200"
                    }`}
                    key={r._id}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <b className="break-words text-sm text-neutral-900 sm:text-base">
                        {r.userName}
                        {isOwnReview && (
                          <span className="ml-2 rounded bg-orange-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-orange-800">
                            Your review
                          </span>
                        )}
                      </b>

                      <span
                        className="shrink-0 text-sm tracking-wide text-amber-500"
                        aria-label={`${r.rating} out of 5 stars`}
                      >
                        {"★".repeat(r.rating)}
                        {"☆".repeat(5 - r.rating)}
                      </span>
                    </div>

                    <p className="mt-2 break-words text-sm leading-6 text-neutral-600">
                      {r.comment}
                    </p>
                  </article>
                );
              })}
            </div>

            <form
              className="box stack mt-6 space-y-4 rounded-xl border border-neutral-200 p-4 sm:p-6"
              onSubmit={review}
            >
              <h3 className="text-lg font-semibold text-neutral-900">
                {myReview ? "Edit your review" : "Leave a review"}
              </h3>

              {!customer?.token && (
                <small className="text-sm text-neutral-500">
                  Log in to submit a review.
                </small>
              )}

              <label className="block space-y-2 text-sm font-medium text-neutral-700">
                Rating
                <select
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-3 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} stars
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-2 text-sm font-medium text-neutral-700">
                Review
                <textarea
                  className="min-h-28 w-full resize-y rounded-lg border border-neutral-300 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your experience..."
                />
              </label>

              <button
                type="submit"
                className="btn orange w-full disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                disabled={!customer?.token}
              >
                {myReview ? "Update review" : "Submit review"}
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}

/* Cart Page */
function Cart() {
  const { cart, remove, update, total } = useContext(C);
  const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <main className="min-h-screen bg-[#faf9f6] px-3 py-6 text-neutral-900 sm:px-5 sm:py-10 lg:px-8">
      <div className="mx-auto w-full max-w-[1300px]">
        <div className="mb-7 sm:mb-10">
          <div className="mb-3 flex items-center gap-2">
            <span className="h-px w-7 bg-orange-500" />
            <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-orange-600 sm:text-xs">
              Take It Easy
            </span>
          </div>
          <Heading tag="আপনার পছন্দ" title="আপনার কার্ট" />
          {cart.length > 0 && (
            <p className="mt-3 text-sm text-neutral-500 sm:text-base">
              আপনার পছন্দের পণ্যগুলো এখানে রাখা হয়েছে।
            </p>
          )}
        </div>

        {!cart.length ? (
          <section className="rounded-3xl border border-neutral-200 bg-white px-5 py-14 text-center shadow-sm sm:px-8 sm:py-20">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-orange-50 text-orange-500">
              <ShoppingBag size={36} />
            </div>
            <h2 className="mt-6 text-xl font-extrabold sm:text-2xl">
              আপনার কার্ট এখনো খালি!
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-neutral-500 sm:text-base">
              পছন্দের পণ্যটি বেছে নিন এবং আপনার স্টাইলকে আরও সুন্দর করে তুলুন।
            </p>
            <Link
              to="/products"
              className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-orange-500 px-7 py-3 text-sm font-bold text-white transition hover:bg-orange-600"
            >
              কেনাকাটা শুরু করুন
              <ArrowRight size={18} />
            </Link>
          </section>
        ) : (
          <>
            <div className="hidden lg:grid lg:grid-cols-12 lg:items-start lg:gap-8">
              <section className="col-span-8 space-y-3">
                <div className="mb-2 flex items-center justify-between rounded-2xl border border-neutral-200 bg-white px-6 py-4">
                  <h2 className="text-lg font-extrabold">আপনার পণ্যসমূহ</h2>
                  <span className="rounded-full bg-orange-50 px-3 py-1.5 text-sm font-bold text-orange-600">
                    {itemCount} টি আইটেম
                  </span>
                </div>

                {cart.map((i) => (
                  <article
                    key={i.key}
                    className="group flex items-center gap-5 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm transition hover:border-orange-200 hover:shadow-md"
                  >
                    <Link
                      to="/products"
                      className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-neutral-100"
                    >
                      <img
                        src={
                          i.image || "https://placehold.co/300x360?text=Product"
                        }
                        alt={i.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-base font-extrabold text-neutral-900">
                        {i.title}
                      </h3>
                      <p className="mt-1 text-sm text-neutral-500">
                        সাইজ: {i.size || "One size"} · একক মূল্য{" "}
                        <span className="font-semibold text-neutral-700">
                          {money(i.price)}
                        </span>
                      </p>
                    </div>

                    <div className="inline-flex h-10 shrink-0 items-center overflow-hidden rounded-lg border border-neutral-200">
                      <button
                        type="button"
                        onClick={() =>
                          update(i.key, Math.max(1, i.quantity - 1))
                        }
                        disabled={i.quantity <= 1}
                        aria-label="পরিমাণ কমান"
                        className="h-full w-10 text-lg font-medium transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        −
                      </button>
                      <span className="flex h-full min-w-11 items-center justify-center border-x border-neutral-200 px-2 text-sm font-bold tabular-nums">
                        {i.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => update(i.key, i.quantity + 1)}
                        aria-label="পরিমাণ বাড়ান"
                        className="h-full w-10 text-lg font-medium transition hover:bg-orange-50"
                      >
                        +
                      </button>
                    </div>

                    <div className="w-28 shrink-0 text-right">
                      <p className="text-lg font-black text-orange-600 tabular-nums">
                        {money(i.price * i.quantity)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => remove(i.key)}
                      aria-label={`${i.title} সরান`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={18} />
                    </button>
                  </article>
                ))}

                <Link
                  to="/products"
                  className="inline-flex min-h-11 items-center gap-2 px-1 text-sm font-bold text-neutral-600 transition hover:text-orange-600"
                >
                  <span aria-hidden="true">←</span>
                  আরও কেনাকাটা করুন
                </Link>
              </section>

              <aside className="col-span-4 lg:sticky lg:top-6">
                <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                  <div className="bg-neutral-950 px-6 py-5 text-white">
                    <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-orange-400">
                      Take It Easy
                    </p>
                    <h2 className="mt-2 text-xl font-extrabold">
                      Order Summary
                    </h2>
                    <p className="mt-1 text-xs text-neutral-400">
                      আপনার অর্ডারের সংক্ষিপ্ত বিবরণ
                    </p>
                  </div>

                  <div className="space-y-4 p-6">
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-500">পণ্যের সংখ্যা</span>
                      <span className="font-bold">{itemCount} টি</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-500">Subtotal</span>
                      <span className="font-bold tabular-nums">
                        {money(total)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-500">Delivery charge</span>
                      <span className="text-xs font-medium text-neutral-400">
                        Checkout-এ হিসাব হবে
                      </span>
                    </div>

                    <div className="border-t border-dashed border-neutral-200 pt-4">
                      <div className="flex justify-between">
                        <span className="font-bold">মোট পণ্যমূল্য</span>
                        <span className="text-2xl font-black text-orange-600 tabular-nums">
                          {money(total)}
                        </span>
                      </div>
                      <p className="mt-2 text-[11px] leading-5 text-neutral-400">
                        ডেলিভারি চার্জ ও অন্যান্য খরচ Checkout-এ নিশ্চিত করুন।
                      </p>
                    </div>

                    <Link
                      to="/checkout"
                      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-orange-600"
                    >
                      Checkout <ArrowRight size={18} />
                    </Link>

                    <div className="flex items-center justify-center gap-2 pt-1 text-center text-[11px] text-neutral-500">
                      <CheckCircle2
                        size={16}
                        className="shrink-0 text-green-600"
                      />
                      নিরাপদ ও সহজ অর্ডার প্রক্রিয়া
                    </div>
                  </div>
                </div>
              </aside>
            </div>

            <div className="lg:hidden">
              <div className="mb-4 flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-3">
                <span className="text-sm font-bold text-neutral-800">
                  আপনার পণ্যসমূহ
                </span>
                <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-600">
                  {itemCount} টি আইটেম
                </span>
              </div>

              <div className="space-y-3 pb-32">
                {cart.map((i) => (
                  <article
                    key={i.key}
                    className="rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm transition hover:border-orange-200 sm:p-4"
                  >
                    <div className="flex gap-3 sm:gap-4">
                      <Link
                        to="/products"
                        className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100 sm:h-28 sm:w-24"
                      >
                        <img
                          src={
                            i.image ||
                            "https://placehold.co/300x360?text=Product"
                          }
                          alt={i.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </Link>

                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="break-words text-sm font-extrabold leading-6 text-neutral-900 sm:text-base">
                              {i.title}
                            </h3>
                            <p className="mt-1 text-xs text-neutral-500 sm:text-sm">
                              সাইজ: {i.size || "One size"}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => remove(i.key)}
                            aria-label={`${i.title} সরান`}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
                          <div className="inline-flex h-9 items-center overflow-hidden rounded-lg border border-neutral-200">
                            <button
                              type="button"
                              onClick={() =>
                                update(i.key, Math.max(1, i.quantity - 1))
                              }
                              disabled={i.quantity <= 1}
                              aria-label="পরিমাণ কমান"
                              className="h-full w-9 text-lg font-medium transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              −
                            </button>
                            <span className="flex h-full min-w-9 items-center justify-center border-x border-neutral-200 px-2 text-sm font-bold tabular-nums">
                              {i.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => update(i.key, i.quantity + 1)}
                              aria-label="পরিমাণ বাড়ান"
                              className="h-full w-9 text-lg font-medium transition hover:bg-orange-50"
                            >
                              +
                            </button>
                          </div>

                          <div className="text-right">
                            <p className="text-[10px] text-neutral-400">
                              মোট মূল্য
                            </p>
                            <p className="text-base font-black text-orange-600 tabular-nums">
                              {money(i.price * i.quantity)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}

                <Link
                  to="/products"
                  className="inline-flex min-h-11 items-center gap-2 px-1 text-sm font-bold text-neutral-600 transition hover:text-orange-600"
                >
                  <span aria-hidden="true">←</span>
                  আরও কেনাকাটা করুন
                </Link>
              </div>

              <div className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white/95 px-3 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur sm:px-5">
                <div className="mx-auto flex w-full max-w-[1300px] items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                      মোট ({itemCount} আইটেম)
                    </p>
                    <p className="truncate text-lg font-black text-orange-600 tabular-nums">
                      {money(total)}
                    </p>
                  </div>

                  <Link
                    to="/checkout"
                    className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-orange-600"
                  >
                    Checkout
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

/* ============================================================ */
/* Checkout — ২টা zone: Inside Dhaka / Outside Dhaka            */
/* ============================================================ */
function Checkout() {
  const { cart, total, setCart } = useContext(C);
  const { customer } = useAuth();
  const queryClient = useQueryClient();

  const [method, setMethod] = useState("cod");
  const [proof, setProof] = useState("txn");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  const [globalDelivery, setGlobalDelivery] = useState({
    dhaka: 60,
    outside: 130,
  });

  const [selectedZone, setSelectedZone] = useState("dhaka");
  const [manualZone, setManualZone] = useState(false);
  const [delivery, setDelivery] = useState(0);

  const [uploading, setUploading] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState("");
  const [uploadError, setUploadError] = useState("");

  const [f, setF] = useState({
    customerName: customer?.user?.name || "",
    phone: customer?.user?.phone || "",
    email: customer?.user?.email || "",
    address: "",
    city: "Dhaka",
    transactionId: "",
  });

  const change = (e) => setF({ ...f, [e.target.name]: e.target.value });
  const itemCount = cart.reduce((s, i) => s + i.quantity, 0);

  const detectedZone = detectDeliveryZone(f.city, f.address);

  useEffect(() => {
    if (!manualZone) {
      setSelectedZone(detectedZone);
    }
  }, [detectedZone, manualZone]);

  const productZoneCharges = cart
    .map((item) => {
      const dc = normalizeDeliveryCharges(item.deliveryCharges);
      const val = Number(dc[selectedZone] || 0);
      return val > 0 ? val : 0;
    })
    .filter((n) => n > 0);

  const autoDelivery = productZoneCharges.length
    ? Math.max(...productZoneCharges)
    : Number(globalDelivery[selectedZone] || 0);

  useEffect(() => {
    api("/settings/delivery", { auth: false })
      .then((r) => {
        const d = r.deliveryCharges || {};
        setGlobalDelivery({
          dhaka: Math.max(0, Number(d.dhaka ?? 60)),
          outside: Math.max(0, Number(d.outside ?? 130)),
        });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setDelivery(autoDelivery);
  }, [autoDelivery]);

  const checkoutInitiatedRef = useRef(false);
  useEffect(() => {
    if (!cart.length || checkoutInitiatedRef.current) return;
    checkoutInitiatedRef.current = true;
    pixel.initiateCheckout(cart, total, itemCount);
  }, []);

  const methods = [
    {
      v: "cod",
      l: "Cash on delivery",
      icon: "💵",
      activeBg: "bg-orange-50",
      activeBorder: "border-orange-500",
      activeText: "text-orange-700",
      dot: "bg-orange-500",
    },
    {
      v: "bkash",
      l: "bKash",
      img: bkashLogo,
      activeBg: "bg-pink-50",
      activeBorder: "border-pink-500",
      activeText: "text-pink-700",
      dot: "bg-pink-500",
    },
    {
      v: "nagad",
      l: "Nagad",
      img: nagadLogo,
      activeBg: "bg-amber-50",
      activeBorder: "border-amber-700",
      activeText: "text-amber-800",
      dot: "bg-amber-700",
    },
    {
      v: "rocket",
      l: "Rocket",
      img: rocketLogo,
      activeBg: "bg-purple-50",
      activeBorder: "border-purple-500",
      activeText: "text-purple-700",
      dot: "bg-purple-500",
    },
  ];

  const activeMethod = methods.find((m) => m.v === method);

  async function handleFileUpload(selectedFile) {
    setFile(selectedFile || null);
    setUploadedUrl("");
    setUploadError("");

    if (!selectedFile) return;

    if (selectedFile.size > 5 * 1024 * 1024) {
      setUploadError("Image must be under 5 MB.");
      return;
    }

    setUploading(true);

    try {
      const imageData = await fileData(selectedFile, 500, 0.7);
      const response = await api("/public/payment-proof", {
        method: "POST",
        auth: false,
        body: JSON.stringify({ imageData }),
      });
      setUploadedUrl(response.imageUrl);
    } catch (err) {
      setUploadError(err.message || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);

    try {
      let paymentScreenshot = "";

      if (method !== "cod" && proof === "image") {
        if (!file) throw new Error("Choose a screenshot.");
        if (uploading) throw new Error("Please wait for the upload to finish.");
        if (!uploadedUrl)
          throw new Error(
            uploadError || "Image upload failed. Please try again.",
          );
        paymentScreenshot = uploadedUrl;
      }

      if (method !== "cod" && proof === "txn" && !f.transactionId.trim()) {
        throw new Error("Enter transaction ID.");
      }

      const purchasePayload = {
        cart: cart.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          price: Number(i.price),
          title: i.title,
        })),
        numItems: itemCount,
      };

      const r = await api("/orders", {
        method: "POST",
        auth: false,
        body: JSON.stringify({
          ...f,
          items: cart.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            size: i.size,
          })),
          paymentMethod: method,
          deliveryCharge: delivery,
          deliveryZone: selectedZone,
          transactionId:
            method !== "cod" && proof === "txn" ? f.transactionId : "",
          paymentScreenshot,
          token: customer?.token || "",
        }),
      });

      pixel.purchase({
        cart: purchasePayload.cart,
        total: Number(r.total),
        numItems: purchasePayload.numItems,
        orderId: r.orderNumber,
      });

      setCart([]);

      const userId = customer?.user?.id || customer?.user?._id;

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["orders"],
          refetchType: "all",
        }),
        queryClient.invalidateQueries({
          queryKey: orderKeys.mine(userId),
          refetchType: "all",
        }),
        queryClient.invalidateQueries({
          queryKey: orderKeys.adminList,
          refetchType: "all",
        }),
        queryClient.invalidateQueries({
          queryKey: orderKeys.newOrders,
          refetchType: "all",
        }),
      ]);

      broadcastOrderChange("created", {
        orderNumber: r.orderNumber,
        userId: userId ? String(userId) : null,
      });

      await Swal.fire({
        icon: "success",
        title: "Order placed!",
        html: `Order number <b>${r.orderNumber}</b><br/>Total <b>${money(r.total)}</b>`,
        confirmButtonColor: "#F54900",
      });

      location.href = `/track-order?order=${r.orderNumber}&phone=${encodeURIComponent(
        f.phone,
      )}`;
    } catch (e) {
      msg(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "min-h-12 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 py-3 text-sm outline-none transition placeholder:text-neutral-400 focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-100";

  const labelCls = "mb-1.5 block text-xs font-bold text-neutral-700";

  if (!cart.length) {
    return (
      <main className="min-h-screen bg-[#faf9f6] px-3 py-6 sm:px-5 sm:py-10 lg:px-8">
        <div className="mx-auto w-full max-w-[1100px]">
          <Heading tag="ALMOST YOURS" title="Checkout." />
          <section className="mt-6 rounded-2xl border border-neutral-200 bg-white px-5 py-14 text-center shadow-sm sm:py-20">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-orange-500">
              <ShoppingBag size={28} />
            </div>
            <h2 className="mt-5 text-lg font-extrabold sm:text-xl">
              আপনার কার্ট খালি!
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-neutral-500">
              Checkout করার আগে কার্টে পণ্য যোগ করুন।
            </p>
            <Link
              to="/products"
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-orange-500 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600"
            >
              কেনাকাটা করুন <ArrowRight size={16} />
            </Link>
          </section>
        </div>
      </main>
    );
  }

  const zoneSelector = (
    <div className="grid grid-cols-2 gap-2.5">
      {[
        { v: "dhaka", l: "Inside Dhaka", icon: "🏙️" },
        { v: "outside", l: "Outside Dhaka", icon: "🚚" },
      ].map((z) => {
        const active = selectedZone === z.v;
        return (
          <button
            key={z.v}
            type="button"
            onClick={() => {
              setSelectedZone(z.v);
              setManualZone(true);
            }}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border-2 px-2 py-3 text-sm font-bold transition ${
              active
                ? "border-orange-500 bg-orange-50 text-orange-700 shadow-sm"
                : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300"
            }`}
          >
            <span className="text-xl">{z.icon}</span>
            <span>{z.l}</span>
            <span
              className={`text-[11px] font-semibold ${
                active ? "text-orange-600" : "text-neutral-400"
              }`}
            >
              ৳{Number(globalDelivery[z.v] || 0)}
            </span>
          </button>
        );
      })}
    </div>
  );

  const renderMethodsDesktop = () => (
    <div className="grid grid-cols-4 gap-2">
      {methods.map((m) => {
        const active = method === m.v;
        return (
          <label
            key={m.v}
            className={`flex cursor-pointer items-center gap-1.5 rounded-lg border-2 px-2 py-2.5 transition ${
              active
                ? `${m.activeBorder} ${m.activeBg}`
                : "border-neutral-200 bg-white hover:border-neutral-300"
            }`}
          >
            <input
              type="radio"
              checked={active}
              onChange={() => {
                setMethod(m.v);
                setUploadError("");
              }}
              className="sr-only"
            />
            <span className="flex h-6 w-8 shrink-0 items-center justify-center">
              {m.img ? (
                <img
                  src={m.img}
                  alt={m.l}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-sm">{m.icon}</span>
              )}
            </span>
            <span
              className={`min-w-0 flex-1 truncate text-xs font-bold ${
                active ? m.activeText : "text-neutral-800"
              }`}
            >
              {m.l}
            </span>
          </label>
        );
      })}
    </div>
  );

  const renderMethodsMobile = () => (
    <div className="flex flex-col gap-2.5">
      {methods.map((m) => {
        const active = method === m.v;
        return (
          <label
            key={m.v}
            className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border-2 px-3 py-3.5 transition ${
              active
                ? `${m.activeBorder} ${m.activeBg}`
                : "border-neutral-200 bg-white hover:border-neutral-300"
            }`}
          >
            <input
              type="radio"
              checked={active}
              onChange={() => {
                setMethod(m.v);
                setUploadError("");
              }}
              className="sr-only"
            />
            <span className="flex h-7 w-10 shrink-0 items-center justify-center">
              {m.img ? (
                <img
                  src={m.img}
                  alt={m.l}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-xl">{m.icon}</span>
              )}
            </span>
            <span
              className={`min-w-0 flex-1 text-sm font-bold ${
                active ? m.activeText : "text-neutral-800"
              }`}
            >
              {m.l}
            </span>
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                active
                  ? `${m.activeBorder} ${m.dot}`
                  : "border-neutral-300 bg-transparent"
              }`}
            >
              {active && (
                <Check size={12} strokeWidth={3} className="text-white" />
              )}
            </span>
          </label>
        );
      })}
    </div>
  );

  const paymentBox = method !== "cod" && (
    <div
      className={`mt-3 rounded-lg border p-3 ${
        activeMethod?.v === "bkash"
          ? "border-pink-200 bg-pink-50/60"
          : activeMethod?.v === "nagad"
            ? "border-amber-200 bg-amber-50/60"
            : "border-purple-200 bg-purple-50/60"
      }`}
    >
      <p className="text-xs leading-5 text-neutral-700">
        <b>{method.toUpperCase()}</b> নম্বরে{" "}
        <b
          className={
            activeMethod?.v === "bkash"
              ? "text-pink-600"
              : activeMethod?.v === "nagad"
                ? "text-amber-700"
                : "text-purple-600"
          }
        >
          01933200699
        </b>{" "}
        সেন্ড মানি করুন, তারপর ট্রানজেকশন আইডি বা স্ক্রিনশট দিন।
      </p>
      <div className="mt-2.5 flex gap-2">
        {[
          ["txn", "ট্রানজেকশন আইডি"],
          ["image", "স্ক্রিনশট"],
        ].map(([v, l]) => (
          <button
            key={v}
            type="button"
            onClick={() => {
              setProof(v);
              if (v === "txn") {
                setFile(null);
                setUploadedUrl("");
                setUploadError("");
              }
            }}
            className={`flex-1 rounded-md border bg-white px-2 py-1.5 text-xs font-bold transition ${
              proof === v
                ? activeMethod?.v === "bkash"
                  ? "border-pink-500 text-pink-600"
                  : activeMethod?.v === "nagad"
                    ? "border-amber-700 text-amber-800"
                    : "border-purple-500 text-purple-600"
                : "border-neutral-200 text-neutral-500 hover:border-neutral-300"
            }`}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="mt-2.5">
        {proof === "txn" ? (
          <input
            name="transactionId"
            value={f.transactionId}
            onChange={change}
            placeholder="যেমন: 8N7A2B4C9D"
            required
            className={inputCls}
          />
        ) : (
          <>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileUpload(e.target.files?.[0])}
              disabled={uploading}
              required={!uploadedUrl}
              className="block w-full cursor-pointer rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-xs file:mr-2 file:rounded file:border-0 file:bg-neutral-900 file:px-3 file:py-1.5 file:text-[11px] file:font-bold file:text-white hover:file:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
            />
            {uploading && (
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2.5">
                <InlineLoader dark />
                <p className="text-[11px] font-bold text-orange-800">
                  Uploading screenshot...
                </p>
              </div>
            )}
            {!uploading && uploadedUrl && (
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5">
                <Check size={14} className="text-emerald-600" />
                <p className="text-[11px] font-bold text-emerald-800">
                  Screenshot uploaded
                </p>
              </div>
            )}
            {!uploading && uploadError && (
              <p className="mt-2 text-[11px] font-bold text-red-600">
                {uploadError}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-[#faf9f6] px-3 py-6 pb-28 text-neutral-900 sm:px-5 sm:py-10 sm:pb-28 lg:px-8 lg:pb-10">
      <div className="mx-auto w-full max-w-[1100px]">
        <Heading tag="ALMOST YOURS" title="Checkout." />

        <form onSubmit={submit} className="mt-6">
          <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6">
            <div className="w-full min-w-0 space-y-4 lg:order-1 lg:col-span-7">
              <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-4 flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-500 text-xs font-extrabold text-white">
                    1
                  </span>
                  <h2 className="text-sm font-extrabold sm:text-base">
                    ডেলিভারি তথ্য
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className={labelCls}>পূর্ণ নাম</span>
                    <input
                      name="customerName"
                      value={f.customerName}
                      onChange={change}
                      placeholder="আপনার পূর্ণ নাম লিখুন"
                      required
                      className={inputCls}
                    />
                  </label>
                  <label className="block">
                    <span className={labelCls}>ফোন নম্বর</span>
                    <input
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      value={f.phone}
                      onChange={change}
                      placeholder="01XXXXXXXXX"
                      required
                      className={inputCls}
                    />
                  </label>
                  <label className="block">
                    <span className={labelCls}>ইমেইল (ঐচ্ছিক)</span>
                    <input
                      name="email"
                      type="email"
                      value={f.email}
                      onChange={change}
                      placeholder="you@example.com"
                      className={inputCls}
                    />
                  </label>
                  <label className="block">
                    <span className={labelCls}>শহর / এলাকা</span>
                    <input
                      name="city"
                      value={f.city}
                      onChange={change}
                      placeholder="যেমন: ঢাকা, চট্টগ্রাম"
                      required
                      className={inputCls}
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className={labelCls}>সম্পূর্ণ ঠিকানা</span>
                    <textarea
                      name="address"
                      value={f.address}
                      onChange={change}
                      placeholder="বাসা/রোড/এলাকা বিস্তারিত লিখুন"
                      required
                      rows={2}
                      className={inputCls + " resize-y"}
                    />
                  </label>
                </div>

                <div className="mt-4 border-t border-dashed border-neutral-200 pt-4">
                  <span className="mb-2 block text-xs font-bold text-neutral-700">
                    ডেলিভারি এরিয়া নির্বাচন করুন
                  </span>
                  {zoneSelector}
                  <p className="mt-2 text-[11px] text-neutral-500">
                    বর্তমান ডেলিভারি:{" "}
                    <b className="text-orange-700">{money(delivery)}</b>
                  </p>
                </div>
              </section>

              <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-4 flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-500 text-xs font-extrabold text-white">
                    2
                  </span>
                  <h2 className="text-sm font-extrabold sm:text-base">
                    পেমেন্ট পদ্ধতি
                  </h2>
                </div>
                <div className="hidden sm:block">{renderMethodsDesktop()}</div>
                <div className="sm:hidden">{renderMethodsMobile()}</div>
                {paymentBox}
              </section>
            </div>

            <aside className="w-full min-w-0 lg:order-2 lg:col-span-5 lg:sticky lg:top-6">
              <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                <div className="flex items-center justify-between bg-neutral-950 px-4 py-3 text-white sm:px-5">
                  <h2 className="text-sm font-extrabold sm:text-base">
                    অর্ডার সারাংশ
                  </h2>
                  <span className="rounded-full bg-orange-500/20 px-2.5 py-1 text-[10px] font-bold text-orange-400">
                    {itemCount} আইটেম
                  </span>
                </div>
                <div className="p-4 sm:p-5">
                  <ul className="max-h-56 divide-y divide-neutral-100 overflow-y-auto">
                    {cart.map((i) => (
                      <li
                        key={i.key}
                        className="flex items-start justify-between gap-2 py-2.5 first:pt-0"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-neutral-900 sm:text-sm">
                            {i.title}
                          </p>
                          <p className="text-[11px] text-neutral-500">
                            {i.quantity} × {money(i.price)}
                            {i.size ? ` · ${i.size}` : ""}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-bold tabular-nums sm:text-sm">
                          {money(i.price * i.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 space-y-1.5 border-t border-dashed border-neutral-200 pt-3 text-xs sm:text-sm">
                    <div className="flex justify-between">
                      <span className="text-neutral-500">সাবটোটাল</span>
                      <span className="font-semibold tabular-nums">
                        {money(total)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">
                        ডেলিভারি ({ZONE_LABELS[selectedZone]})
                      </span>
                      <span className="font-semibold tabular-nums">
                        {money(delivery)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-neutral-200 pt-2">
                      <span className="text-sm font-extrabold">সর্বমোট</span>
                      <span className="text-lg font-black text-orange-600 tabular-nums sm:text-xl">
                        {money(total + delivery)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={busy || uploading}
                    className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {uploading ? (
                      <>
                        <InlineLoader /> Uploading...
                      </>
                    ) : busy ? (
                      <>
                        <InlineLoader /> Placing...
                      </>
                    ) : (
                      <>
                        Place order <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </aside>
          </div>

          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white/95 px-3 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur sm:px-5 lg:hidden">
            <div
              className="mx-auto flex w-full max-w-[1100px] items-center gap-3"
              style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
            >
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  সর্বমোট ({itemCount})
                </p>
                <p className="truncate text-base font-black text-orange-600 tabular-nums">
                  {money(total + delivery)}
                </p>
              </div>
              <button
                type="submit"
                disabled={busy || uploading}
                className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {uploading ? (
                  <>
                    <InlineLoader /> Uploading...
                  </>
                ) : busy ? (
                  <>
                    <InlineLoader /> Placing...
                  </>
                ) : (
                  <>
                    Place order <ArrowRight size={15} />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}

/* Track Order */
function Track() {
  const params = new URLSearchParams(location.search);
  const [orderNumber, setOrderNumber] = useState(params.get("order") || "");
  const [phone, setPhone] = useState(params.get("phone") || "");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function track(e) {
    if (e) e.preventDefault();
    setLoading(true);
    setError("");
    setData(null);

    try {
      const res = await api(
        `/orders/track?order=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`,
        { auth: false },
      );
      setData(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (orderNumber && phone) {
      track();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const steps = ["pending", "confirmed", "shipped", "delivered"];
  const statusIndex = data ? steps.indexOf(data.status) : -1;

  return (
    <main className="wrap page mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6 lg:px-8">
      <Heading
        tag="TRACK ORDER"
        title="Where is my order?"
        desc="Enter your order number and phone to see status."
      />

      <form
        onSubmit={track}
        className="mt-6 flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4 sm:flex-row sm:items-end sm:p-6"
      >
        <label className="flex-1">
          <span className="mb-1.5 block text-xs font-bold text-neutral-700">
            Order number
          </span>
          <input
            className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            required
          />
        </label>

        <label className="flex-1">
          <span className="mb-1.5 block text-xs font-bold text-neutral-700">
            Phone
          </span>
          <input
            className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </label>

        <button
          className="btn orange min-h-11 px-6 disabled:opacity-60"
          disabled={loading}
        >
          {loading ? "Tracking..." : "Track"}
        </button>
      </form>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      {data && (
        <section className="mt-6 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold sm:text-xl">
              Order {data.orderNumber}
            </h2>
            <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold uppercase text-orange-700">
              {data.status}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {steps.map((s, i) => {
              const active = i <= statusIndex;
              return (
                <div
                  key={s}
                  className={`rounded-xl border p-3 text-center ${
                    active
                      ? "border-orange-300 bg-orange-50 text-orange-800"
                      : "border-neutral-200 bg-white text-neutral-400"
                  }`}
                >
                  <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full border-2 border-current text-xs font-bold">
                    {i + 1}
                  </div>
                  <p className="mt-2 text-[11px] font-bold uppercase tracking-wide">
                    {s}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-neutral-200 pt-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold text-neutral-400">Customer</p>
              <p className="text-sm font-semibold">{data.customerName}</p>
              <p className="text-sm text-neutral-500">{data.phone}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-neutral-400">Address</p>
              <p className="text-sm text-neutral-600">{data.address}</p>
              <p className="text-sm text-neutral-600">{data.city}</p>
            </div>
          </div>

          <div className="mt-5 border-t border-neutral-200 pt-5">
            <p className="mb-2 text-xs font-bold text-neutral-400">Items</p>
            <ul className="space-y-2">
              {data.items.map((it) => (
                <li
                  key={it._id}
                  className="flex items-center justify-between gap-3 rounded-lg bg-neutral-50 px-3 py-2"
                >
                  <span className="min-w-0 truncate text-sm font-medium">
                    {it.title} × {it.quantity}
                  </span>
                  <span className="shrink-0 text-sm font-bold">
                    {money(it.price * it.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 space-y-1 border-t border-neutral-200 pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-500">Subtotal</span>
              <span className="font-semibold">{money(data.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Delivery</span>
              <span className="font-semibold">
                {money(data.deliveryCharge)}
              </span>
            </div>
            <div className="flex justify-between text-base font-extrabold">
              <span>Total</span>
              <span className="text-orange-600">{money(data.total)}</span>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

/* Login */
function Login() {
  const { customerLogin, registerCustomer } = useAuth();
  const nav = useNavigate();

  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "login") {
        await customerLogin({ email: form.email, password: form.password });
        msg("Logged in!");
      } else {
        await registerCustomer(form);
        msg("Account created!");
      }
      nav("/");
    } catch (err) {
      msg(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="wrap page mx-auto w-full max-w-md px-4 py-10 sm:py-16">
      <Heading
        tag="WELCOME"
        title={mode === "login" ? "Log in" : "Create account"}
        desc={
          mode === "login"
            ? "Access your orders and profile."
            : "Create an account to track orders."
        }
      />
      <form
        onSubmit={submit}
        className="mt-6 space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7"
      >
        {mode === "register" && (
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-neutral-700">
              Name
            </span>
            <input
              name="name"
              className="input"
              required
              value={form.name}
              onChange={change}
            />
          </label>
        )}
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold text-neutral-700">
            Email
          </span>
          <input
            name="email"
            type="email"
            className="input"
            required
            value={form.email}
            onChange={change}
          />
        </label>
        {mode === "register" && (
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-neutral-700">
              Phone
            </span>
            <input
              name="phone"
              className="input"
              required
              value={form.phone}
              onChange={change}
            />
          </label>
        )}
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold text-neutral-700">
            Password
          </span>
          <input
            name="password"
            type="password"
            className="input"
            required
            value={form.password}
            onChange={change}
          />
        </label>

        <button type="submit" disabled={busy} className="btn orange w-full">
          {busy ? "Please wait..." : mode === "login" ? "Log in" : "Register"}
        </button>

        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "register" : "login")}
          className="w-full text-center text-sm font-semibold text-orange-600 hover:underline"
        >
          {mode === "login"
            ? "Need an account? Register"
            : "Already have an account? Log in"}
        </button>
      </form>
    </main>
  );
}

/* Profile */
function Profile() {
  const { customer, logoutCustomer } = useAuth();
  const nav = useNavigate();
  const queryClient = useQueryClient();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: orderKeys.mine(customer?.user?.id || customer?.user?._id),
    queryFn: () => api("/orders/mine"),
    enabled: !!customer?.token,
  });

  function logout() {
    queryClient.removeQueries({ queryKey: ["orders"] });
    logoutCustomer();
    nav("/");
  }

  if (!customer?.token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <main className="wrap page mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Heading tag="MY ACCOUNT" title="Profile" />
        <button
          onClick={logout}
          className="flex items-center gap-2 rounded-lg border border-neutral-200 px-4 py-2 text-sm font-bold text-neutral-700 transition hover:bg-neutral-50"
        >
          <LogOut size={16} /> Log out
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-extrabold">Personal Info</h3>
          <div className="mt-4 space-y-3 text-sm">
            <p>
              <b>Name:</b> {customer.user.name}
            </p>
            <p>
              <b>Email:</b> {customer.user.email}
            </p>
            <p>
              <b>Phone:</b> {customer.user.phone || "N/A"}
            </p>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-extrabold">Order History</h3>
            {isLoading ? (
              <Loader text="Loading orders" />
            ) : orders.length === 0 ? (
              <p className="mt-3 text-sm text-neutral-500">No orders yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {orders.map((o) => (
                  <div
                    key={o._id}
                    className="rounded-xl border border-neutral-100 bg-neutral-50 p-3 sm:p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <b className="text-sm">{o.orderNumber}</b>
                      <span
                        className={`rounded px-2 py-1 text-[10px] font-bold uppercase ${
                          o.status === "delivered"
                            ? "bg-green-100 text-green-700"
                            : "bg-orange-100 text-orange-700"
                        }`}
                      >
                        {o.status}
                      </span>
                    </div>
                    <div className="mt-2 flex justify-between text-sm">
                      <span className="text-neutral-500">
                        {new Date(o.createdAt).toLocaleDateString()}
                      </span>
                      <b>{money(o.total)}</b>
                    </div>
                    <div className="mt-2 flex gap-2">
                      <Link
                        to={`/track-order?order=${o.orderNumber}&phone=${o.phone}`}
                        className="text-xs font-bold text-orange-600 hover:underline"
                      >
                        Track
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

/* Admin Dashboard */
function AdminDashboard() {
  const { customer } = useAuth();
  const [activeTab, setActiveTab] = useState("orders");
  const queryClient = useQueryClient();
  const { data: orders = [], isLoading } = useQuery({
    queryKey: orderKeys.adminList,
    queryFn: () => api("/admin/orders"),
    enabled: !!customer?.token && customer?.user?.role === "admin",
  });

  if (!customer?.token || customer?.user?.role !== "admin") {
    return <Navigate to="/login" replace />;
  }

  const updateStatus = async (id, status) => {
    try {
      await api(`/admin/orders/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      queryClient.invalidateQueries({ queryKey: orderKeys.adminList });
      broadcastOrderChange("updated", { orderId: id, status });
      msg("Status updated");
    } catch (e) {
      msg(e.message, "error");
    }
  };

  return (
    <main className="wrap page mx-auto w-full max-w-[1380px] px-4 py-8 sm:px-6 lg:px-8">
      <Heading
        tag="ADMIN PANEL"
        title="Dashboard"
        desc="Manage orders and products."
      />

      <div className="mt-6 flex gap-4 border-b border-neutral-200">
        <button
          onClick={() => setActiveTab("orders")}
          className={`pb-2 text-sm font-bold ${
            activeTab === "orders"
              ? "border-b-2 border-orange-500 text-orange-600"
              : "text-neutral-500"
          }`}
        >
          Orders
        </button>
        <button
          onClick={() => setActiveTab("products")}
          className={`pb-2 text-sm font-bold ${
            activeTab === "products"
              ? "border-b-2 border-orange-500 text-orange-600"
              : "text-neutral-500"
          }`}
        >
          Products
        </button>
      </div>

      <div className="mt-6">
        {activeTab === "orders" && (
          <div className="rounded-2xl border border-neutral-200 bg-white p-4">
            {isLoading ? (
              <Loader text="Loading orders" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b bg-neutral-50 text-xs font-bold uppercase text-neutral-500">
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o._id} className="border-b last:border-0">
                        <td className="px-4 py-3 font-semibold">
                          {o.orderNumber}
                        </td>
                        <td className="px-4 py-3">
                          {o.customerName} <br />{" "}
                          <span className="text-xs text-neutral-500">
                            {o.phone}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold">
                          {money(o.total)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase ${
                              o.status === "delivered"
                                ? "bg-green-100 text-green-700"
                                : o.status === "pending"
                                  ? "bg-orange-100 text-orange-700"
                                  : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {o.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={o.status}
                            onChange={(e) =>
                              updateStatus(o._id, e.target.value)
                            }
                            className="rounded border border-neutral-300 px-2 py-1 text-xs"
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
        {activeTab === "products" && (
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-center text-neutral-500">
            Product management coming soon... (Configure via Server Admin API)
          </div>
        )}
      </div>
    </main>
  );
}

/* App Root */
export default function App() {
  const cart = useCart();

  return (
    <C.Provider value={cart}>
      <FontSetup />
      <MetaPixel />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/product/:slug" element={<Product />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/track-order" element={<Track />} />
          <Route path="/login" element={<Login />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </C.Provider>
  );
}
