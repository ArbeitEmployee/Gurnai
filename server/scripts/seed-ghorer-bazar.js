require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const { uploadImageBuffer } = require("../src/config/cloudinary");
const User = require("../src/models/User");
const Category = require("../src/models/Category");
const Brand = require("../src/models/Brand");
const Product = require("../src/models/Product");
const ProductImage = require("../src/models/ProductImage");
const Banner = require("../src/models/Banner");
const Coupon = require("../src/models/Coupon");

const ARTIFACT_DIR =
  "C:\\Users\\USER\\.gemini\\antigravity\\brain\\f8339cf9-1104-45cc-91a6-37da43f80b5c";

const findGeneratedImage = (prefix) => {
  const files = fs.readdirSync(ARTIFACT_DIR);
  const match = files.find(
    (f) => f.startsWith(prefix) && /\.(jpg|jpeg|png|webp)$/i.test(f),
  );
  if (!match) {
    throw new Error(`Missing generated image for prefix: ${prefix}`);
  }
  return path.join(ARTIFACT_DIR, match);
};

const uploadLocalImageToCloudinary = async (prefix, folder) => {
  const filePath = findGeneratedImage(prefix);
  const buffer = fs.readFileSync(filePath);
  const result = await uploadImageBuffer(buffer, {
    folder,
    resource_type: "image",
    transformation: [{ quality: "auto:best", fetch_format: "auto" }],
  });
  return result;
};

async function ensureAdmin() {
  let admin =
    (await User.findOne({ email: "mehekmart1@gmail.com" })) ||
    (await User.findOne({ email: "admin@gmail.com" })) ||
    (await User.findOne({ userType: "admin" }));

  if (!admin) {
    admin = new User({
      name: "System Admin",
      email: "admin@gmail.com",
      phone: "01711111111",
      password: "admin12345",
      userType: "admin",
      status: "active",
    });
    await admin.save();
    console.log("Created default admin: admin@gmail.com / admin12345");
  }
  return admin;
}

async function seedGhorerBazarDemo() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is not set in .env");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB");

    const admin = await ensureAdmin();

    // Purge existing catalog items so demo data is clean
    await Product.deleteMany({});
    await ProductImage.deleteMany({});
    await Category.deleteMany({});
    await Brand.deleteMany({});
    await Banner.deleteMany({});
    await Coupon.deleteMany({});
    console.log("Cleared existing catalog data.");

    // Upload all images to Cloudinary first
    const imageSpecs = [
      { key: "sundarban_honey", prefix: "sundarban_honey_", folder: "products" },
      { key: "black_seed_honey", prefix: "black_seed_honey_", folder: "products" },
      { key: "honey_nuts", prefix: "honey_nuts_", folder: "products" },
      { key: "mustard_oil", prefix: "mustard_oil_", folder: "products" },
      { key: "gawa_ghee", prefix: "gawa_ghee_", folder: "products" },
      { key: "black_seed_oil", prefix: "black_seed_oil_", folder: "products" },
      { key: "ajwa_dates", prefix: "ajwa_dates_", folder: "products" },
      { key: "medjool_dates", prefix: "medjool_dates_", folder: "products" },
      { key: "turmeric_powder", prefix: "turmeric_powder_", folder: "products" },
      { key: "kala_bhuna_masala", prefix: "kala_bhuna_masala_", folder: "products" },
      { key: "chia_seeds", prefix: "chia_seeds_", folder: "products" },
      { key: "cashew_almond", prefix: "cashew_almond_", folder: "products" },
      { key: "hero_banner_1", prefix: "hero_banner_1_", folder: "ecommerce/banners" },
    ];

    const uploaded = {};
    for (const spec of imageSpecs) {
      console.log(`Uploading ${spec.key} to Cloudinary (${spec.folder})...`);
      uploaded[spec.key] = await uploadLocalImageToCloudinary(
        spec.prefix,
        spec.folder,
      );
      console.log(`  -> ${uploaded[spec.key].secure_url}`);
    }

    // 1. Categories (matched to ghorerbazar.com)
    const categoriesData = [
      {
        name: "Honey",
        type: "Popular",
        description:
          "100% pure Sundarban, Black Seed Flower, and Honey Nuts organic honey.",
        image: uploaded.sundarban_honey.secure_url,
        imagePublicId: uploaded.sundarban_honey.public_id,
      },
      {
        name: "Oil & Ghee",
        type: "Popular",
        description:
          "Cold-pressed Deshi Mustard Oil, Pure Cow Gawa Ghee, and Kalojira Oil.",
        image: uploaded.gawa_ghee.secure_url,
        imagePublicId: uploaded.gawa_ghee.public_id,
      },
      {
        name: "Dates",
        type: "Best Selling",
        description:
          "Premium imported Saudi Ajwa and Egyptian Medjool Jumbo Dates.",
        image: uploaded.ajwa_dates.secure_url,
        imagePublicId: uploaded.ajwa_dates.public_id,
      },
      {
        name: "Masala & Spices",
        type: "General",
        description:
          "Pure unadulterated Turmeric, Chili, and authentic Kala Bhuna Masala.",
        image: uploaded.kala_bhuna_masala.secure_url,
        imagePublicId: uploaded.kala_bhuna_masala.public_id,
      },
      {
        name: "Seeds & Nuts",
        type: "Latest",
        description:
          "Organic Black Chia Seeds and premium roasted Cashew & Almond mixes.",
        image: uploaded.chia_seeds.secure_url,
        imagePublicId: uploaded.chia_seeds.public_id,
      },
    ];

    const categoryMap = {};
    for (const cat of categoriesData) {
      const created = await Category.create(cat);
      categoryMap[cat.name] = created;
      console.log(`Created Category: ${cat.name}`);
    }

    // 2. Brands
    const brandsData = [
      {
        name: "Ghorer Organic",
        slug: "ghorer-organic",
        logoUrl: uploaded.sundarban_honey.secure_url,
      },
      {
        name: "Deshi Pure",
        slug: "deshi-pure",
        logoUrl: uploaded.mustard_oil.secure_url,
      },
      {
        name: "Arabian Harvest",
        slug: "arabian-harvest",
        logoUrl: uploaded.ajwa_dates.secure_url,
      },
    ];

    for (const b of brandsData) {
      await Brand.create({
        name: b.name,
        slug: b.slug,
        description: `Authentic safe food & organic products by ${b.name}`,
        logoUrl: b.logoUrl,
        createdBy: admin._id,
      });
      console.log(`Created Brand: ${b.name}`);
    }

    // 3. Products (each matched to its category and exact Cloudinary image)
    const productsData = [
      {
        title: "Sundarban Natural Honey (500g)",
        category: "Honey",
        brand: "Ghorer Organic",
        price: 850,
        salePrice: 750,
        productType: "Best Selling",
        stock: 60,
        imgKey: "sundarban_honey",
        description:
          "100% raw, unfiltered Sundarban mangrove forest honey collected directly from traditional honey hunters. Rich in natural enzymes and antioxidants.",
      },
      {
        title: "Black Seed Flower Honey (500g)",
        category: "Honey",
        brand: "Ghorer Organic",
        price: 950,
        salePrice: 820,
        productType: "Popular",
        stock: 45,
        imgKey: "black_seed_honey",
        description:
          "Pure Kalojira flower honey harvested from black seed blooms. Dark amber color, aromatic taste, and renowned immunity-boosting benefits.",
      },
      {
        title: "Honey Nuts Mixed Jar (500g)",
        category: "Honey",
        brand: "Ghorer Organic",
        price: 1200,
        salePrice: 990,
        productType: "Hot deals",
        stock: 35,
        imgKey: "honey_nuts",
        description:
          "Nutrient-dense blend of roasted almonds, cashews, walnuts, and pistachios infused in pure natural Sundarban honey.",
      },
      {
        title: "Pure Deshi Mustard Oil (1L)",
        category: "Oil & Ghee",
        brand: "Deshi Pure",
        price: 360,
        salePrice: 320,
        productType: "Best Selling",
        stock: 100,
        imgKey: "mustard_oil",
        description:
          "Traditional wooden-ghani cold-pressed Deshi Mustard Oil (Shorishar Tel) with authentic pungent aroma and zero chemical refining.",
      },
      {
        title: "Pure Cow Gawa Ghee (500g)",
        category: "Oil & Ghee",
        brand: "Deshi Pure",
        price: 950,
        salePrice: 850,
        productType: "Popular",
        stock: 50,
        imgKey: "gawa_ghee",
        description:
          "Rich, granular traditional Gawa Ghee prepared from pure grass-fed cow milk cream. Ideal for biriyani, polao, and daily nutrition.",
      },
      {
        title: "Cold-Pressed Black Seed Oil (250ml)",
        category: "Oil & Ghee",
        brand: "Ghorer Organic",
        price: 650,
        salePrice: 550,
        productType: "Latest",
        stock: 40,
        imgKey: "black_seed_oil",
        description:
          "100% pure first-press Kalojira (Black Seed) oil extracted without heat to preserve thymoquinone and essential fatty acids.",
      },
      {
        title: "Saudi Ajwa Dates Premium (500g)",
        category: "Dates",
        brand: "Arabian Harvest",
        price: 1100,
        salePrice: 920,
        productType: "Best Selling",
        stock: 70,
        imgKey: "ajwa_dates",
        description:
          "Authentic Madinah Ajwa dates, soft and naturally sweet with a rich dark texture. Packed fresh for daily energy and gifting.",
      },
      {
        title: "Egyptian Medjool Jumbo Dates (500g)",
        category: "Dates",
        brand: "Arabian Harvest",
        price: 1250,
        salePrice: 1050,
        productType: "Popular",
        stock: 45,
        imgKey: "medjool_dates",
        description:
          "Super jumbo Egyptian Medjool dates known as the king of dates — caramel-like sweetness, plump and melt-in-mouth.",
      },
      {
        title: "Organic Turmeric Powder - Holud Gura (200g)",
        category: "Masala & Spices",
        brand: "Deshi Pure",
        price: 160,
        salePrice: 135,
        productType: "General",
        stock: 120,
        imgKey: "turmeric_powder",
        description:
          "Sun-dried, stone-ground organic turmeric powder with high curcumin content, bright natural color, and zero artificial dye.",
      },
      {
        title: "Kala Bhuna Special Masala Mix (100g)",
        category: "Masala & Spices",
        brand: "Deshi Pure",
        price: 180,
        salePrice: 150,
        productType: "Latest",
        stock: 80,
        imgKey: "kala_bhuna_masala",
        description:
          "Authentic Chattogram-style Kala Bhuna spice blend crafted from roasted whole spices for rich, smoky traditional beef curry.",
      },
      {
        title: "Organic Black Chia Seeds (250g)",
        category: "Seeds & Nuts",
        brand: "Ghorer Organic",
        price: 420,
        salePrice: 350,
        productType: "Popular",
        stock: 90,
        imgKey: "chia_seeds",
        description:
          "Triple-cleaned organic black chia seeds rich in Omega-3, dietary fiber, and plant protein for smoothies and healthy drinks.",
      },
      {
        title: "Roasted Cashew & Almond Mix (250g)",
        category: "Seeds & Nuts",
        brand: "Arabian Harvest",
        price: 780,
        salePrice: 650,
        productType: "Hot deals",
        stock: 55,
        imgKey: "cashew_almond",
        description:
          "Crunchy lightly-roasted premium whole cashews and California almonds, hygienically packed for healthy everyday snacking.",
      },
    ];

    let idx = 1;
    for (const p of productsData) {
      const catObj = categoryMap[p.category];
      const imgRes = uploaded[p.imgKey];

      await ProductImage.create({
        data: imgRes.secure_url,
        publicId: imgRes.public_id,
        mimeType: `image/${imgRes.format || "jpeg"}`,
        size: imgRes.bytes || 0,
        format: imgRes.format || "jpg",
        width: imgRes.width || 800,
        height: imgRes.height || 800,
        resourceType: "image",
      });

      await Product.create({
        title: p.title,
        description: p.description,
        price: p.price,
        salePrice: p.salePrice,
        priceType: "best",
        category: catObj._id,
        productType: p.productType,
        brand: p.brand,
        stock: p.stock,
        sku: `GHB-ORG-${String(idx).padStart(4, "0")}`,
        features: [
          "100% Pure & Organic Safe Food",
          "Lab Tested & Hygienically Packed",
          "Cash On Delivery Across Bangladesh",
          "Fast Home Delivery",
        ],
        images: [
          {
            url: imgRes.secure_url,
            publicId: imgRes.public_id,
            mimeType: `image/${imgRes.format || "jpeg"}`,
          },
        ],
        isActive: true,
        publicationStatus: "published",
        approvalStatus: "approved",
        ratingAverage: Number((4.6 + (idx % 4) * 0.1).toFixed(1)),
        ratingCount: 18 + idx * 4,
        viewCount: 150 + idx * 25,
      });
      console.log(`Created Product [${idx}]: ${p.title} -> ${p.category}`);
      idx++;
    }

    // 4. Hero & Promotional Banners
    await Banner.create([
      {
        title: "100% Pure & Organic Safe Food",
        description:
          "Sundarban Natural Honey, Pure Cow Gawa Ghee, Deshi Mustard Oil & Authentic Spices.",
        buttonLabel: "Shop Now",
        buttonLink: "/shop",
        type: "hero",
        page: "home",
        image: uploaded.hero_banner_1.secure_url,
        imagePublicId: uploaded.hero_banner_1.public_id,
        isActive: true,
      },
      {
        title: "Premium Dates & Honey Nuts Collection",
        description:
          "Imported Saudi Ajwa, Egyptian Medjool Dates & Honey Nuts delivered fresh.",
        buttonLabel: "Explore Collection",
        buttonLink: "/shop",
        type: "promotional",
        page: "home",
        image: uploaded.honey_nuts.secure_url,
        imagePublicId: uploaded.honey_nuts.public_id,
        isActive: true,
      },
    ]);
    console.log("Created Hero Banners.");

    // 5. Promo Coupon
    await Coupon.create({
      code: "ORGANIC10",
      discountType: "percentage",
      discountValue: 10,
      maxDiscount: 300,
      minPurchase: 500,
      validUntil: new Date(Date.now() + 180 * 24 * 3600 * 1000),
      usageLimit: 5000,
      createdBy: admin._id,
    });
    console.log("Created Coupon: ORGANIC10");

    console.log("==========================================");
    console.log("Ghorer Bazar style demo data seeded with Cloudinary images!");
    console.log("==========================================");
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Seed error:", error);
    process.exit(1);
  }
}

seedGhorerBazarDemo();
