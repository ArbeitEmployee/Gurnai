import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useDispatch } from "react-redux";
import { toast } from "react-hot-toast";
import { FiCheckCircle, FiPlus, FiRefreshCw, FiSave, FiTrash2 } from "react-icons/fi";
import { loadPublicSettings } from "../../store/publicSettingsSlice";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const MODE_META = {
  marketing: { title: "Marketing & Pixel Tracking", description: "Connect Meta Pixel, Google Analytics (GA4), Google Tag Manager, and TikTok Pixel.", fields: [
    { key: "metaPixelId", label: "Meta (Facebook) Pixel ID", placeholder: "e.g. 123456789012345", hint: "Fires PageView, ViewContent, AddToCart, InitiateCheckout & Purchase events." },
    { key: "googleAnalyticsId", label: "Google Analytics (GA4) ID", placeholder: "e.g. G-XXXXXXXXXX", hint: "Tracks storefront traffic, product views, and ecommerce conversions." },
    { key: "gtmId", label: "Google Tag Manager ID", placeholder: "e.g. GTM-XXXXXXX", hint: "Loads your GTM container and pushes standard ecommerce dataLayer events." },
    { key: "tiktokPixelId", label: "TikTok Pixel ID", placeholder: "e.g. CXXXXXXXXXXXXXXX", hint: "Tracks TikTok ad attribution and checkout conversions." },
  ] },
  "invoice-address": { title: "Invoice Address", description: "Store address shown on invoices.", fields: [
    { key: "companyName", label: "Company / Store Name", placeholder: "Your Store Ltd." },
    { key: "addressLine", label: "Address", placeholder: "House 12, Road 5, Dhanmondi" },
    { key: "city", label: "City", placeholder: "Dhaka" },
    { key: "postalCode", label: "Postal Code", placeholder: "1205" },
    { key: "country", label: "Country", placeholder: "Bangladesh" },
    { key: "phone", label: "Phone", placeholder: "+8801XXXXXXXXX" },
  ] },
  "social-login": { title: "Social Login", description: "Google / Facebook OAuth credentials.", fields: [
    { key: "googleClientId", label: "Google Client ID", placeholder: "xxxx.apps.googleusercontent.com" },
    { key: "googleClientSecret", label: "Google Client Secret", placeholder: "••••••••" },
    { key: "facebookAppId", label: "Facebook App ID", placeholder: "1234567890" },
    { key: "facebookAppSecret", label: "Facebook App Secret", placeholder: "••••••••" },
  ] },
  "sms-api": { title: "SMS API", description: "SMS gateway credentials used for order notifications.", fields: [
    { key: "smsProvider", label: "SMS Provider", placeholder: "e.g. Twilio, BongoSDK, Custom" },
    { key: "smsApiKey", label: "API Key", placeholder: "••••••••" },
    { key: "smsSenderId", label: "Sender ID", placeholder: "Your Brand" },
    { key: "smsPhoneNumber", label: "Registered Phone / SID", placeholder: "+8801XXXXXXXXX" },
    { key: "smsApiBaseUrl", label: "Gateway Base URL (optional)", placeholder: "https://provider.com/smsapi or root of the cron-form API" },
  ] },
  city: { title: "City", description: "Manage supported cities (merged with shipping zones).", listField: true, fieldLabel: "City Name", fieldPlaceholder: "Dhaka, Chattogram, ...", sectionKey: "cities" },
  "sub-city": { title: "Sub City", description: "Manage supported sub cities / areas (merged with shipping zones).", listField: true, fieldLabel: "Sub City / Area Name", fieldPlaceholder: "Dhanmondi, Uttara, ...", sectionKey: "subCities" },
};

const ConfigPages = ({ initialMode = "marketing" }) => {
  const dispatch = useDispatch();
  const meta = MODE_META[initialMode] || MODE_META.marketing;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({});
  const [listItems, setListItems] = useState([]);
  const [newItem, setNewItem] = useState("");

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await axios.get(`${baseUrl}/auth/admin/settings`, { headers: getAuthHeaders() });
      const settingsData = data?.settings || data?.data || {};
      const integrations = settingsData?.integrations || {};
      const hydrated =
        initialMode === "marketing"
          ? {
              ...settingsData,
              metaPixelId:
                settingsData?.metaPixelId ||
                integrations?.facebookPixelId ||
                integrations?.metaPixelId ||
                "",
              googleAnalyticsId:
                settingsData?.googleAnalyticsId ||
                integrations?.googleAnalyticsId ||
                integrations?.ga4MeasurementId ||
                "",
              gtmId: settingsData?.gtmId || integrations?.gtmId || "",
              tiktokPixelId:
                settingsData?.tiktokPixelId ||
                integrations?.tiktokPixelId ||
                "",
            }
          : settingsData;
      setSettings(hydrated);
      if (meta.listField) {
        const section = settingsData?.[meta.sectionKey];
        setListItems(Array.isArray(section) ? section : []);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, [initialMode, meta.listField, meta.sectionKey]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = { ...settings };
      if (meta.listField) payload[meta.sectionKey] = listItems;
      if (initialMode === "marketing") {
        const metaPixelId = String(settings?.metaPixelId || "").trim();
        const googleAnalyticsId = String(settings?.googleAnalyticsId || "").trim();
        const gtmId = String(settings?.gtmId || "").trim();
        const tiktokPixelId = String(settings?.tiktokPixelId || "").trim();
        payload.metaPixelId = metaPixelId;
        payload.googleAnalyticsId = googleAnalyticsId;
        payload.gtmId = gtmId;
        payload.tiktokPixelId = tiktokPixelId;
        payload.integrations = {
          ...(settings?.integrations || {}),
          facebookPixelId: metaPixelId,
          metaPixelId,
          googleAnalyticsId,
          ga4MeasurementId: googleAnalyticsId,
          gtmId,
          tiktokPixelId,
        };
      }
      const { data } = await axios.put(`${baseUrl}/auth/admin/settings`, payload, { headers: getAuthHeaders() });
      if (data?.message || data?.success) {
        toast.success("Settings saved successfully");
      }
      dispatch(loadPublicSettings({ force: true }));
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const addListItem = (event) => {
    event.preventDefault();
    const value = newItem.trim();
    if (!value) return;
    setListItems((prev) => (prev.includes(value) ? prev : [...prev, value]));
    setNewItem("");
  };

  return (
    <div className="app-panel space-y-5 p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-black md:text-2xl">{meta.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{meta.description}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchSettings} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50">
            <FiRefreshCw size={14} /> Refresh
          </button>
          <button onClick={handleSave} disabled={saving || loading} className="flex items-center gap-2 rounded-lg bg-black px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50">
            <FiSave size={14} /> {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </div>

      {loading ? (
        <p className="py-10 text-center text-slate-400">Loading settings...</p>
      ) : meta.listField ? (
        <form onSubmit={addListItem} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-end gap-3">
            <div className="min-w-64 flex-1">
              <label className="mb-1 block text-sm font-medium">{meta.fieldLabel}</label>
              <input
                type="text"
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder={meta.fieldPlaceholder}
              />
            </div>
            <button type="submit" className="flex items-center gap-2 rounded-lg bg-black px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-800">
              <FiPlus size={14} /> Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {listItems.length === 0 ? (
              <p className="py-4 text-sm text-slate-400">No entries yet.</p>
            ) : (
              listItems.map((item) => (
                <span key={item} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-sm text-slate-700">
                  {item}
                  <button
                    type="button"
                    onClick={() => setListItems((prev) => prev.filter((entry) => entry !== item))}
                    className="rounded-full p-0.5 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                    title="Remove"
                  >
                    <FiTrash2 size={12} />
                  </button>
                </span>
              ))
            )}
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {meta.fields.map((field) => {
            const hasValue = Boolean(String(settings?.[field.key] || "").trim());
            return (
              <div
                key={field.key}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-slate-900">
                    {field.label}
                  </label>
                  {initialMode === "marketing" ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        hasValue
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-500 border border-slate-200"
                      }`}
                    >
                      {hasValue ? <FiCheckCircle className="h-3 w-3" /> : null}
                      {hasValue ? "Connected" : "Not Set"}
                    </span>
                  ) : null}
                </div>
                <input
                  type="text"
                  value={settings?.[field.key] || ""}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                  placeholder={field.placeholder}
                />
                {field.hint ? (
                  <p className="text-xs text-slate-500">{field.hint}</p>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ConfigPages;