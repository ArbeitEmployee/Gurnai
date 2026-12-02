import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import {
  FiEdit,
  FiRefreshCw,
  FiSearch,
  FiTag,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import ConfirmModal from "../components/ConfirmModal";
import SearchableSelect from "../components/SearchableSelect";
import { useAuth } from "../hooks/useAuth";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const APPLY_CONDITION_CARDS = [
  {
    id: "product_specific",
    title: "Product-specific",
    description: "Restrict to specific products",
  },
  {
    id: "category_specific",
    title: "Category-specific",
    description: "Restrict to product categories",
  },
  {
    id: "user_specific",
    title: "User-specific",
    description: "Restrict to specific users",
  },
  {
    id: "multi_buy",
    title: "Multi-buy",
    description: "Buy X quantity of product",
  },
  {
    id: "min_orders",
    title: "Min orders",
    description: "Customer must have placed N orders",
  },
  {
    id: "none",
    title: "No restriction",
    description: "Apply coupon to everyone",
  },
];

const initialFormState = {
  code: "",
  image: "",
  offerType: "discount",
  discountType: "fixed",
  discountValue: "",
  applicabilityMode: "global",
  applyCondition: "none",
  targetCategoryTypes: [],
  targetCategories: [],
  targetProducts: [],
  targetUsers: [],
  minQuantity: "",
  minOrders: "",
  minPurchase: "0",
  maxDiscount: "",
  startDate: "",
  validUntil: "",
  usageLimit: "",
  isActive: true,
  requiredProducts: [],
};

const sectionClassName =
  "rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_20px_50px_rgba(8,23,68,0.03)]";
const fieldClassName =
  "w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 transition focus:border-slate-900 focus:bg-white focus:outline-none";
const labelClassName =
  "mb-2 block text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500";
const neutralInlineToggleClass = (active = false) =>
  `inline-flex items-center justify-center rounded-full border px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] transition ${
    active
      ? "border-slate-950 bg-slate-950 text-white shadow-[0_8px_20px_rgba(15,23,42,0.18)]"
      : "border-slate-300 bg-white text-slate-700 hover:border-slate-950 hover:text-slate-950"
  }`;

const toDateInputValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
};

const formatMoney = (value) => `${Number(value || 0).toFixed(2)} Tk`;

const resolveImageValue = (value) => {
  if (!value) return "";
  if (Array.isArray(value)) return resolveImageValue(value[0]);
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    return value.url || value.path || value.secure_url || value.src || "";
  }
  return "";
};

const toImageUrl = (value) => {
  const resolved = resolveImageValue(value);
  if (!resolved) return "";
  if (/^(https?:|data:|blob:)/i.test(resolved)) return resolved;
  const baseRoot = String(baseUrl || "").replace(/\/api\/?$/, "");
  return resolved.startsWith("/")
    ? `${baseRoot}${resolved}`
    : `${baseRoot}/${resolved}`;
};

const resolveProductCategoryId = (product) => {
  const categoryValue = product?.category;
  if (Array.isArray(categoryValue)) {
    const first = categoryValue[0];
    return String(first?._id || first || "");
  }
  return String(categoryValue?._id || categoryValue || "");
};

const SelectionPanel = ({
  title,
  description,
  items,
  selectedValues,
  onToggle,
  onClear,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  emptyText,
  getKey,
  renderContent,
  columnsClassName = "sm:grid-cols-2",
  selectedLabel = "selected",
}) => (
  <div className="rounded-[26px] border border-slate-200 bg-slate-50/90 px-4 pb-4 pt-3.5 shadow-[0_16px_36px_rgba(8,23,68,0.03)] sm:px-5 sm:pb-5 sm:pt-4">
    <div className="mb-3 flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-semibold text-black">{title}</p>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          {description} {selectedValues.length} {selectedLabel}
        </p>
      </div>
      {selectedValues.length > 0 ? (
        <button
          type="button"
          onClick={onClear}
          className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-600 transition hover:border-slate-900 hover:text-black"
        >
          Clear
        </button>
      ) : null}
    </div>

    <label className="relative mb-3 block">
      <FiSearch className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        value={searchValue}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder={searchPlaceholder}
        className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 focus:border-black focus:outline-none"
      />
    </label>

    <div
      className={`grid max-h-[360px] gap-3 overflow-y-auto pr-1 ${columnsClassName}`}
    >
      {items.length === 0 ? (
        <p className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-6 text-sm text-slate-500">
          {emptyText}
        </p>
      ) : (
        items.map((item) => {
          const itemKey = getKey(item);
          const checked = selectedValues.includes(itemKey);

          return (
            <label
              key={itemKey}
              className={`flex min-h-[92px] cursor-pointer items-center rounded-[22px] border px-4 py-4 text-sm transition ${
                checked
                  ? "border-slate-950 bg-slate-950 text-white shadow-[0_18px_32px_rgba(8,23,68,0.08)]"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:shadow-[0_12px_24px_rgba(8,23,68,0.05)]"
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(itemKey)}
                className="sr-only"
              />
              <div className="min-w-0 w-full">{renderContent(item, checked)}</div>
            </label>
          );
        })
      )}
    </div>
  </div>
);

const CATEGORY_TYPE_OPTIONS = [
  "General",
  "Popular",
  "Hot deals",
  "Best Selling",
  "Latest",
];

const AdminCoupons = ({ initialOfferType = "" }) => {
  const { user } = useAuth();
  const [coupons, setCoupons] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(initialFormState);
  const [categoryTypeSearch, setCategoryTypeSearch] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [comboProductSearch, setComboProductSearch] = useState("");
  const [categoryNamesEnabled, setCategoryNamesEnabled] = useState(false);
  const [productsEnabled, setProductsEnabled] = useState(false);

  const isAdmin = user?.userType === "admin";

  const fetchCoupons = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${baseUrl}/coupons`, {
        headers: getAuthHeaders(),
      });
      setCoupons(response.data?.coupons || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load coupons");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      const response = await axios.get(`${baseUrl}/products`, {
        headers: getAuthHeaders(),
      });
      setProducts(response.data?.products || []);
    } catch {
      setProducts([]);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await axios.get(`${baseUrl}/categories`, {
        headers: getAuthHeaders(),
      });
      setCategories(response.data?.categories || []);
    } catch {
      setCategories([]);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const response = await axios.get(`${baseUrl}/auth/admin/all-users`, {
        headers: getAuthHeaders(),
      });
      setUsers(response.data?.users || response.data || []);
    } catch {
      setUsers([]);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      fetchCoupons();
      fetchCategories();
      fetchProducts();
      fetchUsers();
    }
  }, [isAdmin, fetchCoupons, fetchCategories, fetchProducts, fetchUsers]);

  const resetForm = () => {
    setForm(initialFormState);
    setEditingId("");
    setCategoryTypeSearch("");
    setCategorySearch("");
    setProductSearch("");
    setUserSearch("");
    setComboProductSearch("");
    setCategoryNamesEnabled(false);
    setProductsEnabled(false);
  };

  // When opened from "Combo Products" / "Free Delivery Products" tabs,
  // preselect the offer type so the same coupon page is reused (no duplicate UI).
  useEffect(() => {
    if (!initialOfferType) return;
    const normalized = String(initialOfferType).trim().toLowerCase();
    if (!["combo", "free_shipping"].includes(normalized)) return;
    setForm((prev) => ({ ...prev, offerType: normalized }));
  }, [initialOfferType]);

  const handleInputChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const toggleSelection = (field, value) => {
    const normalized = String(value || "").trim();
    if (!normalized) return;

    setForm((prev) => {
      const currentValues = Array.isArray(prev[field]) ? prev[field] : [];
      const exists = currentValues.includes(normalized);

      return {
        ...prev,
        [field]: exists
          ? currentValues.filter((entry) => entry !== normalized)
          : [...currentValues, normalized],
      };
    });
  };

  const buildPayload = () => {
    const condition = form.applyCondition || "none";
    const isCatalogTargeted =
      condition === "product_specific" || condition === "category_specific";

    return {
      code: form.code.trim().toUpperCase(),
      image: String(form.image || "").trim(),
      offerType: form.offerType || "discount",
      discountType: form.discountType,
      applicabilityMode: isCatalogTargeted ? "targeted" : "global",
      applyCondition: condition,
      targetCategoryTypes: isCatalogTargeted
        ? form.targetCategoryTypes.filter(Boolean)
        : [],
      targetCategories:
        condition === "category_specific"
          ? form.targetCategories.filter(Boolean)
          : [],
      targetProducts:
        condition === "product_specific"
          ? form.targetProducts.filter(Boolean)
          : [],
      targetUsers:
        condition === "user_specific" ? form.targetUsers.filter(Boolean) : [],
      minQuantity:
        condition === "multi_buy" ? Number(form.minQuantity || 0) : 0,
      minOrders: condition === "min_orders" ? Number(form.minOrders || 0) : 0,
      discountValue:
        form.offerType === "free_shipping"
          ? Number(form.discountValue || 0)
          : Number(form.discountValue),
      minPurchase: form.minPurchase === "" ? 0 : Number(form.minPurchase),
      maxDiscount: form.maxDiscount === "" ? null : Number(form.maxDiscount),
      startDate: form.startDate || null,
      validUntil: form.validUntil,
      usageLimit: form.usageLimit === "" ? null : Number(form.usageLimit),
      isActive: Boolean(form.isActive),
      requiredProducts:
        form.offerType === "combo" ? form.requiredProducts.filter(Boolean) : [],
    };
  };

  const validateForm = () => {
    if (!form.code.trim()) {
      toast.error("Coupon code is required");
      return false;
    }

    if (
      form.offerType !== "free_shipping" &&
      (!form.discountValue || Number(form.discountValue) <= 0)
    ) {
      toast.error("Discount value must be greater than 0");
      return false;
    }

    if (form.offerType === "combo" && form.requiredProducts.length === 0) {
      toast.error("Please select combo products");
      return false;
    }

    if (
      form.applyCondition === "product_specific" &&
      form.targetProducts.length === 0
    ) {
      toast.error("Select at least one product");
      return false;
    }

    if (
      form.applyCondition === "category_specific" &&
      form.targetCategories.length === 0
    ) {
      toast.error("Select at least one category");
      return false;
    }

    if (
      form.applyCondition === "user_specific" &&
      form.targetUsers.length === 0
    ) {
      toast.error("Select at least one user");
      return false;
    }

    if (
      form.applyCondition === "multi_buy" &&
      (!form.minQuantity || Number(form.minQuantity) < 1)
    ) {
      toast.error("Minimum quantity must be at least 1");
      return false;
    }

    if (
      form.applyCondition === "min_orders" &&
      (!form.minOrders || Number(form.minOrders) < 1)
    ) {
      toast.error("Minimum orders must be at least 1");
      return false;
    }

    if (!form.validUntil) {
      toast.error("End date is required");
      return false;
    }

    if (
      form.startDate &&
      form.validUntil &&
      new Date(form.startDate) > new Date(form.validUntil)
    ) {
      toast.error("End date must be on or after start date");
      return false;
    }

    return true;
  };

  const handleCouponImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const formData = new FormData();
      formData.append("image", file);
      const response = await axios.post(`${baseUrl}/coupons/image-upload`, formData, {
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "multipart/form-data",
        },
      });
      if (response.data?.imageUrl) {
        setForm((prev) => ({ ...prev, image: response.data.imageUrl }));
        toast.success("Coupon image uploaded");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to upload coupon image");
    } finally {
      event.target.value = "";
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateForm()) return;

    try {
      setSaving(true);
      const payload = buildPayload();

      if (editingId) {
        await axios.put(`${baseUrl}/coupons/${editingId}`, payload, {
          headers: getAuthHeaders(),
        });
        toast.success("Coupon updated");
      } else {
        await axios.post(`${baseUrl}/coupons`, payload, {
          headers: getAuthHeaders(),
        });
        toast.success("Coupon created");
      }

      resetForm();
      fetchCoupons();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save coupon");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (coupon) => {
    const nextTargetCategoryTypes = Array.isArray(coupon.targetCategoryTypes)
      ? coupon.targetCategoryTypes.filter(Boolean)
      : [];
    const nextTargetCategories = Array.isArray(coupon.targetCategories)
      ? coupon.targetCategories
          .map((entry) => entry?._id || entry)
          .filter(Boolean)
      : [];
    const nextTargetProducts = Array.isArray(coupon.targetProducts)
      ? coupon.targetProducts
          .map((entry) => entry?._id || entry)
          .filter(Boolean)
      : [];

    const nextTargetUsers = Array.isArray(coupon.targetUsers)
      ? coupon.targetUsers
          .map((entry) => entry?._id || entry)
          .filter(Boolean)
      : [];
    const inferredCondition =
      coupon.applyCondition && coupon.applyCondition !== "none"
        ? coupon.applyCondition
        : nextTargetProducts.length > 0
          ? "product_specific"
          : nextTargetCategories.length > 0
            ? "category_specific"
            : nextTargetUsers.length > 0
              ? "user_specific"
              : Number(coupon.minQuantity || 0) > 0
                ? "multi_buy"
                : Number(coupon.minOrders || 0) > 0
                  ? "min_orders"
                  : "none";

    setEditingId(coupon._id);
    setForm({
      code: coupon.code || "",
      image: coupon.image || "",
      offerType: coupon.offerType || "discount",
      discountType: coupon.discountType || "fixed",
      discountValue: String(coupon.discountValue ?? ""),
      applicabilityMode: coupon.applicabilityMode || "global",
      applyCondition: inferredCondition,
      targetCategoryTypes: nextTargetCategoryTypes,
      targetCategories: nextTargetCategories,
      targetProducts: nextTargetProducts,
      targetUsers: nextTargetUsers,
      minQuantity:
        coupon.minQuantity && Number(coupon.minQuantity) > 0
          ? String(coupon.minQuantity)
          : "",
      minOrders:
        coupon.minOrders && Number(coupon.minOrders) > 0
          ? String(coupon.minOrders)
          : "",
      minPurchase: String(coupon.minPurchase ?? "0"),
      maxDiscount:
        coupon.maxDiscount === null || coupon.maxDiscount === undefined
          ? ""
          : String(coupon.maxDiscount),
      startDate: toDateInputValue(coupon.startDate),
      validUntil: toDateInputValue(coupon.validUntil),
      usageLimit:
        coupon.usageLimit === null || coupon.usageLimit === undefined
          ? ""
          : String(coupon.usageLimit),
      isActive: Boolean(coupon.isActive),
      requiredProducts: Array.isArray(coupon.requiredProducts)
        ? coupon.requiredProducts
            .map((entry) => entry?._id || entry)
            .filter(Boolean)
        : [],
    });
    setCategoryNamesEnabled(
      nextTargetCategories.length > 0 || nextTargetProducts.length > 0,
    );
    setProductsEnabled(nextTargetProducts.length > 0);
  };

  const confirmDelete = async () => {
    if (!deleteTarget?._id) return;

    try {
      setDeleting(true);
      await axios.delete(`${baseUrl}/coupons/${deleteTarget._id}`, {
        headers: getAuthHeaders(),
      });
      toast.success("Coupon deleted");
      setDeleteTarget(null);
      fetchCoupons();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete coupon");
    } finally {
      setDeleting(false);
    }
  };

  const getCouponTargetSummary = (coupon) => {
    if (
      String(coupon?.applicabilityMode || "global").toLowerCase() !== "targeted"
    ) {
      return "Applies to the full catalog";
    }

    const parts = [];
    if (
      Array.isArray(coupon?.targetCategoryTypes) &&
      coupon.targetCategoryTypes.length > 0
    ) {
      parts.push(`${coupon.targetCategoryTypes.length} category type(s)`);
    }
    if (
      Array.isArray(coupon?.targetCategories) &&
      coupon.targetCategories.length > 0
    ) {
      parts.push(`${coupon.targetCategories.length} category name(s)`);
    }
    if (
      Array.isArray(coupon?.targetProducts) &&
      coupon.targetProducts.length > 0
    ) {
      parts.push(`${coupon.targetProducts.length} product(s)`);
    }

    return parts.length > 0 ? parts.join(" | ") : "Targeted catalog selection";
  };

  const categoryTypeOptions = useMemo(() => {
    const dynamicTypes = categories
      .map((category) => String(category?.type || "General").trim())
      .filter(Boolean);
    return [...new Set([...CATEGORY_TYPE_OPTIONS, ...dynamicTypes])];
  }, [categories]);

  const filteredCategoryTypes = useMemo(() => {
    const needle = categoryTypeSearch.trim().toLowerCase();
    if (!needle) return categoryTypeOptions;
    return categoryTypeOptions.filter((option) =>
      option.toLowerCase().includes(needle),
    );
  }, [categoryTypeOptions, categoryTypeSearch]);

  const normalizedSelectedCategoryTypes = useMemo(
    () =>
      form.targetCategoryTypes.map((entry) =>
        String(entry || "")
          .trim()
          .toLowerCase(),
      ),
    [form.targetCategoryTypes],
  );

  const filteredCategories = useMemo(() => {
    const needle = categorySearch.trim().toLowerCase();
    return categories.filter((category) => {
      const categoryType = String(category?.type || "General")
        .trim()
        .toLowerCase();
      if (
        normalizedSelectedCategoryTypes.length > 0 &&
        !normalizedSelectedCategoryTypes.includes(categoryType)
      ) {
        return false;
      }
      const haystack =
        `${category?.name || ""} ${category?.type || ""}`.toLowerCase();
      return !needle || haystack.includes(needle);
    });
  }, [categories, categorySearch, normalizedSelectedCategoryTypes]);

  const selectedCategoryIdSet = useMemo(
    () => new Set(form.targetCategories.map((entry) => String(entry || ""))),
    [form.targetCategories],
  );

  const filteredProducts = useMemo(() => {
    const needle = productSearch.trim().toLowerCase();

    return products.filter((product) => {
      if (form.targetCategories.length > 0 && form.applyCondition === "category_specific") {
        const categoryId = resolveProductCategoryId(product);
        if (!selectedCategoryIdSet.has(categoryId)) {
          return false;
        }
      }
      const haystack =
        `${product?.title || ""} ${product?.brand || ""} ${product?.category?.name || ""}`.toLowerCase();
      return !needle || haystack.includes(needle);
    });
  }, [
    form.applyCondition,
    form.targetCategories.length,
    productSearch,
    products,
    selectedCategoryIdSet,
  ]);

  const filteredUsers = useMemo(() => {
    const needle = userSearch.trim().toLowerCase();
    return (Array.isArray(users) ? users : []).filter((u) => {
      const haystack =
        `${u?.name || ""} ${u?.email || ""} ${u?.phone || ""}`.toLowerCase();
      return !needle || haystack.includes(needle);
    });
  }, [userSearch, users]);

  const filteredComboProducts = useMemo(() => {
    const needle = comboProductSearch.trim().toLowerCase();
    if (!needle) return products;

    return products.filter((product) => {
      const haystack =
        `${product?.title || ""} ${product?.brand || ""} ${product?.category?.name || ""}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [comboProductSearch, products]);

  const selectedCategories = useMemo(
    () =>
      form.targetCategories
        .map((id) =>
          categories.find(
            (category) => String(category?._id || "") === String(id),
          ),
        )
        .filter(Boolean),
    [categories, form.targetCategories],
  );

  const selectedProducts = useMemo(
    () =>
      form.targetProducts
        .map((id) =>
          products.find((product) => String(product?._id || "") === String(id)),
        )
        .filter(Boolean),
    [form.targetProducts, products],
  );

  const selectedComboProducts = useMemo(
    () =>
      form.requiredProducts
        .map((id) =>
          products.find((product) => String(product?._id || "") === String(id)),
        )
        .filter(Boolean),
    [form.requiredProducts, products],
  );

  if (!isAdmin) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
        <h2 className="text-xl font-semibold text-black mb-2">
          Access Required
        </h2>
        <p className="text-gray-600">Only admin can manage coupons.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-8">
        <section className="space-y-6">
          <form onSubmit={handleSubmit} className={sectionClassName}>
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit Coupon" : "Add Coupon"}
                </h2>
                {editingId ? (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    title="Cancel edit"
                  >
                    <FiX className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              {/* Basic Info */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-slate-800">
                  Basic Info
                </h3>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-slate-700">
                      Coupon Code
                    </span>
                    <input
                      name="code"
                      value={form.code}
                      onChange={handleInputChange}
                      placeholder="SUMMER24"
                      className={fieldClassName}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-slate-700">
                      Discount Type
                    </span>
                    <SearchableSelect
                      value={form.discountType}
                      onChange={(value) =>
                        handleInputChange({
                          target: { name: "discountType", value },
                        })
                      }
                      options={[
                        { value: "fixed", label: "Flat Amount" },
                        { value: "percentage", label: "Percentage" },
                      ]}
                      placeholder="Discount Type"
                      searchable={false}
                      portal
                      className="min-w-0"
                      buttonClassName={fieldClassName}
                      menuClassName="rounded-xl"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-slate-700">
                      Discount Value
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      name="discountValue"
                      value={form.discountValue}
                      onChange={handleInputChange}
                      placeholder={
                        form.discountType === "percentage" ? "20" : "150"
                      }
                      className={fieldClassName}
                      disabled={form.offerType === "free_shipping"}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-slate-700">
                      Min Order Amount
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      name="minPurchase"
                      value={form.minPurchase}
                      onChange={handleInputChange}
                      placeholder="0"
                      className={fieldClassName}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-slate-700">
                      Max Uses
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      name="usageLimit"
                      value={form.usageLimit}
                      onChange={handleInputChange}
                      placeholder="Unlimited"
                      className={fieldClassName}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-slate-700">
                      Status
                    </span>
                    <SearchableSelect
                      value={form.isActive ? "active" : "inactive"}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          isActive: value === "active",
                        }))
                      }
                      options={[
                        { value: "active", label: "Active" },
                        { value: "inactive", label: "Inactive" },
                      ]}
                      placeholder="Status"
                      searchable={false}
                      portal
                      className="min-w-0"
                      buttonClassName={fieldClassName}
                      menuClassName="rounded-xl"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-slate-700">
                      Start Date
                    </span>
                    <input
                      type="date"
                      name="startDate"
                      value={form.startDate}
                      onChange={handleInputChange}
                      className={fieldClassName}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-slate-700">
                      End Date
                    </span>
                    <input
                      type="date"
                      name="validUntil"
                      value={form.validUntil}
                      onChange={handleInputChange}
                      className={fieldClassName}
                    />
                  </label>
                </div>

                {/* Coupon Image for Home Page 5th Section */}
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-slate-700">
                    Coupon Image (Home Page 5-Second Popup)
                  </span>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    {form.image ? (
                      <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                        <img
                          src={toImageUrl(form.image)}
                          alt="Coupon preview"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : null}
                    <input
                      name="image"
                      value={form.image}
                      onChange={handleInputChange}
                      placeholder="https://... or upload an image"
                      className={fieldClassName}
                    />
                    <label className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-slate-300 bg-white px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-slate-700 transition hover:border-slate-900 hover:text-black">
                      Upload Image
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleCouponImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Apply Condition (6 Cards matching design) */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-800">
                  Apply Condition
                </h3>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {APPLY_CONDITION_CARDS.map((card) => {
                    const selected = form.applyCondition === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            applyCondition: card.id,
                            applicabilityMode:
                              card.id === "product_specific" ||
                              card.id === "category_specific"
                                ? "targeted"
                                : "global",
                          }))
                        }
                        className={`rounded-xl border px-4 py-3.5 text-center transition cursor-pointer ${
                          selected
                            ? "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <p
                          className={`text-sm font-semibold ${
                            selected ? "text-emerald-900" : "text-slate-800"
                          }`}
                        >
                          {card.title}
                        </p>
                        <p
                          className={`mt-0.5 text-xs ${
                            selected ? "text-emerald-700" : "text-slate-500"
                          }`}
                        >
                          {card.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Condition-specific configuration */}
                {form.applyCondition === "product_specific" ? (
                  <div className="pt-2">
                    <SelectionPanel
                      title="Select Products"
                      description="Restrict this coupon to selected products."
                      items={filteredProducts}
                      selectedValues={form.targetProducts}
                      onToggle={(value) => toggleSelection("targetProducts", value)}
                      onClear={() =>
                        setForm((prev) => ({ ...prev, targetProducts: [] }))
                      }
                      searchValue={productSearch}
                      onSearchChange={setProductSearch}
                      searchPlaceholder="Search products"
                      emptyText="No products found."
                      getKey={(item) => String(item?._id || "")}
                      renderContent={(item, checked) => {
                        const imageUrl = toImageUrl(item?.images?.[0]);
                        return (
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                              {imageUrl ? (
                                <img
                                  src={imageUrl}
                                  alt={item?.title || "Product"}
                                  className="h-full w-full object-cover"
                                />
                              ) : null}
                            </div>
                            <div className="min-w-0">
                              <p
                                className={`truncate text-sm font-semibold ${
                                  checked ? "text-white" : "text-slate-900"
                                }`}
                              >
                                {item?.title || "Untitled product"}
                              </p>
                              <p
                                className={`text-xs ${
                                  checked ? "text-slate-200" : "text-slate-500"
                                }`}
                              >
                                {formatMoney(item?.price)}
                              </p>
                            </div>
                          </div>
                        );
                      }}
                    />
                  </div>
                ) : null}

                {form.applyCondition === "category_specific" ? (
                  <div className="pt-2">
                    <SelectionPanel
                      title="Select Categories"
                      description="Restrict this coupon to selected categories."
                      items={filteredCategories}
                      selectedValues={form.targetCategories}
                      onToggle={(value) =>
                        toggleSelection("targetCategories", value)
                      }
                      onClear={() =>
                        setForm((prev) => ({ ...prev, targetCategories: [] }))
                      }
                      searchValue={categorySearch}
                      onSearchChange={setCategorySearch}
                      searchPlaceholder="Search categories"
                      emptyText="No categories found."
                      getKey={(item) => String(item?._id || "")}
                      renderContent={(item, checked) => (
                        <div>
                          <p
                            className={`text-sm font-semibold ${
                              checked ? "text-white" : "text-slate-900"
                            }`}
                          >
                            {item?.name || "Category"}
                          </p>
                          <p
                            className={`text-xs ${
                              checked ? "text-slate-200" : "text-slate-500"
                            }`}
                          >
                            {item?.type || "General"}
                          </p>
                        </div>
                      )}
                    />
                  </div>
                ) : null}

                {form.applyCondition === "user_specific" ? (
                  <div className="pt-2">
                    <SelectionPanel
                      title="Select Users"
                      description="Only selected logged-in users can apply this coupon."
                      items={filteredUsers}
                      selectedValues={form.targetUsers}
                      onToggle={(value) => toggleSelection("targetUsers", value)}
                      onClear={() =>
                        setForm((prev) => ({ ...prev, targetUsers: [] }))
                      }
                      searchValue={userSearch}
                      onSearchChange={setUserSearch}
                      searchPlaceholder="Search by name, email, or phone"
                      emptyText="No users found."
                      getKey={(item) => String(item?._id || "")}
                      renderContent={(item, checked) => (
                        <div>
                          <p
                            className={`text-sm font-semibold ${
                              checked ? "text-white" : "text-slate-900"
                            }`}
                          >
                            {item?.name || "Unnamed User"}
                          </p>
                          <p
                            className={`text-xs ${
                              checked ? "text-slate-200" : "text-slate-500"
                            }`}
                          >
                            {item?.phone || item?.email || ""}
                          </p>
                        </div>
                      )}
                    />
                  </div>
                ) : null}

                {form.applyCondition === "multi_buy" ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <label className="block max-w-xs">
                      <span className="mb-1.5 block text-xs font-medium text-slate-700">
                        Minimum Quantity (X)
                      </span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        name="minQuantity"
                        value={form.minQuantity}
                        onChange={handleInputChange}
                        placeholder="e.g. 2"
                        className={fieldClassName}
                      />
                    </label>
                  </div>
                ) : null}

                {form.applyCondition === "min_orders" ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <label className="block max-w-xs">
                      <span className="mb-1.5 block text-xs font-medium text-slate-700">
                        Minimum Orders Placed (N)
                      </span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        name="minOrders"
                        value={form.minOrders}
                        onChange={handleInputChange}
                        placeholder="e.g. 3"
                        className={fieldClassName}
                      />
                    </label>
                  </div>
                ) : null}
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingId ? "Update" : "Add"}
                </button>
              </div>
            </div>
          </form>
        </section>

        <section className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-950">
                Coupons ({coupons.length})
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Review active coupon entries, targets, and lifecycle status.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchCoupons}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-900 hover:text-black"
            >
              <FiRefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className={`${sectionClassName} text-sm text-slate-500`}>
              Loading coupons...
            </div>
          ) : coupons.length === 0 ? (
            <div className={sectionClassName}>
              <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-10 text-center">
                <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-white text-slate-900 shadow-sm">
                  <FiTag className="h-10 w-10 opacity-25" />
                </div>
                <h3 className="text-2xl font-bold text-slate-950">
                  No Active Coupons
                </h3>
                <p className="mx-auto mt-3 max-w-xs text-sm leading-6 text-slate-500">
                  Create your first coupon above and bring targeted offers into
                  the storefront.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {coupons.map((coupon) => {
                const isActive = Boolean(coupon?.isActive);
                const isTargeted =
                  String(
                    coupon?.applicabilityMode || "global",
                  ).toLowerCase() === "targeted";

                return (
                  <div key={coupon._id} className={sectionClassName}>
                    <div className="flex flex-col gap-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex min-w-0 items-start gap-4">
                          {coupon.image ? (
                            <img
                              src={toImageUrl(coupon.image)}
                              alt={coupon.code}
                              className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 object-cover bg-slate-50"
                            />
                          ) : null}
                          <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-white">
                              {coupon.code}
                            </span>
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                isActive
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {isActive ? "Active" : "Inactive"}
                            </span>
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                              {isTargeted ? "Targeted" : "Global"}
                            </span>
                          </div>

                          <p className="mt-3 text-sm text-slate-600">
                            {(coupon.offerType || "discount") ===
                            "free_shipping"
                              ? "Free delivery offer"
                              : coupon.discountType === "percentage"
                                ? `${coupon.discountValue}% discount`
                                : `${coupon.discountValue} Tk discount`}
                          </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(coupon)}
                            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-900 hover:text-black"
                          >
                            <FiEdit className="h-4 w-4" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(coupon)}
                            className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:border-rose-300"
                          >
                            <FiTrash2 className="h-4 w-4" />
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                            Restrictions
                          </p>
                          <div className="mt-3 space-y-2 text-sm text-slate-700">
                            <div className="flex items-center justify-between gap-3">
                              <span>Minimum purchase</span>
                              <strong className="text-slate-950">
                                {formatMoney(coupon.minPurchase || 0)}
                              </strong>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <span>Max discount</span>
                              <strong className="text-slate-950">
                                {coupon.maxDiscount === null ||
                                coupon.maxDiscount === undefined
                                  ? "No limit"
                                  : formatMoney(coupon.maxDiscount)}
                              </strong>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <span>Usage</span>
                              <strong className="text-slate-950">
                                {coupon.usedCount || 0}
                                {coupon.usageLimit
                                  ? ` / ${coupon.usageLimit}`
                                  : ""}
                              </strong>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                            Coverage
                          </p>
                          <div className="mt-3 space-y-2 text-sm text-slate-700">
                            <div className="flex items-center justify-between gap-3">
                              <span>Applies to</span>
                              <strong className="text-right text-slate-950">
                                {getCouponTargetSummary(coupon)}
                              </strong>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <span>Expires</span>
                              <strong className="text-slate-950">
                                {toDateInputValue(coupon.validUntil) || "N/A"}
                              </strong>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <span>Offer mode</span>
                              <strong className="text-slate-950">
                                {coupon.offerType === "combo"
                                  ? "Combo"
                                  : coupon.offerType === "free_shipping"
                                    ? "Free delivery"
                                    : "Discount"}
                              </strong>
                            </div>
                          </div>
                        </div>
                      </div>

                      {coupon.offerType === "combo" ? (
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
                          Combo products:{" "}
                          <span className="font-semibold text-slate-950">
                            {Array.isArray(coupon.requiredProducts)
                              ? coupon.requiredProducts.length
                              : 0}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete coupon"
        message={
          deleteTarget?.code
            ? `Delete coupon ${deleteTarget.code}?`
            : "Delete this coupon?"
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        isDanger
        isLoading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
};

export default AdminCoupons;
