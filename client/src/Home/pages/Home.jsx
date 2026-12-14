"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HiSparkles, HiBolt } from "react-icons/hi2";
import { FaShoppingBag } from "react-icons/fa";
import { FaLayerGroup, FaRocket } from "react-icons/fa6";
import Banner from "./Banner";
import usePublicSettings from "../../hooks/usePublicSettings";
import { formatDocumentTitle } from "../../utils/publicSettings";
import { applySeoMetadata } from "../../utils/seoManager";
import { fetchHomeCatalog } from "../../utils/homeCatalog";
import ProductShowcaseSection from "../components/ProductShowcaseSection";
import RecentlyViewedShelf from "../../components/RecentlyViewedShelf";
import JustForYouSection from "../components/JustForYouSection";
import PopularCategoriesSection from "../components/PopularCategoriesSection";
import OfferBannerSection from "../components/OfferBannerSection";
import CouponPopup from "../components/CouponPopup";
import BrandMarqueeSection from "../components/BrandMarqueeSection";
import StorePopupNotice from "../../components/StorePopupNotice";
import {
  applyMarketingTemplate,
  getActiveMarketingEntry,
} from "../../utils/marketingProfiles";

const resolveSectionProducts = (section) => {
  if (!section || !Array.isArray(section.categories)) {
    return [];
  }

  return section.categories.flatMap((category) =>
    Array.isArray(category?.products) ? category.products : [],
  );
};

const DeferredSection = ({
  children,
  minHeightClassName = "min-h-[640px]",
  rootMargin = "600px 0px",
}) => {
  const containerRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isVisible || typeof window === "undefined") return undefined;

    const node = containerRef.current;
    if (!node) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [isVisible, rootMargin]);

  return (
    <div ref={containerRef}>
      {isVisible ? (
        children
      ) : (
        <div
          aria-hidden="true"
          className={`${minHeightClassName} bg-transparent`}
        />
      )}
    </div>
  );
};

const Home = () => {
  const { settings, loaded: settingsLoaded } = usePublicSettings();
  const [catalog, setCatalog] = useState(null);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [bannerLoaded, setBannerLoaded] = useState(false);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [loaderTimedOut, setLoaderTimedOut] = useState(false);
  const [storePopupDone, setStorePopupDone] = useState(false);

  const handleBannerReady = useCallback(() => setBannerLoaded(true), []);
  const handleCategoriesReady = useCallback(() => setCategoriesLoaded(true), []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLoaderTimedOut(true);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, []);

  const isHomeReady =
    loaderTimedOut ||
    (settingsLoaded && catalogLoaded && bannerLoaded && categoriesLoaded);

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    if (!isHomeReady) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
    return undefined;
  }, [isHomeReady]);

  useEffect(() => {
    if (!settings) return;

    const website = settings?.website || {};
    const seo = settings?.seo || {};
    const pageSeo = settings?.seoAnalytics?.pages?.home || {};
    const hasExplicitEntries = Boolean(settings?.seoAnalytics?.hasExplicitEntries);
    const seoEntry = getActiveMarketingEntry(settings, {
      type: "seo",
      pathname: "/",
    });
    const storeName =
      String(website.storeName || "E-Commerce").trim() || "E-Commerce";

    applySeoMetadata({
      title: formatDocumentTitle(
        settings,
        applyMarketingTemplate(seoEntry?.metaTitle, {
          storeName,
          pageName: "Home",
        }) ||
          (!hasExplicitEntries ? pageSeo.metaTitle : "") ||
          (!hasExplicitEntries ? seo.metaTitle : "") ||
          "Home",
      ),
      description: String(
        applyMarketingTemplate(seoEntry?.metaDescription, {
          storeName,
          pageName: "Home",
        }) ||
          (!hasExplicitEntries ? pageSeo.metaDescription : "") ||
          (!hasExplicitEntries ? seo.metaDescription : "") ||
          website.tagline ||
          "",
      ).trim(),
      keywords: String(
        applyMarketingTemplate(seoEntry?.metaKeywords, {
          storeName,
          pageName: "Home",
        }) ||
          (!hasExplicitEntries ? pageSeo.metaKeywords : "") ||
          (!hasExplicitEntries ? seo.metaKeywords : "") ||
          "",
      ).trim(),
      image: String(
        applyMarketingTemplate(seoEntry?.openGraphImage, {
          storeName,
          pageName: "Home",
        }) ||
          (!hasExplicitEntries ? pageSeo.openGraphImage : "") ||
          (!hasExplicitEntries ? seo.openGraphImage : "") ||
          website.headerIconUrl ||
          website.logoUrl ||
          "",
      ).trim(),
      url: typeof window !== "undefined" ? window.location.href : "",
      siteName: storeName,
    });
  }, [settings]);

  useEffect(() => {
    let active = true;

    fetchHomeCatalog()
      .then((nextCatalog) => {
        if (active) {
          setCatalog(nextCatalog);
        }
      })
      .catch(() => null)
      .finally(() => {
        if (active) {
          setCatalogLoaded(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const sectionProducts = useMemo(
    () => ({
      Popular: resolveSectionProducts(catalog?.sections?.Popular),
      "Hot deals": resolveSectionProducts(catalog?.sections?.["Hot deals"]),
      General: resolveSectionProducts(catalog?.sections?.General),
      "Best Selling": resolveSectionProducts(catalog?.sections?.["Best Selling"]),
      Latest: resolveSectionProducts(catalog?.sections?.Latest),
    }),
    [catalog],
  );

  return (
    <div className="zz-page bg-[#f8faf7]">
      {!isHomeReady ? (
        <div
          role="status"
          aria-live="polite"
          aria-label="Loading"
          className="fixed inset-0 z-[200000] flex items-center justify-center bg-[#f8faf7]"
        >
          <div className="relative flex h-16 w-16 items-center justify-center">
            <span className="absolute inset-0 rounded-full border-[3px] border-[#dce9d4]" />
            <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-[#3a6328] border-r-[#6a994e]" />
            <span className="absolute inset-2.5 animate-spin rounded-full border-[2.5px] border-transparent border-b-[#3a6328]/70 [animation-direction:reverse] [animation-duration:900ms]" />
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#3a6328]" />
          </div>
        </div>
      ) : null}

      <div
        aria-hidden={!isHomeReady}
        className={
          isHomeReady
            ? "opacity-100 transition-opacity duration-300"
            : "pointer-events-none opacity-0"
        }
      >
        <StorePopupNotice onResolved={() => setStorePopupDone(true)} />
        <CouponPopup enabled={isHomeReady && storePopupDone} />
        <Banner onReady={handleBannerReady} />
        {/* Popular Categories Section */}
        <PopularCategoriesSection onReady={handleCategoriesReady} />
      {/* Just for You - Personalized Section */}
      <DeferredSection minHeightClassName="min-h-[520px]">
        <JustForYouSection />
      </DeferredSection>
      {/* Brand Marquee / Sliding Section */}
      <BrandMarqueeSection />
      {/* Offer Banner Section (Right below Brand section) */}
      <OfferBannerSection />
      {/* Feature Products (under Just for You) */}
      <DeferredSection minHeightClassName="min-h-[500px]">
        <ProductShowcaseSection
          sectionId="top-categories"
          productType="Popular"
          products={sectionProducts.Popular}
          variant="popular"
          eyebrow="Trending Now"
          title="Feature Products"
          description="Top trending selection — curated for style, quality and comfort."
          badgeText="Limited"
          viewAllNoun="Popular Products"
        />
      </DeferredSection>
      {/* Trending Products */}
      <DeferredSection minHeightClassName="min-h-[500px]">
        <ProductShowcaseSection
          productType="Hot deals"
          products={sectionProducts["Hot deals"]}
          maxProducts={4}
          variant="hot-deals"
          eyebrow="What shoppers love this week"
          title="Trending Products"
          description="Limited-time offers your shoppers grab quickly."
          badgeText="Hot Deal"
          viewAllNoun="Hot Deals"
        />
      </DeferredSection>
      </div>
    </div>
  );
};

export default Home;
