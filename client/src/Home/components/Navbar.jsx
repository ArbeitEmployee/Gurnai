"use client";
/* eslint-disable no-unused-vars */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link, NavLink, useLocation, useNavigate } from "@/lib/routing";
import axios from "axios";
import { AnimatePresence, motion } from "framer-motion";
import {
  FiArrowRight,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiFolder,
  FiGrid,
  FiHeart,
  FiLogOut,
  FiMenu,
  FiPackage,
  FiRepeat,
  FiSearch,
  FiShoppingBag,
  FiUser,
  FiX,
  FiInstagram,
} from "react-icons/fi";
import { toast } from "react-hot-toast";
import { useCart } from "../../context/CartContext";
import usePublicSettings from "../../hooks/usePublicSettings";
import { toPublicAssetUrl } from "../../utils/publicSettings";
import { fetchPublicCategories } from "../../utils/publicCategories";
import AuthModal from "../../components/AuthModal";
import WoodmartCategoryDrawer from "./WoodmartCategoryDrawer";
import SideCartDrawer from "./SideCartDrawer";
import SideWishlistDrawer from "./SideWishlistDrawer";
import { buildCategoryTree } from "../../utils/publicCategories";
import { useLanguage } from "../../context/LanguageContext";
import { useThemeColors } from "../../hooks/useThemeColors";
import { getFullImageUrl } from "../../utils/cloudinary";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

const CATEGORY_CACHE_KEY = "publicNavbarCategories";
const CATEGORY_CACHE_TTL_MS = 5 * 60 * 1000;

const readCachedCategories = () => {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CATEGORY_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const timestamp = Number(parsed?.timestamp || 0);
    const items = Array.isArray(parsed?.items) ? parsed.items : [];
    if (!timestamp || Date.now() - timestamp > CATEGORY_CACHE_TTL_MS) {
      return [];
    }
    return items;
  } catch {
    return [];
  }
};

const writeCachedCategories = (items = []) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      CATEGORY_CACHE_KEY,
      JSON.stringify({
        timestamp: Date.now(),
        items: Array.isArray(items) ? items : [],
      }),
    );
  } catch {
    // Ignore cache write failures.
  }
};

const normalizeOrderLookup = (value) =>
  String(value || "")
    .trim()
    .replace(/^order\s*#?\s*/i, "")
    .replace(/^#/, "")
    .trim();

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { settings } = usePublicSettings();
  const { themeColor, buttonTextColor } = useThemeColors();
  const { cartCount, getCartSubtotal } = useCart();
  const wishlistCount = useSelector(
    (state) => state.wishlist.items?.length || 0,
  );
  const compareCount = useSelector(
    (state) => state.compare.items?.length || 0,
  );
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [userName, setUserName] = useState("");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(true);
  const [woodmartDrawerOpen, setWoodmartDrawerOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [wishlistDrawerOpen, setWishlistDrawerOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState("categories"); // "categories" | "menu"
  const [selectedMobileCategory, setSelectedMobileCategory] = useState(null);
  const [mobileCategoryProducts, setMobileCategoryProducts] = useState([]);
  const [loadingMobileCategoryProducts, setLoadingMobileCategoryProducts] = useState(false);
  const [expandedMobileCategories, setExpandedMobileCategories] = useState({});
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalView, setAuthModalView] = useState("login");

  const openLoginModal = () => {
    setAuthModalView("login");
    setAuthModalOpen(true);
    setMobileMenuOpen(false);
  };

  const openRegisterModal = () => {
    setAuthModalView("register");
    setAuthModalOpen(true);
    setMobileMenuOpen(false);
  };

  // Sync categoriesOpen state changes globally so Banner or other components can respond
  const handleToggleCategories = () => {
    setCategoriesOpen((prev) => {
      const nextState = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("clotya_categories_open", nextState ? "1" : "0");
        window.dispatchEvent(
          new CustomEvent("toggleCategoriesSidebar", { detail: { open: nextState } })
        );
      }
      return nextState;
    });
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("clotya_categories_open");
      if (saved !== null) {
        setCategoriesOpen(saved === "1");
      }
    }
  }, []);
  const searchRef = useRef(null);
  const userMenuRef = useRef(null);
  const timeoutRef = useRef(null);
  const [showMobileSearch, setShowMobileSearch] = useState(true);
  const lastScrollYRef = useRef(0);
  const lastSearchToggleAtRef = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const getScrollTop = () =>
      Math.max(
        0,
        window.scrollY ||
          window.pageYOffset ||
          document.documentElement?.scrollTop ||
          0,
      );

    lastScrollYRef.current = getScrollTop();
    let rafId = null;

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const currentY = getScrollTop();
        const lastY = lastScrollYRef.current;
        const delta = currentY - lastY;
        const now = Date.now();

        if (currentY <= 16) {
          setShowMobileSearch((prev) => {
            if (!prev) lastSearchToggleAtRef.current = now;
            return true;
          });
          lastScrollYRef.current = currentY;
          return;
        }

        // During the CSS collapse/expand animation, sync lastScrollY without toggling
        // so sticky-header height shifts don't trigger a bounce.
        if (now - lastSearchToggleAtRef.current < 280) {
          lastScrollYRef.current = currentY;
          return;
        }

        if (Math.abs(delta) < 6) {
          return;
        }

        if (delta > 0 && currentY > 40) {
          setShowMobileSearch((prev) => {
            if (prev) lastSearchToggleAtRef.current = now;
            return false;
          });
        } else if (delta < 0) {
          setShowMobileSearch((prev) => {
            if (!prev) lastSearchToggleAtRef.current = now;
            return true;
          });
        }

        lastScrollYRef.current = currentY;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // The first client render must be identical to the server render. Public
  // settings (logo URL / store name) are applied only after mount so React
  // never sees <span> on the server and <img> on the client.
  const [settingsReady, setSettingsReady] = useState(false);
  useEffect(() => {
    setSettingsReady(true);
  }, []);

  const { language, toggleLanguage, isBengali } = useLanguage();
  const website = settings?.website || {};
  const storeName = String(website?.storeName || "").trim();
  const brandName = storeName || "Clotya";
  const logoMode = String(website?.logoMode || "").trim().toLowerCase() === "text" ? "text" : "image";
  const logo = logoMode === "image" ? toPublicAssetUrl(website?.logoUrl || "") : "";
  const logoText = String(website?.logoText || "").trim();
  const brandLogoText = logoText || brandName;

  // Load products when user selects a category inside mobile drawer
  useEffect(() => {
    if (!selectedMobileCategory?._id) {
      setMobileCategoryProducts([]);
      return;
    }
    let active = true;
    setLoadingMobileCategoryProducts(true);
    axios
      .get(`${baseUrl}/products/public`, {
        params: { category: selectedMobileCategory._id, limit: 6 },
      })
      .then((res) => {
        if (!active) return;
        const prods = Array.isArray(res.data?.products)
          ? res.data.products
          : Array.isArray(res.data)
          ? res.data
          : [];
        setMobileCategoryProducts(prods);
      })
      .catch((err) => {
        console.error("Failed to load mobile category products", err);
        if (active) setMobileCategoryProducts([]);
      })
      .finally(() => {
        if (active) setLoadingMobileCategoryProducts(false);
      });

    return () => {
      active = false;
    };
  }, [selectedMobileCategory]);
  const hydratedBrandName = settingsReady ? brandName : "E-Commerce";
  const hydratedLogo = settingsReady ? logo : "";
  const hydratedLogoText = settingsReady ? brandLogoText : "E-Commerce";
  // Language is read from cookies/localStorage in an effect, so keep the
  // first client render identical to the server ("en") to avoid hydration
  // mismatches on the toggle's title/classes.
  const hydratedIsBengali = settingsReady && isBengali;

  // Cart/wishlist/compare counts come from persisted client storage. Render
  // zero on the server and first client pass, then show real counts after
  // mount so hydration markup matches.
  const safeCartCount = settingsReady
    ? Number.isFinite(cartCount)
      ? cartCount
      : Number.parseInt(cartCount, 10) || 0
    : 0;
  const safeWishlistCount = settingsReady
    ? Number.isFinite(wishlistCount)
      ? wishlistCount
      : Number.parseInt(wishlistCount, 10) || 0
    : 0;
  const safeCompareCount = settingsReady
    ? Number.isFinite(compareCount)
      ? compareCount
      : Number.parseInt(compareCount, 10) || 0
    : 0;

  const cartTotalAmount =
    settingsReady && typeof getCartSubtotal === "function" ? getCartSubtotal() : 0;

  const visibleCategories = useMemo(
    () =>
      categories.filter(
        (category) => (category?.type || "").toLowerCase() !== "package",
      ),
    [categories],
  );

  useEffect(() => {
    const syncUser = () => {
      const token = localStorage.getItem("token");
      const userData = localStorage.getItem("user");
      setLoggedIn(Boolean(token));
      if (!userData) {
        setUserName("");
        return;
      }
      try {
        const user = JSON.parse(userData);
        setUserName(user.name || user.email?.split("@")[0] || "User");
      } catch (_error) {
        setUserName("User");
      }
    };

    syncUser();
    window.addEventListener("userLoggedIn", syncUser);
    window.addEventListener("userLoggedOut", syncUser);
    return () => {
      window.removeEventListener("userLoggedIn", syncUser);
      window.removeEventListener("userLoggedOut", syncUser);
    };
  }, []);

  useEffect(() => {
    const cachedCategories = readCachedCategories();
    if (cachedCategories.length > 0) {
      setCategories(cachedCategories);
      setLoading(false);
    }

    let active = true;

    const loadCategories = async () => {
      if (cachedCategories.length === 0 && active) {
        setLoading(true);
      }
      try {
        const nextCategories = await fetchPublicCategories();
        if (!active) return;
        setCategories(nextCategories);
        writeCachedCategories(nextCategories);
      } catch (_error) {
        if (!active && cachedCategories.length > 0) return;
        if (active && cachedCategories.length === 0) {
          setCategories([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    loadCategories();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setShowSuggestions(false);
    setUserMenuOpen(false);
    setCategoryDropdownOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
        setCategoryDropdownOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo(0, 0);
    }
  };

  const [searchLoading, setSearchLoading] = useState(false);

  const loadSuggestions = async (searchTerm) => {
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      setSuggestions([]);
      setSearchLoading(false);
      return;
    }

    try {
      setSearchLoading(true);
      const normalizedOrderQuery = normalizeOrderLookup(trimmed);
      const params = { query: trimmed };
      if (selectedCategory && selectedCategory !== "all") {
        params.category = selectedCategory;
      }

      // 1. Call public suggestions endpoint which searches title, description, brand, category, etc.
      const productPromise = axios.get(`${baseUrl}/products/public/suggestions`, { params });
      
      // 2. Call order lookup only if looks like order query
      const orderPromise =
        normalizedOrderQuery.length >= 3
          ? axios.get(`${baseUrl}/orders/search`, {
              params: { query: normalizedOrderQuery },
            })
          : Promise.resolve({ data: { suggestions: [] } });

      const [productResponse, orderResponse] = await Promise.allSettled([
        productPromise,
        orderPromise,
      ]);

      const productPayload =
        productResponse.status === "fulfilled" ? productResponse.value.data : {};
      const orderPayload =
        orderResponse.status === "fulfilled" ? orderResponse.value.data : {};

      const rawProducts = Array.isArray(productPayload?.suggestions?.products)
        ? productPayload.suggestions.products
        : [];
      const products = rawProducts.map((item) => ({
        ...item,
        resultType: "product",
      }));

      const rawCategories = Array.isArray(productPayload?.suggestions?.categories)
        ? productPayload.suggestions.categories
        : [];
      const nextCategories = rawCategories.map((item) => ({
        ...item,
        resultType: "category",
      }));

      const orders = Array.isArray(orderPayload?.suggestions)
        ? orderPayload.suggestions.map((item) => ({
            ...item,
            resultType: "order",
          }))
        : [];

      const prioritizeOrders = /^ord-/i.test(normalizedOrderQuery);
      setSuggestions(
        prioritizeOrders
          ? [...orders, ...products, ...nextCategories]
          : [...products, ...nextCategories, ...orders],
      );
    } catch (_error) {
      setSuggestions([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSearchChange = (event) => {
    const value = event.target.value;
    setQuery(value);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (!value.trim()) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    setShowSuggestions(true);
    timeoutRef.current = setTimeout(() => loadSuggestions(value), 180);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    let url = `/shop?search=${encodeURIComponent(trimmed || "")}`;
    if (selectedCategory && selectedCategory !== "all") {
      url += `&category=${encodeURIComponent(selectedCategory)}`;
    }
    navigate(url);
    setQuery("");
    setShowSuggestions(false);
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const handleSuggestionClick = (item) => {
    navigate(
      item.resultType === "product"
        ? `/product/${encodeURIComponent(item.slug || item._id)}`
        : item.resultType === "order"
          ? `/track-order/${encodeURIComponent(item.orderNumber)}`
          : `/shop?category=${item._id}`,
    );
    setQuery("");
    setShowSuggestions(false);
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    toast.success("Logged out successfully");
    window.dispatchEvent(new CustomEvent("userLoggedOut"));
    navigate("/");
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  };

  return (
    <header className="w-full bg-white font-sans border-b border-gray-100 sticky top-0 z-[120000] shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
      {/* 1. MAIN HEADER BAR */}
      <div className="py-0 border-b border-gray-100 bg-white">
        <div className="site-shell max-w-7xl mx-auto px-4 flex items-center justify-between gap-4 lg:gap-8">
          
          {/* Brand Logo & Mobile Trigger */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-1.5 rounded-lg text-gray-800 hover:bg-gray-100 lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <FiMenu className="h-6 w-6" />
            </button>
            <Link
              to="/"
              onClick={scrollToTop}
              className="flex items-center gap-1 shrink-0 py-0"
            >
              {hydratedLogo ? (
                <img
                  src={hydratedLogo}
                  alt={hydratedBrandName}
                  className="h-12 sm:h-14 md:h-16 lg:h-20 w-auto max-w-[260px] object-contain transition-transform duration-200 hover:scale-102 drop-shadow-2xs"
                />
              ) : (
                <span className="text-2xl md:text-3xl font-extrabold tracking-tight text-black flex items-center">
                  {hydratedLogoText}
                  <span className="text-xs font-normal align-super text-gray-400 ml-0.5">®</span>
                </span>
              )}
            </Link>
          </div>

          {/* Center: Woodmart Separate Categories Button & Compact Pure Search Bar */}
          <div className="flex-1 max-w-lg lg:max-w-xl flex items-center gap-3 hidden sm:flex">
            {/* 1. SEPARATE CATEGORIES GREEN PILL BUTTON */}
            <button
              type="button"
              onClick={() => setWoodmartDrawerOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#7bb561] hover:bg-[#6fa555] text-white font-bold text-xs sm:text-sm shadow-sm transition-all duration-200 cursor-pointer shrink-0"
              title="Browse categories"
            >
              <FiMenu className="h-4 w-4" />
              <span>Categories</span>
            </button>

            {/* 2. SEPARATE ROUNDED SEARCH BAR (COMPACT) */}
            <div ref={searchRef} className="w-64 md:w-72 lg:w-80 relative">
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center w-full rounded-full bg-white border border-gray-200 hover:border-gray-300 focus-within:border-gray-400 px-3.5 py-1.5 transition-all shadow-[0_1px_4px_rgba(0,0,0,0.02)]"
              >
                <FiSearch className="h-3.5 w-3.5 text-gray-400 shrink-0 mr-2" />
                <input
                  type="text"
                  value={query}
                  onChange={handleSearchChange}
                  onFocus={() => query.trim() && setShowSuggestions(true)}
                  placeholder="Search for products"
                  className="w-full bg-transparent text-xs sm:text-sm text-gray-800 placeholder-gray-400 outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="text-xs text-gray-400 hover:text-gray-600 px-1"
                  >
                    ✕
                  </button>
                )}
              </form>

              {/* Suggestions Dropdown with Rich Preview */}
              {showSuggestions && query.trim() && (
                <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-[125000] rounded-2xl border border-gray-100 bg-white py-2 shadow-2xl overflow-hidden max-h-[380px] overflow-y-auto custom-scrollbar">
                  {searchLoading ? (
                    <div className="flex items-center justify-center py-6 gap-2 text-xs text-gray-500">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-900 border-t-transparent" />
                      <span>Searching products & brands...</span>
                    </div>
                  ) : suggestions.length > 0 ? (
                    <div className="divide-y divide-gray-50">
                      {suggestions.map((item) => (
                        <button
                          key={`${item.resultType}-${item._id || item.orderNumber}`}
                          type="button"
                          onClick={() => handleSuggestionClick(item)}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-gray-50/80 transition group cursor-pointer"
                        >
                          {item.resultType === "product" ? (
                            <>
                              {item.image ? (
                                <img
                                  src={item.image}
                                  alt={item.title}
                                  className="h-10 w-10 rounded-lg object-cover bg-gray-100 shrink-0 border border-gray-100"
                                />
                              ) : (
                                <div className="h-10 w-10 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 text-gray-400">
                                  <FiShoppingBag className="h-4 w-4" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-800 group-hover:text-black truncate text-xs sm:text-sm">
                                  {item.title}
                                </p>
                                <div className="flex items-center gap-2 text-[11px] text-gray-400">
                                  {item.brand && (
                                    <span className="font-semibold text-gray-600">
                                      {item.brand}
                                    </span>
                                  )}
                                  {item.category && <span>• {item.category}</span>}
                                </div>
                              </div>
                              {item.price !== undefined && (
                                <span className="text-xs sm:text-sm font-bold text-gray-900 shrink-0">
                                  ৳{item.price}
                                </span>
                              )}
                            </>
                          ) : item.resultType === "order" ? (
                            <div className="flex-1">
                              <p className="font-bold text-xs text-gray-900">
                                Order #{item.orderNumber}
                              </p>
                              <p className="text-[11px] text-gray-500">{item.customerName}</p>
                            </div>
                          ) : (
                            <div className="flex-1">
                              <p className="font-medium text-gray-800 text-xs">
                                Category: {item.name}
                              </p>
                            </div>
                          )}
                        </button>
                      ))}
                      <div className="p-2 bg-gray-50/50 text-center">
                        <button
                          type="button"
                          onClick={handleSearchSubmit}
                          className="text-xs font-semibold text-gray-700 hover:text-black hover:underline cursor-pointer"
                        >
                          See all results for &quot;{query}&quot; →
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs text-gray-400">
                      No products or brands found for &quot;{query}&quot;
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Primary Navigation Links (HOME, SHOP) */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-bold uppercase tracking-wider text-gray-700 shrink-0">
            <Link
              to="/"
              className={`hover:text-black transition-colors ${
                location.pathname === "/" ? "text-[#7bb561] font-extrabold" : "text-gray-700"
              }`}
            >
              HOME
            </Link>
            <Link
              to="/shop"
              className={`hover:text-black transition-colors ${
                location.pathname === "/shop" ? "text-[#7bb561] font-extrabold" : "text-gray-700"
              }`}
            >
              SHOP
            </Link>
            <Link
              to="/contact"
              className={`hover:text-black transition-colors ${
                location.pathname === "/contact" ? "text-[#7bb561] font-extrabold" : "text-gray-700"
              }`}
            >
              CONTACT
            </Link>
          </nav>

          {/* Right Header Icons */}
          <div className="flex items-center gap-4 sm:gap-5">
            {/* User Account with Login Text */}
            {loggedIn ? (
              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((p) => !p)}
                  className="flex items-center gap-1.5 p-1 text-gray-700 hover:text-black cursor-pointer"
                  aria-label="Account"
                >
                  <FiUser className="h-5 w-5" />
                  <span className="text-xs font-semibold text-gray-800 max-w-[80px] truncate hidden sm:inline">
                    {userName}
                  </span>
                </button>
                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 5 }}
                      className="absolute right-0 top-[calc(100%+8px)] z-[125000] w-48 rounded-xl border border-gray-100 bg-white py-2 shadow-xl"
                    >
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="text-xs text-gray-400">Signed in as</p>
                        <p className="text-sm font-semibold text-gray-800 truncate">{userName}</p>
                      </div>
                      <a
                        href="/dashboard"
                        onClick={() => setUserMenuOpen(false)}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                      >
                        Dashboard
                      </a>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-sm text-rose-600 hover:bg-rose-50"
                      >
                        Logout
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                type="button"
                onClick={openLoginModal}
                className="flex items-center gap-1.5 p-1 text-gray-700 hover:text-black cursor-pointer focus:outline-none"
                aria-label="Sign in"
              >
                <FiUser className="h-5 w-5" />
                <span className="text-xs font-semibold text-gray-800 hidden sm:inline">
                  Login
                </span>
              </button>
            )}

            {/* Wishlist Icon */}
            <button
              type="button"
              onClick={() => setWishlistDrawerOpen(true)}
              className="relative p-1 text-gray-700 hover:text-black cursor-pointer focus:outline-none"
              aria-label="Wishlist"
              title="Wishlist"
            >
              <FiHeart className="h-5.5 w-5.5" />
              {safeWishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white px-1 shadow-xs">
                  {safeWishlistCount}
                </span>
              )}
            </button>

            {/* Cart Icon (Woodmart Circular Trolley Icon from Reference Image) */}
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#dbe8d2] hover:bg-[#cee0c3] text-[#71a357] flex items-center justify-center transition-all cursor-pointer focus:outline-none group shrink-0"
              aria-label="Cart"
              title="Shopping Cart"
            >
              {/* Shopping Trolley / Cart SVG matching user image */}
              <svg
                className="w-5 h-5 text-[#679a4d] group-hover:scale-105 transition-transform"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="9" cy="20" r="1.5" fill="currentColor" stroke="none" />
                <circle cx="17" cy="20" r="1.5" fill="currentColor" stroke="none" />
                <path d="M2.5 3.5h3l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.7a1.5 1.5 0 0 0 1.5-1.1l1.8-7.8H6.5" />
              </svg>

              {/* White badge with green count */}
              <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white text-[11px] font-black text-[#679a4d] shadow-[0_2px_5px_rgba(0,0,0,0.12)] px-1">
                {safeCartCount}
              </span>
            </button>
          </div>

        </div>

        {/* Mobile Search Bar (Clean and minimal under header, hides smoothly on scroll down) */}
        <div className="sm:hidden relative">
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
              showMobileSearch
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0 pointer-events-none"
            }`}
          >
            <div className="overflow-hidden">
              <div
                className={`px-4 pb-3 border-t border-gray-50 pt-2.5 transition-transform duration-300 ease-out ${
                  showMobileSearch ? "translate-y-0" : "-translate-y-2"
                }`}
              >
                <form
                  onSubmit={handleSearchSubmit}
                  className="flex items-center w-full rounded-full bg-gray-100/90 border border-gray-200/80 px-1 py-0.5 focus-within:bg-white focus-within:border-black transition-all"
                >
                  <div className="pl-3 pr-1 text-gray-400">
                    <FiSearch className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    value={query}
                    onChange={handleSearchChange}
                    onFocus={() => query.trim() && setShowSuggestions(true)}
                    placeholder="Search products, brands..."
                    className="w-full bg-transparent px-2 py-1.5 text-xs text-gray-900 placeholder-gray-400 outline-none"
                  />
                  <button
                    type="submit"
                    style={{
                      backgroundColor: themeColor || "#000000",
                      color: buttonTextColor || "#ffffff",
                    }}
                    className="my-0.5 mr-0.5 flex items-center justify-center h-7 w-7 rounded-full hover:opacity-90 transition-opacity shrink-0 text-xs"
                    aria-label="Search"
                  >
                    <FiSearch className="h-3 w-3" />
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Mobile Search Suggestions Dropdown */}
          {showMobileSearch && showSuggestions && query.trim() && (
            <div className="absolute left-4 right-4 top-[calc(100%+4px)] z-[125000] rounded-xl border border-gray-200 bg-white py-2 shadow-2xl overflow-hidden max-h-[50vh] overflow-y-auto custom-scrollbar">
              {searchLoading ? (
                <div className="flex items-center justify-center py-4 gap-2 text-xs text-gray-500">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-900 border-t-transparent" />
                  <span>Searching...</span>
                </div>
              ) : suggestions.length > 0 ? (
                <div className="divide-y divide-gray-100">
                  {suggestions.slice(0, 6).map((item) => (
                    <button
                      key={`mob-${item.resultType}-${item._id || item.orderNumber}`}
                      type="button"
                      onClick={() => handleSuggestionClick(item)}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs hover:bg-gray-50 transition cursor-pointer"
                    >
                      {item.resultType === "product" ? (
                        <>
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.title}
                              className="h-8 w-8 rounded-lg object-cover bg-gray-100 shrink-0"
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 text-gray-400">
                              <FiShoppingBag className="h-3.5 w-3.5" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-800 truncate text-xs">
                              {item.title}
                            </p>
                            {item.price !== undefined && (
                              <span className="text-xs font-bold text-gray-900">
                                ৳{item.price}
                              </span>
                            )}
                          </div>
                        </>
                      ) : (
                        <p className="font-medium text-gray-800 truncate text-xs">
                          {item.name || item.orderNumber}
                        </p>
                      )}
                    </button>
                  ))}
                  <div className="p-2 bg-gray-50 text-center">
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="text-xs font-semibold text-gray-700 hover:text-black hover:underline cursor-pointer"
                    >
                      See all results for &quot;{query}&quot; →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-4 text-center text-xs text-gray-400">
                  No products found for &quot;{query}&quot;
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4. MOBILE DRAWER MENU (WOODMART CATEGORIES / MENU TABS) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: "easeInOut" }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-[129000] bg-black/50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{
                type: "spring",
                damping: 30,
                stiffness: 280,
                mass: 0.8,
              }}
              className="fixed inset-y-0 left-0 z-[130000] w-[320px] max-w-[85vw] bg-white flex flex-col justify-between shadow-2xl font-sans"
            >
              {/* Top: Header with Close & Search */}
              <div className="flex flex-col border-b border-gray-100">
                <div className="flex items-center justify-between px-4 py-3 bg-white">
                  <span className="text-lg font-black text-black tracking-tight">{hydratedLogoText}</span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black transition"
                    aria-label="Close"
                  >
                    <FiX className="h-4 w-4" />
                  </button>
                </div>

                {/* Mobile Search Input */}
                <div className="px-4 pb-3">
                  <form
                    onSubmit={handleSearchSubmit}
                    className="flex items-center rounded-full bg-gray-100/90 border border-gray-200/80 px-3 py-1.5 focus-within:bg-white focus-within:border-[#7bb561] transition"
                  >
                    <FiSearch className="h-3.5 w-3.5 text-gray-400 mr-2 shrink-0" />
                    <input
                      type="text"
                      value={query}
                      onChange={handleSearchChange}
                      placeholder="Search for products"
                      className="bg-transparent text-xs text-gray-800 outline-none w-full placeholder-gray-400"
                    />
                  </form>
                </div>

                {/* WOODMART DUAL TABS: [ CATEGORIES ] [ MENU ] */}
                <div className="grid grid-cols-2 bg-gray-100/70 border-t border-gray-100 text-xs font-bold uppercase tracking-wider text-center">
                  <button
                    type="button"
                    onClick={() => setMobileTab("categories")}
                    className={`py-3 transition-colors relative cursor-pointer ${
                      mobileTab === "categories"
                        ? "bg-white text-gray-900 shadow-2xs font-extrabold"
                        : "text-gray-500 hover:text-gray-800 bg-gray-100/60"
                    }`}
                  >
                    Categories
                    {mobileTab === "categories" && (
                      <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#7bb561]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileTab("menu")}
                    className={`py-3 transition-colors relative cursor-pointer ${
                      mobileTab === "menu"
                        ? "bg-white text-gray-900 shadow-2xs font-extrabold"
                        : "text-gray-500 hover:text-gray-800 bg-gray-100/60"
                    }`}
                  >
                    Menu
                    {mobileTab === "menu" && (
                      <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#7bb561]" />
                    )}
                  </button>
                </div>
              </div>

              {/* Middle: Tab Content (Scrollable with smooth horizontal slide animation) */}
              <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar relative">
                {mobileTab === "categories" ? (
                  <AnimatePresence mode="wait" initial={false}>
                    {selectedMobileCategory ? (
                      /* SUB-PAGE: SLIDES IN SMOOTHLY FROM RIGHT TO LEFT */
                      <motion.div
                        key="drilldown-subview"
                        initial={{ x: "100%", opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: "100%", opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.25, 1, 0.5, 1] }}
                        className="flex flex-col min-h-full bg-white"
                      >
                        {/* Back to Categories Bar */}
                        <button
                          type="button"
                          onClick={() => setSelectedMobileCategory(null)}
                          className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 hover:bg-gray-50 text-gray-700 font-semibold text-xs tracking-wide transition cursor-pointer text-left"
                        >
                          <div className="w-6 h-6 border-r border-gray-200 flex items-center justify-center -ml-1 pr-2">
                            <FiChevronLeft className="w-4 h-4 text-gray-600" />
                          </div>
                          <span className="font-bold text-gray-800">Back To Categories</span>
                        </button>

                        <div className="p-4 space-y-4">
                          {/* Parent Category Title */}
                          <div className="border-b border-gray-100 pb-2">
                            <Link
                              to={`/shop?category=${selectedMobileCategory._id}`}
                              onClick={() => {
                                setSelectedMobileCategory(null);
                                setMobileMenuOpen(false);
                              }}
                              className="text-base font-bold text-gray-900 hover:text-[#7bb561] transition"
                            >
                              {selectedMobileCategory.name}
                            </Link>
                          </div>

                          {/* Subcategories List with Thumbnail + Name */}
                          {(() => {
                            const subItems =
                              selectedMobileCategory.children ||
                              selectedMobileCategory.subcategories ||
                              [];

                            return subItems.length > 0 ? (
                              <div className="space-y-1">
                                {subItems.map((sub) => {
                                  const subImg = sub.image ? toPublicAssetUrl(sub.image) : "";
                                  return (
                                    <Link
                                      key={sub._id}
                                      to={`/shop?category=${sub._id}`}
                                      onClick={() => {
                                        setSelectedMobileCategory(null);
                                        setMobileMenuOpen(false);
                                      }}
                                      className="flex items-center gap-3 py-2.5 px-2 rounded-xl hover:bg-gray-50 transition group"
                                    >
                                      {subImg ? (
                                        <img
                                          src={subImg}
                                          alt={sub.name}
                                          className="w-7 h-7 object-contain rounded shrink-0"
                                        />
                                      ) : (
                                        <FiFolder className="w-5 h-5 text-gray-400 group-hover:text-[#7bb561] shrink-0" />
                                      )}
                                      <span className="text-xs sm:text-[13px] font-semibold text-gray-700 group-hover:text-black">
                                        {sub.name}
                                      </span>
                                    </Link>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="py-2 text-xs text-gray-400 italic">
                                No subcategories available
                              </div>
                            );
                          })()}

                          {/* Category Promo Banner */}
                          {selectedMobileCategory.image ? (
                            <Link
                              to={`/shop?category=${selectedMobileCategory._id}`}
                              onClick={() => {
                                setSelectedMobileCategory(null);
                                setMobileMenuOpen(false);
                              }}
                              className="flex items-center justify-center w-full rounded-2xl overflow-hidden relative shadow-xs border border-gray-100 bg-[#f8faf7] group mt-2"
                            >
                              <img
                                src={getFullImageUrl(selectedMobileCategory.image)}
                                alt={selectedMobileCategory.name}
                                className="w-full h-auto max-h-52 object-contain block group-hover:scale-[1.02] transition-transform duration-300"
                              />
                            </Link>
                          ) : (
                            <Link
                              to={`/shop?category=${selectedMobileCategory._id}`}
                              onClick={() => {
                                setSelectedMobileCategory(null);
                                setMobileMenuOpen(false);
                              }}
                              className="block w-full py-4 px-3 rounded-2xl bg-[#dbe8d2] text-center text-xs font-bold text-[#5a9241] hover:bg-[#cee0c3] transition mt-2"
                            >
                              Shop all {selectedMobileCategory.name} →
                            </Link>
                          )}

                          {/* Popular Products Shelf in Mobile View */}
                          <div className="pt-2">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                                Popular in {selectedMobileCategory.name}
                              </span>
                              <Link
                                to={`/shop?category=${selectedMobileCategory._id}`}
                                onClick={() => {
                                  setSelectedMobileCategory(null);
                                  setMobileMenuOpen(false);
                                }}
                                className="text-[11px] font-bold text-[#7bb561] hover:underline"
                              >
                                View All
                              </Link>
                            </div>

                            {loadingMobileCategoryProducts ? (
                              <div className="grid grid-cols-2 gap-2">
                                {[1, 2].map((n) => (
                                  <div key={n} className="h-40 rounded-xl bg-gray-100 animate-pulse" />
                                ))}
                              </div>
                            ) : mobileCategoryProducts.length > 0 ? (
                              <div className="grid grid-cols-2 gap-2.5">
                                {mobileCategoryProducts.slice(0, 4).map((prod) => {
                                  const prodImg =
                                    prod.image ||
                                    (Array.isArray(prod.images) && prod.images[0]) ||
                                    "";

                                  return (
                                    <div
                                      key={prod._id}
                                      className="rounded-xl border border-gray-100 bg-white flex flex-col justify-between overflow-hidden shadow-2xs"
                                    >
                                      <Link
                                        to={`/product/${prod.slug || prod._id}`}
                                        onClick={() => {
                                          setSelectedMobileCategory(null);
                                          setMobileMenuOpen(false);
                                        }}
                                        className="block relative w-full h-24 bg-gray-50 overflow-hidden"
                                      >
                                        {prodImg ? (
                                          <img
                                            src={getFullImageUrl(prodImg, 200)}
                                            alt={prod.title}
                                            className="w-full h-full object-cover block"
                                          />
                                        ) : (
                                          <div className="w-full h-full flex items-center justify-center text-gray-300">
                                            <FiShoppingBag className="w-5 h-5" />
                                          </div>
                                        )}
                                      </Link>
                                      <div className="p-2">
                                        <Link
                                          to={`/product/${prod.slug || prod._id}`}
                                          onClick={() => {
                                            setSelectedMobileCategory(null);
                                            setMobileMenuOpen(false);
                                          }}
                                          className="text-[11px] font-semibold text-gray-800 line-clamp-1 block hover:text-[#7bb561]"
                                        >
                                          {prod.title}
                                        </Link>
                                        <p className="text-xs font-bold text-[#7bb561] mt-0.5">
                                          ৳{prod.price}
                                        </p>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="p-3 text-center text-xs text-gray-400 bg-gray-50 rounded-xl">
                                No products listed in this category yet
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ) : (
                      /* TAB 1: MAIN WOODMART CATEGORIES LIST (SLIDES SLIGHTLY LEFT WHEN SUBVIEW OPENS) */
                      <motion.div
                        key="categories-mainlist"
                        initial={{ x: "-20%", opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: "-20%", opacity: 0 }}
                        transition={{ duration: 0.25, ease: "easeOut" }}
                        className="divide-y divide-gray-100"
                      >
                        {buildCategoryTree(visibleCategories).map((cat) => {
                          const catImage = cat.image ? toPublicAssetUrl(cat.image) : "";
                          const subItems = cat.children || cat.subcategories || [];
                          const hasSubs = subItems.length > 0;

                          return (
                            <div
                              key={cat._id}
                              onClick={() => setSelectedMobileCategory(cat)}
                              className="flex items-center justify-between px-4 py-3 hover:bg-gray-50/70 transition cursor-pointer group"
                            >
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                {catImage ? (
                                  <img
                                    src={catImage}
                                    alt={cat.name}
                                    className="w-5 h-5 object-contain rounded shrink-0"
                                  />
                                ) : (
                                  <FiFolder className="w-4 h-4 text-gray-400 shrink-0" />
                                )}
                                <span className="text-xs sm:text-[13px] font-semibold text-gray-800 truncate group-hover:text-black">
                                  {cat.name}
                                </span>
                              </div>

                              <div className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 group-hover:text-black shrink-0">
                                <FiChevronRight className="w-4 h-4" />
                              </div>
                            </div>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                ) : (
                  /* TAB 2: MENU NAVIGATION (HOME, SHOP, CONTACT, WISHLIST, ORDERS) */
                  <div className="divide-y divide-gray-100">
                    <nav className="flex flex-col text-xs sm:text-[13px] font-semibold text-gray-800 uppercase tracking-wider">
                      <Link
                        to="/"
                        onClick={() => setMobileMenuOpen(false)}
                        className="px-4 py-3.5 hover:bg-gray-50 flex items-center justify-between transition"
                      >
                        <span>HOME</span>
                        <FiChevronRight className="w-3.5 h-3.5 text-gray-300" />
                      </Link>
                      <Link
                        to="/shop"
                        onClick={() => setMobileMenuOpen(false)}
                        className="px-4 py-3.5 hover:bg-gray-50 flex items-center justify-between transition"
                      >
                        <span>SHOP</span>
                        <FiChevronRight className="w-3.5 h-3.5 text-gray-300" />
                      </Link>
                      <Link
                        to="/contact"
                        onClick={() => setMobileMenuOpen(false)}
                        className="px-4 py-3.5 hover:bg-gray-50 flex items-center justify-between transition"
                      >
                        <span>CONTACT</span>
                        <FiChevronRight className="w-3.5 h-3.5 text-gray-300" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setWishlistDrawerOpen(true);
                        }}
                        className="px-4 py-3.5 hover:bg-gray-50 flex items-center justify-between text-left transition"
                      >
                        <div className="flex items-center gap-2">
                          <FiHeart className="w-4 h-4 text-rose-500" />
                          <span>WISHLIST</span>
                        </div>
                        {safeWishlistCount > 0 && (
                          <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white px-1">
                            {safeWishlistCount}
                          </span>
                        )}
                      </button>
                    </nav>
                  </div>
                )}
              </div>

              {/* Bottom Footer: User login or dashboard */}
              <div className="border-t border-gray-100 p-4 bg-gray-50/80">
                {loggedIn ? (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-700">
                        <FiUser className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 truncate">{userName}</p>
                        <Link
                          to="/dashboard"
                          onClick={() => setMobileMenuOpen(false)}
                          className="text-[11px] text-[#7bb561] font-semibold hover:underline"
                        >
                          My Dashboard
                        </Link>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <FiLogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={openLoginModal}
                    className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold uppercase tracking-wider transition shadow-2xs"
                  >
                    <FiUser className="w-4 h-4" />
                    <span>Sign In / Register</span>
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 5. POPUP AUTH MODAL (Sign In & Sign Up in One Modal) */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialView={authModalView}
      />

      {/* 6. WOODMART STYLE SIDE CATEGORY DRAWER */}
      <WoodmartCategoryDrawer
        isOpen={woodmartDrawerOpen}
        onClose={() => setWoodmartDrawerOpen(false)}
        categories={buildCategoryTree(visibleCategories)}
      />

      {/* 7. WOODMART STYLE SIDE CART DRAWER */}
      <SideCartDrawer
        isOpen={cartDrawerOpen}
        onClose={() => setCartDrawerOpen(false)}
      />

      {/* 8. WOODMART STYLE SIDE WISHLIST DRAWER */}
      <SideWishlistDrawer
        isOpen={wishlistDrawerOpen}
        onClose={() => setWishlistDrawerOpen(false)}
      />
    </header>
  );
};

export default Navbar;
