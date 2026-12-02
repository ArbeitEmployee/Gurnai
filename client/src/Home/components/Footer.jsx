"use client";
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/routing";
import usePublicSettings from "../../hooks/usePublicSettings";
import { toPublicAssetUrl } from "../../utils/publicSettings";
import { fetchPublicCategories } from "../../utils/publicCategories";
import { FiPhone, FiMail, FiMapPin, FiArrowRight, FiChevronUp } from "react-icons/fi";
import { FaFacebookF, FaWhatsapp, FaInstagram, FaYoutube, FaTwitter } from "react-icons/fa";

const normalizeLogoMode = (value) =>
  String(value || "")
    .trim()
    .toLowerCase() === "text"
    ? "text"
    : "image";

const paymentMethods = [
  {
    id: "bkash",
    name: "bKash",
    type: "image",
    src: "/payments/bkash.png",
  },
  {
    id: "nagad",
    name: "Nagad",
    type: "image",
    src: "/payments/nagad.png",
  },
  {
    id: "upay",
    name: "Upay",
    type: "image",
    src: "/payments/upay.png",
  },
  {
    id: "ssl",
    name: "SSLCommerz",
    type: "image",
    src: "/payments/sslcommerz.png",
  },
  {
    id: "cod",
    name: "Cash On Delivery",
    type: "cod",
  },
];

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const { settings } = usePublicSettings();
  const [categories, setCategories] = useState([]);
  const [settingsReady, setSettingsReady] = useState(false);

  useEffect(() => {
    setSettingsReady(true);
  }, []);

  useEffect(() => {
    let mounted = true;
    fetchPublicCategories()
      .then((items) => {
        if (mounted && Array.isArray(items)) {
          setCategories(items);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const website = useMemo(() => settings?.website || {}, [settings]);
  const contact = useMemo(() => settings?.contact || {}, [settings]);
  const social = useMemo(() => settings?.social || {}, [settings]);
  const storefront = useMemo(() => settings?.storefront || {}, [settings]);

  const brandName =
    String(website?.storeName || "Clotya").trim() || "Clotya";
  const brandLogoMode = normalizeLogoMode(website?.logoMode);
  const brandLogo =
    brandLogoMode === "image" ? toPublicAssetUrl(website?.logoUrl || "") : "";
  const brandLogoText =
    String(website?.logoText || "").trim() || brandName;

  const hydratedBrandName = settingsReady ? brandName : "E-Commerce";
  const hydratedBrandLogo = settingsReady ? brandLogo : "";
  const hydratedLogoText = settingsReady ? brandLogoText : "E-Commerce";
  const footerCaption = settingsReady
    ? String(storefront?.footerCaption || "").trim()
    : "";

  const contactPhone = String(contact?.phone1 || "+880 1234 5678 90").trim();
  const contactPhone2 = String(contact?.phone2 || "").trim();
  const contactEmail = String(contact?.email || "info@example.com").trim();
  const contactAddress = String(contact?.address || "").trim();
  const rawAddressLink = String(contact?.addressLink || "").trim();
  const contactAddressLink = rawAddressLink
    ? /^https?:\/\//i.test(rawAddressLink)
      ? rawAddressLink
      : `https://${rawAddressLink}`
    : "";

  const formatSocialUrl = (url, type) => {
    const raw = String(url || "").trim();
    if (!raw) return "";
    if (type === "whatsapp") {
      if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
      if (/^(wa\.me|chat\.whatsapp\.com|api\.whatsapp\.com)\//i.test(raw)) {
        return `https://${raw}`;
      }
      const digits = raw.replace(/[^0-9]/g, "");
      const fullNumber = digits.startsWith("88") ? digits : digits.startsWith("0") ? `88${digits}` : digits;
      return `https://wa.me/${fullNumber}`;
    }
    if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
    return `https://${raw}`;
  };

  const socialLinks = useMemo(() => {
    const list = [];
    if (social?.facebook) {
      list.push({
        id: "facebook",
        label: "Facebook",
        url: formatSocialUrl(social.facebook, "facebook"),
        icon: FaFacebookF,
        hoverClass: "hover:bg-[#1877F2] hover:text-white",
      });
    }
    if (social?.whatsapp) {
      list.push({
        id: "whatsapp",
        label: "WhatsApp",
        url: formatSocialUrl(social.whatsapp, "whatsapp"),
        icon: FaWhatsapp,
        hoverClass: "hover:bg-[#25D366] hover:text-white",
      });
    }
    if (social?.instagram) {
      list.push({
        id: "instagram",
        label: "Instagram",
        url: formatSocialUrl(social.instagram, "instagram"),
        icon: FaInstagram,
        hoverClass: "hover:bg-gradient-to-tr hover:from-[#f9ce34] hover:via-[#ee2a7b] hover:to-[#6228d7] hover:text-white",
      });
    }
    if (social?.youtube) {
      list.push({
        id: "youtube",
        label: "YouTube",
        url: formatSocialUrl(social.youtube, "youtube"),
        icon: FaYoutube,
        hoverClass: "hover:bg-[#FF0000] hover:text-white",
      });
    }
    return list;
  }, [social]);

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <footer className="relative w-full bg-[#004733] text-white font-sans antialiased overflow-hidden select-none">
      {/* 1. TOP BAR: Follow Us Icons (Left) & Need Help Phone (Right) */}
      <div className="border-b border-[#0f5441]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Follow Us & Social Icons */}
          <div className="flex items-center gap-3">
            <span className="text-xs sm:text-sm font-semibold text-white/90">
              Follow us
            </span>
            <div className="flex items-center gap-2">
              {socialLinks.length > 0 ? (
                socialLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white text-[#004733] flex items-center justify-center transition-all duration-200 shadow-xs hover:scale-110 ${item.hoverClass}`}
                      aria-label={item.label}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </a>
                  );
                })
              ) : (
                <>
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white text-[#004733] hover:bg-[#1877F2] hover:text-white flex items-center justify-center text-xs font-bold transition-all duration-200 cursor-pointer">
                    <FaFacebookF className="w-3.5 h-3.5" />
                  </div>
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white text-[#004733] hover:bg-[#25D366] hover:text-white flex items-center justify-center text-xs font-bold transition-all duration-200 cursor-pointer">
                    <FaWhatsapp className="w-3.5 h-3.5" />
                  </div>
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white text-[#004733] hover:bg-gradient-to-tr hover:from-[#f9ce34] hover:via-[#ee2a7b] hover:to-[#6228d7] hover:text-white flex items-center justify-center text-xs font-bold transition-all duration-200 cursor-pointer">
                    <FaInstagram className="w-3.5 h-3.5" />
                  </div>
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white text-[#004733] hover:bg-[#FF0000] hover:text-white flex items-center justify-center text-xs font-bold transition-all duration-200 cursor-pointer">
                    <FaYoutube className="w-3.5 h-3.5" />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Need Help? Hotline */}
          <div className="flex items-center gap-2 text-xs sm:text-sm text-white/90">
            <span>Need Help?</span>
            <a
              href={`tel:${contactPhone.replace(/\s+/g, "")}`}
              className="font-bold text-white hover:text-[#a0db86] transition-colors"
            >
              {contactPhone}
            </a>
          </div>

        </div>
      </div>

      {/* 2. MAIN FOOTER CONTENT: COMPANY | SHOP | SUPPORT | BRAND LOGO & CONTACT */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-8 sm:gap-8 lg:gap-12">
          
          {/* Column 1: COMPANY */}
          <div>
            <h4 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white mb-4 sm:mb-5">
              COMPANY
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-white/75">
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/policy/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/policy/terms" className="hover:text-white transition-colors">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link href="/policy/shipping" className="hover:text-white transition-colors">
                  Delivery & Shipping
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: SHOP */}
          <div>
            <h4 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white mb-4 sm:mb-5">
              SHOP
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-white/75">
              <li>
                <Link href="/shop" className="hover:text-white transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/shop?sort=newest" className="hover:text-white transition-colors">
                  New In
                </Link>
              </li>
              <li>
                <Link href="/shop?collection=deals" className="hover:text-white transition-colors">
                  Discount Deals
                </Link>
              </li>
              <li>
                <Link href="/shop?sort=bestseller" className="hover:text-white transition-colors">
                  Bestsellers
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-white transition-colors">
                  My Wishlist
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: SUPPORT */}
          <div className="col-span-2 sm:col-span-1">
            <h4 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white mb-4 sm:mb-5">
              SUPPORT
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-white/75">
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/policy/return" className="hover:text-white transition-colors">
                  Returns & Refunds
                </Link>
              </li>
              <li>
                <Link href="/policy/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="hover:text-white transition-colors">
                  Track Your Order
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: BRAND LOGO (in place of email box) & STORE INFO */}
          <div className="col-span-2 sm:col-span-1 flex flex-col justify-start">
            {/* Website Brand Logo */}
            <Link href="/" className="inline-block self-start mb-4">
              {hydratedBrandLogo ? (
                <div className="inline-flex items-center rounded-xl bg-white px-4 sm:px-5 py-2.5 sm:py-3 shadow-sm">
                  <img
                    src={hydratedBrandLogo}
                    alt={hydratedBrandName}
                    className="h-12 sm:h-14 md:h-16 w-auto max-w-[240px] sm:max-w-[260px] object-contain"
                  />
                </div>
              ) : (
                <span className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  {hydratedLogoText}
                </span>
              )}
            </Link>

            {/* Store Information */}
            <p className="text-xs sm:text-[13px] text-white/80 leading-relaxed mb-4">
              {`${hydratedBrandName} - Your trusted online shopping destination with authentic products and fast delivery.`}
            </p>

            {/* Direct Contact Details */}
            <div className="space-y-2 text-xs sm:text-[13px] text-white/85">
              {contactAddress && (
                <div className="flex items-start gap-2">
                  <FiMapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#a0db86]" />
                  {contactAddressLink ? (
                    <a
                      href={contactAddressLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline hover:text-white"
                    >
                      {contactAddress}
                    </a>
                  ) : (
                    <span>{contactAddress}</span>
                  )}
                </div>
              )}
              {contactEmail && (
                <div className="flex items-center gap-2">
                  <FiMail className="w-3.5 h-3.5 shrink-0 text-[#a0db86]" />
                  <a
                    href={`mailto:${contactEmail}`}
                    className="hover:underline hover:text-white"
                  >
                    {contactEmail}
                  </a>
                </div>
              )}
              {contactPhone2 && (
                <div className="flex items-center gap-2">
                  <FiPhone className="w-3.5 h-3.5 shrink-0 text-[#a0db86]" />
                  <a
                    href={`tel:${contactPhone2.replace(/\s+/g, "")}`}
                    className="hover:underline hover:text-white"
                  >
                    {contactPhone2}
                  </a>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* 3. BOTTOM COPYRIGHT & PAYMENT METHODS BAR */}
      <div className="border-t border-[#0f5441] bg-[#003d2b] py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Copyright */}
          <div className="text-xs text-white/70 text-center sm:text-left">
            <span>
              {footerCaption ||
                `Copyright \u00A9 ${currentYear} ${hydratedBrandName}. All rights reserved.`}
            </span>
          </div>

          {/* Payment Method Icons */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {paymentMethods.map((pay) => {
              if (pay.type === "cod") {
                return (
                  <div
                    key={pay.id}
                    className="flex h-7 px-2.5 items-center justify-center rounded bg-white text-[#004733] font-black text-[10px] tracking-wider shadow-2xs"
                    title="Cash On Delivery"
                  >
                    COD
                  </div>
                );
              }
              return (
                <div
                  key={pay.id}
                  className="flex h-7 px-2 items-center justify-center rounded bg-white p-1 shadow-2xs"
                  title={pay.name}
                >
                  <img
                    src={pay.src}
                    alt={pay.name}
                    className="h-full w-auto max-h-5 object-contain"
                  />
                </div>
              );
            })}
          </div>

          {/* Scroll to Top Circle Button */}
          <button
            type="button"
            onClick={scrollToTop}
            className="w-8 h-8 rounded-full border border-white/20 bg-white/10 hover:bg-white text-white hover:text-[#004733] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Scroll to top"
            title="Scroll to top"
          >
            <FiChevronUp className="w-4 h-4" />
          </button>

        </div>
      </div>
    </footer>
  );
};

export default Footer;
