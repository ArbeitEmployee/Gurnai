/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-unused-vars */
// pages/AdminOrderList.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import { useAuth } from "../hooks/useAuth";
import usePublicSettings from "../hooks/usePublicSettings";
import { toPublicAssetUrl } from "../utils/publicSettings";
import {
  FiSearch,
  FiFilter,
  FiEye,
  FiEdit,
  FiCopy,
  FiChevronLeft,
  FiChevronRight,
  FiPrinter,
  FiTruck,
  FiXCircle,
  FiTrash2,
  FiCalendar,
  FiChevronDown,
  FiCheckCircle,
  FiChevronRight as FiChevronRightIcon,
  FiPhone,
  FiMail,
  FiGlobe,
  FiTag,
  FiDownload,
  FiX,
} from "react-icons/fi";
import { exportOrdersList } from "../utils/orderExport";
import OrderShippingLabelModal from "../components/Dashboard/OrderShippingLabelModal";
import {
  FaBox,
  FaShippingFast,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaCalendarAlt,
  FaFacebook,
  FaInstagram,
  FaWhatsapp,
  FaYoutube,
} from "react-icons/fa";
import { motion } from "framer-motion";
import { useDispatch, useSelector } from "react-redux";
import {
  loadAdminSettings,
  selectAdminSettingsDraft,
} from "../store/publicSettingsSlice";
import ProcessingNotesQuickInsert from "../components/Dashboard/ProcessingNotesQuickInsert";
import {
  formatPaymentMethodLabel,
  formatPaymentStatusLabel,
  formatShortCourierId,
  formatShortOrderNumber,
  getOrderCustomerProfile,
  getOrderItemColorSwatch,
  getOrderItemLineTotal,
  getOrderItemMetaLine,
  getOrderItemUnitPrice,
  getOrderItemVariantLines,
  formatOrderEstimatedDeliveryLabel,
  formatShippingSourceLabel,
} from "../utils/orderPresentation";
import SearchableSelect from "../components/SearchableSelect";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

const getRequestErrorMessage = (error, fallbackMessage) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallbackMessage;

const AdminOrderList = () => {
  const { user } = useAuth();
  const { settings: publicSettings } = usePublicSettings();
  const websiteSettings = publicSettings?.website || {};
  const contactSettings = publicSettings?.contact || {};
  const socialSettings = publicSettings?.social || {};
  const invoiceBrandName = String(websiteSettings?.storeName || "Gurnai").trim() || "Gurnai";
  const invoiceBrandTagline = String(websiteSettings?.tagline || "").trim();
  const invoiceBrandLogo = String(websiteSettings?.logoMode || "").trim().toLowerCase() !== "text" ? toPublicAssetUrl(websiteSettings?.logoUrl || "") : "";
  const invoiceBrandEmail = String(contactSettings?.email || websiteSettings?.supportEmail || websiteSettings?.email || "").trim();
  const invoiceBrandPhone = String(contactSettings?.phone1 || contactSettings?.phone2 || websiteSettings?.supportPhone || websiteSettings?.phone || "").trim();
  const invoiceBrandAddress = String(contactSettings?.address || "").trim();
  const invoiceBrandSiteUrl = String(
    websiteSettings?.siteUrl ||
      websiteSettings?.storeUrl ||
      (typeof window !== "undefined" ? window.location.origin : ""),
  )
    .trim()
    .replace(/\/+$/, "");
  const invoiceBrandFacebook = String(socialSettings?.facebook || "").trim();
  const invoiceBrandInstagram = String(socialSettings?.instagram || "").trim();
  const invoiceBrandWhatsapp = String(socialSettings?.whatsapp || "").trim();
  const invoiceBrandYoutube = String(socialSettings?.youtube || "").trim();
  const formatCompactLink = (val) =>
    String(val || "")
      .trim()
      .replace(/^https?:\/\/(www\.)?/i, "")
      .replace(/\/+$/, "");
  const dispatch = useDispatch();
  const processingNotes = useSelector(
    (state) => selectAdminSettingsDraft(state)?.orderProcessingNotes || [],
  );
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState({ mode: "all", from: "", to: "" });
  const [exportingOrders, setExportingOrders] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [cancelConfirmMode, setCancelConfirmMode] = useState("direct");
  const [statusNotes, setStatusNotes] = useState("");
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleNote, setScheduleNote] = useState("");
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [selectedCourierProviderKey, setSelectedCourierProviderKey] =
    useState("");
  const [courierActionMessage, setCourierActionMessage] = useState("");
  const lastCourierModalOrderIdRef = useRef("");
  const [isStatusUpdating, setIsStatusUpdating] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState("");
  const [isPaymentStatusUpdating, setIsPaymentStatusUpdating] = useState(false);
  const [isCancellingOrder, setIsCancellingOrder] = useState(false);
  const [isDeletingOrder, setIsDeletingOrder] = useState(false);
  const [cancellationReviewAction, setCancellationReviewAction] = useState("");
  const [returnReviewNotes, setReturnReviewNotes] = useState("");
  const [isReviewingReturn, setIsReviewingReturn] = useState(false);
  const [courierAction, setCourierAction] = useState("");
  const [openActionMenuId, setOpenActionMenuId] = useState("");
  const [actionMenuStyle, setActionMenuStyle] = useState(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [showLabelModal, setShowLabelModal] = useState(false);
  const [labelOrder, setLabelOrder] = useState(null);
  const [showCourierModal, setShowCourierModal] = useState(false);
  const [courierModalOrder, setCourierModalOrder] = useState(null);
  const [dispatchCourierKey, setDispatchCourierKey] = useState("");
  const activeCourierProviders = useMemo(
    () =>
      Object.entries(publicSettings?.couriers || {})
        .filter(([, config]) => Boolean(config?.enabled))
        .map(([courierKey, config]) => ({
          courierKey,
          providerName:
            String(config?.providerName || courierKey).trim() || courierKey,
        })),
    [publicSettings?.couriers],
  );
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalOrders: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const ORDER_PROGRESS_STATUSES = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
  ];
  const ORDER_STATUS_TRANSITIONS = {
    pending: "confirmed",
    confirmed: "processing",
    processing: "shipped",
    shipped: "delivered",
    delivered: "returned",
  };

  // Status options with colors
  const statusOptions = [
    { value: "all", label: "All Orders", color: "gray", icon: FaBox },
    {
      value: "scheduled",
      label: "Scheduled Orders",
      color: "indigo",
      icon: FaCalendarAlt,
    },
    { value: "pending", label: "Pending", color: "yellow", icon: FaClock },
    {
      value: "confirmed",
      label: "Confirmed",
      color: "cyan",
      icon: FaCheckCircle,
    },
    {
      value: "processing",
      label: "Processing",
      color: "blue",
      icon: FaShippingFast,
    },
    { value: "shipped", label: "Shipped", color: "purple", icon: FaBox },
    {
      value: "delivered",
      label: "Delivered",
      color: "green",
      icon: FaCheckCircle,
    },
    {
      value: "cancelled",
      label: "Cancelled",
      color: "red",
      icon: FaTimesCircle,
    },
    {
      value: "returned",
      label: "Returned",
      color: "orange",
      icon: FaTimesCircle,
    },
  ];

  // Helper functions for step-by-step flow
  const getStatusIndex = (status) => {
    return ORDER_PROGRESS_STATUSES.indexOf(status);
  };

  const getCurrentStep = (status) => {
    const index = getStatusIndex(status);
    return index >= 0 ? index + 1 : 1;
  };

  const getNextStatus = (currentStatus) => {
    return ORDER_STATUS_TRANSITIONS[currentStatus] || currentStatus;
  };

  const canProceedToNextStatus = (status) => {
    return Boolean(ORDER_STATUS_TRANSITIONS[status]);
  };

  const getStatusMessage = (status) => {
    const messages = {
      pending: "Waiting for confirmation and payment verification",
      confirmed: "Order has been confirmed and queued for processing",
      processing: "Order is being prepared for shipment",
      shipped: "Order has been dispatched to delivery service",
      delivered: "Order has been successfully delivered",
      cancelled: "Order has been cancelled",
      returned: "Order has been returned",
    };
    return messages[status] || "";
  };

  const getNextStepMessage = (currentStatus) => {
    const messages = {
      pending: "Confirm this order before fulfillment starts",
      confirmed: "Prepare items and begin processing",
      processing: "Prepare order for shipment and assign tracking",
      shipped: "Mark as delivered once customer receives order",
      delivered: "Mark as returned if customer sends this order back",
    };
    return messages[currentStatus] || "";
  };

  const getPaymentProviderType = (order) =>
    String(
      order?.paymentDetails?.providerType ||
        order?.paymentDetails?.meta?.channelType ||
        "",
    )
      .trim()
      .toLowerCase();

  const isCashOnDeliveryOrder = (order) => {
    const paymentCategory = String(order?.paymentDetails?.paymentCategory || "")
      .trim()
      .toLowerCase();
    const providerType = getPaymentProviderType(order);
    const paymentLookup = `${order?.paymentMethod || ""} ${order?.paymentDetails?.method || ""}`;
    const hasCodText = /\bcod\b|cash[\s_-]*on[\s_-]*delivery/i.test(
      paymentLookup,
    );
    const isKnownGateway = [
      "stripe",
      "paypal",
      "sslcommerz",
      "bkash",
      "nagad",
    ].includes(providerType);
    const hasExplicitCodSignal =
      paymentCategory === "cash_on_delivery" || providerType === "cod";
    const hasExplicitNonCodSignal =
      !hasCodText &&
      (paymentCategory === "online" || (providerType && providerType !== "cod"));

    if (isKnownGateway || hasExplicitNonCodSignal) {
      return false;
    }

    if (hasExplicitCodSignal) {
      return true;
    }

    return hasCodText;
  };

  const isGatewayPaymentOrder = (order) =>
    ["stripe", "paypal", "sslcommerz", "bkash", "nagad"].includes(
      getPaymentProviderType(order),
    );

  const canManuallyManagePayment = (order) =>
    Boolean(order) &&
    !isCashOnDeliveryOrder(order) &&
    !isGatewayPaymentOrder(order) &&
    !["cancelled", "returned"].includes(
      String(order?.orderStatus || "").toLowerCase(),
    );

  const getPaymentStatusTextClass = (status) => {
    const normalized = String(status || "")
      .trim()
      .toLowerCase();
    if (normalized === "completed") return "text-green-600";
    if (normalized === "failed") return "text-red-600";
    return "text-yellow-600";
  };

  const getTransactionReference = (order) => {
    const candidates = [
      order?.paymentDetails?.transactionId,
      order?.transactionId,
    ];

    for (const candidate of candidates) {
      const value = String(candidate || "").trim();
      if (value && value !== "N/A") return value;
    }

    return "";
  };

  const canMarkPaymentCompleted = (order) => {
    if (!canManuallyManagePayment(order)) return false;
    if (isGatewayPaymentOrder(order)) return true;
    return Boolean(getTransactionReference(order));
  };

  const shouldPromptCourierConsignmentForConfirmation = (order) =>
    Boolean(order) &&
    String(order?.orderStatus || "")
      .trim()
      .toLowerCase() === "pending" &&
    String(order?.paymentStatus || "")
      .trim()
      .toLowerCase() === "completed" &&
    !hasCourierAssignment(order);

  const canAdminCancelOrder = (order) =>
    ["pending", "confirmed", "processing", "shipped", "delivered", "returned"].includes(
      String(order?.orderStatus || "").trim().toLowerCase(),
    );

  const canAdminDeleteOrder = (order) =>
    ["pending", "cancelled", "returned"].includes(
      String(order?.orderStatus || "")
        .trim()
        .toLowerCase(),
    );

  const hasCourierAssignment = (order = {}) =>
    Boolean(order?.courier?.consignmentId || order?.courier?.trackingNumber);

  const getCourierCollectionDetails = (order = {}) => {
    const paymentStatus = String(order?.paymentStatus || "pending")
      .trim()
      .toLowerCase();
    const deliveryCharge = Number(order?.shippingFee || 0);
    const totalAmount = Number(order?.total || 0);
    const isPrepaidSettled =
      !isCashOnDeliveryOrder(order) && paymentStatus === "completed";

    return {
      isPrepaidSettled,
      deliveryCharge,
      totalAmount,
      amountToCollect: isPrepaidSettled ? deliveryCharge : totalAmount,
      label: isPrepaidSettled
        ? "Courier will collect delivery charge only"
        : "Courier will collect the full order amount",
    };
  };

  const getCourierDispatchBlockReason = (order = {}) => {
    if (!order || !order._id) {
      return "Order details are missing";
    }
    if (hasCourierAssignment(order)) {
      return "This order already has a courier consignment assigned";
    }
    const normalizedOrderStatus = String(order?.orderStatus || "")
      .trim()
      .toLowerCase();
    if (["cancelled", "returned"].includes(normalizedOrderStatus)) {
      return "Cancelled or returned orders cannot be dispatched to a courier";
    }

    if (isCashOnDeliveryOrder(order)) {
      return "";
    }

    const paymentStatus = String(order?.paymentStatus || "")
      .trim()
      .toLowerCase();
    if (paymentStatus !== "completed") {
      return "This prepaid order must be marked as Paid before dispatching to a courier";
    }

    return "";
  };

  const canCreateCourierConsignment = (order = {}) =>
    !getCourierDispatchBlockReason(order);

  const resolveCourierProviderKeyForOrder = (order = selectedOrder) => {
    const currentCourier = order?.courier || {};
    const currentProviderKey = String(currentCourier.providerKey || "")
      .trim()
      .toLowerCase();
    const assigned = hasCourierAssignment(order);
    if (assigned && currentProviderKey) {
      return currentProviderKey;
    }

    const currentProviderName = String(currentCourier.providerName || "")
      .trim()
      .toLowerCase();
    const matchedProvider = activeCourierProviders.find(
      (provider) =>
        String(provider.providerName || "")
          .trim()
          .toLowerCase() === currentProviderName,
    );
    if (assigned && matchedProvider?.courierKey) {
      return matchedProvider.courierKey;
    }

    if (
      !assigned &&
      currentProviderKey &&
      activeCourierProviders.some(
        (provider) => provider.courierKey === currentProviderKey,
      )
    ) {
      return currentProviderKey;
    }

    if (!assigned && matchedProvider?.courierKey) {
      return matchedProvider.courierKey;
    }

    return String(
      selectedCourierProviderKey || activeCourierProviders[0]?.courierKey || "",
    )
      .trim()
      .toLowerCase();
  };

  const getOrderTypeValue = (order) => {
    const explicitType = String(order?.orderType || "")
      .trim()
      .toLowerCase();
    if (explicitType === "manual" || explicitType === "online") {
      return explicitType;
    }

    const source = String(order?.source || "")
      .trim()
      .toLowerCase();
    return source.includes("manual") ? "manual" : "online";
  };

  const getOrderTypeLabel = (order) =>
    getOrderTypeValue(order) === "manual" ? "Manual" : "Online";

  const isManualOrder = (order) => getOrderTypeValue(order) === "manual";
  const selectedOrderCourierCollection = getCourierCollectionDetails(
    selectedOrder || {},
  );
  const hasPendingSelectedOrderCancellationRequest =
    String(selectedOrder?.cancellation?.requestStatus || "").toLowerCase() ===
    "pending";
  const isSelectedOrderWalkInCompleted =
    isManualOrder(selectedOrder || {}) &&
    !Boolean(selectedOrder?.shippingMeta?.deliveryRequired);
  const canSelectedOrderCreateCourier = canCreateCourierConsignment(
    selectedOrder || {},
  );
  const shouldShowSelectedOrderCourierPanel =
    !hasPendingSelectedOrderCancellationRequest &&
    !isSelectedOrderWalkInCompleted &&
    (hasCourierAssignment(selectedOrder || {}) ||
      canSelectedOrderCreateCourier);

  const getTodayIso = () => new Date().toISOString().split("T")[0];

  const resolveOrderDateParams = (df = dateFilter) => {
    if (df.mode === "single" && df.from) {
      return { from: df.from, to: df.from };
    }
    if (df.mode === "range") {
      const p = {};
      if (df.from) p.from = df.from;
      if (df.to) p.to = df.to;
      return p;
    }
    return {};
  };

  useEffect(() => {
    if (!showExportMenu) return undefined;
    const handleOutside = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [showExportMenu]);

  // Fetch orders
  const fetchOrders = async (page = 1) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const dateParams = resolveOrderDateParams(dateFilter);
      const response = await axios.get(`${baseUrl}/orders/admin/all`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          page,
          limit: 20,
          status: statusFilter,
          search: searchTerm,
          ...dateParams,
          _t: Date.now(),
        },
      });

      if (response.data.success) {
        setOrders(response.data.orders);
        setPagination(response.data.pagination);
      } else {
        toast.error("Failed to fetch orders");
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
      toast.error("Error loading orders");
    } finally {
      setLoading(false);
    }
  };

  const handleExportOrders = async (format) => {
    try {
      setExportingOrders(true);
      setShowExportMenu(false);
      const token = localStorage.getItem("token");
      const dateParams = resolveOrderDateParams(dateFilter);
      const response = await axios.get(`${baseUrl}/orders/admin/all`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          page: 1,
          limit: 10000,
          status: statusFilter,
          search: searchTerm,
          ...dateParams,
          _t: Date.now(),
        },
      });

      if (!response.data?.success) {
        toast.error("Failed to fetch orders for export");
        return;
      }

      const list = response.data.orders || [];
      if (!list.length) {
        toast.error("No orders found for the selected filters");
        return;
      }

      exportOrdersList({
        format,
        orders: list,
        filters: {
          status: statusFilter,
          search: searchTerm,
          ...dateParams,
        },
      });
      toast.success(`Exported ${list.length} order(s) as ${format.toUpperCase()}`);
    } catch (error) {
      console.error("handleExportOrders error:", error);
      toast.error("Failed to export orders");
    } finally {
      setExportingOrders(false);
    }
  };

  // Search with debounce. Skip the mount run because the "Initial fetch"
  // effect below already loads the first page; running both used to fire two
  // identical /orders/admin/all requests on every visit.
  const previousFilters = useRef({ searchTerm, statusFilter, dateFilter });
  useEffect(() => {
    const previous = previousFilters.current;
    if (
      previous.searchTerm === searchTerm &&
      previous.statusFilter === statusFilter &&
      previous.dateFilter === dateFilter
    ) {
      return undefined;
    }
    previousFilters.current = { searchTerm, statusFilter, dateFilter };

    const timer = setTimeout(() => {
      fetchOrders(1);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm, statusFilter, dateFilter]);

  // Initial fetch
  useEffect(() => {
    if (user?.userType === "admin") {
      fetchOrders();
    }
  }, [user]);

  // Load admin processing-note templates (not exposed on public settings)
  useEffect(() => {
    if (user?.userType === "admin") {
      dispatch(loadAdminSettings()).catch(() => {});
    }
  }, [dispatch, user?.userType]);

  const openScheduleModal = (order) => {
    setSelectedOrder(order);
    let initialDate = "";
    if (order?.deliverySchedule?.scheduledDate) {
      const d = new Date(order.deliverySchedule.scheduledDate);
      if (!isNaN(d.getTime())) {
        initialDate = d.toISOString().split("T")[0];
      }
    }
    setScheduleDate(initialDate);
    setScheduleNote(order?.deliverySchedule?.note || "");
    setShowScheduleModal(true);
  };

  const handleSaveSchedule = async (isClearing = false) => {
    if (!selectedOrder?._id || isSavingSchedule) return;

    if (!isClearing && !scheduleDate) {
      toast.error("Please select a scheduled delivery date");
      return;
    }

    try {
      setIsSavingSchedule(true);
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${baseUrl}/orders/admin/${selectedOrder._id}/schedule`,
        {
          isScheduled: !isClearing,
          scheduledDate: isClearing ? null : scheduleDate,
          note: isClearing ? "" : scheduleNote,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
          meta: { skipGlobalButtonLoading: true },
        },
      );

      if (response.data.success) {
        const updatedDeliverySchedule = response.data.deliverySchedule || {
          isScheduled: !isClearing,
          scheduledDate: isClearing ? null : new Date(scheduleDate),
          note: isClearing ? "" : scheduleNote,
          reminderSent: false,
          reminderSentAt: null,
        };

        toast.success(response.data.message || "Schedule updated successfully");

        updateOrderInState(selectedOrder._id, {
          deliverySchedule: updatedDeliverySchedule,
        });

        if (selectedOrder) {
          setSelectedOrder((prev) =>
            prev && prev._id === selectedOrder._id
              ? { ...prev, deliverySchedule: updatedDeliverySchedule }
              : prev,
          );
        }

        setShowScheduleModal(false);
      } else {
        toast.error(response.data.message || "Failed to update schedule");
      }
    } catch (error) {
      console.error("Save schedule error:", error);
      toast.error(
        getRequestErrorMessage(error, "Failed to update delivery schedule"),
      );
    } finally {
      setIsSavingSchedule(false);
    }
  };

  const insertProcessingNote = (text) => {
    if (!String(text || "").trim()) return;
    setStatusNotes((prev) =>
      prev && String(prev).trim()
        ? `${String(prev).replace(/\s+$/, "")}\n${text}`
        : text,
    );
  };

  // Handle inline quick status change from orders table
  const handleInlineStatusChange = async (order, newStatus) => {
    if (!order?._id || !newStatus || order.orderStatus === newStatus) return;

    try {
      setUpdatingOrderId(order._id);
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${baseUrl}/orders/admin/${order._id}/status`,
        {
          status: newStatus,
          notes: `Status changed to ${newStatus} from orders list`,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
          meta: { skipGlobalButtonLoading: true },
        },
      );

      if (response.data?.success) {
        const updatedOrder = response.data?.order || {};
        const updatedStatus =
          updatedOrder.orderStatus || updatedOrder.status || newStatus;
        const updatedPaymentStatus =
          updatedOrder.paymentStatus || order.paymentStatus;

        toast.success(`Order status updated to ${updatedStatus}`);
        updateOrderInState(order._id, {
          orderStatus: updatedStatus,
          paymentStatus: updatedPaymentStatus,
          courier: updatedOrder.courier || order.courier || null,
          deliverySchedule:
            updatedOrder.deliverySchedule || order.deliverySchedule || null,
          adminNotes: updatedOrder.adminNotes || order.adminNotes || "",
          statusTimeline: Array.isArray(updatedOrder.statusTimeline)
            ? updatedOrder.statusTimeline
            : order.statusTimeline,
          cancellation: updatedOrder.cancellation || order.cancellation,
          cancellationRequest:
            updatedOrder.cancellationRequest || order.cancellationRequest,
        });
      } else {
        toast.error(response.data?.message || "Failed to update status");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error(getRequestErrorMessage(error, "Failed to update status"));
    } finally {
      setUpdatingOrderId("");
    }
  };

  // Handle proceed to next step
  const handleProceed = async () => {
    if (
      !selectedOrder ||
      isStatusUpdating ||
      isPaymentStatusUpdating ||
      isCancellingOrder
    )
      return;

    if (!canProceedToNextStatus(selectedOrder.orderStatus)) {
      toast.error("No next status available for this order");
      return;
    }

    const nextStatus = getNextStatus(selectedOrder.orderStatus);

    try {
      setIsStatusUpdating(true);
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${baseUrl}/orders/admin/${selectedOrder._id}/status`,
        {
          status: nextStatus,
          notes: statusNotes || `Status updated to ${nextStatus}`,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
          meta: { skipGlobalButtonLoading: true },
        },
      );

      if (response.data.success) {
        const updatedOrder = response.data?.order || {};
        const updatedStatus =
          updatedOrder.orderStatus || updatedOrder.status || nextStatus;
        const updatedPaymentStatus =
          updatedOrder.paymentStatus || selectedOrder.paymentStatus;

        toast.success(`Order status updated to ${updatedStatus}`);
        updateOrderInState(selectedOrder._id, {
          orderStatus: updatedStatus,
          paymentStatus: updatedPaymentStatus,
          courier: updatedOrder.courier || selectedOrder.courier || null,
          adminNotes: updatedOrder.adminNotes || selectedOrder.adminNotes || "",
          statusTimeline: Array.isArray(updatedOrder.statusTimeline)
            ? updatedOrder.statusTimeline
            : selectedOrder.statusTimeline,
          cancellation: updatedOrder.cancellation || selectedOrder.cancellation,
          cancellationRequest:
            updatedOrder.cancellationRequest ||
            selectedOrder.cancellationRequest,
        });

        setShowStatusModal(false);
        setStatusNotes("");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Failed to update status");
    } finally {
      setIsStatusUpdating(false);
    }
  };

  // Handle cancel order
  const handleCancelOrder = async () => {
    if (
      !selectedOrder ||
      isStatusUpdating ||
      isPaymentStatusUpdating ||
      isCancellingOrder
    )
      return;
    if (!canAdminCancelOrder(selectedOrder)) {
      toast.error(
        "Order cancellation is only available while the order is pending",
      );
      return;
    }

    if (!String(statusNotes || "").trim()) {
      toast.error("Please enter a cancellation reason");
      return;
    }

    try {
      setIsCancellingOrder(true);
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${baseUrl}/orders/admin/${selectedOrder._id}/status`,
        {
          status: "cancelled",
          notes: statusNotes || "Order cancelled by admin",
        },
        {
          headers: { Authorization: `Bearer ${token}` },
          meta: { skipGlobalButtonLoading: true },
        },
      );

      if (response.data.success) {
        const updatedOrder = response.data?.order || {};
        const updatedStatus =
          updatedOrder.orderStatus || updatedOrder.status || "cancelled";
        const updatedPaymentStatus =
          updatedOrder.paymentStatus || selectedOrder.paymentStatus || "failed";

        toast.success("Order cancelled successfully");
        updateOrderInState(selectedOrder._id, {
          orderStatus: updatedStatus,
          paymentStatus: updatedPaymentStatus,
          courier: updatedOrder.courier || selectedOrder.courier || null,
          adminNotes: updatedOrder.adminNotes || selectedOrder.adminNotes || "",
          statusTimeline: Array.isArray(updatedOrder.statusTimeline)
            ? updatedOrder.statusTimeline
            : selectedOrder.statusTimeline,
          cancellation: updatedOrder.cancellation || selectedOrder.cancellation,
          cancellationRequest:
            updatedOrder.cancellationRequest ||
            selectedOrder.cancellationRequest,
        });

        setShowCancelConfirm(false);
        setShowStatusModal(false);
        setCancelConfirmMode("direct");
        setStatusNotes("");
      }
    } catch (error) {
      console.error("Error cancelling order:", error);
      toast.error("Failed to cancel order");
    } finally {
      setIsCancellingOrder(false);
    }
  };

  const handleUpdatePaymentStatus = async (nextPaymentStatus) => {
    if (!selectedOrder?._id || !canManuallyManagePayment(selectedOrder)) return;

    try {
      setIsPaymentStatusUpdating(true);
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${baseUrl}/orders/admin/${selectedOrder._id}/payment-status`,
        {
          paymentStatus: nextPaymentStatus,
          notes:
            statusNotes || `Payment status updated to ${nextPaymentStatus}`,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
          meta: { skipGlobalButtonLoading: true },
        },
      );

      if (!response.data?.success) {
        toast.error(
          response.data?.message || "Failed to update payment status",
        );
        return;
      }

      const updatedOrder = response.data?.order || {};
      const updatedPaymentStatus =
        updatedOrder.paymentStatus ||
        nextPaymentStatus ||
        selectedOrder.paymentStatus;

      toast.success(`Payment status updated to ${updatedPaymentStatus}`);

      updateOrderInState(selectedOrder._id, {
        orderStatus: updatedOrder.orderStatus || selectedOrder.orderStatus,
        paymentStatus: updatedPaymentStatus,
        courier: updatedOrder.courier || selectedOrder.courier || null,
        adminNotes: updatedOrder.adminNotes || selectedOrder.adminNotes || "",
        statusTimeline: Array.isArray(updatedOrder.statusTimeline)
          ? updatedOrder.statusTimeline
          : selectedOrder.statusTimeline,
        cancellation: updatedOrder.cancellation || selectedOrder.cancellation,
        cancellationRequest:
          updatedOrder.cancellationRequest || selectedOrder.cancellationRequest,
      });
    } catch (error) {
      console.error("Error updating payment status:", error);
      toast.error(
        error.response?.data?.message || "Failed to update payment status",
      );
    } finally {
      setIsPaymentStatusUpdating(false);
    }
  };

  const handleReviewCancellationRequest = async (action) => {
    if (!selectedOrder?._id) return;

    try {
      setCancellationReviewAction(action);
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${baseUrl}/orders/admin/${selectedOrder._id}/cancellation`,
        {
          action,
          notes: statusNotes || "",
        },
        {
          headers: { Authorization: `Bearer ${token}` },
          meta: { skipGlobalButtonLoading: true },
        },
      );

      if (!response.data?.success) {
        toast.error(
          response.data?.message || "Failed to review cancellation request",
        );
        return;
      }

      toast.success(
        response.data?.message ||
          (action === "approve"
            ? "Cancellation request approved"
            : "Cancellation request rejected"),
      );
      setShowStatusModal(false);
      setStatusNotes("");
      await fetchOrders(pagination.currentPage || 1);
    } catch (error) {
      console.error("Review cancellation request error:", error);
      toast.error(
        error.response?.data?.message ||
          "Failed to review cancellation request",
      );
    } finally {
      setCancellationReviewAction("");
    }
  };

  const handleReviewReturnRequest = async (action) => {
    if (!selectedOrder?._id || !action) return;

    try {
      setIsReviewingReturn(true);
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${baseUrl}/orders/admin/${selectedOrder._id}/return`,
        {
          action,
          notes: returnReviewNotes || "",
        },
        {
          headers: { Authorization: `Bearer ${token}` },
          meta: { skipGlobalButtonLoading: true },
        },
      );

      if (!response.data?.success) {
        toast.error(
          response.data?.message || "Failed to review return request",
        );
        return;
      }

      toast.success(
        response.data?.message ||
          (action === "approve"
            ? "Return request approved"
            : "Return request rejected"),
      );

      const updated = response.data?.order;
      if (updated) {
        setSelectedOrder(updated);
        updateOrderInState(selectedOrder._id, updated);
      }
      setReturnReviewNotes("");
      await fetchOrders(pagination.currentPage || 1);
    } catch (error) {
      console.error("Review return request error:", error);
      toast.error(
        error.response?.data?.message ||
          "Failed to review return request",
      );
    } finally {
      setIsReviewingReturn(false);
    }
  };

  // Copy order number
  const copyOrderNumber = (orderNumber) => {
    navigator.clipboard.writeText(orderNumber);
    toast.success("Order number copied!");
  };

  // View order details
  const viewOrderDetails = (order) => {
    lastCourierModalOrderIdRef.current = "";
    setSelectedCourierProviderKey("");
    setCourierActionMessage("");
    setSelectedOrder(order);
    setShowDetailsModal(true);
  };

  useEffect(() => {
    if (!showDetailsModal || !selectedOrder) return;

    const currentOrderId = String(selectedOrder._id || "");
    const orderChanged = lastCourierModalOrderIdRef.current !== currentOrderId;
    lastCourierModalOrderIdRef.current = currentOrderId;

    if (
      !orderChanged &&
      selectedCourierProviderKey &&
      activeCourierProviders.some(
        (provider) => provider.courierKey === selectedCourierProviderKey,
      )
    ) {
      return;
    }

    const currentCourier = selectedOrder.courier || {};
    const currentProviderKey = String(currentCourier.providerKey || "")
      .trim()
      .toLowerCase();
    const currentProviderName = String(currentCourier.providerName || "")
      .trim()
      .toLowerCase();
    const matchedProvider =
      activeCourierProviders.find(
        (provider) => provider.courierKey === currentProviderKey,
      ) ||
      activeCourierProviders.find(
        (provider) =>
          String(provider.providerName || "")
            .trim()
            .toLowerCase() === currentProviderName,
      ) ||
      activeCourierProviders[0] ||
      null;

    setSelectedCourierProviderKey((prev) => {
      if (
        !orderChanged &&
        activeCourierProviders.some((provider) => provider.courierKey === prev)
      ) {
        return prev;
      }
      return matchedProvider?.courierKey || "";
    });
  }, [
    activeCourierProviders,
    selectedOrder,
    showDetailsModal,
    selectedCourierProviderKey,
    selectedOrder?.courier?.providerKey,
    selectedOrder?.courier?.providerName,
  ]);

  const openDeleteOrderConfirm = (order) => {
    setSelectedOrder(order);
    setShowDeleteConfirm(true);
  };

  const openCancelConfirmation = (order, mode = "direct") => {
    setSelectedOrder(order);
    setCancelConfirmMode(mode);
    setStatusNotes("");
    setShowCancelConfirm(true);
  };

  const updateOrderInState = (orderId, patch = {}) => {
    setOrders((prev) =>
      prev.map((order) =>
        order._id === orderId
          ? {
              ...order,
              ...patch,
              customer: getOrderCustomerProfile({
                ...order,
                ...patch,
              }),
            }
          : order,
      ),
    );

    setSelectedOrder((prev) =>
      prev && prev._id === orderId
        ? {
            ...prev,
            ...patch,
            customer: getOrderCustomerProfile({
              ...prev,
              ...patch,
            }),
          }
        : prev,
    );
  };

  const handleGenerateCourierConsignment = async () => {
    if (!selectedOrder?._id) return;

    const courierProviderKey = resolveCourierProviderKeyForOrder(selectedOrder);

    if (!courierProviderKey) {
      toast.error("No active courier provider is configured");
      return;
    }

    try {
      setCourierAction("generate");
      setCourierActionMessage("");
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${baseUrl}/orders/admin/${selectedOrder._id}/courier/consignment`,
        { courierProviderKey },
        {
          headers: { Authorization: `Bearer ${token}` },
          meta: { skipGlobalButtonLoading: true },
        },
      );

      if (!response.data?.success) {
        const message =
          response.data?.message || "Failed to generate consignment";
        setCourierActionMessage(message);
        toast.error(message);
        return;
      }

      const updatedOrder = response.data?.order || {};
      updateOrderInState(selectedOrder._id, {
        orderStatus:
          updatedOrder.orderStatus ||
          updatedOrder.status ||
          selectedOrder.orderStatus,
        paymentStatus:
          updatedOrder.paymentStatus || selectedOrder.paymentStatus,
        courier: updatedOrder.courier || selectedOrder.courier || null,
        cancellation: updatedOrder.cancellation || selectedOrder.cancellation,
        cancellationRequest:
          updatedOrder.cancellationRequest || selectedOrder.cancellationRequest,
        statusTimeline: Array.isArray(updatedOrder.statusTimeline)
          ? updatedOrder.statusTimeline
          : selectedOrder.statusTimeline,
      });

      toast.success(response.data?.message || "Courier consignment generated");
      if (response.data?.warning) {
        toast(response.data.warning, { icon: "i" });
      }
    } catch (error) {
      console.error("Generate courier consignment error:", error);
      const message = getRequestErrorMessage(
        error,
        "Failed to generate consignment",
      );
      setCourierActionMessage(message);
      toast.error(message);
    } finally {
      setCourierAction("");
    }
  };

  const handleSyncCourierTracking = async () => {
    if (!selectedOrder?._id) return;

    try {
      setCourierAction("sync");
      setCourierActionMessage("");
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${baseUrl}/orders/admin/${selectedOrder._id}/courier/sync`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
          meta: { skipGlobalButtonLoading: true },
        },
      );

      if (!response.data?.success) {
        const message =
          response.data?.message || "Failed to sync courier tracking";
        setCourierActionMessage(message);
        toast.error(message);
        return;
      }

      const updatedOrder = response.data?.order || {};
      updateOrderInState(selectedOrder._id, {
        orderStatus: updatedOrder.orderStatus || selectedOrder.orderStatus,
        paymentStatus:
          updatedOrder.paymentStatus || selectedOrder.paymentStatus,
        courier: updatedOrder.courier || selectedOrder.courier || null,
        statusTimeline: Array.isArray(updatedOrder.statusTimeline)
          ? updatedOrder.statusTimeline
          : selectedOrder.statusTimeline,
      });

      toast.success(response.data?.message || "Courier tracking synced");
    } catch (error) {
      console.error("Sync courier tracking error:", error);
      const message = getRequestErrorMessage(
        error,
        "Failed to sync courier tracking",
      );
      setCourierActionMessage(message);
      toast.error(message);
    } finally {
      setCourierAction("");
    }
  };

  const handlePrintCourierLabel = async () => {
    if (!selectedOrder?._id) return;

    try {
      setCourierAction("print");
      setCourierActionMessage("");
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${baseUrl}/orders/admin/${selectedOrder._id}/courier/label`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (!response.data?.success || !response.data?.label) {
        const message =
          response.data?.message || "Failed to load courier label";
        setCourierActionMessage(message);
        toast.error(message);
        return;
      }

      const label = response.data.label;

      const printContent = `
      <html>
        <head>
          <title>Courier Label - ${label.orderNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 18px; color: #111; }
            .card { border: 1px solid #ddd; border-radius: 8px; padding: 16px; }
            .row { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 8px; }
            .label { font-size: 12px; color: #666; }
            .value { font-size: 14px; font-weight: 600; }
            .title { font-size: 18px; margin: 0 0 12px 0; }
            .muted { font-size: 12px; color: #666; }
            .items { margin-top: 10px; border-top: 1px solid #eee; padding-top: 10px; }
            @media print { body { margin: 0; } }
          </style>
        </head>
        <body>
          <div class="card">
            <h2 class="title">Courier Label</h2>
            <div class="row">
              <div>
                <div class="label">Order Number</div>
                <div class="value">${label.orderNumber || "-"}</div>
              </div>
              <div>
                <div class="label">Courier</div>
                <div class="value">${label.courierProvider || "-"}</div>
              </div>
            </div>
            <div class="row">
              <div>
                <div class="label">Consignment ID</div>
                <div class="value">${label.consignmentId || "-"}</div>
              </div>
              <div>
                <div class="label">Tracking No</div>
                <div class="value">${label.trackingNumber || "-"}</div>
              </div>
            </div>
            <div class="row">
              <div>
                <div class="label">Customer</div>
                <div class="value">${label.customer?.name || "-"}</div>
              </div>
              <div>
                <div class="label">Phone</div>
                <div class="value">${label.customer?.phone || "-"}</div>
              </div>
            </div>
            <div class="row">
              <div>
                <div class="label">Address</div>
                <div class="value">
                  ${label.customer?.address || "-"}, ${label.customer?.city || "-"}, ${label.customer?.district || "-"}
                </div>
              </div>
            </div>
            <div class="row">
              <div>
                <div class="label">Amount to Collect</div>
                <div class="value">${Number(label.amountToCollect || 0).toFixed(2)} Tk</div>
              </div>
            </div>
            <div class="items">
              <div class="label">Items</div>
              ${(Array.isArray(label.items) ? label.items : [])
                .map(
                  (item) =>
                    `<div class="muted">${item.title || "Product"} x${Number(item.quantity || 0)}</div>`,
                )
                .join("")}
            </div>
          </div>
        </body>
      </html>
      `;

      const queued = printHtmlDocument(
        `Courier Label ${label.orderNumber || selectedOrder.orderNumber || ""}`,
        printContent,
      );
      if (queued) {
        toast.success("Courier label prepared for printing");
      }
    } catch (error) {
      console.error("Print courier label error:", error);
      const message = getRequestErrorMessage(
        error,
        "Failed to print courier label",
      );
      setCourierActionMessage(message);
      toast.error(message);
    } finally {
      setCourierAction("");
    }
  };

  const handleDeleteOrder = async () => {
    if (
      !selectedOrder?._id ||
      isStatusUpdating ||
      isPaymentStatusUpdating ||
      isCancellingOrder ||
      isDeletingOrder ||
      courierAction !== ""
    )
      return;

    if (!canAdminDeleteOrder(selectedOrder)) {
      toast.error(
        "Orders can only be deleted while pending or after cancellation/return",
      );
      return;
    }

    try {
      setIsDeletingOrder(true);
      const token = localStorage.getItem("token");
      const response = await axios.delete(
        `${baseUrl}/orders/admin/${selectedOrder._id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          meta: { skipGlobalButtonLoading: true },
        },
      );

      if (!response.data?.success) {
        toast.error(response.data?.message || "Failed to delete order");
        return;
      }

      toast.success(response.data?.message || "Order deleted successfully");
      setShowDeleteConfirm(false);
      setShowDetailsModal(false);
      setShowStatusModal(false);
      setShowCancelConfirm(false);
      setCancelConfirmMode("direct");
      setSelectedOrder(null);
      await fetchOrders(pagination.currentPage || 1);
    } catch (error) {
      console.error("Delete order error:", error);
      toast.error(getRequestErrorMessage(error, "Failed to delete order"));
    } finally {
      setIsDeletingOrder(false);
    }
  };

  const openInvoiceModal = (order) => {
    setOpenActionMenuId("");
    setInvoiceOrder(order);
    setShowInvoiceModal(true);
  };

  const openLabelModal = (order) => {
    setOpenActionMenuId("");
    setLabelOrder(order);
    setShowLabelModal(true);
  };

  const openDispatchCourierModal = (order) => {
    setOpenActionMenuId("");
    setCourierActionMessage("");
    setCourierModalOrder(order);
    setDispatchCourierKey(resolveCourierProviderKeyForOrder(order));
    setShowCourierModal(true);
  };

  const handleMarkPaidQuick = async (order) => {
    if (!order?._id || isPaymentStatusUpdating) return;
    if (!canManuallyManagePayment(order)) {
      toast.error("Payment can only be managed manually for this order");
      return;
    }

    try {
      setIsPaymentStatusUpdating(true);
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${baseUrl}/orders/admin/${order._id}/payment-status`,
        { paymentStatus: "completed", notes: "Payment completed from order list" },
        {
          headers: { Authorization: `Bearer ${token}` },
          meta: { skipGlobalButtonLoading: true },
        },
      );

      if (!response.data?.success) {
        toast.error(response.data?.message || "Failed to update payment status");
        return;
      }

      const updatedPaymentStatus =
        response.data?.order?.paymentStatus || "completed";
      toast.success(`Payment status updated to ${updatedPaymentStatus}`);
      updateOrderInState(order._id, {
        paymentStatus: updatedPaymentStatus,
        courier: response.data?.order?.courier || order.courier || null,
        adminNotes: response.data?.order?.adminNotes || order.adminNotes || "",
      });
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to update payment status",
      );
    } finally {
      setIsPaymentStatusUpdating(false);
    }
  };

  const handleDispatchToCourier = async (order, providerKey) => {
    const targetProviderKey = String(providerKey || "").trim().toLowerCase();
    if (!order?._id || courierAction) return;

    if (!targetProviderKey) {
      toast.error("Select a courier provider first");
      return;
    }

    const blockReason = getCourierDispatchBlockReason(order);
    if (blockReason) {
      setCourierActionMessage(blockReason);
      toast.error(blockReason);
      return;
    }

    try {
      setCourierAction("generate");
      setCourierActionMessage("");
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${baseUrl}/orders/admin/${order._id}/courier/consignment`,
        { courierProviderKey: targetProviderKey },
        {
          headers: { Authorization: `Bearer ${token}` },
          meta: { skipGlobalButtonLoading: true },
        },
      );

      if (!response.data?.success) {
        const message =
          response.data?.message || "Failed to generate consignment";
        setCourierActionMessage(message);
        toast.error(message);
        return;
      }

      const updatedOrder = response.data?.order || {};
      updateOrderInState(order._id, {
        orderStatus:
          updatedOrder.orderStatus ||
          updatedOrder.status ||
          order.orderStatus,
        paymentStatus: updatedOrder.paymentStatus || order.paymentStatus,
        courier: updatedOrder.courier || order.courier || null,
        adminNotes: updatedOrder.adminNotes || order.adminNotes || "",
        cancellation: updatedOrder.cancellation || order.cancellation,
        cancellationRequest:
          updatedOrder.cancellationRequest || order.cancellationRequest,
        statusTimeline: Array.isArray(updatedOrder.statusTimeline)
          ? updatedOrder.statusTimeline
          : order.statusTimeline,
      });

      const consignmentId =
        updatedOrder.courier?.consignmentId ||
        updatedOrder.courier?.trackingNumber;
      toast.success(
        response.data?.message ||
          (consignmentId
            ? `Sent to courier — ${consignmentId}`
            : "Courier consignment generated"),
      );
      setShowCourierModal(false);
    } catch (error) {
      console.error("Dispatch to courier error:", error);
      const message = getRequestErrorMessage(
        error,
        "Failed to dispatch order to courier",
      );
      setCourierActionMessage(message);
      toast.error(message);
    } finally {
      setCourierAction("");
    }
  };

  // Get status color & badge styles for dropdown
  const getStatusBadgeStyle = (status) => {
    switch (status) {
      case "pending":
        return "bg-amber-50 text-amber-700 border-amber-200/80 hover:bg-amber-100/70 focus:ring-amber-400";
      case "confirmed":
        return "bg-teal-50 text-teal-700 border-teal-200/80 hover:bg-teal-100/70 focus:ring-teal-400";
      case "processing":
        return "bg-indigo-50 text-indigo-700 border-indigo-200/80 hover:bg-indigo-100/70 focus:ring-indigo-400";
      case "shipped":
        return "bg-purple-50 text-purple-700 border-purple-200/80 hover:bg-purple-100/70 focus:ring-purple-400";
      case "delivered":
        return "bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100/70 focus:ring-emerald-400";
      case "cancelled":
        return "bg-rose-50 text-rose-700 border-rose-200/80 hover:bg-rose-100/70 focus:ring-rose-400";
      case "returned":
        return "bg-orange-50 text-orange-700 border-orange-200/80 hover:bg-orange-100/70 focus:ring-orange-400";
      default:
        return "bg-slate-50 text-slate-700 border-slate-200/80 hover:bg-slate-100 focus:ring-slate-400";
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: "bg-amber-100 text-amber-800",
      confirmed: "bg-teal-100 text-teal-800",
      processing: "bg-indigo-100 text-indigo-800",
      shipped: "bg-purple-100 text-purple-800",
      delivered: "bg-emerald-100 text-emerald-800",
      cancelled: "bg-rose-100 text-rose-800",
      returned: "bg-orange-100 text-orange-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Format date for mobile
  const formatDateMobile = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  // Get payment method display
  const getPaymentMethodDisplay = (order) => {
    const method = formatPaymentMethodLabel(order?.paymentMethod || "");
    const transactionId = order.transactionId || "";

    if (transactionId && transactionId !== "N/A") {
      return `${method} (${transactionId})`;
    }
    return method;
  };

  // Pagination handlers
  const goToPage = (page) => {
    if (page >= 1 && page <= pagination.totalPages) {
      fetchOrders(page);
    }
  };

  const printHtmlDocument = (title, htmlMarkup) => {
    try {
      const normalizedHtml = /^\s*<!doctype/i.test(String(htmlMarkup || ""))
        ? String(htmlMarkup || "")
        : `<!DOCTYPE html>${String(htmlMarkup || "")}`;

      const waitForDocumentImages = (doc, maxWaitMs = 3000) => {
        const images = Array.from(doc?.images || []);
        if (images.length === 0) return Promise.resolve();

        const imagePromises = images.map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise((resolve) => {
            const done = () => resolve();
            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", done, { once: true });
          });
        });

        return Promise.race([
          Promise.all(imagePromises),
          new Promise((resolve) => window.setTimeout(resolve, maxWaitMs)),
        ]);
      };

      const isMobileBrowser =
        typeof navigator !== "undefined" &&
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent || "",
        );

      // On mobile browsers, a dedicated print window avoids hidden-iframe spooler hangs.
      if (isMobileBrowser) {
        const printWindow = window.open("", "_blank");
        if (printWindow && printWindow.document) {
          printWindow.document.open();
          printWindow.document.write(normalizedHtml);
          printWindow.document.close();

          let printed = false;
          const triggerMobilePrint = async () => {
            if (printed) return;
            printed = true;
            try {
              await waitForDocumentImages(printWindow.document);
              printWindow.focus();
              printWindow.print();
            } catch (error) {
              console.error("Mobile print error:", error);
              toast.error("Print dialog could not be opened");
            }
          };

          printWindow.addEventListener(
            "afterprint",
            () => {
              window.setTimeout(() => {
                try {
                  printWindow.close();
                } catch {
                  // Ignore cross-window close errors
                }
              }, 300);
            },
            { once: true },
          );

          printWindow.onload = triggerMobilePrint;
          window.setTimeout(triggerMobilePrint, 500);
          return true;
        }
      }

      const existingFrame = document.getElementById("admin-order-print-frame");
      if (existingFrame) {
        existingFrame.remove();
      }

      const iframe = document.createElement("iframe");
      iframe.id = "admin-order-print-frame";
      iframe.setAttribute("title", title || "print-preview");
      iframe.style.position = "fixed";
      iframe.style.left = "-9999px";
      iframe.style.top = "-9999px";
      iframe.style.width = "1px";
      iframe.style.height = "1px";
      iframe.style.border = "0";
      iframe.style.pointerEvents = "none";
      document.body.appendChild(iframe);

      const frameWindow = iframe.contentWindow;
      const frameDocument = frameWindow?.document;

      if (!frameWindow || !frameDocument) {
        iframe.remove();
        toast.error("Unable to prepare the print document");
        return false;
      }

      let hasPrinted = false;
      let fallbackCleanupTimer = null;
      const cleanup = () => {
        if (fallbackCleanupTimer) {
          window.clearTimeout(fallbackCleanupTimer);
          fallbackCleanupTimer = null;
        }
        window.setTimeout(() => {
          if (iframe.parentNode) {
            iframe.remove();
          }
        }, 1000);
      };

      frameWindow.addEventListener("afterprint", cleanup, { once: true });

      const runPrint = async () => {
        if (hasPrinted) return;
        hasPrinted = true;
        try {
          await waitForDocumentImages(frameDocument);
          await new Promise((resolve) => window.setTimeout(resolve, 150));
          frameWindow.focus();
          frameWindow.print();
        } catch (error) {
          console.error("Print error:", error);
          toast.error("Print dialog could not be opened");
          cleanup();
          return;
        }
        // Keep iframe alive long enough for mobile/Bluetooth print spoolers if afterprint does not fire.
        fallbackCleanupTimer = window.setTimeout(cleanup, 60000);
      };

      iframe.onload = runPrint;
      frameDocument.open();
      frameDocument.write(normalizedHtml);
      frameDocument.close();

      window.setTimeout(runPrint, 900);
      return true;
    } catch (error) {
      console.error("Prepare print document error:", error);
      toast.error("Failed to prepare the print document");
      return false;
    }
  };

  // Print order
  const printOrder = (order) => {
    const customer = getOrderCustomerProfile(order);
    const showPaymentStatus = !isCashOnDeliveryOrder(order);
    const paymentMethodLabel = formatPaymentMethodLabel(order?.paymentMethod);
    const orderTypeLabel = getOrderTypeLabel(order);
    const orderItems = Array.isArray(order?.items) ? order.items : [];
    const escapeHtml = (value) =>
      String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    const printContent = `
      <html>
        <head>
          <title>Invoice ${escapeHtml(formatShortOrderNumber(order.orderNumber))}</title>
          <style>
            * { box-sizing: border-box; }
            @page {
              size: A4;
              margin: 10mm 12mm;
            }
            body {
              margin: 0;
              background: #f1f5f9;
              color: #0f172a;
              font-family: "Inter", "Segoe UI", system-ui, -apple-system, sans-serif;
              font-variant-numeric: tabular-nums;
              -webkit-font-smoothing: antialiased;
            }
            .sheet {
              max-width: 820px;
              margin: 0 auto;
              padding: 20px;
            }
            .invoice {
              background: #ffffff;
              border: 1px solid #e2e8f0;
              border-bottom: 6px solid #13b5c7;
              overflow: hidden;
            }
            .top-header {
              padding: 22px 28px 16px;
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              gap: 20px;
              border-bottom: 1.5px solid #cbd5e1;
            }
            .brand-wrap {
              display: flex;
              align-items: center;
              gap: 12px;
            }
            .brand-logo {
              height: 52px;
              width: auto;
              max-width: 180px;
              object-fit: contain;
            }
            .brand-title {
              font-size: 22px;
              font-weight: 800;
              letter-spacing: 0.04em;
              color: #1e293b;
              margin: 0;
              line-height: 1.1;
            }
            .brand-tagline {
              font-size: 11px;
              font-style: italic;
              color: #64748b;
              margin: 3px 0 0;
            }
            .ribbon-col {
              text-align: right;
              margin-right: -28px;
            }
            .ribbon-wrap {
              position: relative;
              display: inline-block;
            }
            .ribbon-flap {
              position: absolute;
              top: -8px;
              left: 0;
              width: 54px;
              height: 8px;
              background: #475569;
              clip-path: polygon(16px 0, 100% 0, 100% 100%, 0 100%);
            }
            .ribbon {
              background: #13b5c7;
              color: #ffffff;
              padding: 8px 36px 8px 22px;
              font-size: 20px;
              font-weight: 700;
              letter-spacing: 0.08em;
              text-transform: uppercase;
            }
            .inv-no {
              padding-right: 28px;
              margin-top: 6px;
              font-size: 11px;
              font-weight: 700;
              letter-spacing: 0.04em;
              color: #334155;
            }
            .body {
              padding: 18px 28px 18px;
            }
            .parties {
              display: grid;
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 24px;
              padding-bottom: 14px;
              border-bottom: 1px solid #cbd5e1;
              margin-bottom: 14px;
            }
            .party-col-left {
              border-right: 1px solid #e2e8f0;
              padding-right: 20px;
            }
            .party-label {
              font-size: 11px;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 0.08em;
              color: #64748b;
              margin: 0 0 2px;
            }
            .party-name {
              font-size: 15px;
              font-weight: 800;
              color: #13b5c7;
              text-transform: uppercase;
              letter-spacing: 0.02em;
              margin: 0 0 5px;
            }
            .party-line {
              font-size: 11.5px;
              color: #475569;
              line-height: 1.5;
              margin: 0;
            }
            .meta-strip {
              display: grid;
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 8px 28px;
              margin-bottom: 14px;
              padding: 10px 14px;
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 8px;
              font-size: 11.5px;
            }
            .meta-line {
              display: flex;
              justify-content: space-between;
              gap: 12px;
              line-height: 1.4;
            }
            .meta-line span {
              color: #64748b;
              font-weight: 600;
              white-space: nowrap;
            }
            .meta-line strong {
              color: #0f172a;
              font-weight: 600;
              text-align: right;
              word-break: break-word;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 6px;
              background: transparent;
            }
            thead th {
              background: #13b5c7;
              color: #ffffff;
              font-size: 11px;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 0.06em;
              padding: 9px 12px;
              text-align: left;
            }
            th.num, td.num { text-align: right; }
            th.qty, td.qty { text-align: center; width: 78px; }
            tbody td {
              padding: 9px 12px;
              border-bottom: 1px solid #e2e8f0;
              font-size: 12px;
              vertical-align: middle;
              background: transparent;
            }
            tbody tr { break-inside: avoid; page-break-inside: avoid; }
            .item-cell {
              display: flex;
              align-items: center;
              gap: 10px;
            }
            .item-thumb {
              width: 34px;
              height: 34px;
              border-radius: 6px;
              object-fit: cover;
              border: 1px solid #e2e8f0;
              flex-shrink: 0;
            }
            .product-name { font-weight: 700; color: #0f172a; display: block; }
            .product-meta { display: block; margin-top: 2px; font-size: 10.5px; color: #64748b; }
            .bottom-grid {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              gap: 24px;
              margin-top: 16px;
              break-inside: avoid;
              page-break-inside: avoid;
            }
            .notes-box {
              flex: 1;
              font-size: 11.5px;
              color: #475569;
              line-height: 1.5;
            }
            .notes-title {
              font-size: 12px;
              font-weight: 700;
              color: #0f172a;
              margin: 0 0 4px;
            }
            .totals-box {
              width: 240px;
              flex-shrink: 0;
            }
            .total-line {
              display: flex;
              justify-content: space-between;
              font-size: 12px;
              margin-bottom: 5px;
              padding: 0 8px;
              color: #334155;
            }
            .total-line span { font-weight: 700; color: #0f172a; }
            .grand-box {
              margin-top: 8px;
              border: 1.5px solid #0f172a;
              padding: 7px 10px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              font-size: 14px;
              font-weight: 800;
              color: #0f172a;
            }
            .sig-row {
              display: flex;
              justify-content: flex-end;
              margin-top: 18px;
              break-inside: avoid;
              page-break-inside: avoid;
            }
            .sig-block {
              text-align: center;
              min-width: 170px;
            }
            .sig-script {
              font-family: Georgia, "Times New Roman", serif;
              font-style: italic;
              font-size: 18px;
              color: #1e293b;
              border-bottom: 1px solid #94a3b8;
              padding-bottom: 3px;
              margin-bottom: 4px;
            }
            .sig-label {
              font-size: 11px;
              font-weight: 700;
              color: #334155;
            }
            .online-wrap {
              text-align: center;
              margin-top: 14px;
              break-inside: avoid;
              page-break-inside: avoid;
            }
            .online-pill {
              display: inline-block;
              border: 1px solid #334155;
              padding: 4px 16px;
              font-size: 11px;
              font-weight: 700;
              color: #0f172a;
            }
            .online-pill span { color: #13b5c7; }
            .contact-bar {
              margin-top: 10px;
              padding: 10px 28px 14px;
              display: flex;
              flex-wrap: wrap;
              justify-content: center;
              gap: 16px;
              font-size: 10.5px;
              color: #475569;
              border-top: 1px solid #f1f5f9;
            }
            @media print {
              html, body {
                background: #ffffff !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
              .sheet { padding: 0; max-width: 100%; }
              .invoice { border: none; border-bottom: 5px solid #13b5c7; }
            }
          </style>
        </head>
        <body>
          <div class="sheet">
            <div class="invoice">
              <div class="top-header">
                <div class="brand-wrap">
                  ${invoiceBrandLogo ? `<img src="${escapeHtml(invoiceBrandLogo)}" alt="${escapeHtml(invoiceBrandName)}" class="brand-logo" />` : ""}
                  <div>
                    ${!invoiceBrandLogo ? `<h2 class="brand-title">${escapeHtml(invoiceBrandName)}</h2>` : ""}
                    ${invoiceBrandTagline ? `<p class="brand-tagline">${escapeHtml(invoiceBrandTagline)}</p>` : ""}
                  </div>
                </div>
                <div class="ribbon-col">
                  <div class="ribbon-wrap">
                    <div class="ribbon-flap"></div>
                    <div class="ribbon">INVOICE</div>
                  </div>
                  <div class="inv-no">INVOICE NO. #${escapeHtml(formatShortOrderNumber(order.orderNumber))}</div>
                </div>
              </div>

              <div class="body">
                <div class="parties">
                  <div class="party-col-left">
                    <p class="party-label">Supplier</p>
                    <p class="party-name">${escapeHtml(invoiceBrandName)}</p>
                    ${invoiceBrandTagline ? `<p class="party-line">${escapeHtml(invoiceBrandTagline)}</p>` : ""}
                    ${invoiceBrandAddress ? `<p class="party-line">${escapeHtml(invoiceBrandAddress)}</p>` : ""}
                    ${invoiceBrandPhone ? `<p class="party-line">${escapeHtml(invoiceBrandPhone)}</p>` : ""}
                    ${invoiceBrandEmail ? `<p class="party-line">${escapeHtml(invoiceBrandEmail)}</p>` : ""}
                    ${invoiceBrandSiteUrl ? `<p class="party-line">${escapeHtml(formatCompactLink(invoiceBrandSiteUrl))}</p>` : ""}
                  </div>
                  <div>
                    <p class="party-label">Client</p>
                    <p class="party-name">${escapeHtml(customer.name)}</p>
                    <p class="party-line">${escapeHtml(
                      [
                        order?.shippingAddress?.address || "N/A",
                        order?.shippingAddress?.city,
                        order?.shippingAddress?.district,
                        order?.shippingAddress?.postalCode &&
                        String(order.shippingAddress.postalCode).trim().toUpperCase() !== "N/A"
                          ? order.shippingAddress.postalCode
                          : "",
                      ]
                        .filter(Boolean)
                        .join(", "),
                    )}</p>
                    ${customer.phone ? `<p class="party-line">${escapeHtml(customer.phone)}</p>` : ""}
                    ${customer.email ? `<p class="party-line">${escapeHtml(customer.email)}</p>` : ""}
                  </div>
                </div>

                <div class="meta-strip">
                  <div class="meta-line"><span>Payment Method:</span><strong>${escapeHtml(paymentMethodLabel)}</strong></div>
                  <div class="meta-line"><span>Issue Date:</span><strong>${escapeHtml(formatDate(order.createdAt))}</strong></div>
                  <div class="meta-line"><span>Order Number:</span><strong>#${escapeHtml(formatShortOrderNumber(order.orderNumber))}</strong></div>
                  <div class="meta-line"><span>Order Status:</span><strong style="text-transform:capitalize;">${escapeHtml(order.orderStatus || "pending")}</strong></div>
                  ${
                    order?.courier?.consignmentId
                      ? `<div class="meta-line" style="grid-column: span 2 / span 2; border-top: 1px solid #e2e8f0; padding-top: 6px; margin-top: 2px;"><span>Courier:</span><strong>${escapeHtml(
                          `${order.courier.providerName}: ${formatShortCourierId(order.courier.consignmentId)}`,
                        )}</strong></div>`
                      : ""
                  }
                </div>

                <table>
                  <thead>
                    <tr>
                      <th>Item Description</th>
                      <th class="num" style="width:110px;">Price</th>
                      <th class="qty">Quantity</th>
                      <th class="num" style="width:115px;">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${orderItems
                      .map((item) => {
                        const productName =
                          typeof item?.product === "string"
                            ? item.product
                            : item?.product?.title || "Product";
                        const itemImage = toPublicAssetUrl(
                          item?.image || item?.product?.images?.[0] || "",
                        );
                        const displayColor = getOrderItemColorSwatch(item);
                        const meta = [
                          ...getOrderItemVariantLines(item),
                          getOrderItemMetaLine(item),
                        ]
                          .filter(Boolean)
                          .join(" | ");
                        const colorMarkup = displayColor
                          ? `<span style="display:inline-block;width:10px;height:10px;border-radius:999px;border:1px solid #cbd5e1;background-color:${escapeHtml(displayColor)};vertical-align:middle;margin-right:5px;-webkit-print-color-adjust:exact;print-color-adjust:exact;"></span>`
                          : "";
                        const unitPrice = getOrderItemUnitPrice(item);
                        const lineTotal = getOrderItemLineTotal(item);

                        return `
                          <tr>
                            <td>
                              <div class="item-cell">
                                ${itemImage ? `<img src="${escapeHtml(itemImage)}" alt="" class="item-thumb" />` : ""}
                                <div>
                                  <span class="product-name">${escapeHtml(productName)}</span>
                                  ${
                                    meta || colorMarkup
                                      ? `<span class="product-meta">${colorMarkup}${escapeHtml(meta)}</span>`
                                      : ""
                                  }
                                </div>
                              </div>
                            </td>
                            <td class="num">Tk ${unitPrice.toFixed(2)}</td>
                            <td class="qty">${escapeHtml(Number(item?.quantity || 0))}</td>
                            <td class="num"><strong>Tk ${lineTotal.toFixed(2)}</strong></td>
                          </tr>
                        `;
                      })
                      .join("")}
                  </tbody>
                </table>

                <div class="bottom-grid">
                  <div class="notes-box">
                    <p class="notes-title">Notes:-</p>
                    <p style="margin:0;">
                      Thank you for shopping with ${escapeHtml(invoiceBrandName)}!
                      ${order?.notes ? ` ${escapeHtml(order.notes)}` : ""}
                      This is a computer-generated invoice. Keep your order number for tracking and support.
                    </p>
                  </div>

                  <div class="totals-box">
                    <div class="total-line"><span>Subtotal:</span><strong>Tk ${Number(order?.subtotal || 0).toFixed(2)}</strong></div>
                    <div class="total-line"><span>Delivery:</span><strong>${
                      Number(order?.shippingFee || 0) > 0
                        ? `Tk ${Number(order?.shippingFee || 0).toFixed(2)}`
                        : "FREE"
                    }</strong></div>
                    ${
                      Number(order?.discount || 0) > 0
                        ? `<div class="total-line"><span>Discount:</span><strong>-Tk ${Number(
                            order.discount || 0,
                          ).toFixed(2)}</strong></div>`
                        : ""
                    }
                    <div class="grand-box">
                      <span>Total</span>
                      <span>Tk ${Number(order?.total || 0).toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <div class="sig-row">
                  <div class="sig-block">
                    <div class="sig-script">${escapeHtml(invoiceBrandName)}</div>
                    <div class="sig-label">Authorized Signature</div>
                  </div>
                </div>

                ${
                  invoiceBrandSiteUrl
                    ? `<div class="online-wrap"><div class="online-pill">View this invoice online at <span>${escapeHtml(invoiceBrandSiteUrl)}/track-order</span></div></div>`
                    : ""
                }
              </div>

              ${
                invoiceBrandPhone ||
                invoiceBrandEmail ||
                invoiceBrandSiteUrl ||
                invoiceBrandFacebook ||
                invoiceBrandInstagram ||
                invoiceBrandWhatsapp ||
                invoiceBrandYoutube
                  ? `<div class="contact-bar">
                      ${
                        invoiceBrandPhone
                          ? `<span style="display:inline-flex;align-items:center;gap:5px;"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#13b5c7" stroke-width="2.2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>${escapeHtml(invoiceBrandPhone)}</span>`
                          : ""
                      }
                      ${
                        invoiceBrandEmail
                          ? `<span style="display:inline-flex;align-items:center;gap:5px;"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#13b5c7" stroke-width="2.2"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>${escapeHtml(invoiceBrandEmail)}</span>`
                          : ""
                      }
                      ${
                        invoiceBrandSiteUrl
                          ? `<span style="display:inline-flex;align-items:center;gap:5px;"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#13b5c7" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>${escapeHtml(formatCompactLink(invoiceBrandSiteUrl))}</span>`
                          : ""
                      }
                      ${
                        invoiceBrandFacebook
                          ? `<span style="display:inline-flex;align-items:center;gap:5px;"><svg width="11" height="11" viewBox="0 0 24 24" fill="#1877F2"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>${escapeHtml(formatCompactLink(invoiceBrandFacebook))}</span>`
                          : ""
                      }
                      ${
                        invoiceBrandInstagram
                          ? `<span style="display:inline-flex;align-items:center;gap:5px;"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#E4405F" stroke-width="2.2"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>${escapeHtml(formatCompactLink(invoiceBrandInstagram))}</span>`
                          : ""
                      }
                      ${
                        invoiceBrandWhatsapp
                          ? `<span style="display:inline-flex;align-items:center;gap:5px;"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#25D366" stroke-width="2.2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>${escapeHtml(invoiceBrandWhatsapp)}</span>`
                          : ""
                      }
                      ${
                        invoiceBrandYoutube
                          ? `<span style="display:inline-flex;align-items:center;gap:5px;"><svg width="11" height="11" viewBox="0 0 24 24" fill="#FF0000"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>${escapeHtml(formatCompactLink(invoiceBrandYoutube))}</span>`
                          : ""
                      }
                    </div>`
                  : ""
              }
            </div>
          </div>
        </body>
      </html>
    `;

    const queued = printHtmlDocument(
      `Invoice ${order?.orderNumber || "order"}`,
      printContent,
    );
    if (queued) {
      toast.success("Invoice prepared for printing");
    }
  };

  if (user?.userType !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center max-w-md w-full">
          <div className="text-6xl mb-6">🔒</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">
            Admin Access Required
          </h2>
          <p className="text-gray-600 mb-6">
            You need to be an admin to access this page.
          </p>
          <button
            onClick={() => window.history.back()}
            className="px-6 py-3 bg-black text-white rounded-lg font-medium hover:bg-gray-800 transition-colors w-full"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const selectedCustomer = getOrderCustomerProfile(selectedOrder || {});

  return (
    <div className="p-2">
      {/* Filters & Search - Mobile Optimized */}
      <div className="bg-white rounded-xl p-3 sm:p-4 md:p-6 mb-4 sm:mb-6 shadow-sm border border-gray-200">
        <div className="flex flex-col gap-3 sm:gap-4">
          {/* Search */}
          <div className="relative w-full">
            <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm sm:text-base" />
            <input
              type="text"
              placeholder="Search order, phone, email, or transaction..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 sm:pl-10 pr-3 sm:pr-4 py-2 sm:py-2.5 text-sm sm:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
            />
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
            {/* Status Filter */}
            <div className="flex items-center gap-2 min-w-0 w-full lg:w-auto">
              <FiFilter className="text-gray-500 text-sm sm:text-base shrink-0" />
              <div className="min-w-0 flex-1 lg:w-[230px] lg:flex-none">
                <SearchableSelect
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={statusOptions}
                  placeholder="Filter orders"
                  searchable={false}
                  className="min-w-0"
                  buttonClassName="min-h-[48px] rounded-full border-black px-5 py-3 text-[15px] font-medium text-slate-800 shadow-none"
                  menuClassName="rounded-[24px] border-black/10 p-2"
                />
              </div>
            </div>

            {/* Incomplete Orders Shortcut, Export & Stats */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 w-full lg:w-auto">
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent("dashboardTabChange", {
                      detail: { tab: "module-abandoned" },
                    }),
                  );
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-2 sm:px-3.5 sm:py-1.5 text-xs sm:text-sm font-semibold text-amber-800 transition hover:bg-amber-100 hover:border-amber-400 w-full sm:w-auto cursor-pointer"
              >
                <span className="truncate">⚠️ Incomplete Orders</span>
              </button>

              <div className="relative w-full sm:w-auto" ref={exportMenuRef}>
                <button
                  type="button"
                  disabled={exportingOrders}
                  onClick={() => setShowExportMenu((prev) => !prev)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-slate-900 text-white px-3.5 py-2 sm:py-1.5 text-xs sm:text-sm font-semibold transition hover:bg-slate-800 w-full sm:w-auto disabled:opacity-60 cursor-pointer"
                >
                  <FiDownload size={14} className={exportingOrders ? "animate-pulse" : ""} />
                  <span>{exportingOrders ? "Exporting..." : "Export"}</span>
                  <FiChevronDown size={13} />
                </button>
                {showExportMenu && (
                  <div className="absolute right-0 mt-1.5 w-44 bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-40">
                    {[
                      { id: "csv", text: "Export CSV (.csv)" },
                      { id: "excel", text: "Export Excel (.xlsx)" },
                      { id: "pdf", text: "Export PDF (.pdf)" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleExportOrders(opt.id)}
                        className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                      >
                        {opt.text}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="hidden sm:flex items-center gap-4 text-sm">
                <div className="px-3 py-1.5 bg-gray-100 rounded-lg">
                  Total: {pagination.totalOrders}
                </div>
              </div>
            </div>
          </div>

          {/* Date Filter (All Time / Single Day / Date Range) */}
          <div className="flex flex-col md:flex-row md:flex-wrap md:items-center justify-between gap-2 pt-2 border-t border-gray-100">
            <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 shrink-0">
              <FiCalendar size={14} />
              <span>Date Filter:</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full md:w-auto min-w-0">
              <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 bg-gray-100 p-1 rounded-xl w-full sm:w-auto">
                {[
                  { id: "all", label: "All Time" },
                  { id: "single", label: "Single Day" },
                  { id: "range", label: "Date Range" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      const today = getTodayIso();
                      if (opt.id === "all") {
                        setDateFilter({ mode: "all", from: "", to: "" });
                      } else if (opt.id === "single") {
                        const target = dateFilter.from || today;
                        setDateFilter({ mode: "single", from: target, to: target });
                      } else {
                        setDateFilter({
                          mode: "range",
                          from: dateFilter.from || today,
                          to: dateFilter.to || today,
                        });
                      }
                    }}
                    className={`px-2.5 py-1.5 sm:py-1 rounded-lg text-xs font-semibold text-center transition cursor-pointer ${
                      dateFilter.mode === opt.id
                        ? "bg-white text-black shadow-xs"
                        : "text-gray-600 hover:text-black"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {dateFilter.mode === "single" && (
                <div className="flex items-center gap-1.5 w-full sm:w-auto max-w-full">
                  <div className="flex-1 min-w-0 sm:flex-none sm:w-[150px]">
                    <input
                      type="date"
                      value={dateFilter.from}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDateFilter({ mode: "single", from: val, to: val });
                      }}
                      className="w-full px-2.5 py-1.5 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const today = getTodayIso();
                      setDateFilter({ mode: "single", from: today, to: today });
                    }}
                    className="shrink-0 px-2.5 py-1.5 text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl transition cursor-pointer"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setDateFilter({ mode: "all", from: "", to: "" })}
                    className="shrink-0 p-1.5 text-gray-400 hover:text-rose-600 rounded-lg transition cursor-pointer"
                    title="Clear Date Filter"
                  >
                    <FiX size={14} />
                  </button>
                </div>
              )}

              {dateFilter.mode === "range" && (
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] sm:flex sm:items-center gap-1.5 w-full sm:w-auto items-center">
                  <div className="min-w-0 sm:w-[140px]">
                    <input
                      type="date"
                      value={dateFilter.from}
                      max={dateFilter.to || undefined}
                      onChange={(e) =>
                        setDateFilter((prev) => ({ ...prev, from: e.target.value }))
                      }
                      className="w-full px-2 sm:px-2.5 py-1.5 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <span className="text-xs text-gray-400 shrink-0 px-0.5">to</span>
                  <div className="min-w-0 sm:w-[140px]">
                    <input
                      type="date"
                      value={dateFilter.to}
                      min={dateFilter.from || undefined}
                      onChange={(e) =>
                        setDateFilter((prev) => ({ ...prev, to: e.target.value }))
                      }
                      className="w-full px-2 sm:px-2.5 py-1.5 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setDateFilter({ mode: "all", from: "", to: "" })}
                    className="shrink-0 p-1.5 text-gray-400 hover:text-rose-600 rounded-lg transition cursor-pointer"
                    title="Clear Date Filter"
                  >
                    <FiX size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Stats */}
          <div className="sm:hidden flex items-center justify-between text-xs">
            <div className="px-2 py-1 bg-gray-100 rounded">
              Total: {pagination.totalOrders}
            </div>
            <div className="text-gray-500">
              Page {pagination.currentPage}/{pagination.totalPages}
            </div>
          </div>
        </div>
      </div>

      {/* Orders Table - Mobile Optimized */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 sm:p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-black mb-3 sm:mb-4"></div>
            <p className="text-sm sm:text-base text-gray-600">
              Loading orders...
            </p>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-8 sm:p-12 text-center">
            <div className="text-4xl sm:text-5xl mb-4 sm:mb-6">📦</div>
            <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2 sm:mb-3">
              No orders found
            </h3>
            <p className="text-sm sm:text-base text-gray-600 max-w-md mx-auto">
              {searchTerm || statusFilter !== "all"
                ? "Try changing your search or filter"
                : "No orders have been placed yet"}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                      Order #
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                      Payment
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {orders.map((order) => {
                    const customer = getOrderCustomerProfile(order);
                    const showPaymentStatus = !isCashOnDeliveryOrder(order);
                    const orderTypeLabel = getOrderTypeLabel(order);
                    const manualOrder = isManualOrder(order);

                    return (
                      <tr
                        key={order._id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                          <div className="flex items-center gap-2">
                            <span
                              className="font-mono font-semibold text-sm sm:text-base"
                              title={order.orderNumber}
                            >
                              {formatShortOrderNumber(order.orderNumber)}
                            </span>
                            <button
                              onClick={() => copyOrderNumber(order.orderNumber)}
                              className="p-1 hover:bg-gray-200 rounded transition-colors"
                              title="Copy order number"
                            >
                              <FiCopy className="w-3 h-3 sm:w-4 sm:h-4" />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-gray-600">
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                          <div>
                            <div className="font-medium text-gray-900 text-sm sm:text-base">
                              {customer.name}
                            </div>
                            <div className="text-xs sm:text-sm text-gray-500">
                              {customer.email || "No email"}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] ${
                              manualOrder
                                ? "bg-slate-900 text-white"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {orderTypeLabel}
                          </span>
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                          <div className="font-semibold text-gray-900 text-sm sm:text-base">
                            Tk {order.total.toFixed(2)}
                          </div>
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                          <div className="space-y-1">
                            <div className="relative inline-flex items-center">
                              <select
                                value={order.orderStatus}
                                disabled={updatingOrderId === order._id}
                                onChange={(e) =>
                                  handleInlineStatusChange(order, e.target.value)
                                }
                                className={`text-xs font-semibold rounded-full pl-3 pr-7 py-1.5 border shadow-sm cursor-pointer outline-none focus:ring-2 focus:ring-offset-1 appearance-none transition-all duration-150 capitalize ${getStatusBadgeStyle(
                                  order.orderStatus,
                                )} ${updatingOrderId === order._id ? "opacity-60 pointer-events-none" : ""}`}
                              >
                                <option value="pending" className="bg-white text-gray-900 py-1 font-medium">Pending</option>
                                <option value="confirmed" className="bg-white text-gray-900 py-1 font-medium">Confirmed</option>
                                <option value="processing" className="bg-white text-gray-900 py-1 font-medium">Processing</option>
                                <option value="shipped" className="bg-white text-gray-900 py-1 font-medium">Shipped</option>
                                <option value="delivered" className="bg-white text-gray-900 py-1 font-medium">Delivered</option>
                                <option value="cancelled" className="bg-white text-gray-900 py-1 font-medium">Cancelled</option>
                                <option value="returned" className="bg-white text-gray-900 py-1 font-medium">Returned</option>
                              </select>
                              <FiChevronDown className="w-3.5 h-3.5 text-current opacity-70 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                            </div>
                            {order?.deliverySchedule?.isScheduled && (
                              <div
                                className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-semibold text-indigo-700"
                                title={
                                  order.deliverySchedule.note
                                    ? `Note: ${order.deliverySchedule.note}`
                                    : "Delivery Scheduled"
                                }
                              >
                                <FiCalendar className="w-3 h-3 text-indigo-600" />
                                <span>
                                  {order.deliverySchedule.scheduledDate
                                    ? new Date(
                                        order.deliverySchedule.scheduledDate,
                                      ).toLocaleDateString("en-GB")
                                    : "Scheduled"}
                                </span>
                              </div>
                            )}
                            {String(
                              order?.cancellation?.requestStatus || "",
                            ).toLowerCase() === "pending" ? (
                              <div className="inline-block rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                                Cancellation request
                              </div>
                            ) : null}
                            {order?.returnRequest &&
                            order.returnRequest.status !== "none" ? (
                              <div
                                className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  order.returnRequest.status === "approved"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : order.returnRequest.status === "rejected"
                                      ? "bg-rose-50 text-rose-700 border border-rose-200"
                                      : "bg-amber-100 text-amber-800 border border-amber-300 animate-pulse"
                                }`}
                              >
                                {order.returnRequest.status === "pending"
                                  ? "Return Requested"
                                  : order.returnRequest.status === "approved"
                                    ? "Return Approved"
                                    : "Return Rejected"}
                              </div>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4">
                          <div className="text-xs sm:text-sm">
                            <div className="font-medium">
                              {getPaymentMethodDisplay(order)}
                            </div>
                            {showPaymentStatus ? (
                              <div
                                className={`text-xs ${getPaymentStatusTextClass(order.paymentStatus)}`}
                              >
                                {formatPaymentStatusLabel(order.paymentStatus)}
                              </div>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4 text-right relative">
                          <div className="relative inline-block text-left">
                            <button
                              type="button"
                              onClick={(e) => {
                                if (openActionMenuId === order._id) {
                                  setOpenActionMenuId("");
                                  setActionMenuStyle(null);
                                  return;
                                }
                                const rect = e.currentTarget.getBoundingClientRect();
                                const openUpward = window.innerHeight - rect.bottom < 260 && rect.top > 260;
                                setActionMenuStyle({
                                  right: Math.max(12, window.innerWidth - rect.right),
                                  ...(openUpward
                                    ? { bottom: window.innerHeight - rect.top + 6 }
                                    : { top: rect.bottom + 6 }),
                                });
                                setOpenActionMenuId(order._id);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 shadow-sm focus:outline-none transition-colors"
                            >
                              <span>Action</span>
                              <FiChevronDown
                                className={`w-3.5 h-3.5 text-gray-500 transition-transform ${
                                  openActionMenuId === order._id
                                    ? "rotate-180"
                                    : ""
                                }`}
                              />
                            </button>

                            {openActionMenuId === order._id ? (
                              <>
                                <div
                                  className="fixed inset-0 z-40"
                                  onClick={() => setOpenActionMenuId("")}
                                />
                                <div style={actionMenuStyle || undefined} className="fixed w-52 rounded-xl shadow-xl bg-white ring-1 ring-black/10 z-50 py-1 divide-y divide-gray-100">
                                  <div className="py-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenActionMenuId("");
                                        viewOrderDetails(order);
                                      }}
                                      className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                                    >
                                      <FiEye className="w-3.5 h-3.5 text-gray-400" />
                                      View Details
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openInvoiceModal(order)}
                                      className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                                    >
                                      <FiPrinter className="w-3.5 h-3.5 text-gray-400" />
                                      Invoice
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openLabelModal(order)}
                                      className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                                    >
                                      <FiTag className="w-3.5 h-3.5 text-gray-400" />
                                      Label
                                    </button>
                                  </div>

                                  <div className="py-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenActionMenuId("");
                                        openScheduleModal(order);
                                      }}
                                      className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                                    >
                                      <FiCalendar className="w-3.5 h-3.5 text-gray-400" />
                                      Set Schedule
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openDispatchCourierModal(order)
                                      }
                                      className="w-full text-left px-4 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 flex items-center gap-2"
                                    >
                                      <FiTruck className="w-3.5 h-3.5 text-emerald-600" />
                                      Send to Courier
                                    </button>
                                  </div>

                                  <div className="py-1">
                                    {canManuallyManagePayment(order) ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenActionMenuId("");
                                          handleMarkPaidQuick(order);
                                        }}
                                        className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                                      >
                                        <FiCheckCircle className="w-3.5 h-3.5 text-gray-400" />
                                        Pay Due
                                      </button>
                                    ) : null}
                                    {canAdminDeleteOrder(order) ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenActionMenuId("");
                                          openDeleteOrderConfirm(order);
                                        }}
                                        className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2"
                                      >
                                        <FiTrash2 className="w-3.5 h-3.5 text-red-500" />
                                        Delete
                                      </button>
                                    ) : null}
                                  </div>
                                </div>
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="sm:hidden divide-y divide-gray-200">
              {orders.map((order) => {
                const customer = getOrderCustomerProfile(order);
                const showPaymentStatus = !isCashOnDeliveryOrder(order);
                const orderTypeLabel = getOrderTypeLabel(order);
                const manualOrder = isManualOrder(order);

                return (
                  <div key={order._id} className="p-3 hover:bg-gray-50">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className="font-mono font-semibold text-sm"
                            title={order.orderNumber}
                          >
                            {formatShortOrderNumber(order.orderNumber)}
                          </span>
                          <button
                            onClick={() => copyOrderNumber(order.orderNumber)}
                            className="p-0.5 hover:bg-gray-200 rounded"
                            title="Copy order number"
                          >
                            <FiCopy className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="text-xs text-gray-500">
                          {formatDateMobile(order.createdAt)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-sm">
                          Tk {order.total.toFixed(2)}
                        </div>
                        <div className="relative inline-flex items-center">
                          <select
                            value={order.orderStatus}
                            disabled={updatingOrderId === order._id}
                            onChange={(e) =>
                              handleInlineStatusChange(order, e.target.value)
                            }
                            className={`text-[11px] font-semibold rounded-full pl-2.5 pr-6 py-1 border shadow-xs cursor-pointer outline-none focus:ring-2 focus:ring-offset-1 appearance-none transition-all duration-150 capitalize ${getStatusBadgeStyle(
                              order.orderStatus,
                            )} ${updatingOrderId === order._id ? "opacity-60 pointer-events-none" : ""}`}
                          >
                            <option value="pending" className="bg-white text-gray-900 py-1 font-medium">Pending</option>
                            <option value="confirmed" className="bg-white text-gray-900 py-1 font-medium">Confirmed</option>
                            <option value="processing" className="bg-white text-gray-900 py-1 font-medium">Processing</option>
                            <option value="shipped" className="bg-white text-gray-900 py-1 font-medium">Shipped</option>
                            <option value="delivered" className="bg-white text-gray-900 py-1 font-medium">Delivered</option>
                            <option value="cancelled" className="bg-white text-gray-900 py-1 font-medium">Cancelled</option>
                            <option value="returned" className="bg-white text-gray-900 py-1 font-medium">Returned</option>
                          </select>
                          <FiChevronDown className="w-3 h-3 text-current opacity-70 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
                        </div>
                        {order?.deliverySchedule?.isScheduled && (
                          <div
                            className="mt-1 inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-semibold text-indigo-700"
                            title={
                              order.deliverySchedule.note
                                ? `Note: ${order.deliverySchedule.note}`
                                : "Delivery Scheduled"
                            }
                          >
                            <FiCalendar className="w-2.5 h-2.5 text-indigo-600" />
                            <span>
                              {order.deliverySchedule.scheduledDate
                                ? new Date(
                                    order.deliverySchedule.scheduledDate,
                                  ).toLocaleDateString("en-GB")
                                : "Scheduled"}
                            </span>
                          </div>
                        )}
                        {String(
                          order?.cancellation?.requestStatus || "",
                        ).toLowerCase() === "pending" ? (
                          <div className="mt-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                            Cancellation request
                          </div>
                        ) : null}
                        {order?.returnRequest &&
                        order.returnRequest.status !== "none" ? (
                          <div
                            className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              order.returnRequest.status === "approved"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : order.returnRequest.status === "rejected"
                                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                                  : "bg-amber-100 text-amber-800 border border-amber-300 animate-pulse"
                            }`}
                          >
                            {order.returnRequest.status === "pending"
                              ? "Return Requested"
                              : order.returnRequest.status === "approved"
                                ? "Return Approved"
                                : "Return Rejected"}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="mb-2">
                      <div className="font-medium text-xs text-gray-900">
                        {customer.name}
                      </div>
                      <div className="text-xs text-gray-500 truncate">
                        {customer.email || "No email"}
                      </div>
                    </div>

                    <div className="flex justify-between items-center">
                      <div className="text-xs">
                        <div className="mb-1">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] ${
                              manualOrder
                                ? "bg-slate-900 text-white"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {orderTypeLabel}
                          </span>
                        </div>
                        <div className="font-medium truncate max-w-30">
                          {getPaymentMethodDisplay(order)}
                        </div>
                        {showPaymentStatus ? (
                          <div
                            className={getPaymentStatusTextClass(
                              order.paymentStatus,
                            )}
                          >
                            {formatPaymentStatusLabel(order.paymentStatus)}
                          </div>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1">
                        {canAdminDeleteOrder(order) ? (
                          <button
                            onClick={() => openDeleteOrderConfirm(order)}
                            className="p-1.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200"
                            title="Delete Order"
                          >
                            <FiTrash2 className="w-3 h-3" />
                          </button>
                        ) : null}
                        <button
                          onClick={() => viewOrderDetails(order)}
                          className="p-1.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                          title="View Details"
                        >
                          <FiEye className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => openScheduleModal(order)}
                          className={`p-1.5 rounded-lg ${
                            order.deliverySchedule?.isScheduled
                              ? "bg-indigo-600 text-white hover:bg-indigo-700"
                              : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                          }`}
                          title="Delivery Schedule"
                        >
                          <FiCalendar className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination - Responsive */}
            {pagination.totalPages > 1 && (
              <div className="px-3 sm:px-6 py-3 sm:py-4 border-t border-gray-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
                  <div className="text-xs sm:text-sm text-gray-700 text-center sm:text-left">
                    Showing page {pagination.currentPage} of{" "}
                    {pagination.totalPages}
                  </div>
                  <div className="flex items-center justify-center gap-1 sm:gap-2">
                    <button
                      onClick={() => goToPage(pagination.currentPage - 1)}
                      disabled={!pagination.hasPrevPage}
                      className={`p-1.5 sm:p-2 rounded-lg text-sm ${
                        pagination.hasPrevPage
                          ? "hover:bg-gray-100 text-gray-700"
                          : "text-gray-400 cursor-not-allowed"
                      }`}
                    >
                      <FiChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>

                    {/* Mobile: Show current page only */}
                    <div className="sm:hidden">
                      <span className="px-3 py-1.5 bg-black text-white text-sm rounded-lg">
                        {pagination.currentPage}
                      </span>
                    </div>

                    {/* Desktop: Show page numbers */}
                    <div className="hidden sm:flex items-center gap-1">
                      {[...Array(Math.min(5, pagination.totalPages))].map(
                        (_, i) => {
                          const pageNum = i + 1;
                          if (
                            pageNum === 1 ||
                            pageNum === pagination.totalPages ||
                            (pageNum >= pagination.currentPage - 1 &&
                              pageNum <= pagination.currentPage + 1)
                          ) {
                            return (
                              <button
                                key={pageNum}
                                onClick={() => goToPage(pageNum)}
                                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-sm ${
                                  pagination.currentPage === pageNum
                                    ? "bg-black text-white"
                                    : "hover:bg-gray-100 text-gray-700"
                                }`}
                              >
                                {pageNum}
                              </button>
                            );
                          }
                          return null;
                        },
                      )}
                      {pagination.totalPages > 5 &&
                        pagination.currentPage < pagination.totalPages - 2 && (
                          <span className="px-2 text-gray-500">...</span>
                        )}
                    </div>

                    <button
                      onClick={() => goToPage(pagination.currentPage + 1)}
                      disabled={!pagination.hasNextPage}
                      className={`p-1.5 sm:p-2 rounded-lg text-sm ${
                        pagination.hasNextPage
                          ? "hover:bg-gray-100 text-gray-700"
                          : "text-gray-400 cursor-not-allowed"
                      }`}
                    >
                      <FiChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Order Details Modal - Responsive */}
      {showDetailsModal && selectedOrder && (
        <div className="fixed inset-0 app-layer-modal flex items-start sm:items-center justify-center p-2 sm:p-4 bg-black/50 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] sm:max-h-[85vh] overflow-y-auto my-auto"
          >
            <div className="p-4 sm:p-6">
              {/* Header */}
              <div className="flex justify-between items-start mb-4 sm:mb-6">
                <div>
                  <h2 className="text-lg sm:text-2xl font-bold text-black">
                    Order Details
                  </h2>
                  <p className="text-sm sm:text-base text-gray-600">
                    {formatShortOrderNumber(selectedOrder.orderNumber)}
                  </p>
                </div>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg text-lg"
                >
                  ✕
                </button>
              </div>

              {/* Order Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
                <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                  <h3 className="font-semibold text-black mb-2 sm:mb-3 text-sm sm:text-base">
                    Customer Information
                  </h3>
                  <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
                    <p>
                      <span className="text-gray-600">Name:</span>{" "}
                      <span className="font-medium">
                        {selectedCustomer.name}
                      </span>
                    </p>
                    <p>
                      <span className="text-gray-600">Email:</span>{" "}
                      <span className="font-medium">
                        {selectedCustomer.email || "N/A"}
                      </span>
                    </p>
                    <p>
                      <span className="text-gray-600">Phone:</span>{" "}
                      <span className="font-medium">
                        {selectedCustomer.phone || "N/A"}
                      </span>
                    </p>
                    <p>
                      <span className="text-gray-600">Account:</span>{" "}
                      <span className="font-medium">
                        {selectedCustomer.accountType || "Registered"}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                  <h3 className="font-semibold text-black mb-2 sm:mb-3 text-sm sm:text-base">
                    Order Information
                  </h3>
                  <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
                    <p>
                      <span className="text-gray-600">Date:</span>{" "}
                      <span className="font-medium">
                        {formatDate(selectedOrder.createdAt)}
                      </span>
                    </p>
                    <p>
                      <span className="text-gray-600">Status:</span>{" "}
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                          selectedOrder.orderStatus,
                        )}`}
                      >
                        {selectedOrder.orderStatus}
                      </span>
                    </p>
                    <p>
                      <span className="text-gray-600">Payment:</span>{" "}
                      <span className="font-medium">
                        {getPaymentMethodDisplay(selectedOrder)}
                      </span>
                    </p>
                    <p>
                      <span className="text-gray-600">Total:</span>{" "}
                      <span className="font-medium">
                        Tk {selectedOrder.total.toFixed(2)}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Delivery Schedule Section in Details Modal */}
              <div className="bg-indigo-50/70 border border-indigo-100 p-3 sm:p-4 rounded-lg mb-4 sm:mb-6">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="font-semibold text-indigo-950 flex items-center gap-2 text-sm sm:text-base">
                    <FiCalendar className="w-4 h-4 text-indigo-600" />
                    Delivery Schedule
                  </h3>
                  <button
                    type="button"
                    onClick={() => openScheduleModal(selectedOrder)}
                    className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition"
                  >
                    {selectedOrder.deliverySchedule?.isScheduled
                      ? "Edit Schedule"
                      : "Set Schedule"}
                  </button>
                </div>
                {selectedOrder.deliverySchedule?.isScheduled ? (
                  <div className="space-y-1.5 text-xs sm:text-sm text-indigo-900">
                    <p>
                      <span className="font-medium text-indigo-700">Scheduled Date:</span>{" "}
                      <strong>
                        {selectedOrder.deliverySchedule.scheduledDate
                          ? new Date(
                              selectedOrder.deliverySchedule.scheduledDate,
                            ).toLocaleDateString("en-GB", {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : "N/A"}
                      </strong>
                    </p>
                    {selectedOrder.deliverySchedule.note ? (
                      <p>
                        <span className="font-medium text-indigo-700">Note:</span>{" "}
                        <span>{selectedOrder.deliverySchedule.note}</span>
                      </p>
                    ) : null}
                    <p>
                      <span className="font-medium text-indigo-700">Reminder Status:</span>{" "}
                      {selectedOrder.deliverySchedule.reminderSent ? (
                        <span className="text-emerald-700 font-semibold">
                          ✓ Alerted on{" "}
                          {selectedOrder.deliverySchedule.reminderSentAt
                            ? new Date(
                                selectedOrder.deliverySchedule.reminderSentAt,
                              ).toLocaleDateString("en-GB")
                            : "schedule date"}
                        </span>
                      ) : (
                        <span className="text-amber-700 font-medium">
                          ⏳ Pending reminder notification on scheduled date
                        </span>
                      )}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">
                    No delivery schedule set for this order. Click &quot;Set Schedule&quot; if the customer requested delivery on a future date.
                  </p>
                )}
              </div>

              {Array.isArray(selectedOrder.statusTimeline) &&
              selectedOrder.statusTimeline.length > 0 ? (
                <div className="bg-gray-50 p-3 sm:p-4 rounded-lg mb-4 sm:mb-6">
                  <h3 className="font-semibold text-black mb-2 sm:mb-3 text-sm sm:text-base">
                    Status Timeline
                  </h3>
                  <div className="space-y-2">
                    {selectedOrder.statusTimeline
                      .slice()
                      .sort(
                        (a, b) =>
                          new Date(a?.changedAt || 0).getTime() -
                          new Date(b?.changedAt || 0).getTime(),
                      )
                      .map((entry, idx) => (
                        <div
                          key={`${entry?.status || "status"}-${idx}`}
                          className="border border-gray-200 bg-white rounded-lg px-3 py-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                                entry?.status,
                              )}`}
                            >
                              {String(entry?.status || "").toUpperCase()}
                            </span>
                            <span className="text-xs text-gray-500">
                              {entry?.changedAt
                                ? new Date(entry.changedAt).toLocaleString()
                                : "N/A"}
                            </span>
                          </div>
                          {entry?.note ? (
                            <p className="text-xs sm:text-sm text-gray-700 mt-1">
                              {entry.note}
                            </p>
                          ) : null}
                        </div>
                      ))}
                  </div>
                </div>
              ) : null}

              {selectedOrder.cancellation ? (
                <div className="bg-gray-50 p-3 sm:p-4 rounded-lg mb-4 sm:mb-6">
                  <h3 className="font-semibold text-black mb-2 sm:mb-3 text-sm sm:text-base">
                    Cancellation Details
                  </h3>
                  <div className="space-y-2 text-xs sm:text-sm">
                    <p>
                      <span className="text-gray-600">Action:</span>{" "}
                      <span className="font-medium">
                        {selectedOrder.cancellation.actionType || "none"}
                      </span>
                    </p>
                    <p>
                      <span className="text-gray-600">Request status:</span>{" "}
                      <span className="font-medium">
                        {selectedOrder.cancellation.requestStatus || "none"}
                      </span>
                    </p>
                    {selectedOrder.cancellation.requestReason ? (
                      <p>
                        <span className="text-gray-600">Reason:</span>{" "}
                        <span className="font-medium">
                          {selectedOrder.cancellation.requestReason}
                        </span>
                      </p>
                    ) : null}
                    {selectedOrder.cancellation.resolutionNote ? (
                      <p>
                        <span className="text-gray-600">Admin note:</span>{" "}
                        <span className="font-medium">
                          {selectedOrder.cancellation.resolutionNote}
                        </span>
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {selectedOrder.returnRequest && selectedOrder.returnRequest.status !== "none" ? (
                <div
                  className={`rounded-lg p-3 sm:p-4 mb-4 sm:mb-6 border ${
                    selectedOrder.returnRequest.status === "approved"
                      ? "bg-emerald-50 border-emerald-200"
                      : selectedOrder.returnRequest.status === "rejected"
                        ? "bg-rose-50 border-rose-200"
                        : "bg-amber-50 border-amber-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <h3 className="font-bold text-black text-sm sm:text-base flex items-center gap-2">
                      <FaTimesCircle
                        className={
                          selectedOrder.returnRequest.status === "approved"
                            ? "text-emerald-600"
                            : selectedOrder.returnRequest.status === "rejected"
                              ? "text-rose-600"
                              : "text-amber-600"
                        }
                      />
                      {selectedOrder.returnRequest.type === "report_issue"
                        ? "Reported Issue / Dispute"
                        : selectedOrder.returnRequest.type === "exchange" ||
                            selectedOrder.returnRequest.type === "replacement"
                          ? "Product Exchange Request (পণ্য পরিবর্তন)"
                          : "Customer Return Request"}
                    </h3>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider ${
                        selectedOrder.returnRequest.status === "approved"
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : selectedOrder.returnRequest.status === "rejected"
                            ? "bg-rose-100 text-rose-800 border border-rose-300"
                            : "bg-amber-100 text-amber-800 border border-amber-300"
                      }`}
                    >
                      {selectedOrder.returnRequest.status === "pending"
                        ? "Pending Review"
                        : selectedOrder.returnRequest.status}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs sm:text-sm">
                    <p>
                      <span className="text-gray-600 font-medium">Type:</span>{" "}
                      <span className="font-semibold capitalize text-black">
                        {selectedOrder.returnRequest.type}
                      </span>
                    </p>
                    <p>
                      <span className="text-gray-600 font-medium">Reason:</span>{" "}
                      <span className="font-semibold text-black">
                        {selectedOrder.returnRequest.reason}
                      </span>
                    </p>

                    {selectedOrder.returnRequest.exchangeItems &&
                    selectedOrder.returnRequest.exchangeItems.length > 0 ? (
                      <div className="mt-2 p-2.5 bg-white/90 rounded border border-gray-200">
                        <span className="font-bold text-xs text-black block mb-1">
                          Exchange Item(s):
                        </span>
                        {selectedOrder.returnRequest.exchangeItems.map((ex, idx) => (
                          <div key={idx} className="text-xs text-gray-800 space-y-0.5">
                            <p className="font-semibold">• {ex.title} (Qty: {ex.quantity || 1})</p>
                            {ex.originalVariant ? (
                              <p className="text-gray-500 text-[11px]">Original: {ex.originalVariant}</p>
                            ) : null}
                            {ex.requestedVariant ? (
                              <p className="text-indigo-700 font-semibold text-[11px]">
                                Requested Replacement: {ex.requestedVariant}
                              </p>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {selectedOrder.returnRequest.description &&
                    (!selectedOrder.returnRequest.exchangeItems ||
                      selectedOrder.returnRequest.exchangeItems.length === 0) ? (
                      <p>
                        <span className="text-gray-600 font-medium">Customer Notes:</span>{" "}
                        <span className="text-gray-800">
                          {selectedOrder.returnRequest.description}
                        </span>
                      </p>
                    ) : null}
                    {selectedOrder.returnRequest.requestedAt ? (
                      <p>
                        <span className="text-gray-600 font-medium">Requested At:</span>{" "}
                        <span className="text-gray-700">
                          {formatDate(selectedOrder.returnRequest.requestedAt)}
                        </span>
                      </p>
                    ) : null}
                    {selectedOrder.returnRequest.resolutionNote ? (
                      <p className="mt-2 p-2 bg-white/80 rounded border border-current/20 text-xs">
                        <span className="font-bold block">Resolution Note:</span>
                        {selectedOrder.returnRequest.resolutionNote}
                      </p>
                    ) : null}
                  </div>

                  {selectedOrder.returnRequest.status === "pending" ? (
                    <div className="mt-4 pt-3 border-t border-amber-200/60">
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Admin Resolution Note (Optional)
                      </label>
                      <input
                        type="text"
                        value={returnReviewNotes}
                        onChange={(e) => setReturnReviewNotes(e.target.value)}
                        placeholder="Add note for customer (e.g. Approved for exchange/pickup)"
                        className="w-full text-xs rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-black mb-3 bg-white"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleReviewReturnRequest("approve")}
                          disabled={isReviewingReturn}
                          className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition disabled:opacity-50"
                        >
                          {isReviewingReturn ? "Processing..." : "Approve Return / Report"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewReturnRequest("reject")}
                          disabled={isReviewingReturn}
                          className="px-4 py-2 bg-rose-600 text-white rounded-lg text-xs font-bold hover:bg-rose-700 transition disabled:opacity-50"
                        >
                          {isReviewingReturn ? "Processing..." : "Reject Request"}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Shipping Address */}
              {selectedOrder.shippingAddress && (
                <div className="bg-gray-50 p-3 sm:p-4 rounded-lg mb-4 sm:mb-6">
                  <h3 className="font-semibold text-black mb-2 sm:mb-3 text-sm sm:text-base">
                    Shipping Address
                  </h3>
                  <div className="space-y-1 text-xs sm:text-sm">
                    <p>{selectedOrder.shippingAddress.address}</p>
                    <p>
                      {selectedOrder.shippingAddress.city},{" "}
                      {selectedOrder.shippingAddress.district}
                    </p>
                    <p>
                      {selectedOrder.shippingAddress.postalCode},{" "}
                      {selectedOrder.shippingAddress.country}
                    </p>
                    <p>
                      Shipping source:{" "}
                      {formatShippingSourceLabel(selectedOrder)}
                    </p>
                  </div>
                </div>
              )}

              {!hasPendingSelectedOrderCancellationRequest ? (
                <div className="bg-gray-50 p-3 sm:p-4 rounded-lg mb-4 sm:mb-6">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <h3 className="font-semibold text-black text-sm sm:text-base">
                      Courier Integration
                    </h3>
                    {selectedOrder.courier?.status &&
                    !/^\d+$/.test(String(selectedOrder.courier.status).trim()) ? (
                      <span className="text-xs text-gray-500">
                        {String(selectedOrder.courier.status).toUpperCase()}
                      </span>
                    ) : null}
                  </div>

                  {!shouldShowSelectedOrderCourierPanel ? (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-800">
                      Prepaid orders must be marked as paid before consignment
                      creation is available. After that, the courier will collect
                      only the delivery charge.
                    </div>
                  ) : (
                    <>
                    <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs sm:text-sm text-emerald-800">
                      <p className="font-semibold">
                        {selectedOrderCourierCollection.label}
                      </p>
                      <p className="mt-1">
                        Amount to collect: Tk{" "}
                        {selectedOrderCourierCollection.amountToCollect.toFixed(
                          2,
                        )}
                        {selectedOrderCourierCollection.isPrepaidSettled
                          ? " (product price already paid)"
                          : ""}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm mb-3">
                      <div>
                        <label className="mb-1 block text-gray-600">
                          Provider:
                        </label>
                        {hasCourierAssignment(selectedOrder) ? (
                          <span className="inline-flex min-h-10 items-center text-sm font-medium text-black">
                            {selectedOrder.courier?.providerName ||
                              "Assigned provider"}
                          </span>
                        ) : (
                          <SearchableSelect
                            value={selectedCourierProviderKey}
                            onChange={setSelectedCourierProviderKey}
                            options={
                              activeCourierProviders.length
                                ? activeCourierProviders.map((provider) => ({
                                    value: provider.courierKey,
                                    label: `${provider.providerName} (${provider.courierKey})`,
                                  }))
                                : [{ value: "", label: "No active courier providers" }]
                            }
                            placeholder="Select provider"
                            searchable={false}
                            className="min-w-0"
                            buttonClassName="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-black outline-none transition focus:border-black disabled:cursor-not-allowed disabled:bg-gray-100"
                            menuClassName="rounded-xl"
                          />
                        )}
                        <p className="mt-1 text-[11px] text-gray-500">
                          {hasCourierAssignment(selectedOrder)
                            ? "Provider is locked after the consignment is assigned."
                            : "Select an active provider before generating the consignment."}
                        </p>
                      </div>
                      <p>
                        <span className="text-gray-600">Consignment ID:</span>{" "}
                        <span className="font-medium">
                          {selectedOrder.courier?.consignmentId || "N/A"}
                        </span>
                      </p>
                      <p>
                        <span className="text-gray-600">Tracking Number:</span>{" "}
                        <span className="font-medium">
                          {selectedOrder.courier?.trackingNumber || "N/A"}
                        </span>
                      </p>
                      <p>
                        <span className="text-gray-600">Last Sync:</span>{" "}
                        <span className="font-medium">
                          {selectedOrder.courier?.lastSyncedAt
                            ? new Date(
                                selectedOrder.courier.lastSyncedAt,
                              ).toLocaleString()
                            : "N/A"}
                        </span>
                      </p>
                    </div>

                    {selectedOrder.courier?.trackingUrl ? (
                      <a
                        href={selectedOrder.courier.trackingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex text-xs sm:text-sm text-blue-700 underline mb-3"
                      >
                        Open Tracking URL
                      </a>
                    ) : null}

                    {selectedOrder.courier?.labelUrl ? (
                      <a
                        href={selectedOrder.courier.labelUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex ml-3 text-xs sm:text-sm text-blue-700 underline mb-3"
                      >
                        Open Courier Label URL
                      </a>
                    ) : null}

                    {courierActionMessage ? (
                      <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                        {courierActionMessage}
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2">
                      {!hasCourierAssignment(selectedOrder) ? (
                        <button
                          onClick={handleGenerateCourierConsignment}
                          disabled={
                            courierAction !== "" ||
                            !activeCourierProviders.length
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-2 bg-black text-white rounded-lg text-xs sm:text-sm disabled:opacity-60"
                        >
                          <FiTruck className="w-4 h-4" />
                          {courierAction === "generate"
                            ? "Generating..."
                            : "Generate Consignment"}
                        </button>
                      ) : null}
                      <button
                        onClick={handleSyncCourierTracking}
                        disabled={
                          courierAction !== "" ||
                          (!selectedOrder.courier?.consignmentId &&
                            !selectedOrder.courier?.trackingNumber)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 border border-gray-300 rounded-lg text-xs sm:text-sm disabled:opacity-60"
                      >
                        {courierAction === "sync"
                          ? "Syncing..."
                          : "Sync Tracking"}
                      </button>
                      <button
                        onClick={handlePrintCourierLabel}
                        disabled={courierAction !== ""}
                        className="inline-flex items-center gap-1.5 px-3 py-2 border border-gray-300 rounded-lg text-xs sm:text-sm disabled:opacity-60"
                      >
                        <FiPrinter className="w-4 h-4" />
                        {courierAction === "print"
                          ? "Preparing..."
                          : "Print Label"}
                      </button>
                    </div>
                    </>
                  )}
                </div>
              ) : null}

              {/* Items Table */}
              <div className="mb-4 sm:mb-6">
                <h3 className="font-semibold text-black mb-2 sm:mb-3 text-sm sm:text-base">
                  Order Items
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-2 sm:px-4 py-2 text-left">Product</th>
                        <th className="px-2 sm:px-4 py-2 text-left">Qty</th>
                        <th className="px-2 sm:px-4 py-2 text-left">Price</th>
                        <th className="px-2 sm:px-4 py-2 text-left">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.items.map((item, index) => {
                        const displayColor = getOrderItemColorSwatch(item);
                        const variantLines = getOrderItemVariantLines(item);
                        return (
                          <tr key={index} className="border-b">
                            <td className="px-2 sm:px-4 py-2 sm:py-3">
                              <div className="font-medium">{item.product}</div>
                              {variantLines.map((line) => (
                                <div
                                  key={`${item.product}-${line}`}
                                  className="text-gray-600 text-xs"
                                >
                                  {line}
                                </div>
                              ))}
                              {displayColor && (
                                <div className="text-gray-600 text-xs inline-flex items-center rounded-full bg-gray-100 p-1">
                                  <span
                                    className="inline-block h-3 w-3 shrink-0 rounded-full border border-gray-300"
                                    style={{
                                      backgroundColor: displayColor,
                                      boxShadow:
                                        "inset 0 0 0 1px rgba(15,23,42,0.12)",
                                    }}
                                  />
                                </div>
                              )}
                              {item.sku ? (
                                <div className="text-gray-600 text-xs">
                                  SKU: {item.sku}
                                </div>
                              ) : null}
                              {item.dimensions && (
                                <div className="text-gray-600 text-xs">
                                  dimensions: {item.dimensions}
                                </div>
                              )}
                            </td>
                            <td className="px-2 sm:px-4 py-2 sm:py-3">
                              {item.quantity}
                            </td>
                            <td className="px-2 sm:px-4 py-2 sm:py-3">
                              Tk {getOrderItemUnitPrice(item).toFixed(2)}
                            </td>
                            <td className="px-2 sm:px-4 py-2 sm:py-3">
                              Tk {getOrderItemLineTotal(item).toFixed(2)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Summary */}
              <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                <div className="flex justify-end">
                  <div className="w-full sm:w-64 space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Subtotal:</span>
                      <span>Tk {selectedOrder.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="space-y-1 rounded-lg bg-white px-3 py-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Shipping:</span>
                        <span>
                          {selectedOrder.shippingFee > 0
                            ? `Tk ${selectedOrder.shippingFee.toFixed(2)}`
                            : "FREE"}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500">
                        {formatShippingSourceLabel(selectedOrder)}
                      </p>
                      {formatOrderEstimatedDeliveryLabel(selectedOrder) !==
                      "To be confirmed" ? (
                        <p className="text-[11px] text-gray-500">
                          Estimated delivery:{" "}
                          {formatOrderEstimatedDeliveryLabel(selectedOrder)}
                        </p>
                      ) : null}
                    </div>
                    {selectedOrder.discount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Discount:</span>
                        <span>-Tk {selectedOrder.discount.toFixed(2)}</span>
                      </div>
                    )}
                    {selectedOrder.couponCode ? (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Coupon:</span>
                        <span>{selectedOrder.couponCode}</span>
                      </div>
                    ) : null}
                    <div className="border-t pt-2">
                      <div className="flex justify-between font-semibold text-sm sm:text-base">
                        <span>Total:</span>
                        <span>Tk {selectedOrder.total.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3 mt-4 sm:mt-6">
                <button
                  onClick={() => {
                    setShowDetailsModal(false);
                    setSelectedOrder(selectedOrder);
                    setShowStatusModal(true);
                  }}
                  className="px-3 sm:px-4 py-2 bg-black text-white text-sm sm:text-base rounded-lg hover:bg-gray-800"
                >
                  Update Status
                </button>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-3 sm:px-4 py-2 border border-gray-300 text-sm sm:text-base rounded-lg hover:bg-gray-50"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Update Status Modal - Step by Step */}
      {showStatusModal && selectedOrder && (
        <div className="fixed inset-0 app-layer-modal flex items-start sm:items-center justify-center p-2 sm:p-4 bg-black/50 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-xl w-full max-w-md max-h-[90vh] sm:max-h-[85vh] overflow-y-auto my-auto"
          >
            <div className="p-4 sm:p-6">
              <h2 className="text-lg sm:text-xl font-bold text-black mb-4">
                {selectedOrder.orderStatus === "cancelled"
                  ? "Order Cancelled"
                  : selectedOrder.orderStatus === "returned"
                    ? "Order Returned"
                    : `Update Order Status - Step ${getCurrentStep(selectedOrder.orderStatus)}/${ORDER_PROGRESS_STATUSES.length}`}
              </h2>

              <p className="text-sm sm:text-base text-gray-600 mb-4">
                Order: <strong>{selectedOrder.orderNumber}</strong>
              </p>

              {/* Status Steps Visualization */}
              <div className="mb-4 sm:mb-6">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  {ORDER_PROGRESS_STATUSES.map((status, index) => {
                    const isCurrent = selectedOrder.orderStatus === status;
                    const isCompleted =
                      getStatusIndex(selectedOrder.orderStatus) > index;
                    const isCancelled =
                      selectedOrder.orderStatus === "cancelled";
                    const isReturned = selectedOrder.orderStatus === "returned";

                    return (
                      <div
                        key={status}
                        className="relative z-10 text-center flex-1"
                      >
                        <div
                          className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center mx-auto mb-1 sm:mb-2 ${
                            isCancelled
                              ? "bg-red-100 border border-red-300"
                              : isReturned
                                ? "bg-orange-100 border border-orange-300"
                                : isCompleted
                                  ? "bg-green-100 border border-green-500"
                                  : isCurrent
                                    ? "bg-blue-100 border border-blue-500"
                                    : "bg-gray-100 border border-gray-300"
                          }`}
                        >
                          <span
                            className={`text-xs font-bold ${
                              isCancelled
                                ? "text-red-700"
                                : isReturned
                                  ? "text-orange-700"
                                  : isCompleted
                                    ? "text-green-700"
                                    : isCurrent
                                      ? "text-blue-700"
                                      : "text-gray-500"
                            }`}
                          >
                            {index + 1}
                          </span>
                        </div>
                        <span
                          className={`text-xs ${
                            isCancelled
                              ? "text-red-600"
                              : isReturned
                                ? "text-orange-600"
                                : isCompleted
                                  ? "text-green-600"
                                  : isCurrent
                                    ? "text-blue-600 font-bold"
                                    : "text-gray-500"
                          }`}
                        >
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Status Line */}
                <div className="relative">
                  <div className="absolute top-3 left-3 sm:left-4 right-3 sm:right-4 h-0.5 bg-gray-300 -z-10">
                    <div
                      className={`h-full transition-all duration-300 ${
                        selectedOrder.orderStatus === "cancelled"
                          ? "bg-red-300"
                          : selectedOrder.orderStatus === "returned"
                            ? "bg-orange-400"
                            : "bg-green-500"
                      }`}
                      style={{
                        width: (() => {
                          if (selectedOrder.orderStatus === "cancelled")
                            return "0%";
                          if (selectedOrder.orderStatus === "returned")
                            return "100%";
                          const currentIndex = getStatusIndex(
                            selectedOrder.orderStatus,
                          );
                          const maxIndex = Math.max(
                            1,
                            ORDER_PROGRESS_STATUSES.length - 1,
                          );
                          const percent =
                            currentIndex <= 0
                              ? 0
                              : (currentIndex / maxIndex) * 100;
                          return `${percent}%`;
                        })(),
                      }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Current Status Display */}
              <div
                className={`p-3 sm:p-4 rounded-lg mb-4 sm:mb-6 ${
                  selectedOrder.orderStatus === "cancelled"
                    ? "bg-red-50 border border-red-200"
                    : selectedOrder.orderStatus === "returned"
                      ? "bg-orange-50 border border-orange-200"
                      : "bg-blue-50 border border-blue-200"
                }`}
              >
                <div className="flex items-center gap-2 sm:gap-3">
                  <div
                    className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center ${
                      selectedOrder.orderStatus === "cancelled"
                        ? "bg-red-100"
                        : selectedOrder.orderStatus === "returned"
                          ? "bg-orange-100"
                          : "bg-blue-100"
                    }`}
                  >
                    {selectedOrder.orderStatus === "cancelled" ? (
                      <FaTimesCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                    ) : selectedOrder.orderStatus === "pending" ? (
                      <FaClock className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                    ) : selectedOrder.orderStatus === "confirmed" ? (
                      <FaCheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                    ) : selectedOrder.orderStatus === "processing" ? (
                      <FaShippingFast className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                    ) : selectedOrder.orderStatus === "shipped" ? (
                      <FaBox className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                    ) : selectedOrder.orderStatus === "returned" ? (
                      <FaTimesCircle className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />
                    ) : (
                      <FaCheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-black text-sm sm:text-base">
                      Current Status: {selectedOrder.orderStatus.toUpperCase()}
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-600">
                      {getStatusMessage(selectedOrder.orderStatus)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Next Step Information */}
              {canProceedToNextStatus(selectedOrder.orderStatus) && (
                <div className="bg-green-50 p-3 sm:p-4 rounded-lg border border-green-200 mb-4 sm:mb-6">
                  <h4 className="font-medium text-green-800 mb-1 sm:mb-2 text-sm sm:text-base">
                    Next Step:{" "}
                    {shouldPromptCourierConsignmentForConfirmation(
                      selectedOrder,
                    )
                      ? "CREATE CONSIGNMENT"
                      : getNextStatus(selectedOrder.orderStatus).toUpperCase()}
                  </h4>
                  <p className="text-xs sm:text-sm text-green-700">
                    {shouldPromptCourierConsignmentForConfirmation(
                      selectedOrder,
                    )
                      ? "Create a courier consignment to confirm this paid order."
                      : getNextStepMessage(selectedOrder.orderStatus)}
                  </p>
                </div>
              )}

              {isCashOnDeliveryOrder(selectedOrder) ? (
                <div className="mb-4 sm:mb-6 rounded-lg border border-amber-200 bg-amber-50 p-3 sm:p-4">
                  <h4 className="text-sm sm:text-base font-medium text-amber-900">
                    COD payment flow
                  </h4>
                  <p className="mt-1 text-xs sm:text-sm text-amber-800">
                    Cash on Delivery is collected directly from the customer at
                    delivery, so there is no separate payment-status control
                    here.
                  </p>
                </div>
              ) : canManuallyManagePayment(selectedOrder) ? (
                <div className="mb-4 sm:mb-6 rounded-lg border border-sky-200 bg-sky-50 p-3 sm:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm sm:text-base font-medium text-sky-900">
                        Payment status control
                      </h4>
                      <p className="mt-1 text-xs sm:text-sm text-sky-800">
                        {isGatewayPaymentOrder(selectedOrder)
                          ? "Use this after gateway payment is confirmed."
                          : "Use this after you verify the manual wallet or bank transaction."}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] ${
                        selectedOrder.paymentStatus === "completed"
                          ? "bg-emerald-100 text-emerald-700"
                          : selectedOrder.paymentStatus === "failed"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {selectedOrder.paymentStatus}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 text-xs sm:text-sm text-slate-700">
                    {getTransactionReference(selectedOrder) ? (
                      <p>
                        Transaction ID:{" "}
                        <span className="font-semibold">
                          {getTransactionReference(selectedOrder)}
                        </span>
                      </p>
                    ) : isGatewayPaymentOrder(selectedOrder) ? (
                      <p className="text-sky-700">
                        No manual transaction ID was stored. Match this payment
                        from the gateway confirmation before marking it as paid.
                      </p>
                    ) : (
                      <p className="text-amber-700">
                        Add and verify the transaction reference before marking
                        this manual payment as paid.
                      </p>
                    )}
                    {selectedOrder?.paymentDetails?.gatewayPaymentId ? (
                      <p>
                        Gateway Ref:{" "}
                        <span className="font-semibold">
                          {selectedOrder.paymentDetails.gatewayPaymentId}
                        </span>
                      </p>
                    ) : null}
                    {selectedOrder?.paymentDetails?.sentFrom ? (
                      <p>
                        Sent from:{" "}
                        <span className="font-semibold">
                          {selectedOrder.paymentDetails.sentFrom}
                        </span>
                      </p>
                    ) : null}
                    {selectedOrder?.paymentDetails?.sentTo ? (
                      <p>
                        Sent to:{" "}
                        <span className="font-semibold">
                          {selectedOrder.paymentDetails.sentTo}
                        </span>
                      </p>
                    ) : null}
                    {selectedOrder?.paymentDetails?.accountNo ? (
                      <p>
                        Receiving account:{" "}
                        <span className="font-semibold">
                          {selectedOrder.paymentDetails.accountNo}
                        </span>
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => handleUpdatePaymentStatus("completed")}
                      disabled={
                        isPaymentStatusUpdating ||
                        selectedOrder.paymentStatus === "completed" ||
                        !canMarkPaymentCompleted(selectedOrder)
                      }
                      className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isPaymentStatusUpdating &&
                      selectedOrder.paymentStatus !== "completed"
                        ? "Updating..."
                        : !canMarkPaymentCompleted(selectedOrder)
                          ? "Transaction ID Needed"
                          : "Mark Paid"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdatePaymentStatus("pending")}
                      disabled={
                        isPaymentStatusUpdating ||
                        selectedOrder.paymentStatus === "pending"
                      }
                      className="rounded-lg border border-amber-300 bg-white px-4 py-2.5 text-sm font-semibold text-amber-800 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Set Pending
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openCancelConfirmation(selectedOrder, "payment_failed")
                      }
                      disabled={
                        isPaymentStatusUpdating ||
                        isCancellingOrder ||
                        selectedOrder.paymentStatus === "failed"
                      }
                      className="rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Mark Not Paid & Cancel
                    </button>
                  </div>
                </div>
              ) : null}

              {String(
                selectedOrder?.cancellation?.requestStatus || "",
              ).toLowerCase() === "pending" ? (
                <div className="mb-4 sm:mb-6 rounded-lg border border-amber-200 bg-amber-50 p-3 sm:p-4">
                  <h4 className="text-sm sm:text-base font-medium text-amber-900">
                    Pending cancellation request
                  </h4>
                  <p className="mt-1 text-xs sm:text-sm text-amber-800">
                    {selectedOrder.cancellation?.requestReason
                      ? `Reason: ${selectedOrder.cancellation.requestReason}`
                      : "Customer requested to cancel this order."}
                  </p>
                  <textarea
                    value={statusNotes}
                    onChange={(event) => setStatusNotes(event.target.value)}
                    placeholder="Optional admin note for approval or rejection"
                    rows="3"
                    className="mt-3 w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                  />
                  <ProcessingNotesQuickInsert
                    notes={processingNotes}
                    status="cancelled"
                    onInsert={insertProcessingNote}
                  />
                </div>
              ) : null}

              {/* Action Buttons */}
              <div className="space-y-2 sm:space-y-3">
                {String(
                  selectedOrder?.cancellation?.requestStatus || "",
                ).toLowerCase() === "pending" ? (
                  <>
                    <button
                      onClick={() => handleReviewCancellationRequest("approve")}
                      disabled={
                        Boolean(cancellationReviewAction) ||
                        isCancellingOrder ||
                        isPaymentStatusUpdating
                      }
                      className="w-full py-2.5 sm:py-3 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors text-sm sm:text-base disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {cancellationReviewAction === "approve"
                        ? "Approving cancellation..."
                        : "Approve Cancellation"}
                    </button>
                    <button
                      onClick={() => handleReviewCancellationRequest("reject")}
                      disabled={
                        Boolean(cancellationReviewAction) ||
                        isCancellingOrder ||
                        isPaymentStatusUpdating
                      }
                      className="w-full py-2.5 sm:py-3 border border-amber-300 text-amber-800 font-medium rounded-lg hover:bg-amber-50 transition-colors text-sm sm:text-base disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {cancellationReviewAction === "reject"
                        ? "Rejecting request..."
                        : "Reject Cancellation Request"}
                    </button>
                  </>
                ) : null}

                {canProceedToNextStatus(selectedOrder.orderStatus) ? (
                  <>
                    {shouldPromptCourierConsignmentForConfirmation(
                      selectedOrder,
                    ) ? (
                      <button
                        onClick={handleGenerateCourierConsignment}
                        disabled={
                          courierAction !== "" ||
                          isStatusUpdating ||
                          isPaymentStatusUpdating ||
                          isCancellingOrder ||
                          Boolean(cancellationReviewAction) ||
                          !activeCourierProviders.length
                        }
                        className="w-full py-2.5 sm:py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-1.5 sm:gap-2 text-sm sm:text-base disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {courierAction === "generate" ? (
                          <>
                            <span className="inline-block h-4 w-4 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />
                            Generating Consignment...
                          </>
                        ) : (
                          <>
                            <FiTruck className="w-4 h-4 sm:w-5 sm:h-5" />
                            Generate Consignment to Confirm
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        onClick={handleProceed}
                        disabled={
                          isStatusUpdating ||
                          isPaymentStatusUpdating ||
                          isCancellingOrder ||
                          Boolean(cancellationReviewAction)
                        }
                        className="w-full py-2.5 sm:py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-1.5 sm:gap-2 text-sm sm:text-base disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isStatusUpdating ? (
                          <>
                            <span className="inline-block h-4 w-4 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />
                            Updating Status...
                          </>
                        ) : (
                          <>
                            <FiChevronRightIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                            Proceed to{" "}
                            {getNextStatus(
                              selectedOrder.orderStatus,
                            ).toUpperCase()}
                          </>
                        )}
                      </button>
                    )}

                    {canAdminCancelOrder(selectedOrder) &&
                    String(
                      selectedOrder?.cancellation?.requestStatus || "",
                    ).toLowerCase() !== "pending" ? (
                      <button
                        onClick={() =>
                          openCancelConfirmation(selectedOrder, "direct")
                        }
                        disabled={
                          isStatusUpdating ||
                          isPaymentStatusUpdating ||
                          isCancellingOrder ||
                          Boolean(cancellationReviewAction)
                        }
                        className="w-full py-2.5 sm:py-3 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center gap-1.5 sm:gap-2 text-sm sm:text-base disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        <FiXCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                        Cancel Order
                      </button>
                    ) : null}
                  </>
                ) : (
                  <button
                    onClick={() => {
                      setShowStatusModal(false);
                      setStatusNotes("");
                    }}
                    disabled={
                      isStatusUpdating ||
                      isPaymentStatusUpdating ||
                      isCancellingOrder ||
                      Boolean(cancellationReviewAction)
                    }
                    className="w-full py-2.5 sm:py-3 bg-gray-600 text-white font-medium rounded-lg hover:bg-gray-700 transition-colors text-sm sm:text-base disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    Close
                  </button>
                )}

                {canProceedToNextStatus(selectedOrder.orderStatus) ? (
                  <button
                    onClick={() => {
                      setShowStatusModal(false);
                      setStatusNotes("");
                    }}
                    disabled={
                      isStatusUpdating ||
                      isPaymentStatusUpdating ||
                      isCancellingOrder ||
                      Boolean(cancellationReviewAction)
                    }
                    className="w-full py-2.5 sm:py-3 border border-gray-300 font-medium rounded-lg hover:bg-gray-50 transition-colors text-sm sm:text-base disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    Not Now
                  </button>
                ) : null}
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Cancel Confirmation Modal - Responsive */}
      {showCancelConfirm && selectedOrder && (
        <div className="fixed inset-0 app-layer-modal flex items-start sm:items-center justify-center p-2 sm:p-4 bg-black/50 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-xl w-full max-w-md max-h-[90vh] sm:max-h-[85vh] overflow-y-auto my-auto"
          >
            <div className="p-4 sm:p-6">
              <div className="text-center mb-4 sm:mb-6">
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                  <FaTimesCircle className="w-6 h-6 sm:w-8 sm:h-8 text-red-600" />
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-black mb-1.5 sm:mb-2">
                  {cancelConfirmMode === "payment_failed"
                    ? "Mark Not Paid And Cancel"
                    : "Cancel Order Confirmation"}
                </h2>
                <p className="text-sm sm:text-base text-gray-600">
                  {cancelConfirmMode === "payment_failed" ? (
                    <>
                      Payment for order{" "}
                      <strong>{selectedOrder.orderNumber}</strong> is not
                      completed. Add the reason below to cancel it now.
                    </>
                  ) : (
                    <>
                      Are you sure you want to cancel order{" "}
                      <strong>{selectedOrder.orderNumber}</strong>?
                    </>
                  )}
                </p>
              </div>

              <div className="bg-red-50 p-3 sm:p-4 rounded-lg border border-red-200 mb-4 sm:mb-6">
                <h4 className="font-medium text-red-800 mb-1.5 sm:mb-2 text-sm sm:text-base">
                  Important Notice
                </h4>
                <ul className="text-xs sm:text-sm text-red-700 space-y-1">
                  <li>Order status will be changed to "cancelled"</li>
                  <li>Payment status will be set to "failed"</li>
                  <li>Order tracking will show the cancellation update</li>
                  <li>Customer will receive the cancellation update</li>
                </ul>
              </div>

              <div className="mb-4 sm:mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                  Cancellation Reason
                </label>
                <textarea
                  value={statusNotes}
                  onChange={(e) => setStatusNotes(e.target.value)}
                  placeholder={
                    cancelConfirmMode === "payment_failed"
                      ? "Enter why this payment was not completed..."
                      : "Enter reason for cancellation..."
                  }
                  rows="3"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <ProcessingNotesQuickInsert
                  notes={processingNotes}
                  status="cancelled"
                  onInsert={insertProcessingNote}
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                <button
                  onClick={() => {
                    setShowCancelConfirm(false);
                    setCancelConfirmMode("direct");
                  }}
                  disabled={
                    isCancellingOrder ||
                    isStatusUpdating ||
                    isPaymentStatusUpdating
                  }
                  className="flex-1 py-2.5 sm:py-3 border border-gray-300 font-medium rounded-lg hover:bg-gray-50 transition-colors text-sm sm:text-base disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Go Back
                </button>
                <button
                  onClick={handleCancelOrder}
                  disabled={
                    isCancellingOrder ||
                    isStatusUpdating ||
                    isPaymentStatusUpdating
                  }
                  className="flex-1 py-2.5 sm:py-3 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors text-sm sm:text-base disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isCancellingOrder ? (
                    <span className="inline-flex items-center justify-center gap-2">
                      <span className="inline-block h-4 w-4 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />
                      Cancelling...
                    </span>
                  ) : cancelConfirmMode === "payment_failed" ? (
                    "Mark Not Paid & Cancel"
                  ) : (
                    "Yes, Cancel Order"
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {showDeleteConfirm && selectedOrder && (
        <div className="fixed inset-0 app-layer-modal flex items-center justify-center p-4 bg-black/50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md rounded-xl bg-white p-6"
          >
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
                <FiTrash2 className="h-7 w-7 text-red-600" />
              </div>
              <h2 className="text-xl font-bold text-black">Delete Order</h2>
              <p className="mt-2 text-sm text-gray-600">
                Delete order <strong>{selectedOrder.orderNumber}</strong> from
                the system?
              </p>
              <p className="mt-2 text-sm text-gray-600">
                Reserved stock will be restored if this order has not already
                been reversed.
              </p>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeletingOrder}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteOrder}
                disabled={isDeletingOrder}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isDeletingOrder ? "Deleting..." : "Yes, Delete Order"}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {showScheduleModal && selectedOrder && (
        <div className="fixed inset-0 app-layer-modal flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl my-auto"
          >
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <FiCalendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">
                    Set Delivery Schedule
                  </h3>
                  <p className="text-xs text-gray-500 font-mono">
                    Order #{selectedOrder.orderNumber}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowScheduleModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Scheduled Delivery Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={scheduleDate}
                  min={new Date().toISOString().split("T")[0]}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                />
                <p className="mt-1 text-[11px] text-gray-500">
                  On this date, an automated dashboard notification will remind you to process/dispatch the order.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Schedule Note / Customer Instructions (Optional)
                </label>
                <textarea
                  rows={3}
                  value={scheduleNote}
                  onChange={(e) => setScheduleNote(e.target.value)}
                  placeholder="e.g. Customer requested delivery on this specific date, call before dispatch..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                />
              </div>

              {selectedOrder.deliverySchedule?.isScheduled && (
                <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100 text-xs text-indigo-900">
                  <div className="font-semibold flex items-center gap-1.5 mb-1 text-indigo-700">
                    <FiCalendar className="w-3.5 h-3.5" />
                    Currently Scheduled
                  </div>
                  <p>
                    Date:{" "}
                    <strong>
                      {selectedOrder.deliverySchedule.scheduledDate
                        ? new Date(
                            selectedOrder.deliverySchedule.scheduledDate,
                          ).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "N/A"}
                    </strong>
                  </p>
                  {selectedOrder.deliverySchedule.reminderSent ? (
                    <p className="text-emerald-700 font-medium mt-0.5">
                      ✓ Reminder notification sent on{" "}
                      {selectedOrder.deliverySchedule.reminderSentAt
                        ? new Date(
                            selectedOrder.deliverySchedule.reminderSentAt,
                          ).toLocaleDateString("en-GB")
                        : "schedule date"}
                    </p>
                  ) : (
                    <p className="text-amber-700 font-medium mt-0.5">
                      ⏳ Pending notification on scheduled date
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100 flex flex-col sm:flex-row gap-2 sm:justify-between">
              {selectedOrder.deliverySchedule?.isScheduled ? (
                <button
                  type="button"
                  onClick={() => handleSaveSchedule(true)}
                  disabled={isSavingSchedule}
                  className="px-4 py-2.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition disabled:opacity-50"
                >
                  {isSavingSchedule ? "Clearing..." : "Clear Schedule"}
                </button>
              ) : <div />}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  disabled={isSavingSchedule}
                  className="px-4 py-2.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveSchedule(false)}
                  disabled={isSavingSchedule}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-600/20 transition disabled:opacity-50"
                >
                  {isSavingSchedule ? "Saving..." : "Save Schedule"}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Invoice Preview Modal */}
      {showInvoiceModal && invoiceOrder && (
        <div className="fixed inset-0 app-layer-modal flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl my-auto"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white rounded-t-2xl z-10">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-green-50 text-green-600 rounded-xl">
                  <FiPrinter className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">
                    Invoice Preview
                  </h3>
                  <p className="text-xs text-gray-500 font-sans tabular-nums">
                    #{formatShortOrderNumber(invoiceOrder.orderNumber)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowInvoiceModal(false);
                    printOrder(invoiceOrder);
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-green-600 hover:bg-green-700 rounded-xl shadow-md shadow-green-600/20 transition"
                >
                  Print Invoice
                </button>
                <button
                  onClick={() => setShowInvoiceModal(false)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="bg-white rounded-b-2xl border-b-[6px] border-[#13b5c7] overflow-hidden font-sans antialiased tabular-nums">
              {/* Top Header */}
              <div className="px-6 sm:px-8 pt-6 pb-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-300">
                <div className="flex items-center gap-3.5">
                  {invoiceBrandLogo ? (
                    <img
                      src={invoiceBrandLogo}
                      alt={invoiceBrandName}
                      className="h-14 sm:h-16 w-auto max-w-[200px] object-contain"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-[#13b5c7] text-white flex items-center justify-center font-extrabold text-xl">
                      {invoiceBrandName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  {(!invoiceBrandLogo || invoiceBrandTagline) && (
                    <div>
                      {!invoiceBrandLogo && (
                        <p className="text-xl font-extrabold text-slate-800 tracking-wide uppercase">
                          {invoiceBrandName}
                        </p>
                      )}
                      {invoiceBrandTagline ? (
                        <p className="text-xs italic text-slate-500 mt-0.5">
                          {invoiceBrandTagline}
                        </p>
                      ) : null}
                    </div>
                  )}
                </div>

                <div className="sm:text-right sm:-mr-8">
                  <div className="relative inline-block">
                    <div
                      className="hidden sm:block absolute -top-2 left-0 w-14 h-2 bg-slate-600"
                      style={{ clipPath: "polygon(14px 0, 100% 0, 100% 100%, 0 100%)" }}
                    />
                    <div className="bg-[#13b5c7] text-white px-6 sm:pr-9 py-2 text-lg sm:text-xl font-bold tracking-[0.08em] uppercase">
                      INVOICE
                    </div>
                  </div>
                  <p className="text-[11px] font-bold tracking-wider text-slate-700 mt-1.5 sm:pr-8">
                    INVOICE NO. #{formatShortOrderNumber(invoiceOrder.orderNumber)}
                  </p>
                </div>
              </div>

              <div className="px-6 sm:px-8 py-5">
                {/* Supplier & Client */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-4 mb-4 border-b border-slate-300">
                  <div className="sm:border-r sm:border-slate-200 sm:pr-6">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                      Supplier
                    </p>
                    <p className="text-base font-extrabold text-[#13b5c7] uppercase tracking-wide mb-1.5">
                      {invoiceBrandName}
                    </p>
                    {invoiceBrandTagline ? (
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {invoiceBrandTagline}
                      </p>
                    ) : null}
                    {invoiceBrandAddress ? (
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {invoiceBrandAddress}
                      </p>
                    ) : null}
                    {invoiceBrandPhone ? (
                      <p className="text-xs text-slate-600">{invoiceBrandPhone}</p>
                    ) : null}
                    {invoiceBrandEmail ? (
                      <p className="text-xs text-slate-600">{invoiceBrandEmail}</p>
                    ) : null}
                    {invoiceBrandSiteUrl ? (
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatCompactLink(invoiceBrandSiteUrl)}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                      Client
                    </p>
                    <p className="text-base font-extrabold text-[#13b5c7] uppercase tracking-wide mb-1.5">
                      {getOrderCustomerProfile(invoiceOrder).name}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {[
                        invoiceOrder.shippingAddress?.address || "N/A",
                        invoiceOrder.shippingAddress?.city,
                        invoiceOrder.shippingAddress?.district,
                        invoiceOrder.shippingAddress?.postalCode &&
                        String(invoiceOrder.shippingAddress.postalCode)
                          .trim()
                          .toUpperCase() !== "N/A"
                          ? invoiceOrder.shippingAddress.postalCode
                          : "",
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                    {getOrderCustomerProfile(invoiceOrder).phone ? (
                      <p className="text-xs text-slate-600 mt-0.5">
                        {getOrderCustomerProfile(invoiceOrder).phone}
                      </p>
                    ) : null}
                    {getOrderCustomerProfile(invoiceOrder).email ? (
                      <p className="text-xs text-slate-600">
                        {getOrderCustomerProfile(invoiceOrder).email}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Metadata Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 mb-5 px-4 py-3 rounded-lg bg-slate-50/80 border border-slate-200/80 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-slate-500 whitespace-nowrap">
                      Payment Method:
                    </span>
                    <span className="font-semibold text-slate-900 capitalize text-right">
                      {formatPaymentMethodLabel(invoiceOrder.paymentMethod)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-slate-500 whitespace-nowrap">
                      Issue Date:
                    </span>
                    <span className="font-semibold text-slate-900 text-right">
                      {formatDate(invoiceOrder.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-slate-500 whitespace-nowrap">
                      Order Number:
                    </span>
                    <span className="font-semibold text-slate-900 text-right">
                      #{formatShortOrderNumber(invoiceOrder.orderNumber)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-slate-500 whitespace-nowrap">
                      Order Status:
                    </span>
                    <span className="font-semibold text-slate-900 capitalize text-right">
                      {invoiceOrder.orderStatus}
                    </span>
                  </div>
                  {invoiceOrder.courier?.consignmentId ? (
                    <div className="sm:col-span-2 flex items-center justify-between gap-3 pt-2 mt-0.5 border-t border-slate-200/80">
                      <span className="font-semibold text-slate-500 whitespace-nowrap">
                        Courier:
                      </span>
                      <span className="font-semibold text-slate-900 text-right break-all">
                        {invoiceOrder.courier.providerName}:{" "}
                        {formatShortCourierId(invoiceOrder.courier.consignmentId)}
                      </span>
                    </div>
                  ) : null}
                </div>

                {/* Items Table */}
                <div className="overflow-x-auto bg-transparent">
                  <table className="w-full text-left text-xs bg-transparent">
                    <thead>
                      <tr className="bg-[#13b5c7] text-white font-bold uppercase text-[11px] tracking-wider">
                        <th className="py-2.5 px-3.5">Item Description</th>
                        <th className="py-2.5 px-3.5 text-right w-28">Price</th>
                        <th className="py-2.5 px-3.5 text-center w-20">Quantity</th>
                        <th className="py-2.5 px-3.5 text-right w-28">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-transparent">
                      {Array.isArray(invoiceOrder.items) &&
                      invoiceOrder.items.length > 0 ? (
                        invoiceOrder.items.map((item, idx) => {
                          const itemImage = toPublicAssetUrl(
                            item?.image || item?.product?.images?.[0] || "",
                          );
                          const displayColor = getOrderItemColorSwatch(item);
                          const meta = [
                            ...getOrderItemVariantLines(item),
                            getOrderItemMetaLine(item),
                          ]
                            .filter(Boolean)
                            .join(" | ");

                          return (
                            <tr key={idx} className="bg-transparent">
                              <td className="py-3 px-3.5">
                                <div className="flex items-center gap-3">
                                  {itemImage ? (
                                    <img
                                      src={itemImage}
                                      alt=""
                                      className="w-9 h-9 rounded-md object-cover border border-slate-200 shrink-0"
                                    />
                                  ) : null}
                                  <div>
                                    <p className="font-bold text-slate-900 text-[13px]">
                                      {typeof item?.product === "string"
                                        ? item.product
                                        : item?.product?.title || item?.title || "Product"}
                                    </p>
                                    {(meta || displayColor) && (
                                      <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                                        {displayColor ? (
                                          <span
                                            className="inline-block w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0"
                                            style={{ backgroundColor: displayColor }}
                                          />
                                        ) : null}
                                        {meta}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-3.5 text-right text-slate-700">
                                Tk {getOrderItemUnitPrice(item).toFixed(2)}
                              </td>
                              <td className="py-3 px-3.5 text-center font-medium text-slate-800">
                                {Number(item?.quantity || 0)}
                              </td>
                              <td className="py-3 px-3.5 text-right font-bold text-slate-900">
                                Tk {getOrderItemLineTotal(item).toFixed(2)}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td
                            colSpan={4}
                            className="py-4 px-3 text-center text-slate-400"
                          >
                            No items
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Notes & Totals */}
                <div className="mt-6 flex flex-col-reverse sm:flex-row sm:items-start justify-between gap-6">
                  <div className="text-xs text-slate-500 space-y-1 flex-1">
                    <p className="font-bold text-slate-900">Notes:-</p>
                    <p className="leading-relaxed">
                      Thank you for shopping with {invoiceBrandName}!{" "}
                      {invoiceOrder.notes ? `${invoiceOrder.notes} ` : ""}
                      This is a computer-generated invoice. Keep your order number for
                      tracking and support.
                    </p>
                  </div>

                  <div className="w-full sm:w-64 space-y-1.5 text-xs shrink-0">
                    <div className="flex justify-between px-2 text-slate-700">
                      <span className="font-bold text-slate-900">Subtotal:</span>
                      <span>Tk {Number(invoiceOrder.subtotal || 0).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between px-2 text-slate-700">
                      <span className="font-bold text-slate-900">Delivery:</span>
                      <span
                        className={
                          Number(invoiceOrder.shippingFee || 0) > 0
                            ? "text-slate-700"
                            : "text-emerald-600 font-semibold"
                        }
                      >
                        {Number(invoiceOrder.shippingFee || 0) > 0
                          ? `Tk ${Number(invoiceOrder.shippingFee || 0).toFixed(2)}`
                          : "FREE"}
                      </span>
                    </div>
                    {Number(invoiceOrder.discount || 0) > 0 ? (
                      <div className="flex justify-between px-2 text-emerald-600">
                        <span className="font-bold">Discount:</span>
                        <span>
                          -Tk {Number(invoiceOrder.discount || 0).toFixed(2)}
                        </span>
                      </div>
                    ) : null}
                    <div className="mt-2 border-[1.5px] border-slate-900 px-3 py-2 flex justify-between items-center text-sm font-extrabold text-slate-900">
                      <span>Total</span>
                      <span>Tk {Number(invoiceOrder.total || 0).toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Signature & Online Link */}
                <div className="mt-6 flex justify-end">
                  <div className="text-center min-w-[160px]">
                    <p className="font-serif italic text-lg text-slate-800 border-b border-slate-400 pb-0.5 mb-1">
                      {invoiceBrandName}
                    </p>
                    <p className="text-[11px] font-bold text-slate-700">
                      Authorized Signature
                    </p>
                  </div>
                </div>

                {invoiceBrandSiteUrl ? (
                  <div className="mt-5 text-center">
                    <span className="inline-block border border-slate-700 px-4 py-1 text-[11px] font-bold text-slate-900">
                      View this invoice online at{" "}
                      <span className="text-[#13b5c7]">
                        {invoiceBrandSiteUrl}/track-order
                      </span>
                    </span>
                  </div>
                ) : null}
              </div>

              {(invoiceBrandPhone ||
                invoiceBrandEmail ||
                invoiceBrandSiteUrl ||
                invoiceBrandFacebook ||
                invoiceBrandInstagram ||
                invoiceBrandWhatsapp ||
                invoiceBrandYoutube) && (
                <div className="px-6 py-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] text-slate-600">
                  {invoiceBrandPhone ? (
                    <span className="inline-flex items-center gap-1.5">
                      <FiPhone className="w-3 h-3 text-[#13b5c7]" />
                      {invoiceBrandPhone}
                    </span>
                  ) : null}
                  {invoiceBrandEmail ? (
                    <span className="inline-flex items-center gap-1.5">
                      <FiMail className="w-3 h-3 text-[#13b5c7]" />
                      {invoiceBrandEmail}
                    </span>
                  ) : null}
                  {invoiceBrandSiteUrl ? (
                    <span className="inline-flex items-center gap-1.5">
                      <FiGlobe className="w-3 h-3 text-[#13b5c7]" />
                      {formatCompactLink(invoiceBrandSiteUrl)}
                    </span>
                  ) : null}
                  {invoiceBrandFacebook ? (
                    <span className="inline-flex items-center gap-1.5">
                      <FaFacebook className="w-3 h-3 text-[#1877F2]" />
                      {formatCompactLink(invoiceBrandFacebook)}
                    </span>
                  ) : null}
                  {invoiceBrandInstagram ? (
                    <span className="inline-flex items-center gap-1.5">
                      <FaInstagram className="w-3 h-3 text-[#E4405F]" />
                      {formatCompactLink(invoiceBrandInstagram)}
                    </span>
                  ) : null}
                  {invoiceBrandWhatsapp ? (
                    <span className="inline-flex items-center gap-1.5">
                      <FaWhatsapp className="w-3 h-3 text-[#25D366]" />
                      {invoiceBrandWhatsapp}
                    </span>
                  ) : null}
                  {invoiceBrandYoutube ? (
                    <span className="inline-flex items-center gap-1.5">
                      <FaYoutube className="w-3.5 h-3.5 text-[#FF0000]" />
                      {formatCompactLink(invoiceBrandYoutube)}
                    </span>
                  ) : null}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* Dispatch to Courier Modal */}
      {showCourierModal && courierModalOrder && (
        <div className="fixed inset-0 app-layer-modal flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl my-auto"
          >
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                  <FiTruck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">
                    Dispatch to Courier
                  </h3>
                  <p className="text-xs text-gray-500 font-mono">
                    Order #{formatShortOrderNumber(courierModalOrder.orderNumber)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCourierModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 p-4 bg-gray-50 rounded-xl border border-gray-100 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Recipient:</span>
                <span className="font-semibold text-gray-900 text-right">
                  {getOrderCustomerProfile(courierModalOrder).name || "N/A"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Phone:</span>
                <span className="font-semibold text-gray-900">
                  {courierModalOrder.shippingAddress?.phone || "N/A"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">
                  {getCourierCollectionDetails(courierModalOrder).label}
                </span>
                <span className="font-semibold text-emerald-700">
                  Tk{" "}
                  {getCourierCollectionDetails(courierModalOrder).amountToCollect.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="mt-5">
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Select Courier Provider
              </label>
              {activeCourierProviders.length > 0 ? (
                <select
                  value={dispatchCourierKey}
                  onChange={(e) => setDispatchCourierKey(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
                >
                  {activeCourierProviders.map((provider) => (
                    <option key={provider.courierKey} value={provider.courierKey}>
                      {provider.providerName || provider.courierKey}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-xs text-amber-700 bg-amber-50 rounded-xl px-3 py-2.5 border border-amber-200">
                  No active courier provider is configured. Enable a courier in
                  Courier Setup first.
                </p>
              )}
            </div>

            {(() => {
              const dispatchBlockReason =
                getCourierDispatchBlockReason(courierModalOrder);
              if (!dispatchBlockReason) return null;
              return (
                <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-2">
                  <p className="font-medium">{dispatchBlockReason}</p>
                  {!isCashOnDeliveryOrder(courierModalOrder) &&
                  String(courierModalOrder?.paymentStatus || "")
                    .trim()
                    .toLowerCase() !== "completed" &&
                  canManuallyManagePayment(courierModalOrder) ? (
                    <button
                      type="button"
                      disabled={isPaymentStatusUpdating}
                      onClick={async () => {
                        await handleMarkPaidQuick(courierModalOrder);
                        setCourierModalOrder((prev) =>
                          prev?._id === courierModalOrder._id
                            ? { ...prev, paymentStatus: "completed" }
                            : prev,
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold transition disabled:opacity-50"
                    >
                      {isPaymentStatusUpdating
                        ? "Updating..."
                        : "Mark Order as Paid"}
                    </button>
                  ) : null}
                </div>
              );
            })()}

            {courierActionMessage ? (
              <p className="mt-3 text-xs text-red-600 bg-red-50 rounded-xl px-3 py-2 border border-red-100">
                {courierActionMessage}
              </p>
            ) : null}

            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCourierModal(false)}
                disabled={courierAction === "generate"}
                className="px-4 py-2.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDispatchToCourier(courierModalOrder, dispatchCourierKey)
                }
                disabled={
                  courierAction === "generate" ||
                  activeCourierProviders.length === 0 ||
                  !canCreateCourierConsignment(courierModalOrder)
                }
                className="px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md shadow-emerald-600/20 transition disabled:opacity-50 inline-flex items-center gap-2"
              >
                {courierAction === "generate" ? (
                  <>
                    <span className="w-3.5 h-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Booking...
                  </>
                ) : (
                  <>
                    <FiTruck className="w-3.5 h-3.5" />
                    Create Consignment & Send
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <OrderShippingLabelModal
        isOpen={showLabelModal}
        order={labelOrder}
        customer={labelOrder ? getOrderCustomerProfile(labelOrder) : null}
        brand={{
          name: invoiceBrandName,
          logo: invoiceBrandLogo,
          phone: invoiceBrandPhone,
          address: invoiceBrandAddress,
          siteUrl: invoiceBrandSiteUrl,
        }}
        isCod={labelOrder ? isCashOnDeliveryOrder(labelOrder) : false}
        onClose={() => {
          setShowLabelModal(false);
          setLabelOrder(null);
        }}
        onPrintHtml={(title, html) => {
          const queued = printHtmlDocument(title, html);
          if (queued) {
            toast.success("Shipping label prepared for printing");
          }
        }}
      />
    </div>
  );
};

export default AdminOrderList;


