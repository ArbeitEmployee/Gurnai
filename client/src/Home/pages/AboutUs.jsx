"use client";

import React from "react";
import { Link } from "@/lib/routing";
import { motion } from "framer-motion";
import {
  FiArrowRight,
  FiCheck,
  FiHeadphones,
  FiMapPin,
  FiShoppingBag,
} from "react-icons/fi";
import usePublicSettings from "../../hooks/usePublicSettings";
import { toPublicAssetUrl } from "../../utils/publicSettings";
import { cleanHtml, hasHtmlContent } from "../../utils/richText";
import {
  DEFAULT_ABOUT_CARDS,
  DEFAULT_ABOUT_STORY_TITLE,
  getAboutCardIconComponent,
  normalizeAboutCards,
} from "../../utils/aboutSection";

const AboutUs = () => {
  const { settings } = usePublicSettings();

  const storeName =
    String(settings?.website?.storeName || "Gurnai").trim() || "Gurnai";
  const tagline = String(settings?.website?.tagline || "").trim();
  const brandLogo =
    String(settings?.website?.logoMode || "").trim().toLowerCase() !== "text"
      ? toPublicAssetUrl(settings?.website?.logoUrl || "")
      : "";
  const supportEmail = String(
    settings?.contact?.email || settings?.website?.supportEmail || "",
  ).trim();
  const supportPhone = String(
    settings?.contact?.phone1 ||
      settings?.contact?.phone2 ||
      settings?.website?.supportPhone ||
      "",
  ).trim();
  const storeAddress = String(settings?.contact?.address || "").trim();

  const aboutStoryTitle =
    String(settings?.about?.storyTitle || "").trim() ||
    DEFAULT_ABOUT_STORY_TITLE;
  const aboutStorySubtitle = String(
    settings?.about?.storySubtitle || "",
  ).trim();

  const rawStoryContent =
    String(settings?.about?.storyContent || "").trim() ||
    (tagline
      ? `<p>${tagline}</p><p><strong>${storeName}</strong> is built to make everyday shopping in Bangladesh straightforward and dependable—from pure organic food staples like honey, ghee, dates, and spices to curated apparel and daily tech essentials.</p><p>Every order is checked before dispatch, priced transparently in BDT, and backed by responsive support and nationwide courier delivery.</p>`
      : `<p><strong>${storeName}</strong> brings together authentic everyday essentials—pure honey, oil &amp; ghee, dates, spices, apparel, and electronics—under one trusted Bangladeshi storefront.</p><p>We focus on honest pricing, careful packaging, flexible Cash on Delivery and digital payments, and straightforward 7-day returns through your customer dashboard.</p>`);

  const aboutStoryContent = cleanHtml(rawStoryContent);

  const rawFeatures = normalizeAboutCards(
    settings?.about?.cards || DEFAULT_ABOUT_CARDS,
  );

  const features = rawFeatures.map((f) => ({
    ...f,
    description: cleanHtml(f.description),
  }));

  const stats = [
    {
      value: settings?.about?.stat1Value || "99.9%",
      label: settings?.about?.stat1Label || "Customer Satisfaction",
      subtext: "Verified buyer feedback",
    },
    {
      value: settings?.about?.stat2Value || "50K+",
      label: settings?.about?.stat2Label || "Orders Delivered",
      subtext: "Across cities & towns",
    },
    {
      value: settings?.about?.stat3Value || "24/7",
      label: settings?.about?.stat3Label || "Customer Support",
      subtext: "Fast help when you need it",
    },
    {
      value: "64",
      label: "Districts Covered",
      subtext: "Nationwide Bangladesh delivery",
    },
  ];

  const pillars = [
    {
      num: "01",
      title: "Our Mission",
      desc: "Deliver genuine everyday products across Bangladesh at fair prices with reliable doorstep fulfillment.",
    },
    {
      num: "02",
      title: "Our Vision",
      desc: "Set a higher standard for online shopping in Bangladesh through product authenticity, speed, and clear communication.",
    },
    {
      num: "03",
      title: "Our Promise",
      desc: "Careful quality checks on every parcel, secure COD & online payments, and hassle-free 7-day returns.",
    },
  ];

  return (
    <main
      className="min-h-screen bg-[#faf9f6] text-slate-900 font-sans antialiased"
      style={{ fontFamily: "var(--brand-font-family)" }}
    >
      {/* 1. Boutique Editorial Header */}
      <section className="relative bg-gradient-to-b from-[#f2f6f4] via-[#f8faf9] to-white border-b border-emerald-950/10 pt-10 pb-20 md:pt-14 md:pb-24">
        <div className="site-container">
          <nav className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-8">
            <Link href="/" className="hover:text-emerald-900 transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-emerald-950 font-semibold">About Us</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/5 border border-emerald-900/15 mb-4">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-900">
                  About {storeName}
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-950 leading-[1.12] break-words [overflow-wrap:anywhere]">
                {aboutStoryTitle}
                {aboutStorySubtitle ? (
                  <span className="block mt-2 text-xl sm:text-2xl font-serif italic font-normal text-emerald-800">
                    {aboutStorySubtitle}
                  </span>
                ) : null}
              </h1>

              <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                {tagline ||
                  "Thoughtfully sourced essentials, transparent pricing, and dependable delivery across all 64 districts of Bangladesh."}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#0b2e26] hover:bg-[#0f3d33] text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  <FiShoppingBag className="h-4 w-4 text-amber-300" />
                  <span>Shop {storeName}</span>
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-slate-300 bg-white hover:border-[#0b2e26] text-slate-800 text-sm font-semibold transition-colors"
                >
                  <span>Contact Us</span>
                  <FiArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>

            {/* Boutique Brand Snapshot Card */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="lg:col-span-5"
            >
              <div className="rounded-2xl overflow-hidden border border-emerald-950/10 bg-white shadow-[0_14px_38px_rgba(11,46,38,0.08)]">
                <div className="bg-[#0b2e26] px-6 py-5 flex items-center justify-between gap-4 border-b border-amber-400/25">
                  <div className="h-20 min-w-[5.5rem] rounded-2xl bg-white flex items-center justify-center px-3.5 py-2.5 shadow-md shrink-0">
                    {brandLogo ? (
                      <img
                        src={brandLogo}
                        alt={storeName}
                        className="h-14 w-auto max-w-[140px] object-contain"
                      />
                    ) : (
                      <span className="text-2xl font-black text-[#0b2e26]">
                        {storeName.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 text-right text-white">
                    <h2 className="text-2xl font-extrabold tracking-tight truncate">
                      {storeName}
                    </h2>
                    <p className="text-xs text-emerald-100/85 mt-1 inline-flex items-center justify-end gap-1.5">
                      <FiMapPin className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                      <span className="truncate">
                        {storeAddress || "Bangladesh Nationwide"}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="px-6 py-5 divide-y divide-slate-100 text-xs sm:text-[13px]">
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-slate-500">Delivery Coverage</span>
                    <span className="font-semibold text-slate-900">
                      All 64 Districts
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-slate-500">Payment Options</span>
                    <span className="font-semibold text-slate-900">
                      COD &amp; Online Pay
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-slate-500">Return Window</span>
                    <span className="font-semibold text-emerald-800">
                      7-Day Easy Return
                    </span>
                  </div>
                  {supportPhone ? (
                    <div className="py-2.5 flex items-center justify-between gap-3">
                      <span className="text-slate-500">Hotline</span>
                      <span className="font-semibold text-slate-900">
                        {supportPhone}
                      </span>
                    </div>
                  ) : null}
                  {supportEmail ? (
                    <div className="py-2.5 flex items-center justify-between gap-3">
                      <span className="text-slate-500">Support Email</span>
                      <span className="font-semibold text-slate-900 truncate">
                        {supportEmail}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Elevated Architectural Stats Strip */}
      <section className="relative z-20 -mt-10">
        <div className="site-container">
          <div className="rounded-2xl bg-white border border-emerald-950/10 shadow-[0_14px_35px_rgba(15,23,42,0.06)]">
            <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-100">
              {stats.map((stat, index) => (
                <div
                  key={index}
                  className="py-6 px-5 sm:px-7 text-center md:text-left"
                >
                  <div className="text-2xl sm:text-3xl font-black tracking-tight text-[#0b2e26]">
                    {stat.value}
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {stat.label}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {stat.subtext}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Brand Story & Numbered Pillars */}
      <section className="py-14 md:py-20">
        <div className="site-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Story Text */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-[0_8px_28px_rgba(15,23,42,0.03)] p-6 sm:p-9 md:p-10"
            >
              <div className="flex items-center gap-2.5 mb-5">
                <span className="h-2 w-2 rounded-full bg-amber-600" />
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-900">
                  Our Story
                </p>
              </div>

              <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed space-y-4 break-words [overflow-wrap:anywhere]">
                {hasHtmlContent(aboutStoryContent) ? (
                  <div
                    className="break-words [overflow-wrap:anywhere] [&_p]:text-[15px] [&_p]:sm:text-base [&_p]:leading-7 [&_p]:text-slate-600 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-slate-900"
                    dangerouslySetInnerHTML={{ __html: aboutStoryContent }}
                  />
                ) : (
                  <p className="text-[15px] sm:text-base text-slate-600 leading-7 whitespace-pre-line">
                    {aboutStoryContent}
                  </p>
                )}
              </div>

              <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-[#0b2e26] text-amber-300 flex items-center justify-center font-bold text-xs">
                    {storeName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {storeName} Team
                    </p>
                    <p className="text-xs text-slate-500">
                      Quality checked before every dispatch
                    </p>
                  </div>
                </div>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b2e26] hover:text-emerald-700 transition-colors"
                >
                  <span>Browse Products</span>
                  <FiArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>

            {/* Numbered Editorial Pillars */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-[0_8px_28px_rgba(15,23,42,0.03)] divide-y divide-slate-100 overflow-hidden">
              {pillars.map((pillar) => (
                <div
                  key={pillar.num}
                  className="p-6 sm:p-7 transition-colors hover:bg-emerald-50/35"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0b2e26] text-[11px] font-bold text-amber-300 shrink-0">
                      {pillar.num}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">
                      {pillar.title}
                    </h3>
                  </div>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed pl-10">
                    {pillar.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Why Shop With Us */}
      <section className="py-14 md:py-20 bg-white border-t border-slate-200/80">
        <div className="site-container">
          <div className="max-w-2xl mb-10 md:mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-700">
              The {storeName} Standard
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-black tracking-tight text-slate-950">
              Built Around Reliability &amp; Trust
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
              Every detail of our store—from careful packaging to post-order
              support—is designed for a smooth shopping experience.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((feature, index) => {
              const Icon = getAboutCardIconComponent(feature.icon);
              return (
                <div
                  key={`${feature.title}-${index}`}
                  className="group rounded-2xl border border-slate-200/90 bg-[#faf9f6] p-6 flex flex-col justify-between transition-all duration-200 hover:bg-white hover:border-emerald-900/25 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(11,46,38,0.07)]"
                >
                  <div>
                    <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 text-[#0b2e26] group-hover:bg-[#0b2e26] group-hover:text-amber-300 group-hover:border-[#0b2e26] flex items-center justify-center mb-5 transition-colors duration-200">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mb-2">
                      {feature.title}
                    </h3>
                    {hasHtmlContent(feature.description) ? (
                      <div
                        className="text-xs sm:text-sm text-slate-600 leading-relaxed [&_p]:text-xs [&_p]:sm:text-sm [&_p]:text-slate-600"
                        dangerouslySetInnerHTML={{
                          __html: feature.description,
                        }}
                      />
                    ) : (
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {feature.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-slate-200/70 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <FiCheck className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                    <span>Verified Standard</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Boutique CTA Banner with 3D Isometric E-Commerce Parcel Visual */}
      <section className="py-14 md:py-20 bg-[#faf9f6] border-t border-slate-200/80">
        <div className="site-container">
          <div className="rounded-2xl bg-[#0b2e26] px-6 py-10 sm:px-12 sm:py-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 text-white border border-amber-400/20 shadow-[0_18px_45px_rgba(11,46,38,0.18)]">
            <div className="max-w-xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300 mb-2">
                Shop With Confidence
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Ready to explore {storeName}?
              </h2>
              <p className="mt-2 text-sm sm:text-base text-emerald-100/80 leading-relaxed">
                Browse our latest products with Cash on Delivery and fast
                nationwide shipping.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold transition-colors"
                >
                  <FiShoppingBag className="h-4 w-4" />
                  <span>Start Shopping</span>
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 text-white hover:bg-white/10 text-sm font-semibold transition-colors"
                >
                  <FiHeadphones className="h-4 w-4" />
                  <span>Contact Support</span>
                </Link>
              </div>
            </div>

            {/* 3D Isometric E-Commerce Parcel & Shopping Bag Illustration */}
            <div className="hidden lg:flex items-center justify-center shrink-0 pr-4">
              <div
                className="relative w-56 h-48 flex items-center justify-center"
                style={{ perspective: "900px" }}
              >
                <svg
                  viewBox="0 0 240 200"
                  className="w-full h-full drop-shadow-[0_22px_28px_rgba(0,0,0,0.45)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Ground shadow */}
                  <ellipse cx="120" cy="176" rx="74" ry="12" fill="#051814" fillOpacity="0.65" />

                  {/* 3D Isometric Parcel Box */}
                  {/* Left face */}
                  <path d="M46 84 L112 118 L112 172 L46 138 Z" fill="#d97706" />
                  {/* Right face */}
                  <path d="M112 118 L178 84 L178 138 L112 172 Z" fill="#b45309" />
                  {/* Top face */}
                  <path d="M46 84 L112 50 L178 84 L112 118 Z" fill="#fbbf24" />
                  {/* Packing tape stripe across top & right */}
                  <path d="M74 70 L140 104 L152 98 L86 64 Z" fill="#fef3c7" fillOpacity="0.85" />
                  <path d="M140 104 L152 98 L152 122 L140 128 Z" fill="#fde68a" fillOpacity="0.8" />

                  {/* 3D Shopping Bag resting on top-right */}
                  <path d="M118 34 L166 56 L166 104 L118 82 Z" fill="#10b981" />
                  <path d="M166 56 L194 42 L194 90 L166 104 Z" fill="#047857" />
                  <path d="M118 34 L146 20 L194 42 L166 56 Z" fill="#34d399" />
                  {/* Bag Handle */}
                  <path
                    d="M142 32 C142 14, 170 14, 170 36"
                    stroke="#fef3c7"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />

                  {/* Verified Tag Badge */}
                  <circle cx="80" cy="128" r="14" fill="#0b2e26" stroke="#fbbf24" strokeWidth="2.5" />
                  <path
                    d="M74 128 L78.5 132.5 L87 123.5"
                    stroke="#fbbf24"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default AboutUs;
