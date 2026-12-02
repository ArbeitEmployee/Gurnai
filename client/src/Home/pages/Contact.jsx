import React, { useMemo, useState } from "react";
import axios from "axios";
import {
  FiCheckCircle,
  FiMail,
  FiMapPin,
  FiPhone,
  FiSend,
  FiUser,
  FiClock,
  FiHelpCircle,
  FiMessageCircle,
  FiShield,
  FiTruck,
  FiRefreshCw,
  FiArrowRight,
} from "react-icons/fi";
import { FaFacebookF, FaWhatsapp, FaInstagram, FaYoutube } from "react-icons/fa";
import { toast } from "react-hot-toast";
import usePublicSettings from "../../hooks/usePublicSettings";
import { useThemeColors } from "../../hooks/useThemeColors";
import SearchableSelect from "../../components/SearchableSelect";
import { stripHtml } from "../../utils/richText";
import FaqThinkingWalker from "../components/FaqThinkingWalker";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

const subjectOptions = [
  { value: "order_status", label: "Order Status & Delivery Update" },
  { value: "return_refund", label: "Return & Refund Inquiry" },
  { value: "product_inquiry", label: "Product Information & Availability" },
  { value: "technical_issue", label: "Website & Technical Issue" },
  { value: "partnership", label: "Wholesale & Business Inquiry" },
  { value: "other", label: "Other / General Inquiry" },
];

const faqs = [
  {
    question: "How long does delivery take after placing an order?",
    answer:
      "Inside Dhaka, orders are typically delivered within 24 to 48 hours. Outside Dhaka, nationwide delivery takes 2 to 4 business days.",
  },
  {
    question: "Can I inspect the product upon delivery?",
    answer:
      "Yes, you can inspect the package and check your items in front of the delivery partner before completing payment via Cash on Delivery.",
  },
  {
    question: "What is your exchange and return policy?",
    answer:
      "If you receive a defective item or need a different size, notify our support team within 7 days of delivery for a hassle-free exchange or replacement.",
  },
  {
    question: "What are your customer support working hours?",
    answer:
      "Our customer support team is active daily from 9:00 AM to 10:00 PM via live chat, WhatsApp, and hotline calls.",
  },
];

const withProtocol = (value) => {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:")
  ) {
    return trimmed;
  }
  return `https://${trimmed}`;
};

const fallbackMapUrl =
  "https://www.google.com/maps?q=Dhaka+Bangladesh&output=embed";

const getMapLinkUrl = (addressLink, address = "") => {
  const directLink = withProtocol(addressLink);
  if (directLink) return directLink;
  if (address) {
    return `https://maps.google.com/?q=${encodeURIComponent(address)}`;
  }
  return "https://maps.google.com";
};

const extractIframeSrc = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const match = raw.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  return match ? match[1].trim() : raw;
};

const getMapEmbedUrl = (addressLink, address = "") => {
  const directLink = withProtocol(extractIframeSrc(addressLink));
  const fallbackQuery = String(address || "").trim();

  const getCoordinateMatch = (value) => {
    const source = String(value || "");
    const atMatch = source.match(
      /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:,(\d+(?:\.\d+)?)z?)?/i,
    );
    if (atMatch) {
      return {
        lat: atMatch[1],
        lng: atMatch[2],
        zoom: atMatch[3] || "",
      };
    }

    const dataMatch = source.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/i);
    if (dataMatch) {
      return {
        lat: dataMatch[1],
        lng: dataMatch[2],
        zoom: "",
      };
    }

    return null;
  };

  if (!directLink) {
    return fallbackQuery
      ? `https://www.google.com/maps?q=${encodeURIComponent(fallbackQuery)}&output=embed`
      : fallbackMapUrl;
  }

  try {
    const url = new URL(directLink);
    const hostname = url.hostname.replace(/^www\./i, "").toLowerCase();

    if (hostname === "maps.app.goo.gl" || hostname === "goo.gl") {
      return fallbackQuery
        ? `https://www.google.com/maps?q=${encodeURIComponent(fallbackQuery)}&output=embed`
        : fallbackMapUrl;
    }

    if (!hostname.includes("google.")) {
      return directLink;
    }

    if (
      url.pathname.includes("/maps/embed") ||
      url.searchParams.get("output") === "embed"
    ) {
      return directLink;
    }

    const coordinates = getCoordinateMatch(directLink);
    if (coordinates?.lat && coordinates?.lng) {
      const query = `${coordinates.lat},${coordinates.lng}`;
      const zoomPart = coordinates.zoom
        ? `&z=${encodeURIComponent(coordinates.zoom)}`
        : "";
      return `https://www.google.com/maps?q=${encodeURIComponent(query)}${zoomPart}&output=embed`;
    }

    let query =
      url.searchParams.get("q") ||
      url.searchParams.get("query") ||
      url.searchParams.get("destination") ||
      "";

    if (!query && url.pathname.includes("/place/")) {
      query = decodeURIComponent(
        url.pathname.split("/place/")[1]?.split("/")[0] || "",
      ).replace(/\+/g, " ");
    }

    if (!query) {
      query = fallbackQuery;
    }

    if (query) {
      return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
    }

    return fallbackMapUrl;
  } catch {
    return fallbackQuery
      ? `https://www.google.com/maps?q=${encodeURIComponent(fallbackQuery)}&output=embed`
      : fallbackMapUrl;
  }
};

const Contact = () => {
  const { settings } = usePublicSettings();
  const { themeColor, buttonTextColor } = useThemeColors();
  const website = settings?.website;
  const contact = useMemo(() => settings?.contact || {}, [settings?.contact]);
  const social = useMemo(() => settings?.social || {}, [settings?.social]);
  const storeName =
    String(website?.storeName || "E-Commerce").trim() || "E-Commerce";

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const contactInfo = useMemo(() => {
    const rawPhone1 = String(contact?.phone1 || "").trim() || "+880 1700-000000";
    const rawPhone2 = String(contact?.phone2 || "").trim();
    
    // Check if admin provided WhatsApp in social settings first, else fallback to phone
    const rawWhatsApp = String(social?.whatsapp || contact?.phone2 || contact?.phone1 || "").trim() || rawPhone1;
    const isWhatsAppUrl =
      /^https?:\/\//i.test(rawWhatsApp) ||
      /^(wa\.me|chat\.whatsapp\.com|api\.whatsapp\.com)\//i.test(rawWhatsApp);
    const cleanWhatsApp = rawWhatsApp.replace(/[^0-9]/g, "");
    const waNumber = cleanWhatsApp.startsWith("88")
      ? cleanWhatsApp
      : cleanWhatsApp.startsWith("0")
        ? `88${cleanWhatsApp}`
        : cleanWhatsApp;
    const whatsappHref = isWhatsAppUrl
      ? withProtocol(rawWhatsApp)
      : `https://wa.me/${waNumber}?text=${encodeURIComponent(
          `Hello ${storeName}, I have an inquiry.`,
        )}`;
    const displayWhatsApp = isWhatsAppUrl
      ? cleanWhatsApp || "Chat on WhatsApp"
      : rawWhatsApp;

    const customMapEmbed = extractIframeSrc(contact?.mapEmbedUrl);
    const currentAddress = stripHtml(contact?.address) || "House #12, Road #05, Dhanmondi, Dhaka 1205, Bangladesh";

    return {
      email: String(contact?.email || "").trim() || "support@marketplace.com.bd",
      phone1: rawPhone1,
      phone2: rawPhone2,
      whatsappNumber: waNumber,
      whatsappHref,
      displayWhatsApp,
      address: currentAddress,
      addressLink: getMapLinkUrl(
        contact?.addressLink,
        currentAddress,
      ),
      mapUrl: customMapEmbed
        ? getMapEmbedUrl(customMapEmbed, currentAddress)
        : getMapEmbedUrl(contact?.addressLink, currentAddress),
      hotlineTitle: String(contact?.hotlineTitle || "").trim() || "Hotline Support",
      hotlineSubtitle: String(contact?.hotlineSubtitle || "").trim() || "Speak directly with us",
      whatsappTitle: String(contact?.whatsappTitle || "").trim() || "WhatsApp Chat",
      whatsappSubtitle: String(contact?.whatsappSubtitle || "").trim() || "24/7 direct messaging",
      emailTitle: String(contact?.emailTitle || "").trim() || "Email Support",
      emailSubtitle: String(contact?.emailSubtitle || "").trim() || "Official inquiries",
      officeTitle: String(contact?.officeTitle || "").trim() || "Office & Showroom",
      officeSubtitle: String(contact?.officeSubtitle || "").trim() || "Visit our location",
      officeHours: String(contact?.officeHours || "").trim(),
      formTitle: String(contact?.formTitle || "").trim() || "Send Us a Message",
      formSubtitle: String(contact?.formSubtitle || "").trim() || "Fill out the form below and our customer support team will get back to you shortly.",
    };
  }, [contact, social]);

  const socialLinks = useMemo(() => {
    const formatUrl = (url, type) => {
      const raw = String(url || "").trim();
      if (!raw) return "";
      if (type === "whatsapp") {
        if (
          /^https?:\/\//i.test(raw) ||
          /^(wa\.me|chat\.whatsapp\.com|api\.whatsapp\.com)\//i.test(raw)
        ) {
          return withProtocol(raw);
        }
        const digits = raw.replace(/[^0-9]/g, "");
        const fullNumber = digits.startsWith("88") ? digits : digits.startsWith("0") ? `88${digits}` : digits;
        return `https://wa.me/${fullNumber}`;
      }
      if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
      return `https://${raw}`;
    };

    const list = [];
    if (social?.facebook) {
      list.push({
        id: "facebook",
        label: "Facebook",
        url: formatUrl(social.facebook, "facebook"),
        icon: FaFacebookF,
        bgClass: "hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2]",
      });
    }
    if (social?.whatsapp) {
      list.push({
        id: "whatsapp",
        label: "WhatsApp",
        url: formatUrl(social.whatsapp, "whatsapp"),
        icon: FaWhatsapp,
        bgClass: "hover:bg-[#25D366] hover:text-white hover:border-[#25D366]",
      });
    }
    if (social?.instagram) {
      list.push({
        id: "instagram",
        label: "Instagram",
        url: formatUrl(social.instagram, "instagram"),
        icon: FaInstagram,
        bgClass: "hover:bg-[#E4405F] hover:text-white hover:border-[#E4405F]",
      });
    }
    if (social?.youtube) {
      list.push({
        id: "youtube",
        label: "YouTube",
        url: formatUrl(social.youtube, "youtube"),
        icon: FaYoutube,
        bgClass: "hover:bg-[#FF0000] hover:text-white hover:border-[#FF0000]",
      });
    }
    return list;
  }, [social]);

  const channels = [
    {
      id: "phone",
      badge: "Fastest",
      title: contactInfo.hotlineTitle,
      subtitle: contactInfo.hotlineSubtitle,
      value: contactInfo.phone1,
      actionText: "Call Now",
      href: `tel:${contactInfo.phone1.replace(/\s+/g, "")}`,
      icon: FiPhone,
    },
    {
      id: "whatsapp",
      badge: "Instant Chat",
      title: contactInfo.whatsappTitle,
      subtitle: contactInfo.whatsappSubtitle,
      value: contactInfo.displayWhatsApp,
      actionText: "Message on WhatsApp",
      href: contactInfo.whatsappHref,
      icon: FiMessageCircle,
      isExternal: true,
    },
    {
      id: "email",
      badge: "Official",
      title: contactInfo.emailTitle,
      subtitle: contactInfo.emailSubtitle,
      value: contactInfo.email,
      actionText: "Send Email",
      href: `mailto:${contactInfo.email}`,
      icon: FiMail,
    },
    {
      id: "location",
      badge: "Showroom",
      title: contactInfo.officeTitle,
      subtitle: contactInfo.officeSubtitle,
      value: contactInfo.address,
      actionText: "Get Directions",
      href: contactInfo.addressLink,
      icon: FiMapPin,
      isExternal: true,
    },
  ];

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const payload = {
      ...formData,
      name: String(formData.name || "").trim(),
      email: String(formData.email || "").trim(),
      phone: String(formData.phone || "").trim(),
      subject:
        subjectOptions.find((option) => option.value === formData.subject)
          ?.label || "General Inquiry",
      message: String(formData.message || "").trim(),
    };

    if (
      !payload.name ||
      !payload.email ||
      !payload.subject ||
      !stripHtml(payload.message)
    ) {
      toast.error("Name, email, subject, and message are required");
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await axios.post(
        `${baseUrl}/contact-submissions`,
        payload,
      );

      if (!response.data?.success) {
        toast.error("Failed to send your message. Please try again.");
        return;
      }

      toast.success("Your message has been sent successfully!");
      setIsSubmitted(true);
      setFormData({
        name: "",
        email: "",
        phone: "",
        subject: "",
        message: "",
      });
      window.setTimeout(() => setIsSubmitted(false), 6000);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Failed to send your message. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="min-h-screen bg-[#fafafa] text-gray-800 py-8 sm:py-12">
      <div className="site-shell max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Simple Header */}
        <div className="max-w-xl">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900">
            Contact Us
          </h1>
          <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">
            Have a question about an order or product? Reach out directly or send us a message.
          </p>
        </div>

        {/* Clean 2-Column Layout: Contact Info on Left (blended), Form on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Essential Contact Details & Support Info */}
          <div className="lg:col-span-5 h-full py-2 sm:py-4 lg:pr-4 flex flex-col justify-between gap-6">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-5 pb-3 border-b border-gray-200/70">
                Get in Touch
              </h2>
              <div className="space-y-5">
                <a
                  href={`tel:${contactInfo.phone1.replace(/\s+/g, "")}`}
                  className="flex items-start gap-4 group"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f0f7ec] text-[#5a9241] group-hover:bg-[#7bb561] group-hover:text-white transition-colors">
                    <FiPhone className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-[13px] font-medium text-gray-400">Phone</p>
                    <p className="text-base sm:text-[17px] font-semibold text-gray-900 group-hover:text-[#5a9241] transition-colors">
                      {contactInfo.phone1}
                    </p>
                  </div>
                </a>

                <a
                  href={`https://wa.me/${contactInfo.whatsappNumber}?text=${encodeURIComponent(
                    `Hello ${storeName}, I have an inquiry.`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-4 group"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f0f7ec] text-[#5a9241] group-hover:bg-[#7bb561] group-hover:text-white transition-colors">
                    <FaWhatsapp className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-[13px] font-medium text-gray-400">WhatsApp</p>
                    <p className="text-base sm:text-[17px] font-semibold text-gray-900 group-hover:text-[#5a9241] transition-colors">
                      {contactInfo.displayWhatsApp}
                    </p>
                  </div>
                </a>

                <a
                  href={`mailto:${contactInfo.email}`}
                  className="flex items-start gap-4 group"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f0f7ec] text-[#5a9241] group-hover:bg-[#7bb561] group-hover:text-white transition-colors">
                    <FiMail className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-[13px] font-medium text-gray-400">Email</p>
                    <p className="text-base sm:text-[17px] font-semibold text-gray-900 group-hover:text-[#5a9241] transition-colors break-all">
                      {contactInfo.email}
                    </p>
                  </div>
                </a>

                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f0f7ec] text-[#5a9241]">
                    <FiMapPin className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-[13px] font-medium text-gray-400">Address</p>
                    <p className="text-[15px] sm:text-base text-gray-700 leading-relaxed">
                      {contactInfo.address}
                    </p>
                  </div>
                </div>

                {contactInfo.officeHours && (
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f0f7ec] text-[#5a9241]">
                      <FiClock className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs sm:text-[13px] font-medium text-gray-400">Hours</p>
                      <p className="text-[15px] sm:text-base text-gray-700">{contactInfo.officeHours}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-gray-200/70">
              <div className="rounded-xl bg-[#f1f6ee]/80 border border-[#e0eadb] p-4 space-y-2.5">
                <div className="flex items-center gap-2.5 text-xs text-gray-700">
                  <FiClock className="h-4 w-4 shrink-0 text-[#5a9241]" />
                  <span>
                    <strong className="font-semibold text-gray-900">Support Hours:</strong>{" "}
                    {contactInfo.officeHours || "Daily, 9:00 AM – 10:00 PM"}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-gray-700">
                  <FiTruck className="h-4 w-4 shrink-0 text-[#5a9241]" />
                  <span>Fast nationwide delivery &amp; parcel inspection</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-gray-700">
                  <FiShield className="h-4 w-4 shrink-0 text-[#5a9241]" />
                  <span>7-day hassle-free exchange &amp; support</span>
                </div>
              </div>

              {socialLinks.length > 0 && (
                <div className="flex items-center gap-2">
                  {socialLinks.map((item) => {
                    const SocialIcon = item.icon;
                    return (
                      <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={item.label}
                        title={item.label}
                        className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gray-50 border border-gray-200/80 text-gray-600 transition-colors ${item.bgClass}`}
                      >
                        <SocialIcon className="h-3.5 w-3.5" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Simple Contact Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-6 sm:p-8">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-5 pb-3 border-b border-gray-100">
              {contactInfo.formTitle}
            </h2>

            {isSubmitted ? (
              <div className="py-12 text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f0f7ec] text-[#5a9241]">
                  <FiCheckCircle className="text-2xl" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-1.5">
                  Message Sent
                </h3>
                <p className="text-sm text-gray-500 max-w-sm mx-auto mb-5">
                  Thank you for contacting us. We will get back to you shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setIsSubmitted(false)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#7bb561] hover:bg-[#679a4d] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-700">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      placeholder="Your name"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 transition focus:border-[#7bb561] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#7bb561]/15"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-700">
                      Phone Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      required
                      placeholder="01XXXXXXXXX"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 transition focus:border-[#7bb561] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#7bb561]/15"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-700">
                      Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      placeholder="name@example.com"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 transition focus:border-[#7bb561] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#7bb561]/15"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-700">
                      Subject <span className="text-rose-500">*</span>
                    </label>
                    <SearchableSelect
                      value={formData.subject}
                      onChange={(value) =>
                        setFormData((prev) => ({ ...prev, subject: value }))
                      }
                      options={[
                        { value: "", label: "Select a subject..." },
                        ...subjectOptions,
                      ]}
                      placeholder="Select a subject..."
                      searchable={false}
                      className="min-w-0"
                      buttonClassName="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 text-sm text-gray-900 transition focus:border-[#7bb561] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#7bb561]/15"
                      menuClassName="rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-700">
                    Message <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={5}
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    placeholder="Write your message here..."
                    className="w-full resize-y rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 text-sm text-gray-900 placeholder:text-gray-400 transition focus:border-[#7bb561] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#7bb561]/15 leading-relaxed"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#7bb561] hover:bg-[#679a4d] py-3 px-7 text-sm font-bold text-white shadow-sm transition-all disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <FiSend className="h-4 w-4" />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Large Full-Width Map */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f0f7ec] text-[#5a9241]">
                <FiMapPin className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-gray-900">
                  Our Location
                </h2>
                <p className="text-xs text-gray-500 line-clamp-1">
                  {contactInfo.address}
                </p>
              </div>
            </div>

            {contactInfo.addressLink && (
              <a
                href={contactInfo.addressLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5a9241] hover:underline"
              >
                <span>Open in Google Maps</span>
                <FiArrowRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          <div className="h-[340px] sm:h-[420px] w-full bg-gray-100">
            <iframe
              title={`${storeName} map`}
              src={contactInfo.mapUrl}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full"
            />
          </div>
        </div>

        {/* Editorial Split FAQ Section (blended into page background) */}
        <div className="py-4 sm:py-6 lg:py-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left Intro & Direct Support Column */}
            <div className="lg:col-span-4 flex flex-col justify-between gap-6 lg:sticky lg:top-24 lg:self-start">
              <div>
                <h2 className="text-2xl sm:text-[26px] font-bold tracking-tight text-gray-900 leading-snug">
                  FAQ
                </h2>
                <p className="mt-2.5 text-sm text-gray-500 leading-relaxed">
                  Everything you need to know about delivery timelines, cash-on-delivery inspection, and returns.
                </p>
              </div>

              {/* 3D Animated Thinking & Walking Character */}
              <FaqThinkingWalker />
            </div>

            {/* Right Accordion Column */}
            <div className="lg:col-span-8 border-t border-gray-200/80 lg:border-t-0">
              <div className="divide-y divide-gray-200/80 border-b border-gray-200/80">
                {faqs.map((faq, index) => {
                  const isOpen = openFaq === index;

                  return (
                    <div
                      key={index}
                      className={`group relative transition-colors duration-200 ${
                        isOpen ? "bg-[#eef5ea]/75" : "hover:bg-[#f2f7ef]/55"
                      }`}
                    >
                      {/* Subtle left accent bar when active */}
                      <span
                        aria-hidden="true"
                        className={`absolute left-0 top-0 bottom-0 w-[3px] transition-opacity duration-200 ${
                          isOpen ? "bg-[#5a9241] opacity-100" : "opacity-0"
                        }`}
                      />

                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? -1 : index)}
                        className="w-full flex items-center justify-between gap-4 px-4 sm:px-5 py-4 sm:py-5 text-left cursor-pointer"
                      >
                        <span
                          className={`text-sm sm:text-base font-semibold leading-snug transition-colors ${
                            isOpen
                              ? "text-[#2c4e1e]"
                              : "text-gray-900 group-hover:text-[#487833]"
                          }`}
                        >
                          {faq.question}
                        </span>

                        {/* Crisp architectural plus/minus indicator */}
                        <span
                          aria-hidden="true"
                          className={`relative flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors duration-200 ${
                            isOpen
                              ? "border-[#7bb561] bg-[#7bb561] text-white"
                              : "border-gray-300/80 bg-transparent text-gray-500 group-hover:border-gray-400 group-hover:text-gray-800"
                          }`}
                        >
                          <span className="h-[1.5px] w-2.5 bg-current rounded-full" />
                          <span
                            className={`absolute h-2.5 w-[1.5px] bg-current rounded-full transition-transform duration-200 ${
                              isOpen ? "scale-y-0 opacity-0" : "scale-y-100 opacity-100"
                            }`}
                          />
                        </span>
                      </button>

                      {/* Smooth grid-row reveal */}
                      <div
                        className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
                          isOpen
                            ? "grid-rows-[1fr] opacity-100"
                            : "grid-rows-[0fr] opacity-0"
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div className="px-4 sm:px-5 pr-10 sm:pr-12 pb-5">
                            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                              {faq.answer}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
