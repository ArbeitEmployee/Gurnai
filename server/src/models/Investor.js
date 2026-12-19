const mongoose = require("mongoose");

const nomineeSchema = new mongoose.Schema(
  {
    nameBn: { type: String, trim: true, default: "", maxlength: 150 },
    nameEn: { type: String, trim: true, default: "", maxlength: 150 },
    fatherName: { type: String, trim: true, default: "", maxlength: 150 },
    motherName: { type: String, trim: true, default: "", maxlength: 150 },
    dateOfBirth: { type: String, trim: true, default: "", maxlength: 40 },
    relation: { type: String, trim: true, default: "", maxlength: 80 },
    nid: { type: String, trim: true, default: "", maxlength: 40 },
    permanentAddress: { type: String, trim: true, default: "", maxlength: 400 },
    presentAddress: { type: String, trim: true, default: "", maxlength: 400 },
    religion: { type: String, trim: true, default: "", maxlength: 60 },
    occupation: { type: String, trim: true, default: "", maxlength: 120 },
    phone: { type: String, trim: true, default: "", maxlength: 30 },
    sharePercentage: { type: String, trim: true, default: "", maxlength: 30 },
    photoUrl: { type: String, trim: true, default: "", maxlength: 1000 },
  },
  { _id: false }
);

const investorSchema = new mongoose.Schema(
  {
    investorId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      index: true,
      maxlength: 30,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    nameBn: {
      type: String,
      trim: true,
      default: "",
      maxlength: 150,
    },
    nameEn: {
      type: String,
      trim: true,
      default: "",
      maxlength: 150,
    },
    designation: {
      type: String,
      trim: true,
      default: "",
      maxlength: 120,
    },
    fatherName: {
      type: String,
      trim: true,
      default: "",
      maxlength: 150,
    },
    motherName: {
      type: String,
      trim: true,
      default: "",
      maxlength: 150,
    },
    dateOfBirth: {
      type: String,
      trim: true,
      default: "",
      maxlength: 40,
    },
    joiningDate: {
      type: String,
      trim: true,
      default: "",
      maxlength: 40,
    },
    nid: {
      type: String,
      trim: true,
      default: "",
      maxlength: 40,
    },
    permanentAddress: {
      type: String,
      trim: true,
      default: "",
      maxlength: 400,
    },
    presentAddress: {
      type: String,
      trim: true,
      default: "",
      maxlength: 400,
    },
    religion: {
      type: String,
      trim: true,
      default: "",
      maxlength: 60,
    },
    occupation: {
      type: String,
      trim: true,
      default: "",
      maxlength: 120,
    },
    phone: {
      type: String,
      trim: true,
      default: "",
      maxlength: 30,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
      maxlength: 150,
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },
    photoUrl: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },
    nominee: {
      type: nomineeSchema,
      default: () => ({}),
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

investorSchema.index({ name: 1, status: 1 });

const Investor = mongoose.model("Investor", investorSchema);

module.exports = Investor;
