"use client";

import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import { FiEdit2, FiImage, FiSave, FiTrash2, FiUpload, FiUser, FiUsers, FiX } from "react-icons/fi";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

const getAuthHeaders = () => {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const PERSONAL_FIELDS = [
  { key: "nameBn", label: "নাম (বাংলা)", placeholder: "বাংলায় নাম" },
  { key: "nameEn", label: "নাম (ইংরেজি) / Name *", placeholder: "Full Name in English" },
  { key: "designation", label: "পদবী (Designation)", placeholder: "e.g. Partner / Investor" },
  { key: "fatherName", label: "পিতা (Father's Name)", placeholder: "Father's name" },
  { key: "motherName", label: "মাতা (Mother's Name)", placeholder: "Mother's name" },
  { key: "dateOfBirth", label: "জন্ম তারিখ (Date of Birth)", placeholder: "DD/MM/YYYY" },
  { key: "joiningDate", label: "যোগদান (Joining Date)", placeholder: "DD/MM/YYYY" },
  { key: "nid", label: "এনআইডি (NID)", placeholder: "National ID number" },
  { key: "phone", label: "মোবাইল নম্বর (Mobile)", placeholder: "01XXXXXXXXX" },
  { key: "email", label: "ইমেইল (Email)", placeholder: "investor@example.com" },
  { key: "religion", label: "ধর্ম (Religion)", placeholder: "Religion" },
  { key: "occupation", label: "পেশা (Occupation)", placeholder: "Occupation / Organization" },
  { key: "presentAddress", label: "বর্তমান ঠিকানা (Present Address)", placeholder: "Present address", fullWidth: true },
  { key: "permanentAddress", label: "স্থায়ী ঠিকানা (Permanent Address)", placeholder: "Permanent address", fullWidth: true },
  { key: "notes", label: "নোট / শর্তাবলী (Notes)", placeholder: "Terms, notes, or additional remarks", fullWidth: true },
];

export const NOMINEE_FIELDS = [
  { key: "nameBn", label: "নাম (বাংলা)", placeholder: "নমিনির বাংলা নাম" },
  { key: "nameEn", label: "নাম (ইংরেজি)", placeholder: "Nominee English name" },
  { key: "fatherName", label: "পিতা (Father's Name)", placeholder: "Father's name" },
  { key: "motherName", label: "মাতা (Mother's Name)", placeholder: "Mother's name" },
  { key: "dateOfBirth", label: "জন্ম তারিখ (Date of Birth)", placeholder: "DD/MM/YYYY" },
  { key: "relation", label: "সম্পর্ক (Relation)", placeholder: "e.g. Wife / Brother / Son" },
  { key: "nid", label: "এনআইডি (NID)", placeholder: "Nominee NID number" },
  { key: "phone", label: "মোবাইল নম্বর (Mobile)", placeholder: "01XXXXXXXXX" },
  { key: "religion", label: "ধর্ম (Religion)", placeholder: "Religion" },
  { key: "occupation", label: "পেশা (Occupation)", placeholder: "Occupation" },
  { key: "sharePercentage", label: "প্রাপ্ত অংশ (Share %)", placeholder: "e.g. 100%" },
  { key: "presentAddress", label: "বর্তমান ঠিকানা (Present Address)", placeholder: "Present address", fullWidth: true },
  { key: "permanentAddress", label: "স্থায়ী ঠিকানা (Permanent Address)", placeholder: "Permanent address", fullWidth: true },
];

export const buildInvestorFormState = (investor = null) => {
  const nominee = investor?.nominee || {};
  return {
    name: investor?.name || "",
    status: investor?.status || "active",
    nameBn: investor?.nameBn || "",
    nameEn: investor?.nameEn || investor?.name || "",
    designation: investor?.designation || "",
    fatherName: investor?.fatherName || "",
    motherName: investor?.motherName || "",
    dateOfBirth: investor?.dateOfBirth || "",
    joiningDate: investor?.joiningDate || "",
    nid: investor?.nid || "",
    permanentAddress: investor?.permanentAddress || "",
    presentAddress: investor?.presentAddress || "",
    religion: investor?.religion || "",
    occupation: investor?.occupation || "",
    phone: investor?.phone || "",
    email: investor?.email || "",
    notes: investor?.notes || "",
    photoUrl: investor?.photoUrl || "",
    nominee: {
      nameBn: nominee.nameBn || "",
      nameEn: nominee.nameEn || "",
      fatherName: nominee.fatherName || "",
      motherName: nominee.motherName || "",
      dateOfBirth: nominee.dateOfBirth || "",
      relation: nominee.relation || "",
      nid: nominee.nid || "",
      permanentAddress: nominee.permanentAddress || "",
      presentAddress: nominee.presentAddress || "",
      religion: nominee.religion || "",
      occupation: nominee.occupation || "",
      phone: nominee.phone || "",
      sharePercentage: nominee.sharePercentage || "",
      photoUrl: nominee.photoUrl || "",
    },
  };
};

export function PhotoUploadField({
  label,
  value = "",
  onChange,
  readOnly = false,
}) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("image", file);
      const res = await axios.post(
        `${baseUrl}/investment/upload-photo`,
        formData,
        {
          headers: {
            ...getAuthHeaders(),
            "Content-Type": "multipart/form-data",
          },
        }
      );
      if (res.data?.success && res.data?.url) {
        onChange?.(res.data.url);
        toast.success("Photo uploaded successfully");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to upload photo");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  if (readOnly) {
    return (
      <div className="sm:col-span-2 flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
        {value ? (
          <img
            src={value}
            alt={label}
            className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
        ) : (
          <div className="w-16 h-16 rounded-xl bg-slate-200/70 dark:bg-slate-700/60 flex items-center justify-center text-slate-400 shrink-0">
            <FiImage size={22} />
          </div>
        )}
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {label}
          </div>
          <div className="text-xs text-slate-700 dark:text-slate-300 truncate mt-0.5">
            {value ? "Photo attached" : "No photo uploaded"}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sm:col-span-2 p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/70 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          {label} <span className="text-slate-400 font-normal">(Optional)</span>
        </label>
        {value && (
          <button
            type="button"
            onClick={() => onChange?.("")}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
          >
            <FiTrash2 size={12} />
            Remove
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        {value ? (
          <img
            src={value}
            alt={label}
            className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
        ) : (
          <div className="w-14 h-14 rounded-xl bg-white dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-400 shrink-0">
            <FiImage size={20} />
          </div>
        )}

        <div className="flex-1 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            placeholder="Paste image URL (https://...) or upload ->"
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 dark:text-indigo-300 dark:border-indigo-800 text-xs font-semibold transition disabled:opacity-50 cursor-pointer shrink-0"
          >
            <FiUpload size={13} />
            <span>{uploading ? "Uploading..." : "Upload Photo"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function InvestorDetailsModal({
  open,
  investor,
  canEdit = false,
  onClose,
  onUpdated,
}) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => buildInvestorFormState(investor));

  useEffect(() => {
    if (investor) {
      setForm(buildInvestorFormState(investor));
      setEditing(false);
    }
  }, [investor, open]);

  if (!open || !investor) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    const resolvedName =
      form.nameEn.trim() || form.nameBn.trim() || form.name.trim();
    if (!resolvedName) {
      toast.error("Investor name is required");
      return;
    }

    try {
      setSaving(true);
      const res = await axios.put(
        `${baseUrl}/investment/investors/${investor._id}`,
        {
          ...form,
          name: resolvedName,
        },
        { headers: getAuthHeaders() }
      );
      if (res.data?.success) {
        toast.success("Investor details updated");
        setEditing(false);
        onUpdated?.(res.data.investor);
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to update investor details"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Investor Details
            </h3>
            <span className="px-2.5 py-0.5 text-xs font-mono font-bold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800">
              ID: {investor.investorId || "Pending"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {canEdit && !editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition cursor-pointer"
              >
                <FiEdit2 size={13} />
                Edit Details
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <FiX size={20} />
            </button>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleSave} className="overflow-y-auto p-5 space-y-6">
          {/* Personal & Family Info */}
          <section className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FiUser className="text-indigo-600" />
                ব্যক্তিগত ও পারিবারিক তথ্য (Personal &amp; Family Info)
              </h4>
              {editing && (
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <PhotoUploadField
                label="ইনভেস্টরের ছবি (Investor Photo)"
                value={form.photoUrl}
                readOnly={!editing}
                onChange={(url) => setForm({ ...form, photoUrl: url })}
              />
              {PERSONAL_FIELDS.map((field) => (
                <div
                  key={field.key}
                  className={field.fullWidth ? "sm:col-span-2" : ""}
                >
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    {field.label}
                  </label>
                  {editing ? (
                    <input
                      type="text"
                      placeholder={field.placeholder}
                      value={form[field.key]}
                      onChange={(e) =>
                        setForm({ ...form, [field.key]: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  ) : (
                    <div className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-200 min-h-[34px]">
                      {form[field.key] || "-"}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Nominee Info */}
          <section className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <FiUsers className="text-emerald-600" />
              নমিনির তথ্য (Nominee Info)
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <PhotoUploadField
                label="নমিনির ছবি (Nominee Photo)"
                value={form.nominee.photoUrl}
                readOnly={!editing}
                onChange={(url) =>
                  setForm({
                    ...form,
                    nominee: {
                      ...form.nominee,
                      photoUrl: url,
                    },
                  })
                }
              />
              {NOMINEE_FIELDS.map((field) => (
                <div
                  key={field.key}
                  className={field.fullWidth ? "sm:col-span-2" : ""}
                >
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    {field.label}
                  </label>
                  {editing ? (
                    <input
                      type="text"
                      placeholder={field.placeholder}
                      value={form.nominee[field.key]}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          nominee: {
                            ...form.nominee,
                            [field.key]: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  ) : (
                    <div className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-200 min-h-[34px]">
                      {form.nominee[field.key] || "-"}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Footer */}
          {editing && (
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setForm(buildInvestorFormState(investor));
                  setEditing(false);
                }}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                <FiSave size={14} />
                {saving ? "Saving..." : "Save Details"}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
