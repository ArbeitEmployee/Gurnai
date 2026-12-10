"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FiTruck,
  FiSave,
  FiSettings,
  FiToggleLeft,
  FiToggleRight,
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiXCircle,
  FiChevronDown,
  FiPlus,
  FiTrash2,
} from "react-icons/fi";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-hot-toast";
import { useAuth } from "../hooks/useAuth";
import {
  loadAdminSettings,
  saveAdminSettings,
  selectAdminSettingsDraft,
  selectPublicSettingsState,
  updateAdminField,
} from "../store/publicSettingsSlice";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

const baseProviderOrder = [
  "steadfast",
  "pathao",
  "ecourier",
  "carrybee",
  "redx",
];
const COURIER_PROVIDER_DEFINITIONS = {
  steadfast: {
    label: "Steadfast",
    defaultBaseUrl: "https://portal.packzy.com",
    defaultConsignmentPath: "/api/v1/create_order",
    defaultTrackingPath: "/api/v1/status_by_cid/{id}",
    pingPath: "/api/v1/ping",
  },
  pathao: {
    label: "Pathao",
    defaultBaseUrl: "https://api-hermes.pathao.com",
    defaultConsignmentPath: "/aladdin/api/v1/orders",
    pingPath: "/aladdin/api/v1/cities",
  },
  ecourier: {
    label: "eCourier",
    defaultBaseUrl: "https://staging.ecourier.com.bd",
    defaultConsignmentPath: "/api/order-place",
    pingPath: "/api/city-list",
  },
  carrybee: {
    label: "CarryBee",
    defaultBaseUrl: "https://api.carrybee.com.bd",
    defaultConsignmentPath: "/api/v1/orders",
    pingPath: "/api/v1/ping",
  },
  redx: {
    label: "RedX",
    defaultBaseUrl: "https://openapi.redx.com.bd",
    defaultConsignmentPath: "/v1.0.0/parcels",
    pingPath: "/v1.0.0/areas",
  },
};

const sectionClass = "app-panel space-y-4 p-5 md:p-6";
const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-black outline-none transition focus:border-black";

const defaultCourierConfig = (key = "", label) => {
  const meta = COURIER_PROVIDER_DEFINITIONS[key] || {};
  return {
    providerName: label,
    enabled: false,
    apiBaseUrl: meta.defaultBaseUrl || "",
    apiToken: "",
    apiKey: "",
    apiSecret: "",
    consignmentPath: meta.defaultConsignmentPath || "/consignments",
    trackingPath: meta.defaultTrackingPath || "/track",
    labelPath: "/label",
    pingPath: meta.pingPath || "/api/v1/ping",
    timeoutMs: 12000,
  };
};

const slugifyCourierKey = (value = "") =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

const TEST_INITIAL = { state: "idle", detail: "" };

const AdminCourierSettings = () => {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const settings = useSelector(selectAdminSettingsDraft);
  const { adminStatus, saveStatus } = useSelector(selectPublicSettingsState);
  const loading = adminStatus === "idle" || adminStatus === "loading";
  const saving = saveStatus === "loading";

  const [testStatus, setTestStatus] = useState({});
  const [expanded, setExpanded] = useState({});
  const [showAdvanced, setShowAdvanced] = useState({});
  const [newName, setNewName] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [newBase, setNewBase] = useState("custom");
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const expandedInitRef = useRef(false);

  const isAdmin = useMemo(
    () => String(user?.userType || "").toLowerCase() === "admin",
    [user?.userType],
  );

  useEffect(() => {
    if (!isAdmin) return;

    dispatch(loadAdminSettings())
      .unwrap()
      .catch((message) => {
        toast.error(message || "Failed to load courier settings");
      });
  }, [dispatch, isAdmin]);

  const courierMap = useMemo(() => {
    const current =
      settings?.couriers && typeof settings.couriers === "object"
        ? settings.couriers
        : {};

    const map = {};
    baseProviderOrder.forEach((providerKey) => {
      const label =
        COURIER_PROVIDER_DEFINITIONS[providerKey]?.label || providerKey;
      const currentConfig = current[providerKey] || {};
      const defaults = defaultCourierConfig(providerKey, label);
      map[providerKey] = {
        ...defaults,
        ...currentConfig,
        providerName: String(currentConfig.providerName || label).trim(),
        enabled: Boolean(currentConfig.enabled),
        timeoutMs: Math.max(1000, parseInt(currentConfig.timeoutMs, 10) || 12000),
        apiBaseUrl: String(currentConfig.apiBaseUrl || defaults.apiBaseUrl).trim(),
        consignmentPath: String(
          currentConfig.consignmentPath || defaults.consignmentPath,
        ).trim(),
        trackingPath: String(
          currentConfig.trackingPath || defaults.trackingPath,
        ).trim(),
        pingPath: String(currentConfig.pingPath || defaults.pingPath).trim(),
      };
    });

    // Custom couriers saved by admin (keys not in the built-in list).
    Object.entries(current).forEach(([rawKey, config]) => {
      if (!config || typeof config !== "object") return;
      const key = slugifyCourierKey(rawKey);
      if (!key || map[key]) return;
const label =
      String(config.providerName || rawKey || "Custom Courier").trim() ||
      "Custom Courier";
      map[key] = {
        ...defaultCourierConfig(slugifyCourierKey(rawKey), label),
        ...config,
        providerName: label,
        enabled: Boolean(config.enabled),
        timeoutMs: Math.max(
          1000,
          parseInt(config.timeoutMs, 10) || 12000,
        ),
      };
    });

    return map;
  }, [settings?.couriers]);

  const providerOrder = useMemo(
    () => Object.keys(courierMap),
    [courierMap],
  );

  const isCustomProvider = (providerKey) =>
    !baseProviderOrder.includes(providerKey);

  // Auto-expand enabled providers on first load so the page stays compact.
  useEffect(() => {
    if (expandedInitRef.current) return;
    if (adminStatus !== "succeeded") return;
    expandedInitRef.current = true;
    const initial = {};
    providerOrder.forEach((providerKey) => {
      if (courierMap[providerKey]?.enabled) initial[providerKey] = true;
    });
    setExpanded(initial);
  }, [adminStatus, providerOrder, courierMap]);

  const enabledCouriers = useMemo(
    () =>
      providerOrder.filter((providerKey) => courierMap[providerKey]?.enabled),
    [courierMap, providerOrder],
  );

  const toggleExpanded = (providerKey) => {
    setExpanded((prev) => ({ ...prev, [providerKey]: !prev[providerKey] }));
  };

  const commitCouriers = (nextMap) => {
    dispatch(updateAdminField({ key: "couriers", value: nextMap }));
  };

  const updateCourier = (providerKey, key, value) => {
    const nextConfig = {
      ...courierMap[providerKey],
      [key]: key === "enabled" ? Boolean(value) : value,
    };

    if (key === "timeoutMs") {
      nextConfig.timeoutMs = Math.max(1000, parseInt(value, 10) || 12000);
    }

    commitCouriers({ ...courierMap, [providerKey]: nextConfig });

    // Invalidate a cached test result when configuration changes.
    setTestStatus((prev) => ({
      ...prev,
      [providerKey]: { ...TEST_INITIAL, state: "idle" },
    }));
  };

  // Extra account of a built-in provider (e.g. second Steadfast key),
  // or a fully custom courier.
  const resolveBaseProvider = (providerKey, config) => {
    const stored = String(config?.baseProvider || "").trim().toLowerCase();
    if (stored && baseProviderOrder.includes(stored)) return stored;
    const prefix = String(providerKey || "").toLowerCase();
    return (
      baseProviderOrder.find(
        (builtIn) =>
          prefix !== builtIn && prefix.startsWith(`${builtIn}-`),
      ) || ""
    );
  };

  const handleAddCourier = (event) => {
    event.preventDefault();
    const label = String(newName || "").trim();
    if (!label) {
      toast.error("Give the courier a name first");
      return;
    }

    const base =
      newBase !== "custom" && baseProviderOrder.includes(newBase)
        ? newBase
        : "";
    const nameSlug = slugifyCourierKey(label);

    let key;
    if (base) {
      // e.g. Steadfast "Dhaka" -> steadfast-dhaka, fallback steadfast-2
      key = nameSlug && nameSlug !== base ? `${base}-${nameSlug}` : `${base}-2`;
      key = key.slice(0, 48);
      let suffix = 2;
      const stem = key.replace(/-\d+$/, "");
      while (courierMap[key]) {
        suffix += 1;
        key = `${stem}-${suffix}`.slice(0, 48);
      }
    } else {
      let baseKey = nameSlug ? `custom-${nameSlug}` : "custom-courier";
      baseKey = baseKey.slice(0, 48);
      key = baseKey;
      let suffix = 2;
      while (courierMap[key]) {
        key = `${baseKey}-${suffix}`.slice(0, 48);
        suffix += 1;
      }
    }

    commitCouriers({
      ...courierMap,
      [key]: {
        ...defaultCourierConfig(base || key, label),
        baseProvider: base,
        apiBaseUrl:
          String(newUrl || "").trim() ||
          defaultCourierConfig(base || key, label).apiBaseUrl,
      },
    });
    setExpanded((prev) => ({ ...prev, [key]: true }));
    setSelectedProvider(key);
    setNewName("");
    setNewUrl("");
    setNewBase("custom");
    setShowAddForm(false);
    toast.success(`${label} added — fill credentials and save`);
  };

  const handleDeleteCourier = (providerKey) => {
    if (!isCustomProvider(providerKey)) return;
    const label =
      courierMap[providerKey]?.providerName || providerKey;
    if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;

    const nextMap = { ...courierMap };
    delete nextMap[providerKey];
    commitCouriers(nextMap);
    setSelectedProvider((prev) => (prev === providerKey ? null : prev));
    setTestStatus((prev) => {
      const next = { ...prev };
      delete next[providerKey];
      return next;
    });
    toast.success(`${label} removed — press Save to apply`);
  };

  const hasReachableUrl = (courier) => {
    try {
      const url = new URL(courier?.apiBaseUrl || "");
      return /^https?:$/.test(url.protocol);
    } catch {
      return false;
    }
  };

  const hasCredentials = (courier) =>
    Boolean(
      courier?.apiToken?.trim() ||
        courier?.apiKey?.trim() ||
        courier?.apiSecret?.trim(),
    );

  const runConnectionTest = async (providerKey) => {
    const courier = courierMap[providerKey];
    if (!hasReachableUrl(courier)) {
      setTestStatus((prev) => ({
        ...prev,
        [providerKey]: {
          state: "fail",
          detail: "Enter a valid HTTP(S) API base URL first",
        },
      }));
      return;
    }

    setTestStatus((prev) => ({
      ...prev,
      [providerKey]: { state: "testing", detail: "Testing connection..." },
    }));

    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${baseUrl}/auth/admin/settings/couriers/test`,
        { courierKey: providerKey, config: courier },
        {
          headers: { Authorization: `Bearer ${token}` },
          timeout: (courier?.timeoutMs || 12000) + 5000,
        },
      );
      const payload = response?.data || {};
      setTestStatus((prev) => ({
        ...prev,
        [providerKey]: {
          state: payload.connected ? "ok" : "fail",
          connected: Boolean(payload.connected),
          status: payload.status,
          latencyMs: payload.latencyMs,
          targetUrl: payload.targetUrl,
          bodyPreview: payload.bodyPreview,
          note: payload.note || "",
          detail: payload.connected
            ? `Connected — HTTP ${payload.status}${payload.latencyMs != null ? ` in ${payload.latencyMs}ms` : ""}`
            : payload.note || `Connection failed (HTTP ${payload.status || "?"})`,
        },
      }));
    } catch (error) {
      const detail =
        error?.code === "ECONNABORTED"
          ? `Timed out after ${(courier?.timeoutMs || 12000) + 5000}ms`
          : error?.response?.data?.error ||
            error?.response?.data?.message ||
            error?.message ||
            "Connection test failed";
      setTestStatus((prev) => ({
        ...prev,
        [providerKey]: { state: "fail", detail },
      }));
    }
  };

  const validateBeforeSave = (payload) => {
    const errors = [];
    for (const providerKey of providerOrder) {
      const courier = payload.couriers?.[providerKey];
      if (!courier?.enabled) continue;
      if (!hasReachableUrl(courier)) {
        errors.push(
          `${courier.providerName || providerKey}: valid API base URL required`,
        );
      }
      if (!hasCredentials(courier)) {
        errors.push(
          `${courier.providerName || providerKey}: at least one credential required`,
        );
      }
    }
    return errors;
  };

  const handleSave = async (event) => {
    event.preventDefault();

    const payload = {
      couriers: courierMap,
      courier: { ...(settings?.courier || {}) },
    };

    const validationErrors = validateBeforeSave(payload);
    if (validationErrors.length) {
      validationErrors.forEach((message) => toast.error(message));
      return;
    }

    try {
      await dispatch(saveAdminSettings(payload)).unwrap();
      toast.success("Courier settings saved");
    } catch (error) {
      toast.error(error || "Failed to save courier settings");
    }
  };

  if (!isAdmin) {
    return (
      <div className="app-panel p-8 text-center">
        <h2 className="mb-2 text-xl font-semibold text-black">
          Admin Access Required
        </h2>
        <p className="text-gray-600">Only admin can manage courier settings.</p>
      </div>
    );
  }

  const renderTestResult = (providerKey) => {
    const result = testStatus[providerKey] || TEST_INITIAL;
    if (result.state === "idle") return null;
    if (result.state === "testing") {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500">
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-gray-200 border-t-black" />
          Testing...
        </span>
      );
    }
    if (result.state === "ok") {
      return (
        <span className="inline-flex items-start gap-1.5 text-xs font-semibold text-emerald-700">
          <FiCheckCircle className="mt-0.5 h-4 w-4 flex-none" />
          <span>
            <span className="block">{result.detail}</span>
            {result.targetUrl ? (
              <span className="block break-all font-mono text-[11px] text-emerald-600/70">
                {result.targetUrl}
              </span>
            ) : null}
          </span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-start gap-1.5 text-xs font-semibold text-red-600">
        <FiXCircle className="mt-0.5 h-4 w-4 flex-none" />
        <span>
          <span className="block">{result.detail}</span>
          {result.targetUrl ? (
            <span className="block break-all font-mono text-[11px] text-red-500/70">
              {result.targetUrl}
            </span>
          ) : null}
          {result.bodyPreview ? (
            <span className="mt-1 block max-w-md truncate rounded bg-red-50 px-2 py-1 font-mono text-[11px] text-red-700">
              {result.bodyPreview}
            </span>
          ) : null}
        </span>
      </span>
    );
  };

  const StatusChip = ({ ok, label }) => (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        ok ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
      }`}
    >
      {ok ? <FiCheckCircle className="h-3 w-3" /> : <FiXCircle className="h-3 w-3" />}
      {label}
    </span>
  );

  const activeProviderKey =
    selectedProvider && courierMap[selectedProvider]
      ? selectedProvider
      : providerOrder[0] || "steadfast";
  const activeCourier = courierMap[activeProviderKey] || {};
  const activeLabel =
    activeCourier?.providerName ||
    COURIER_PROVIDER_DEFINITIONS[activeProviderKey]?.label ||
    activeProviderKey;
  const activeShowAdv = Boolean(showAdvanced[activeProviderKey]);
  const activeIsCustom = isCustomProvider(activeProviderKey);
  const activeBaseOf = activeIsCustom
    ? resolveBaseProvider(activeProviderKey, activeCourier)
    : "";
  const activeBaseLabel = activeBaseOf
    ? COURIER_PROVIDER_DEFINITIONS[activeBaseOf]?.label || activeBaseOf
    : "";
  const activeUrlOk = hasReachableUrl(activeCourier);
  const activeCredsOk = hasCredentials(activeCourier);

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {/* Top Status & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shrink-0">
            <FiTruck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Courier Providers
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  enabledCouriers.length > 0
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-amber-50 text-amber-700 border border-amber-200"
                }`}
              >
                {enabledCouriers.length} / {providerOrder.length} Enabled
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {enabledCouriers.length > 0
                ? "Enabled couriers are available when dispatching orders."
                : "Enable at least one courier and add credentials for order handoff."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-900 cursor-pointer"
          >
            <FiPlus className="h-4 w-4" />
            <span>Add Courier</span>
          </button>
          <button
            type="submit"
            disabled={saving || loading}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            <FiSave className="h-4 w-4" />
            <span>{saving ? "Saving..." : "Save Courier Setup"}</span>
          </button>
        </div>
      </div>

      {/* Add Custom Courier Form */}
      {showAddForm ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Add Courier Account
              </h3>
              <p className="text-xs text-slate-500">
                Add an extra Steadfast / Pathao / eCourier account or a custom courier.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Provider Type
              </label>
              <select
                value={newBase}
                onChange={(event) => setNewBase(event.target.value)}
                className={inputClass}
              >
                <option value="custom">Custom courier</option>
                {baseProviderOrder.map((builtIn) => (
                  <option key={builtIn} value={builtIn}>
                    Extra {COURIER_PROVIDER_DEFINITIONS[builtIn]?.label || builtIn} account
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Account Name
              </label>
              <input
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder={
                  newBase === "custom"
                    ? "e.g. DHL Express"
                    : "e.g. Steadfast Dhaka"
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                API Base URL
              </label>
              <input
                value={newUrl}
                onChange={(event) => setNewUrl(event.target.value)}
                placeholder="https://... (optional)"
                className={inputClass}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleAddCourier}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              <FiPlus className="h-3.5 w-3.5" />
              Add Courier
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setNewName("");
                setNewUrl("");
                setNewBase("custom");
              }}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:border-slate-400 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </section>
      ) : null}

      {/* Two-Pane Integration Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Provider Directory */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200/90 bg-white divide-y divide-slate-100 overflow-hidden shadow-xs">
          {providerOrder.map((providerKey) => {
            const courier = courierMap[providerKey];
            const providerLabel =
              courier?.providerName ||
              COURIER_PROVIDER_DEFINITIONS[providerKey]?.label ||
              providerKey;
            const isSelected = activeProviderKey === providerKey;
            const urlOk = hasReachableUrl(courier);
            const credsOk = hasCredentials(courier);

            return (
              <button
                key={providerKey}
                type="button"
                onClick={() => setSelectedProvider(providerKey)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left transition cursor-pointer ${
                  isSelected
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-900 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold shrink-0 ${
                      isSelected
                        ? "bg-white/15 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {providerLabel.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">
                      {providerLabel}
                    </p>
                    <p
                      className={`text-[11px] truncate ${
                        isSelected ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      {credsOk ? "Credentials set" : "No credentials"} •{" "}
                      {urlOk ? "URL ready" : "No URL"}
                    </p>
                  </div>
                </div>

                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                    courier?.enabled
                      ? isSelected
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : isSelected
                        ? "bg-white/15 text-slate-200"
                        : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {courier?.enabled ? "Active" : "Off"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Selected Provider Config */}
        <section className="lg:col-span-8 rounded-2xl border border-slate-200/90 bg-white p-5 md:p-6 shadow-xs space-y-5">
          {/* Provider Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">
                  {activeLabel}
                </h3>
                {activeIsCustom ? (
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                    {activeBaseLabel ? `${activeBaseLabel} account` : "Custom"}
                  </span>
                ) : null}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <StatusChip
                  ok={activeCourier?.enabled}
                  label={activeCourier?.enabled ? "Enabled" : "Disabled"}
                />
                <StatusChip
                  ok={activeUrlOk}
                  label={activeUrlOk ? "URL set" : "No URL"}
                />
                <StatusChip
                  ok={activeCredsOk}
                  label={activeCredsOk ? "Creds set" : "No creds"}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  updateCourier(
                    activeProviderKey,
                    "enabled",
                    !activeCourier?.enabled,
                  )
                }
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  activeCourier?.enabled
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {activeCourier?.enabled ? (
                  <FiToggleRight className="h-4 w-4" />
                ) : (
                  <FiToggleLeft className="h-4 w-4" />
                )}
                <span>{activeCourier?.enabled ? "Enabled" : "Disabled"}</span>
              </button>

              {activeIsCustom ? (
                <button
                  type="button"
                  onClick={() => handleDeleteCourier(activeProviderKey)}
                  title={`Delete ${activeLabel}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-100 cursor-pointer"
                >
                  <FiTrash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              ) : null}
            </div>
          </div>

          {activeCourier?.enabled && (!activeUrlOk || !activeCredsOk) ? (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              <FiAlertCircle className="h-4 w-4 shrink-0" />
              <span>
                {!activeUrlOk
                  ? "Valid API base URL is required before saving."
                  : "At least one credential (API token, key, or secret) is required."}
              </span>
            </div>
          ) : null}

          {/* Credentials Fields */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Provider Name
              </label>
              <input
                value={activeCourier?.providerName || ""}
                onChange={(event) =>
                  updateCourier(
                    activeProviderKey,
                    "providerName",
                    event.target.value,
                  )
                }
                placeholder="Provider name"
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                API Base URL
              </label>
              <input
                value={activeCourier?.apiBaseUrl || ""}
                onChange={(event) =>
                  updateCourier(
                    activeProviderKey,
                    "apiBaseUrl",
                    event.target.value,
                  )
                }
                placeholder="https://..."
                className={`${inputClass} ${
                  activeCourier?.enabled && !activeUrlOk
                    ? "border-rose-300"
                    : ""
                }`}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                API Token
              </label>
              <input
                value={activeCourier?.apiToken || ""}
                onChange={(event) =>
                  updateCourier(
                    activeProviderKey,
                    "apiToken",
                    event.target.value,
                  )
                }
                placeholder="Enter API token"
                className={inputClass}
                autoComplete="off"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                API Key
              </label>
              <input
                value={activeCourier?.apiKey || ""}
                onChange={(event) =>
                  updateCourier(
                    activeProviderKey,
                    "apiKey",
                    event.target.value,
                  )
                }
                placeholder="Enter API key"
                className={inputClass}
                autoComplete="off"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                API Secret
              </label>
              <input
                value={activeCourier?.apiSecret || ""}
                onChange={(event) =>
                  updateCourier(
                    activeProviderKey,
                    "apiSecret",
                    event.target.value,
                  )
                }
                placeholder="Enter API secret"
                className={inputClass}
                autoComplete="off"
              />
            </div>
          </div>

          {/* Advanced Endpoints */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() =>
                setShowAdvanced((prev) => ({
                  ...prev,
                  [activeProviderKey]: !prev[activeProviderKey],
                }))
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-slate-900 cursor-pointer"
            >
              <FiSettings className="h-3.5 w-3.5" />
              {activeShowAdv
                ? "Hide advanced endpoints"
                : "Show advanced endpoints"}
              <FiChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  activeShowAdv ? "" : "-rotate-90"
                }`}
              />
            </button>

            {activeShowAdv ? (
              <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Timeout (ms)
                  </label>
                  <input
                    type="number"
                    min="1000"
                    step="500"
                    value={activeCourier?.timeoutMs || 12000}
                    onChange={(event) =>
                      updateCourier(
                        activeProviderKey,
                        "timeoutMs",
                        event.target.value,
                      )
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Consignment Path
                  </label>
                  <input
                    value={activeCourier?.consignmentPath || ""}
                    onChange={(event) =>
                      updateCourier(
                        activeProviderKey,
                        "consignmentPath",
                        event.target.value,
                      )
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Tracking Path
                  </label>
                  <input
                    value={activeCourier?.trackingPath || ""}
                    onChange={(event) =>
                      updateCourier(
                        activeProviderKey,
                        "trackingPath",
                        event.target.value,
                      )
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Ping / Test Path
                  </label>
                  <input
                    value={activeCourier?.pingPath || ""}
                    onChange={(event) =>
                      updateCourier(
                        activeProviderKey,
                        "pingPath",
                        event.target.value,
                      )
                    }
                    className={inputClass}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Label Path
                  </label>
                  <input
                    value={activeCourier?.labelPath || ""}
                    onChange={(event) =>
                      updateCourier(
                        activeProviderKey,
                        "labelPath",
                        event.target.value,
                      )
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            ) : (
              <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
                Ping endpoint:{" "}
                <span className="font-mono">
                  {activeCourier?.pingPath || "/api/v1/ping"}
                </span>
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
              <div className="min-w-0 flex-1">
                <span className="font-semibold text-slate-700">Webhook URL: </span>
                <span className="font-mono break-all text-slate-800">
                  {`${baseUrl || ""}/orders/courier/${activeProviderKey}/webhook`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const webhookUrl = `${baseUrl || ""}/orders/courier/${activeProviderKey}/webhook`;
                  if (navigator?.clipboard?.writeText) {
                    navigator.clipboard.writeText(webhookUrl);
                    toast.success("Webhook URL copied");
                  }
                }}
                className="shrink-0 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-700 hover:border-slate-900 cursor-pointer"
              >
                Copy
              </button>
            </div>
          </div>

          {/* Test Connection & Save Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => runConnectionTest(activeProviderKey)}
                disabled={testStatus[activeProviderKey]?.state === "testing"}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:border-slate-900 disabled:opacity-60 cursor-pointer"
              >
                <FiActivity className="h-3.5 w-3.5" />
                {testStatus[activeProviderKey]?.state === "testing"
                  ? "Testing..."
                  : "Test Connection"}
              </button>
              {renderTestResult(activeProviderKey)}
            </div>

            <button
              type="submit"
              disabled={saving || loading}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              <FiSave className="h-3.5 w-3.5" />
              <span>{saving ? "Saving..." : "Save Courier Setup"}</span>
            </button>
          </div>
        </section>
      </div>
    </form>
  );
};

export default AdminCourierSettings;
