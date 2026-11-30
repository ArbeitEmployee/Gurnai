/* eslint-disable no-unused-vars */
import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "@/lib/routing";
import { motion } from "framer-motion";
import axios from "axios";
import {
  CheckCircleIcon,
  CurrencyDollarIcon,
  ClockIcon,
  ArrowRightIcon,
  ShoppingBagIcon,
  HeartIcon,
  MapPinIcon,
  TicketIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import usePublicSettings from "../hooks/usePublicSettings";
import {
  ChartCard,
  DonutChart,
  MiniBarChart,
  TrendChart,
} from "../components/AnalyticsCharts";
import {
  canAccessDashboardTab,
  normalizeMarketplaceMode,
} from "../utils/dashboardAccess";
import { formatShortOrderNumber } from "../utils/orderPresentation";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

const DashboardHome = ({ user, onTabChange }) => {
  const [loading, setLoading] = useState(false);
  const [trend, setTrend] = useState([]);
  const [trendDays, setTrendDays] = useState(14);
  const [trendLoading, setTrendLoading] = useState(false);
  const [systemStats, setSystemStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    pendingUsers: 0,
    totalRevenue: 0,
    sales: {
      today: 0,
      monthly: 0,
      total: 0,
    },
    orders: {
      total: 0,
      pending: 0,
      confirmed: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
      returned: 0,
    },
    financials: {
      revenue: 0,
      otherIncome: 0,
      expense: 0,
      netProfit: 0,
    },
    inventory: {
      totalProducts: 0,
      totalStock: 0,
      lowStockAlerts: 0,
      outOfStock: 0,
    },
    customerInsights: {
      abandonedOrders: 0,
      abandonedValue: 0,
      highRiskCustomers: 0,
      recentOrders: [],
    },
  });
  const { settings, loaded } = usePublicSettings();
  const navigate = useNavigate();
  const userWishlistCount = useSelector(
    (state) => (state.wishlist?.items || []).length,
  );
  const userCartCount = useSelector(
    (state) => (state.cart?.cartItems || []).length,
  );

  const isAdmin = user?.userType === "admin";
  const marketplaceMode = loaded
    ? normalizeMarketplaceMode(settings?.marketplaceMode)
    : "multi";
  const statCardClass = "app-stat-card";
  const panelClass = "app-panel p-5";
  const actionButtonClass =
    "app-btn-secondary h-11 w-full justify-between px-4 text-sm font-semibold";

  const quickActions = [
    { label: "My Orders", tab: "my-orders", icon: ShoppingBagIcon },
    { label: "Track Order / Returns", tab: "my-order-tracking", icon: ClockIcon },
    { label: "Wishlist", tab: "wishlist", icon: HeartIcon },
    { label: "Profile & Password", tab: "settings", icon: ShieldCheckIcon },
  ];

  useEffect(() => {
    if (isAdmin) {
      fetchAdminData();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;

    const fetchTrend = async () => {
      try {
        setTrendLoading(true);
        const token = localStorage.getItem("token");
        const response = await axios.get(
          `${baseUrl}/auth/admin/analytics-trend`,
          {
            params: { days: trendDays },
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        setTrend(
          Array.isArray(response.data?.trend) ? response.data.trend : [],
        );
      } catch (error) {
        console.error("Error fetching analytics trend:", error);
        setTrend([]);
      } finally {
        setTrendLoading(false);
      }
    };

    fetchTrend();
  }, [isAdmin, trendDays]);

  const orderStatusChartData = useMemo(() => {
    const orders = systemStats?.orders || {};
    return [
      { name: "Pending", value: Number(orders.pending || 0) },
      { name: "Confirmed", value: Number(orders.confirmed || 0) },
      { name: "Processing", value: Number(orders.processing || 0) },
      { name: "Shipped", value: Number(orders.shipped || 0) },
      { name: "Delivered", value: Number(orders.delivered || 0) },
      { name: "Cancelled", value: Number(orders.cancelled || 0) },
      { name: "Returned", value: Number(orders.returned || 0) },
    ];
  }, [systemStats]);

  const financialsChartData = useMemo(() => {
    const financials = systemStats?.financials || {};
    return [
      { name: "Revenue", value: Number(financials.revenue || 0), color: "#059669" },
      { name: "Other Income", value: Number(financials.otherIncome || 0), color: "#2563eb" },
      { name: "Expense", value: Number(financials.expense || 0), color: "#e11d48" },
      { name: "Net Profit", value: Number(financials.netProfit || 0), color: "#111827" },
    ];
  }, [systemStats]);

  const inventoryChartData = useMemo(() => {
    const inventory = systemStats?.inventory || {};
    const total = Number(inventory.totalProducts || 0);
    const low = Number(inventory.lowStockAlerts || 0);
    const out = Number(inventory.outOfStock || 0);
    return [
      { name: "Healthy Stock", value: Math.max(0, total - low - out) },
      { name: "Low Stock", value: low },
      { name: "Out of Stock", value: out },
    ];
  }, [systemStats]);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");

      const statsResponse = await axios.get(
        `${baseUrl}/auth/admin/system-stats`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      setSystemStats((prev) => ({
        ...prev,
        ...(statsResponse.data || {}),
      }));
    } catch (error) {
      console.error("Error fetching admin dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (isAdmin) {
    return (
      <div className="space-y-6">
        <div className="app-hero p-6 md:p-8">
          <p className="app-kicker text-white/65!">Operations overview</p>
          <h2 className="mt-3 text-2xl font-black text-white md:text-3xl">
            Admin Dashboard
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-white/72 md:text-base">
            Track revenue, inventory health, orders, and customer signals from
            one organized workspace.
          </p>
        </div>

        {loading ? (
          <div className="app-panel-soft flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black" />
          </div>
        ) : (
          <div className="space-y-5 tabular-nums">
            {/* 1. Executive KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
              {[
                {
                  label: "Today Sales",
                  value: `${Number(systemStats?.sales?.today || 0).toFixed(2)} Tk`,
                  sub: "Live revenue",
                  icon: CurrencyDollarIcon,
                  iconWrap: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
                },
                {
                  label: "Monthly Sales",
                  value: `${Number(systemStats?.sales?.monthly || 0).toFixed(2)} Tk`,
                  sub: "Current month",
                  icon: CurrencyDollarIcon,
                  iconWrap: "bg-teal-50 text-teal-700 border-teal-200/70",
                },
                {
                  label: "Total Orders",
                  value: Number(systemStats?.orders?.total || 0),
                  sub: "All-time orders",
                  icon: ShoppingBagIcon,
                  iconWrap: "bg-slate-100 text-slate-700 border-slate-200",
                },
                {
                  label: "Pipeline Orders",
                  value:
                    Number(systemStats?.orders?.pending || 0) +
                    Number(systemStats?.orders?.confirmed || 0) +
                    Number(systemStats?.orders?.processing || 0) +
                    Number(systemStats?.orders?.shipped || 0),
                  sub: "Active queue",
                  icon: ClockIcon,
                  iconWrap: "bg-amber-50 text-amber-700 border-amber-200/70",
                },
                {
                  label: "Delivered",
                  value: Number(systemStats?.orders?.delivered || 0),
                  sub: "Completed",
                  icon: CheckCircleIcon,
                  iconWrap: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
                },
                {
                  label: "Cancelled / Returned",
                  value:
                    Number(systemStats?.orders?.cancelled || 0) +
                    Number(systemStats?.orders?.returned || 0),
                  sub: "Disputes & returns",
                  icon: ShieldCheckIcon,
                  iconWrap: "bg-rose-50 text-rose-700 border-rose-200/70",
                },
              ].map((kpi, idx) => {
                const KpiIcon = kpi.icon;
                return (
                  <motion.div
                    key={kpi.label}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-xs hover:shadow-md hover:border-slate-300 transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-500 truncate">
                        {kpi.label}
                      </p>
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border shrink-0 ${kpi.iconWrap}`}
                      >
                        <KpiIcon className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="mt-2.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 truncate">
                      {kpi.value}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">{kpi.sub}</p>
                  </motion.div>
                );
              })}
            </div>

            {/* 2. Financials, Inventory & Customer Insights */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
                <div className="flex items-center justify-between pb-3 mb-3.5 border-b border-slate-100">
                  <p className="text-sm font-bold text-slate-900">Financials</p>
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    BDT
                  </span>
                </div>
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Revenue</span>
                    <span className="font-semibold text-slate-900">
                      {Number(systemStats?.financials?.revenue || 0).toFixed(2)} Tk
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Expense</span>
                    <span className="font-semibold text-slate-900">
                      {Number(systemStats?.financials?.expense || 0).toFixed(2)} Tk
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 mt-1">
                    <span className="font-semibold text-slate-800">Net Profit</span>
                    <span
                      className={`font-bold px-2.5 py-0.5 rounded-lg text-xs ${
                        Number(systemStats?.financials?.netProfit || 0) >= 0
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {Number(systemStats?.financials?.netProfit || 0).toFixed(2)} Tk
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
                <div className="flex items-center justify-between pb-3 mb-3.5 border-b border-slate-100">
                  <p className="text-sm font-bold text-slate-900">Inventory</p>
                  <button
                    type="button"
                    onClick={() => onTabChange?.("module-inventory")}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition cursor-pointer"
                  >
                    Manage →
                  </button>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Total Stock Units</span>
                    <span className="font-semibold text-slate-900">
                      {Number(systemStats?.inventory?.totalStock || 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Products</span>
                    <span className="font-semibold text-slate-900">
                      {Number(systemStats?.inventory?.totalProducts || 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Low Stock Alerts</span>
                    <span
                      className={`font-semibold ${
                        Number(systemStats?.inventory?.lowStockAlerts || 0) > 0
                          ? "text-amber-600"
                          : "text-slate-900"
                      }`}
                    >
                      {Number(systemStats?.inventory?.lowStockAlerts || 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Out of Stock</span>
                    <span
                      className={`font-semibold ${
                        Number(systemStats?.inventory?.outOfStock || 0) > 0
                          ? "text-rose-600"
                          : "text-slate-900"
                      }`}
                    >
                      {Number(systemStats?.inventory?.outOfStock || 0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
                <div className="flex items-center justify-between pb-3 mb-3.5 border-b border-slate-100">
                  <p className="text-sm font-bold text-slate-900">
                    Customer Insights
                  </p>
                  <button
                    type="button"
                    onClick={() => onTabChange?.("customer-risk")}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition cursor-pointer"
                  >
                    Risk →
                  </button>
                </div>
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Abandoned Orders</span>
                    <span className="font-semibold text-slate-900">
                      {Number(
                        systemStats?.customerInsights?.abandonedOrders || 0,
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Abandoned Value</span>
                    <span className="font-semibold text-slate-900">
                      {Number(
                        systemStats?.customerInsights?.abandonedValue || 0,
                      ).toFixed(2)}{" "}
                      Tk
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">High-Risk Customers</span>
                    <span
                      className={`font-semibold ${
                        Number(
                          systemStats?.customerInsights?.highRiskCustomers || 0,
                        ) > 0
                          ? "text-rose-600"
                          : "text-slate-900"
                      }`}
                    >
                      {Number(
                        systemStats?.customerInsights?.highRiskCustomers || 0,
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Sales Analytics + Recent Orders Side-by-Side */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="xl:col-span-8">
                <ChartCard
                  title="Sales Analytics"
                  subtitle="Delivered revenue and order volume per day."
                  action={
                    <div className="inline-flex rounded-xl bg-slate-100 p-1">
                      {[7, 14, 30].map((days) => (
                        <button
                          key={days}
                          type="button"
                          onClick={() => setTrendDays(days)}
                          className={`rounded-lg px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                            trendDays === days
                              ? "bg-slate-900 text-white shadow-xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {days}D
                        </button>
                      ))}
                    </div>
                  }
                >
                  {trendLoading ? (
                    <div className="flex h-[300px] items-center justify-center">
                      <div className="h-10 w-10 animate-spin rounded-full border-2 border-gray-200 border-t-black" />
                    </div>
                  ) : (
                    <TrendChart data={trend} />
                  )}
                </ChartCard>
              </div>

              <div className="xl:col-span-4 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                  <p className="text-sm font-bold text-slate-900">
                    Recent Orders
                  </p>
                  <button
                    type="button"
                    onClick={() => onTabChange?.("order-list")}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition cursor-pointer"
                  >
                    View all →
                  </button>
                </div>
                {(systemStats?.customerInsights?.recentOrders || []).length ===
                0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    No recent orders found.
                  </p>
                ) : (
                  <div className="space-y-2.5 flex-1">
                    {(systemStats?.customerInsights?.recentOrders || []).map(
                      (order) => (
                        <div
                          key={order.orderNumber}
                          className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 px-3.5 py-2.5 text-sm hover:bg-slate-50 transition"
                        >
                          <div className="min-w-0 pr-2">
                            <p
                              className="font-bold text-slate-900 truncate text-xs sm:text-sm"
                              title={order.orderNumber}
                            >
                              {formatShortOrderNumber(order.orderNumber)}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {order.customerName || "Guest Customer"}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-bold text-slate-900 text-xs sm:text-sm">
                              {Number(order.total || 0).toFixed(2)} Tk
                            </p>
                            <span className="inline-block mt-0.5 rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 capitalize">
                              {order.status}
                            </span>
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* 4. Distribution Charts */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <ChartCard
                title="Orders by Status"
                subtitle="Live distribution of all orders."
              >
                <DonutChart data={orderStatusChartData} />
              </ChartCard>
              <ChartCard
                title="Financials"
                subtitle="Revenue, income, expense and profit."
              >
                <MiniBarChart data={financialsChartData} />
              </ChartCard>
              <ChartCard
                title="Inventory Health"
                subtitle="Product stock position."
              >
                <DonutChart data={inventoryChartData} />
              </ChartCard>
            </div>

            {/* 5. Quick Access */}
            <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3.5">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Quick Operations
                  </p>
                  <p className="text-xs text-slate-500">
                    Direct shortcuts to stock, orders, and store configuration.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {[
                  {
                    label: "Order List",
                    tab: "order-list",
                    icon: ShoppingBagIcon,
                  },
                  {
                    label: "Add Order",
                    tab: "add-order",
                    icon: ShoppingBagIcon,
                  },
                  {
                    label: "Manage Products",
                    tab: "modify-product",
                    icon: ArrowRightIcon,
                  },
                  {
                    label: "Inventory Center",
                    tab: "module-inventory",
                    icon: ArrowRightIcon,
                  },
                  {
                    label: "Product Reports",
                    tab: "product-reports",
                    icon: ArrowRightIcon,
                  },
                  {
                    label: "Customer Risk",
                    tab: "customer-risk",
                    icon: ShieldCheckIcon,
                  },
                  {
                    label: "Abandoned Orders",
                    tab: "module-abandoned",
                    icon: TicketIcon,
                  },
                  {
                    label: "Business Reports",
                    tab: "module-business-reports",
                    icon: ArrowRightIcon,
                  },
                  {
                    label: "Website Setup",
                    tab: "module-website-setup",
                    icon: ArrowRightIcon,
                  },
                  {
                    label: "Brands",
                    tab: "module-brands",
                    icon: ArrowRightIcon,
                  },
                  {
                    label: "Accounts",
                    tab: "module-accounts",
                    icon: CurrencyDollarIcon,
                  },
                  {
                    label: "Admin Users",
                    tab: "module-admin-users",
                    icon: ShieldCheckIcon,
                  },
                ]
                  .filter((action) =>
                    canAccessDashboardTab({
                      user,
                      tab: action.tab,
                      marketplaceMode,
                    }),
                  )
                  .map((action) => {
                    const Icon = action.icon;
                    return (
                      <button
                        key={action.tab}
                        type="button"
                        onClick={() => onTabChange?.(action.tab)}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-slate-50/60 px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 truncate">
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{action.label}</span>
                        </span>
                        <ArrowRightIcon className="w-3 h-3 shrink-0 opacity-60" />
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const createdAt = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString()
    : "N/A";

  return (
    <div className="space-y-6">
      {/* Brand-matched User Hero Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#3a6328] via-[#487833] to-[#5a9241] p-6 md:p-8 text-white shadow-[0_8px_28px_rgba(72,120,51,0.18)]">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-white/95">
              My Account • Member since {createdAt}
            </span>
            <h2 className="mt-3 text-2xl font-black tracking-tight text-white md:text-3xl">
              Welcome back, {user?.name || "Customer"}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-white/85">
              Track your orders, manage saved delivery addresses, and keep your wishlist &amp; cart in one place.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/shop")}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-xs sm:text-sm font-bold text-[#3a6328] shadow-sm transition hover:bg-[#f0f7ec] cursor-pointer self-start sm:self-auto"
          >
            <ShoppingBagIcon className="h-4 w-4" />
            <span>Continue Shopping</span>
          </button>
        </div>
      </div>

      {/* User Account Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-[#e3ece0] bg-white p-5 shadow-[0_2px_12px_rgba(44,78,30,0.03)]"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Email Address
          </p>
          <p className="mt-1.5 text-sm sm:text-base font-bold text-gray-900 break-all">
            {user?.email || "-"}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="rounded-2xl border border-[#e3ece0] bg-white p-5 shadow-[0_2px_12px_rgba(44,78,30,0.03)]"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Account Status
          </p>
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#eef5ea] px-3 py-1 text-xs font-bold capitalize text-[#3a6328]">
            <span className="h-2 w-2 rounded-full bg-[#5a9241]" />
            <span>{user?.status || "active"}</span>
          </div>
        </motion.div>

        <motion.button
          type="button"
          onClick={() => onTabChange?.("wishlist")}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl border border-[#e3ece0] bg-white p-5 text-left shadow-[0_2px_12px_rgba(44,78,30,0.03)] transition hover:border-[#7bb561] hover:bg-[#f7faf5] cursor-pointer"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Saved Wishlist
          </p>
          <p className="mt-1.5 text-2xl font-black text-[#487833]">
            {userWishlistCount}
          </p>
        </motion.button>

        <motion.button
          type="button"
          onClick={() => navigate("/cart")}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="rounded-2xl border border-[#e3ece0] bg-white p-5 text-left shadow-[0_2px_12px_rgba(44,78,30,0.03)] transition hover:border-[#7bb561] hover:bg-[#f7faf5] cursor-pointer"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Items in Cart
          </p>
          <p className="mt-1.5 text-2xl font-black text-gray-900">
            {userCartCount}
          </p>
        </motion.button>
      </div>

      {/* Quick Access */}
      <div className="rounded-2xl border border-[#e3ece0] bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(44,78,30,0.03)]">
        <p className="text-sm font-bold text-gray-900 mb-4 pb-2.5 border-b border-[#eef3eb]">
          Quick Access
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickActions
            .filter((action) =>
              canAccessDashboardTab({
                user,
                tab: action.tab,
                marketplaceMode,
              }),
            )
            .map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.tab}
                  type="button"
                  onClick={() => onTabChange?.(action.tab)}
                  className="group flex items-center justify-between rounded-xl border border-[#e3ece0] bg-[#fafcf9] px-4 py-3.5 text-sm font-semibold text-gray-800 transition hover:border-[#7bb561] hover:bg-[#f1f8ed] hover:text-[#2c4e1e] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#eef5ea] text-[#487833] group-hover:bg-[#487833] group-hover:text-white transition-colors">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span>{action.label}</span>
                  </span>
                  <ArrowRightIcon className="w-4 h-4 text-gray-400 group-hover:text-[#487833] group-hover:translate-x-0.5 transition-all" />
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;
