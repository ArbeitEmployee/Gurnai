require("dotenv").config();
const mongoose = require("mongoose");
const { uploadImageBuffer } = require("../src/config/cloudinary");

const User = require("../src/models/User");
const Category = require("../src/models/Category");
const Brand = require("../src/models/Brand");
const Product = require("../src/models/Product");
const ProductImage = require("../src/models/ProductImage");

const uploadRemoteToCloudinary = async (url, folder) => {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "GhurnaiDemoSeeder/1.0 (https://ghurnai.local)",
    },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch image ${url}: ${res.status}`);
  }
  const arrayBuf = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  return uploadImageBuffer(buffer, {
    folder,
    resource_type: "image",
    transformation: [{ quality: "auto:best", fetch_format: "auto" }],
  });
};

async function seedElectronicsAddon() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is not set in .env");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB");

    const admin =
      (await User.findOne({ userType: "admin" })) ||
      (await User.findOne({ email: "admin@gmail.com" }));

    if (!admin) {
      throw new Error("No admin user found.");
    }

    const imageUrls = {
      charger_1:
        "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/1.5V_Lithium_Battery_Charger_and_Cable_Front_Picture.png/960px-1.5V_Lithium_Battery_Charger_and_Cable_Front_Picture.png",
      cover_1:
        "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Apple_iPhone_17_Silicone_Case_%28Black%29.jpg/960px-Apple_iPhone_17_Silicone_Case_%28Black%29.jpg",
      cover_2:
        "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f3/IPhone_case_wikipedia.jpg/960px-IPhone_case_wikipedia.jpg",
      earbuds_1:
        "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/Airpods_4.jpg/960px-Airpods_4.jpg",
      neckband_1:
        "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/32/2023_S%C5%82uchawki_Sony_WI-XB400_%283%29.jpg/960px-2023_S%C5%82uchawki_Sony_WI-XB400_%283%29.jpg",
      speaker_1:
        "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/67/JBL_Flip_3_bluetooth_speaker_%28DSCF2653%29.jpg/960px-JBL_Flip_3_bluetooth_speaker_%28DSCF2653%29.jpg",
      powerbank_1:
        "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/2023_Powerbank_Green_Cell_PowerPlay_20_%282%29.jpg/960px-2023_Powerbank_Green_Cell_PowerPlay_20_%282%29.jpg",
      powerbank_2:
        "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a8/2023_Powerbank_Green_Cell_PowerPlay_20_%284%29.jpg/960px-2023_Powerbank_Green_Cell_PowerPlay_20_%284%29.jpg",
    };

    const uploaded = {};
    for (const [key, url] of Object.entries(imageUrls)) {
      console.log(`Uploading ${key} to Cloudinary...`);
      uploaded[key] = await uploadRemoteToCloudinary(url, "products");
      console.log(`  -> ${uploaded[key].secure_url}`);
    }

    // 1. Electronics Categories (upsert, keeping existing categories intact)
    const categoriesData = [
      {
        name: "Chargers & Cables",
        type: "Popular",
        description: "Fast USB-C adapters, charging cables, and wall chargers.",
        imgKey: "charger_1",
      },
      {
        name: "Mobile Covers & Cases",
        type: "General",
        description: "Silicone, shockproof, and protective smartphone covers.",
        imgKey: "cover_1",
      },
      {
        name: "Earphones & Bluetooth Audio",
        type: "Best Selling",
        description: "TWS wireless earbuds, Bluetooth neckbands, and portable speakers.",
        imgKey: "earbuds_1",
      },
      {
        name: "Power Banks",
        type: "Hot deals",
        description: "High-capacity 10000mAh and 20000mAh fast charging power banks.",
        imgKey: "powerbank_1",
      },
    ];

    const categoryMap = {};
    for (const cat of categoriesData) {
      const img = uploaded[cat.imgKey];
      const existing = await Category.findOne({ name: cat.name });
      if (existing) {
        existing.type = cat.type;
        existing.description = cat.description;
        existing.image = img.secure_url;
        existing.imagePublicId = img.public_id;
        existing.isActive = true;
        await existing.save();
        categoryMap[cat.name] = existing;
        console.log(`Updated Category: ${cat.name}`);
      } else {
        const created = await Category.create({
          name: cat.name,
          type: cat.type,
          description: cat.description,
          image: img.secure_url,
          imagePublicId: img.public_id,
          isActive: true,
        });
        categoryMap[cat.name] = created;
        console.log(`Created Category: ${cat.name}`);
      }
    }

    // 2. Electronics Brands (upsert)
    const brandsData = [
      { name: "TechGear BD", slug: "techgear-bd", imgKey: "charger_1" },
      { name: "SoundPulse", slug: "soundpulse", imgKey: "earbuds_1" },
    ];

    for (const b of brandsData) {
      const existing = await Brand.findOne({ slug: b.slug });
      if (!existing) {
        await Brand.create({
          name: b.name,
          slug: b.slug,
          description: `Reliable mobile accessories & audio gadgets by ${b.name}`,
          logoUrl: uploaded[b.imgKey].secure_url,
          createdBy: admin._id,
        });
        console.log(`Created Brand: ${b.name}`);
      }
    }

    // 3. Electronics Products
    const productsData = [
      {
        sku: "ELC-CHRG-0001",
        title: "20W Fast USB-C Charger & Cable Combo",
        category: "Chargers & Cables",
        brand: "TechGear BD",
        price: 850,
        salePrice: 650,
        productType: "Best Selling",
        stock: 100,
        imgKey: "charger_1",
        description:
          "Compact 20W PD fast wall charger with braided Type-C charging cable and built-in surge protection.",
      },
      {
        sku: "ELC-COVR-0001",
        title: "Soft Silicone Matte Black Mobile Cover",
        category: "Mobile Covers & Cases",
        brand: "TechGear BD",
        price: 450,
        salePrice: 320,
        productType: "Popular",
        stock: 140,
        imgKey: "cover_1",
        description:
          "Velvet-lined liquid silicone smartphone back cover with raised camera lip and anti-fingerprint matte finish.",
      },
      {
        sku: "ELC-COVR-0002",
        title: "Shockproof Protective Smartphone Case",
        category: "Mobile Covers & Cases",
        brand: "TechGear BD",
        price: 550,
        salePrice: 390,
        productType: "General",
        stock: 95,
        imgKey: "cover_2",
        description:
          "Drop-tested protective mobile case with reinforced corners and slim ergonomic grip.",
      },
      {
        sku: "ELC-AUD-0001",
        title: "TWS Wireless Bluetooth Earbuds Pro",
        category: "Earphones & Bluetooth Audio",
        brand: "SoundPulse",
        price: 1950,
        salePrice: 1490,
        productType: "Best Selling",
        stock: 75,
        imgKey: "earbuds_1",
        description:
          "True wireless Bluetooth 5.3 earbuds with active noise reduction, touch controls, and 24-hour charging case.",
      },
      {
        sku: "ELC-AUD-0002",
        title: "Wireless Bluetooth Neckband Earphone (Extra Bass)",
        category: "Earphones & Bluetooth Audio",
        brand: "SoundPulse",
        price: 1250,
        salePrice: 950,
        productType: "Popular",
        stock: 80,
        imgKey: "neckband_1",
        description:
          "Lightweight magnetic Bluetooth neckband earphone with deep bass drivers and 18-hour battery life.",
      },
      {
        sku: "ELC-AUD-0003",
        title: "Portable Waterproof Bluetooth Speaker",
        category: "Earphones & Bluetooth Audio",
        brand: "SoundPulse",
        price: 2650,
        salePrice: 2150,
        productType: "Hot deals",
        stock: 45,
        imgKey: "speaker_1",
        description:
          "360-degree stereo portable Bluetooth speaker with IPX7 water resistance and 12-hour playtime.",
      },
      {
        sku: "ELC-PWB-0001",
        title: "20000mAh 22.5W Fast Charging Power Bank",
        category: "Power Banks",
        brand: "TechGear BD",
        price: 2200,
        salePrice: 1750,
        productType: "Best Selling",
        stock: 60,
        imgKey: "powerbank_1",
        description:
          "High-capacity 20000mAh dual-USB & Type-C PD fast charging power bank with LED battery indicator.",
      },
      {
        sku: "ELC-PWB-0002",
        title: "10000mAh Slim Dual-Port Power Bank",
        category: "Power Banks",
        brand: "TechGear BD",
        price: 1450,
        salePrice: 1150,
        productType: "Latest",
        stock: 75,
        imgKey: "powerbank_2",
        description:
          "Pocket-friendly 10000mAh portable power bank supporting simultaneous 2-device fast charging.",
      },
    ];

    for (let i = 0; i < productsData.length; i++) {
      const p = productsData[i];
      const existing = await Product.findOne({ sku: p.sku });
      if (existing) {
        console.log(`Skipped existing SKU: ${p.sku}`);
        continue;
      }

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
        sku: p.sku,
        features: [
          "6 Months Official Replacement Warranty",
          "100% Authentic Tech Accessory",
          "Fast Home Delivery Across Bangladesh",
          "Cash On Delivery (COD) Available",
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
        ratingAverage: Number((4.5 + ((i + 1) % 5) * 0.1).toFixed(1)),
        ratingCount: 15 + i * 4,
        viewCount: 180 + i * 30,
      });
      console.log(`Created Product: ${p.title} -> ${p.category}`);
    }

    console.log("==========================================");
    console.log("Electronics categories & products seeded to Cloudinary & MongoDB!");
    console.log("==========================================");
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Electronics seed error:", error);
    process.exit(1);
  }
}

seedElectronicsAddon();
