import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  Plus,
  X,
  Search,
  Tag,
  Percent,
  IndianRupee,
  Gift,
  Loader2,
  Check,
} from "lucide-react";
import api from "../api/api";

const INITIAL_FORM = {
  promotionType: "coupon",
  name: "",
  code: "",
  offerType: "percentage",

  discountValue: "",
  maxDiscount: "",
  minOrderValue: "",

  buyQuantity: "",
  getQuantity: "",
  getDiscountPercentage: "",

  startsAt: "",
  expiresAt: "",

  usageLimit: "",
  perUserLimit: "1",

  appliesToAllProducts: true,
  collectionName: "",
  applicableProducts: [],
};

export default function Coupons() {
  const [form, setForm] = useState(INITIAL_FORM);

  const [products, setProducts] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loadingProducts, setLoadingProducts] =
    useState(true);

  const [submitting, setSubmitting] =
    useState(false);

  const [productSearch, setProductSearch] =
    useState("");

  const [showProductSelector, setShowProductSelector] =
    useState(false);

  // =====================================================
  // LOAD PRODUCTS
  // =====================================================

  useEffect(() => {
    fetchProducts();
    fetchCollections();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoadingProducts(true);

      const response = await api.get(
        "/coupons/products"
      );

      if (response.data?.success) {
        setProducts(
          response.data.products || []
        );
      } else {
        toast.error(
          response.data?.message ||
            "Unable to load products"
        );
      }
    } catch (error) {
      console.error(
        "Failed to load products:",
        error
      );

      toast.error(
        error.response?.data?.message ||
          "Unable to load products"
      );
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchCollections = async () => {
    try {
      const response = await api.get("/coupons/collections");
      if (response.data?.success) {
        setCollections(response.data.collections || []);
      }
    } catch (error) {
      console.error("Failed to load collections:", error);
    }
  };

  // =====================================================
  // FORM HANDLERS
  // =====================================================

  const handleChange = (e) => {
    const {
      name,
      value,
      type,
      checked,
    } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? checked
          : value,
    }));
  };

  const handleOfferTypeChange = (e) => {
    const offerType = e.target.value;

    setForm((prev) => ({
      ...prev,

      offerType,

      // Clear irrelevant values
      discountValue:
        offerType === "percentage" ||
        offerType === "fixed"
          ? prev.discountValue
          : "",

      buyQuantity:
        offerType === "buy_x_get_y_free" ||
        offerType ===
          "buy_x_get_y_discount"
          ? prev.buyQuantity
          : "",

      getQuantity:
        offerType === "buy_x_get_y_free"
          ? prev.getQuantity
          : "",

      getDiscountPercentage:
        offerType ===
        "buy_x_get_y_discount"
          ? prev.getDiscountPercentage
          : "",
    }));
  };

  // =====================================================
  // PRODUCT SELECTION
  // =====================================================

  const filteredProducts = useMemo(() => {
    const query =
      productSearch
        .trim()
        .toLowerCase();

    if (!query) {
      return products;
    }

    return products.filter((product) =>
      String(product.name || "")
        .toLowerCase()
        .includes(query)
    );
  }, [
    products,
    productSearch,
  ]);

  const isProductSelected = (id) => {
    return form.applicableProducts.some(
      (productId) =>
        String(productId) ===
        String(id)
    );
  };

  const toggleProduct = (id) => {
    setForm((prev) => {
      const exists =
        prev.applicableProducts.some(
          (productId) =>
            String(productId) ===
            String(id)
        );

      return {
        ...prev,

        applicableProducts:
          exists
            ? prev.applicableProducts.filter(
                (productId) =>
                  String(productId) !==
                  String(id)
              )
            : [
                ...prev.applicableProducts,
                id,
              ],
      };
    });
  };

  const removeProduct = (id) => {
    setForm((prev) => ({
      ...prev,
      applicableProducts:
        prev.applicableProducts.filter(
          (productId) =>
            String(productId) !==
            String(id)
        ),
    }));
  };

  // =====================================================
  // VALIDATION
  // =====================================================

  const validateForm = () => {
    if (form.promotionType === "coupon" && !form.name.trim()) {
      toast.error(
        "Promotion name is required"
      );
      return false;
    }

    if (form.promotionType === "coupon" && !form.code.trim()) {
      toast.error(
        "Coupon code is required"
      );
      return false;
    }

    if (
      form.offerType ===
        "percentage" ||
      form.offerType === "fixed"
    ) {
      const value =
        Number(form.discountValue);

      if (
        !Number.isFinite(value) ||
        value <= 0
      ) {
        toast.error(
          "Enter a valid discount"
        );
        return false;
      }

      if (
        form.offerType ===
          "percentage" &&
        value > 100
      ) {
        toast.error(
          "Percentage discount cannot exceed 100%"
        );
        return false;
      }
    }

    if (
      form.offerType ===
        "buy_x_get_y_free" ||
      form.offerType ===
        "buy_x_get_y_discount"
    ) {
      const buy =
        Number(form.buyQuantity);

      if (
        !Number.isInteger(buy) ||
        buy < 1
      ) {
        toast.error(
          "Enter a valid Buy quantity"
        );
        return false;
      }

      if (
        form.offerType === "buy_x_get_y_free" &&
        (!Number.isInteger(Number(form.getQuantity)) ||
          Number(form.getQuantity) < 1)
      ) {
        toast.error("Enter a valid Get quantity");
        return false;
      }
    }

    if (
      form.offerType ===
      "buy_x_get_y_discount"
    ) {
      const percentage =
        Number(
          form.getDiscountPercentage
        );

      if (
        !Number.isFinite(
          percentage
        ) ||
        percentage <= 0 ||
        percentage > 100
      ) {
        toast.error(
          "Get discount must be between 1% and 100%"
        );
        return false;
      }
    }

    if (
      form.minOrderValue !== "" &&
      Number(form.minOrderValue) < 0
    ) {
      toast.error(
        "Minimum order value cannot be negative"
      );
      return false;
    }

    if (
      form.maxDiscount !== "" &&
      Number(form.maxDiscount) < 0
    ) {
      toast.error(
        "Maximum discount cannot be negative"
      );
      return false;
    }

    if (
      form.usageLimit !== "" &&
      Number(form.usageLimit) < 1
    ) {
      toast.error(
        "Usage limit must be at least 1"
      );
      return false;
    }

    if (
      form.perUserLimit !== "" &&
      Number(form.perUserLimit) < 1
    ) {
      toast.error(
        "Per-user limit must be at least 1"
      );
      return false;
    }

    if (
      form.startsAt &&
      form.expiresAt &&
      new Date(form.expiresAt) <=
        new Date(form.startsAt)
    ) {
      toast.error(
        "Expiry date must be after start date"
      );
      return false;
    }

    if (
      !form.appliesToAllProducts &&
      form.applicableProducts.length === 0 &&
      !form.collectionName
    ) {
      toast.error(
        "Select at least one product"
      );
      return false;
    }

    return true;
  };

  // =====================================================
  // CREATE PROMOTION
  // =====================================================

 const handleSubmit = async (e) => {
  e.preventDefault();

  if (!validateForm()) return;

  try {
    setSubmitting(true);

    const payload = {
      promotionType: form.promotionType,
      offerType: form.offerType,

      appliesToAllProducts:
        form.appliesToAllProducts,

      applicableProducts:
        form.appliesToAllProducts || form.collectionName
          ? []
          : form.applicableProducts,

      collectionName: form.collectionName || null,

      minOrderValue:
        form.minOrderValue === ""
          ? 0
          : Number(form.minOrderValue),

      maxDiscount:
        form.maxDiscount === ""
          ? null
          : Number(form.maxDiscount),

      usageLimit:
        form.usageLimit === ""
          ? null
          : Number(form.usageLimit),

      perUserLimit:
        form.perUserLimit === ""
          ? 1
          : Number(form.perUserLimit),
    };

    if (form.promotionType === "coupon") {
      payload.name = form.name.trim();
      payload.code = form.code.trim().toUpperCase();
    }

    // Normal discount
    if (
      form.offerType === "percentage" ||
      form.offerType === "fixed"
    ) {
      payload.discountValue =
        Number(form.discountValue);
    }

    // Buy X Get Y
    if (
      form.offerType === "buy_x_get_y_free" ||
      form.offerType === "buy_x_get_y_discount"
    ) {
      payload.buyQuantity =
        Number(form.buyQuantity);

      payload.getQuantity =
        form.offerType === "buy_x_get_y_free"
          ? Number(form.getQuantity)
          : null;
    }

    // Buy X Get Y with discount
    if (
      form.offerType === "buy_x_get_y_discount"
    ) {
      payload.getDiscountPercentage =
        Number(form.getDiscountPercentage);
    }

    // Dates
    if (form.startsAt) {
      payload.startsAt =
        new Date(form.startsAt).toISOString();
    }

    if (form.expiresAt) {
      payload.expiresAt =
        new Date(form.expiresAt).toISOString();
    }

    const response = await api.post(
      "/coupons",
      payload
    );

    if (!response.data?.success) {
      throw new Error(
        response.data?.message ||
          "Failed to create promotion"
      );
    }

    toast.success(
      "Promotion created successfully"
    );

    setForm(INITIAL_FORM);

  } catch (error) {
    console.error(
      "Create promotion error:",
      error
    );

    toast.error(
      error.response?.data?.message ||
        error.message ||
        "Failed to create promotion"
    );
  } finally {
    setSubmitting(false);
  }
};

  // =====================================================
  // SELECTED PRODUCT OBJECTS
  // =====================================================

  const selectedProducts =
    products.filter((product) =>
      form.applicableProducts.some(
        (id) =>
          String(id) ===
          String(product._id)
      )
    );

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Coupons & Discounts
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Create promotions and manage
          discounts for your customers.
        </p>
      </div>

      {/* FORM CARD */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-gray-200 shadow-sm"
      >

        {/* FORM HEADER */}
        <div className="px-6 py-5 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <Tag className="w-5 h-5 text-blue-600" />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Create Promotion
              </h2>

              <p className="text-sm text-gray-500">
                Configure your coupon or offer.
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-8">

          {form.promotionType === "coupon" && <section>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Promotion type
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                ["coupon", "Coupon promotion", "Customer enters a code at checkout."],
                ["general", "General promotion", "Applied automatically to selected products."],
              ].map(([value, label, description]) => (
                <label
                  key={value}
                  className={`flex items-start gap-3 rounded-lg border p-4 cursor-pointer ${
                    form.promotionType === value
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="promotionType"
                    value={value}
                    checked={form.promotionType === value}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        promotionType: e.target.value,
                        name: e.target.value === "general" ? "" : prev.name,
                        code: e.target.value === "general" ? "" : prev.code,
                      }))
                    }
                    className="mt-1"
                  />
                  <span>
                    <span className="block text-sm font-medium text-gray-900">
                      {label}
                    </span>
                    <span className="block mt-1 text-xs text-gray-500">
                      {description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </section>}

          {/* =================================================
              BASIC DETAILS
          ================================================= */}

          {form.promotionType === "coupon" && <section>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Basic Details
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Promotion Name
                </label>

                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Summer Sale"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Coupon Code
                </label>

                <input
                  name="code"
                  value={form.code}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      code:
                        e.target.value
                          .toUpperCase(),
                    }))
                  }
                  placeholder="SUMMER20"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

            </div>
          </section>}

          {/* =================================================
              OFFER TYPE
          ================================================= */}

          {form.promotionType === "coupon" && <section>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Offer
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Offer Type
                </label>

                <select
                  name="offerType"
                  value={form.offerType}
                  onChange={
                    handleOfferTypeChange
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="percentage">
                    Percentage Off
                  </option>

                  <option value="fixed">
                    Fixed Amount Off
                  </option>

                  <option value="buy_x_get_y_free">
                    Buy X Get Y Free
                  </option>

                  <option value="buy_x_get_y_discount">
                    Buy X Get X Discount
                  </option>
                </select>
              </div>

              {/* NORMAL DISCOUNT */}
              {(form.offerType ===
                "percentage" ||
                form.offerType ===
                  "fixed") && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Discount
                  </label>

                  <div className="relative">
                    {form.offerType ===
                      "percentage" ? (
                      <Percent className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    ) : (
                      <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    )}

                    <input
                      name="discountValue"
                      type="number"
                      min="0"
                      step="0.01"
                      value={
                        form.discountValue
                      }
                      onChange={handleChange}
                      placeholder={
                        form.offerType ===
                        "percentage"
                          ? "20"
                          : "500"
                      }
                      className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}

            </div>

            {/* BUY X GET Y */}
            {(form.offerType ===
              "buy_x_get_y_free" ||
              form.offerType ===
                "buy_x_get_y_discount") && (
              <div className="mt-5 p-5 rounded-lg border border-gray-200 bg-gray-50">

                <div className="flex items-center gap-2 mb-4">
                  <Gift className="w-5 h-5 text-blue-600" />

                  <span className="text-sm font-semibold text-gray-900">
                    {form.offerType === "buy_x_get_y_discount"
                      ? "Buy X Get X Discount Configuration"
                      : "Buy X Get Y Configuration"}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Buy Quantity
                    </label>

                    <input
                      name="buyQuantity"
                      type="number"
                      min="1"
                      step="1"
                      value={
                        form.buyQuantity
                      }
                      onChange={handleChange}
                      placeholder="2"
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {form.offerType === "buy_x_get_y_free" && <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Get Quantity
                    </label>

                    <input
                      name="getQuantity"
                      type="number"
                      min="1"
                      step="1"
                      value={
                        form.getQuantity
                      }
                      onChange={handleChange}
                      placeholder="1"
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>}

                  {form.offerType ===
                    "buy_x_get_y_discount" && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Discount on Get %
                      </label>

                      <div className="relative">
                        <input
                          name="getDiscountPercentage"
                          type="number"
                          min="1"
                          max="100"
                          step="0.01"
                          value={
                            form.getDiscountPercentage
                          }
                          onChange={handleChange}
                          placeholder="50"
                          className="w-full px-3 py-2.5 pr-9 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />

                        <Percent className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      </div>
                    </div>
                  )}

                </div>

                <p className="mt-4 text-xs text-gray-500">
                  Example: Buy {form.buyQuantity || 2}
                  {form.offerType ===
                    "buy_x_get_y_discount"
                    ? " products, get the selected discount on the eligible total."
                    : " free."}
                </p>
              </div>
            )}
          </section>}

          {/* =================================================
              CONDITIONS
          ================================================= */}

          {form.promotionType === "coupon" && <section>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Conditions
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Minimum Order Value
                </label>

                <div className="relative">
                  <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />

                  <input
                    name="minOrderValue"
                    type="number"
                    min="0"
                    step="0.01"
                    value={
                      form.minOrderValue
                    }
                    onChange={handleChange}
                    placeholder="1000"
                    className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Maximum Discount
                </label>

                <div className="relative">
                  <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />

                  <input
                    name="maxDiscount"
                    type="number"
                    min="0"
                    step="0.01"
                    value={
                      form.maxDiscount
                    }
                    onChange={handleChange}
                    placeholder="500"
                    className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Total Usage Limit
                </label>

                <input
                  name="usageLimit"
                  type="number"
                  min="1"
                  step="1"
                  value={
                    form.usageLimit
                  }
                  onChange={handleChange}
                  placeholder="Unlimited"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

            </div>

            <div className="mt-5 max-w-md">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Per User Usage Limit
              </label>

              <input
                name="perUserLimit"
                type="number"
                min="1"
                step="1"
                value={
                  form.perUserLimit
                }
                onChange={handleChange}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </section>}

          {/* =================================================
              VALIDITY
          ================================================= */}

          {form.promotionType === "coupon" && <section>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Validity
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Starts At
                </label>

                <input
                  name="startsAt"
                  type="datetime-local"
                  value={
                    form.startsAt
                  }
                  onChange={handleChange}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Expires At
                </label>

                <input
                  name="expiresAt"
                  type="datetime-local"
                  value={
                    form.expiresAt
                  }
                  onChange={handleChange}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

            </div>
          </section>}

          {/* =================================================
              PRODUCTS
          ================================================= */}

          <section>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Products
            </h3>

            <div className="mb-5 max-w-md">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Apply to collection
              </label>
              <select
                name="collectionName"
                value={form.collectionName}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    collectionName: e.target.value,
                    appliesToAllProducts: e.target.value
                      ? false
                      : prev.appliesToAllProducts,
                    applicableProducts: e.target.value
                      ? []
                      : prev.applicableProducts,
                  }))
                }
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select products manually</option>
                {collections.map((collection) => (
                  <option key={collection} value={collection}>
                    {collection}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-gray-500">
                Example: selecting Guldasta applies the promotion to its active products.
              </p>
            </div>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="appliesToAllProducts"
                checked={
                  form.appliesToAllProducts
                }
                onChange={(e) => {
                  const checked =
                    e.target.checked;

                  setForm((prev) => ({
                    ...prev,
                    collectionName: checked ? "" : prev.collectionName,
                    appliesToAllProducts:
                      checked,
                    applicableProducts:
                      checked
                        ? []
                        : prev.applicableProducts,
                  }));

                  if (checked) {
                    setShowProductSelector(
                      false
                    );
                  }
                }}
                className="mt-1 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />

              <div>
                <p className="text-sm font-medium text-gray-800">
                  Apply to all products
                </p>

                <p className="text-xs text-gray-500 mt-1">
                  The promotion can be used
                  on any product.
                </p>
              </div>
            </label>

            {!form.appliesToAllProducts && (
              <div className="mt-5">

                <button
                  type="button"
                  onClick={() =>
                    setShowProductSelector(
                      (prev) => !prev
                    )
                  }
                  className="w-full md:w-auto inline-flex items-center gap-2 px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <Plus className="w-4 h-4" />

                  Select Products
                </button>

                {/* SELECTED PRODUCTS */}
                {selectedProducts.length >
                  0 && (
                  <div className="mt-4 flex flex-wrap gap-2">

                    {selectedProducts.map(
                      (product) => (
                        <div
                          key={
                            product._id
                          }
                          className="inline-flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm"
                        >
                          <span>
                            {product.name}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              removeProduct(
                                product._id
                              )
                            }
                            className="hover:text-red-600"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )
                    )}

                  </div>
                )}

                {/* PRODUCT SELECTOR */}
                {showProductSelector && (
                  <div className="mt-4 border border-gray-200 rounded-xl overflow-hidden">

                    <div className="p-4 border-b border-gray-200 bg-gray-50">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />

                        <input
                          type="text"
                          value={
                            productSearch
                          }
                          onChange={(e) =>
                            setProductSearch(
                              e.target.value
                            )
                          }
                          placeholder="Search products..."
                          className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="max-h-72 overflow-y-auto">

                      {loadingProducts ? (
                        <div className="p-8 flex justify-center">
                          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                        </div>
                      ) : filteredProducts.length ===
                        0 ? (
                        <div className="p-8 text-center text-sm text-gray-500">
                          No products found.
                        </div>
                      ) : (
                        filteredProducts.map(
                          (product) => {
                            const selected =
                              isProductSelected(
                                product._id
                              );

                            return (
                              <button
                                type="button"
                                key={
                                  product._id
                                }
                                onClick={() =>
                                  toggleProduct(
                                    product._id
                                  )
                                }
                                className={`w-full flex items-center justify-between px-4 py-3 text-left border-b border-gray-100 last:border-0 hover:bg-gray-50 ${
                                  selected
                                    ? "bg-blue-50"
                                    : ""
                                }`}
                              >
                                <div className="flex items-center gap-3">

                                  {product.coverImage
                                    ?.url ? (
                                    <img
                                      src={
                                        product
                                          .coverImage
                                          .url
                                      }
                                      alt={
                                        product.name
                                      }
                                      className="w-10 h-10 rounded-md object-cover border"
                                    />
                                  ) : (
                                    <div className="w-10 h-10 rounded-md bg-gray-100 flex items-center justify-center">
                                      <Tag className="w-4 h-4 text-gray-400" />
                                    </div>
                                  )}

                                  <div>
                                    <p className="text-sm font-medium text-gray-800">
                                      {
                                        product.name
                                      }
                                    </p>

                                    {product.price !=
                                      null && (
                                      <p className="text-xs text-gray-500">
                                        ₹
                                        {Number(
                                          product.price
                                        ).toFixed(
                                          2
                                        )}
                                      </p>
                                    )}
                                  </div>

                                </div>

                                <div
                                  className={`w-5 h-5 rounded border flex items-center justify-center ${
                                    selected
                                      ? "bg-blue-600 border-blue-600"
                                      : "border-gray-300"
                                  }`}
                                >
                                  {selected && (
                                    <Check className="w-3.5 h-3.5 text-white" />
                                  )}
                                </div>

                              </button>
                            );
                          }
                        )
                      )}

                    </div>

                  </div>
                )}

              </div>
            )}
          </section>

        </div>

        {/* =================================================
            FOOTER
        ================================================= */}

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">

          <button
            type="button"
            onClick={() => {
              setForm(INITIAL_FORM);
              setProductSearch("");
              setShowProductSelector(false);
            }}
            disabled={submitting}
            className="px-5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Reset
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting && (
              <Loader2 className="w-4 h-4 animate-spin" />
            )}

            {submitting
              ? "Creating..."
              : "Create Promotion"}
          </button>

        </div>

      </form>
    </div>
  );
}