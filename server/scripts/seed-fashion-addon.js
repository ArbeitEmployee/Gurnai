require("dotenv").config();
const mongoose = require("mongoose");
const { cloudinary } = require("../src/config/cloudinary");

const User = require("../src/models/User");
const Category = require("../src/models/Category");
const Brand = require("../src/models/Brand");
const Product = require("../src/models/Product");
const ProductImage = require("../src/models/ProductImage");

const uploadUrlToCloudinary = async (url, folder) => {
  return cloudinary.uploader.upload(url, {
    folder,
    resource_type: "image",
    transformation: [{ quality: "auto:best", fetch_format: "auto" }],
  });
};

async function seedFashionAddon() {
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

    const fashionImageUrls = {
      shirt_1:
        "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80",
      shirt_2:
        "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80",
      tshirt_1:
        "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80",
      tshirt_2:
        "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80",
      tshirt_3:
        "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=800&q=80",
      pant_1:
        "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80",
      pant_2:
        "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=800&q=80",
      hoodie_1:
        "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80",
      jacket_1:
        "https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=800&q=80",
    };

    const uploaded = {};
    for (const [key, url] of Object.entries(fashionImageUrls)) {
      console.log(`Uploading ${key} to Cloudinary...`);
      uploaded[key] = await uploadUrlToCloudinary(url, "products");
      console.log(`  -> ${uploaded[key].secure_url}`);
    }

    // 1. Fashion Categories (upsert so existing organic categories remain intact)
    const categoriesData = [
      {
        name: "Men's Shirts",
        type: "Popular",
        description: "Formal cotton shirts, Oxford shirts, and casual checkered shirts.",
        imgKey: "shirt_1",
      },
      {
        name: "Men's T-Shirts & Polos",
        type: "Best Selling",
        description: "Heavyweight drop-shoulder tees, pique polos, and graphic t-shirts.",
        imgKey: "tshirt_1",
      },
      {
        name: "Men's Pants & Denim",
        type: "Popular",
        description: "Stretch slim-fit denim jeans, cotton chinos, and casual trousers.",
        imgKey: "pant_1",
      },
      {
        name: "Winter & Jackets",
        type: "Latest",
        description: "Heavy fleece pullover hoodies and classic denim jackets.",
        imgKey: "hoodie_1",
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

    // 2. Fashion Brands (upsert)
    const brandsData = [
      { name: "Vogue Men", slug: "vogue-men", imgKey: "shirt_2" },
      { name: "Urban Attire", slug: "urban-attire", imgKey: "pant_1" },
    ];

    for (const b of brandsData) {
      const existing = await Brand.findOne({ slug: b.slug });
      if (!existing) {
        await Brand.create({
          name: b.name,
          slug: b.slug,
          description: `Modern men's fashion & apparel by ${b.name}`,
          logoUrl: uploaded[b.imgKey].secure_url,
          createdBy: admin._id,
        });
        console.log(`Created Brand: ${b.name}`);
      }
    }

    // 3. Fashion Products (Shirts, Pants, T-Shirts, Hoodies)
    const productsData = [
      {
        sku: "FSH-SHRT-0001",
        title: "Executive Formal Cotton Shirt - Sky Blue",
        category: "Men's Shirts",
        brand: "Vogue Men",
        price: 1650,
        salePrice: 1290,
        productType: "Best Selling",
        stock: 80,
        imgKey: "shirt_1",
        description:
          "100% wrinkle-resistant twill cotton formal shirt with a refined spread collar. Ideal for office and business wear.",
      },
      {
        sku: "FSH-SHRT-0002",
        title: "Men's Casual Checkered Cotton Shirt",
        category: "Men's Shirts",
        brand: "Vogue Men",
        price: 1350,
        salePrice: 990,
        productType: "Popular",
        stock: 70,
        imgKey: "shirt_2",
        description:
          "Breathable pure cotton checkered shirt with button cuffs. Comfortable everyday casual wear.",
      },
      {
        sku: "FSH-TSHT-0001",
        title: "Men's Drop Shoulder Heavyweight T-Shirt (220 GSM)",
        category: "Men's T-Shirts & Polos",
        brand: "Urban Attire",
        price: 750,
        salePrice: 590,
        productType: "Best Selling",
        stock: 150,
        imgKey: "tshirt_1",
        description:
          "Ultra-comfortable 100% combed cotton 220 GSM relaxed drop-shoulder streetwear t-shirt.",
      },
      {
        sku: "FSH-TSHT-0002",
        title: "Men's Solid Pique Cotton Polo Shirt",
        category: "Men's T-Shirts & Polos",
        brand: "Vogue Men",
        price: 890,
        salePrice: 690,
        productType: "Popular",
        stock: 110,
        imgKey: "tshirt_2",
        description:
          "Classic pique weave cotton polo shirt with ribbed collar and double-button placket.",
      },
      {
        sku: "FSH-TSHT-0003",
        title: "Men's Essential Crew Neck Casual Tee",
        category: "Men's T-Shirts & Polos",
        brand: "Urban Attire",
        price: 650,
        salePrice: 480,
        productType: "Hot deals",
        stock: 130,
        imgKey: "tshirt_3",
        description:
          "Soft 180 GSM breathable cotton crew-neck t-shirt for daily casual styling.",
      },
      {
        sku: "FSH-PANT-0001",
        title: "Men's Stretch Slim Fit Denim Jeans - Dark Indigo",
        category: "Men's Pants & Denim",
        brand: "Urban Attire",
        price: 1850,
        salePrice: 1450,
        productType: "Best Selling",
        stock: 85,
        imgKey: "pant_1",
        description:
          "Premium ring-spun cotton denim blended with 2% elastane for flexible slim-fit comfort and YKK zipper.",
      },
      {
        sku: "FSH-PANT-0002",
        title: "Men's Flat Front Cotton Chino Pants - Khaki",
        category: "Men's Pants & Denim",
        brand: "Vogue Men",
        price: 1550,
        salePrice: 1250,
        productType: "Popular",
        stock: 60,
        imgKey: "pant_2",
        description:
          "Super-combed cotton twill chinos with deep side pockets and a clean tailored silhouette.",
      },
      {
        sku: "FSH-WNTR-0001",
        title: "Unisex Heavy Fleece Pullover Hoodie - Charcoal",
        category: "Winter & Jackets",
        brand: "Urban Attire",
        price: 1650,
        salePrice: 1290,
        productType: "Latest",
        stock: 70,
        imgKey: "hoodie_1",
        description:
          "320 GSM brushed fleece hoodie with double-lined hood and front kangaroo pocket.",
      },
      {
        sku: "FSH-WNTR-0002",
        title: "Men's Classic Denim Jacket with Warm Lining",
        category: "Winter & Jackets",
        brand: "Vogue Men",
        price: 2850,
        salePrice: 2290,
        productType: "Hot deals",
        stock: 35,
        imgKey: "jacket_1",
        description:
          "Sturdy stone-washed denim jacket with warm inner lining and classic button-front pockets.",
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
          "100% Authentic Export Quality Fabric",
          "Fast Home Delivery Across Bangladesh",
          "Cash On Delivery (COD) Available",
          "7 Days Easy Size Exchange",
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
        ratingCount: 20 + i * 3,
        viewCount: 140 + i * 22,
      });
      console.log(`Created Product: ${p.title} -> ${p.category}`);
    }

    console.log("==========================================");
    console.log("Fashion categories & shirt/pant products seeded to Cloudinary & MongoDB!");
    console.log("==========================================");
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Fashion seed error:", error);
    process.exit(1);
  }
}

seedFashionAddon();
