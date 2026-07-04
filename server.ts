import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;
const DB_PATH = path.join(process.cwd(), "db.json");

// Helper to read database
function readDB() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const initial = {
        users: {},
        orders: [],
        reviews: [],
        custom_products: [],
        wishlists: {},
        advertisements: []
      };
      fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
      return initial;
    }
    const content = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(content);
    if (!parsed.advertisements) {
      parsed.advertisements = [];
    }
    return parsed;
  } catch (error) {
    console.error("Error reading database file:", error);
    return {
      users: {},
      orders: [],
      reviews: [],
      custom_products: [],
      wishlists: {},
      advertisements: []
    };
  }
}

// Helper to write database
function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing to database file:", error);
  }
}

// Express middlewares
app.use(express.json());

// API Routes

// 1. Auth: Register
app.post("/api/auth/register", (req, res) => {
  try {
    const { email, password, displayName } = req.body;
    if (!email || !password || !displayName) {
      return res.status(400).json({ error: "Missing required register fields" });
    }

    const db = readDB();
    const cleanEmail = email.toLowerCase().trim();

    if (db.users[cleanEmail]) {
      return res.status(400).json({ error: "Email already registered" });
    }

    const uid = "user_" + Math.random().toString(36).substring(2, 9);
    const newUser = {
      uid,
      email: cleanEmail,
      displayName,
      password,
      addresses: [],
      cards: [],
      newsletterSubscribed: false
    };

    db.users[cleanEmail] = newUser;
    writeDB(db);

    res.json({
      uid,
      email: cleanEmail,
      displayName
    });
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 2. Auth: Login
app.post("/api/auth/login", (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Missing email or password" });
    }

    const db = readDB();
    const cleanEmail = email.toLowerCase().trim();
    const user = db.users[cleanEmail];

    if (!user || user.password !== password) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    res.json({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName
    });
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 3. Profiles: Get profile
app.get("/api/profile/:uid", (req, res) => {
  try {
    const { uid } = req.params;
    const db = readDB();

    let foundUser = null;
    for (const email in db.users) {
      if (db.users[email].uid === uid) {
        foundUser = db.users[email];
        break;
      }
    }

    if (!foundUser) {
      return res.status(404).json({ error: "Profile not found" });
    }

    // Don't send back password
    const { password, ...safeProfile } = foundUser;
    res.json(safeProfile);
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 4. Profiles: Update profile
app.post("/api/profile/:uid", (req, res) => {
  try {
    const { uid } = req.params;
    const updateData = req.body;
    const db = readDB();

    let foundEmail = null;
    for (const email in db.users) {
      if (db.users[email].uid === uid) {
        foundEmail = email;
        break;
      }
    }

    if (foundEmail) {
      db.users[foundEmail] = {
        ...db.users[foundEmail],
        ...updateData
      };
    } else {
      // Create profile/user placeholder
      const cleanEmail = (updateData.email || `${uid}@luxecart-guest.com`).toLowerCase().trim();
      db.users[cleanEmail] = {
        uid,
        email: cleanEmail,
        displayName: updateData.displayName || "Authorized User",
        addresses: updateData.addresses || [],
        cards: updateData.cards || [],
        newsletterSubscribed: updateData.newsletterSubscribed || false,
        ...updateData
      };
    }

    writeDB(db);
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 5. Orders: Create order
app.post("/api/orders", (req, res) => {
  try {
    const orderData = req.body;
    const db = readDB();

    const id = "ORD-" + Math.floor(100000 + Math.random() * 900000);
    const newOrder = {
      ...orderData,
      id,
      createdAt: new Date().toISOString(),
      status: orderData.status || "processing"
    };

    db.orders.unshift(newOrder);
    writeDB(db);

    res.json({ id, order: newOrder });
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 6. Orders: Get orders by user id
app.get("/api/orders", (req, res) => {
  try {
    const { userId } = req.query;
    const db = readDB();

    if (!userId) {
      return res.status(400).json({ error: "Missing userId query param" });
    }

    const filtered = db.orders.filter((ord: any) => ord.userId === userId);
    res.json(filtered);
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 7. Orders: Get order by ID
app.get("/api/orders/:id", (req, res) => {
  try {
    const { id } = req.params;
    const db = readDB();

    const order = db.orders.find((ord: any) => ord.id === id);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    res.json(order);
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 8. Orders: Update status
app.patch("/api/orders/:id", (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const db = readDB();

    const orderIdx = db.orders.findIndex((ord: any) => ord.id === id);
    if (orderIdx === -1) {
      return res.status(404).json({ error: "Order not found" });
    }

    const ord = db.orders[orderIdx];
    const trackingHistory = ord.trackingHistory || [];
    const title = status === "shipped" ? "Dispatched / Shipped" : "Delivered at destination";
    const description = status === "shipped" 
      ? "Package cleared the distribution warehouse and is currently in transit with express carrier."
      : "The parcel was accepted by the recipient. Fully signed and finalized.";
    
    const newHistory = [
      { status, timestamp: new Date().toISOString(), title, description },
      ...trackingHistory
    ];

    db.orders[orderIdx] = {
      ...ord,
      status,
      trackingHistory: newHistory
    };

    writeDB(db);
    res.json(db.orders[orderIdx]);
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 9. Reviews: Get reviews for product
app.get("/api/reviews", (req, res) => {
  try {
    const { productId } = req.query;
    const db = readDB();

    if (!productId) {
      return res.status(400).json({ error: "Missing productId query parameter" });
    }

    const filtered = db.reviews.filter((rev: any) => rev.productId === productId);
    res.json(filtered);
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 10. Reviews: Get all reviews
app.get("/api/all-reviews", (req, res) => {
  try {
    const db = readDB();
    res.json(db.reviews);
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 11. Reviews: Submit review
app.post("/api/reviews", (req, res) => {
  try {
    const reviewData = req.body;
    const db = readDB();

    const id = "REV-" + Math.floor(100000 + Math.random() * 900000);
    const newReview = {
      ...reviewData,
      id,
      createdAt: new Date().toISOString()
    };

    db.reviews.unshift(newReview);
    writeDB(db);

    res.json({ id, review: newReview });
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 12. Wishlist: Get wishlist
app.get("/api/wishlist/:uid", (req, res) => {
  try {
    const { uid } = req.params;
    const db = readDB();
    res.json(db.wishlists[uid] || []);
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 13. Wishlist: Toggle item
app.post("/api/wishlist/:uid", (req, res) => {
  try {
    const { uid } = req.params;
    const { productId } = req.body;
    const db = readDB();

    const currentList = db.wishlists[uid] || [];
    let newList;
    if (currentList.includes(productId)) {
      newList = currentList.filter((id: string) => id !== productId);
    } else {
      newList = [...currentList, productId];
    }

    db.wishlists[uid] = newList;
    writeDB(db);
    res.json(newList);
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 14. Custom Products: Add custom product
app.post("/api/custom-products", (req, res) => {
  try {
    const productData = req.body;
    const db = readDB();

    const id = "prod-custom-" + Math.floor(100000 + Math.random() * 900000);
    const fullProduct = {
      ...productData,
      id,
      rating: 5.0,
      reviewCount: 0,
      inStock: productData.stock !== undefined ? productData.stock > 0 : (productData.inStock ?? true)
    };

    db.custom_products.push(fullProduct);
    writeDB(db);

    res.json(fullProduct);
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 15. Custom Products: Get custom products
app.get("/api/custom-products", (req, res) => {
  try {
    const db = readDB();
    res.json(db.custom_products || []);
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 16. Phone Login: Mock send code
app.post("/api/phone/login", (req, res) => {
  try {
    const { phoneNumber } = req.body;
    // Simple response simulating sending verification code
    res.json({ success: true, verificationId: "mock_ver_id_" + Math.random().toString(36).substring(2, 9) });
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 17. Phone Verify: Verify OTP and fetch/create user profile
app.post("/api/phone/verify", (req, res) => {
  try {
    const { phoneNumber, code } = req.body;
    const db = readDB();

    const cleanPhone = phoneNumber.replace(/\D/g, "");
    const uid = "mock_phone_" + (cleanPhone || "guest");
    const email = `${cleanPhone || "guest"}@luxecart-phone.com`;

    let foundUser = null;
    for (const key in db.users) {
      if (db.users[key].uid === uid) {
        foundUser = db.users[key];
        break;
      }
    }

    if (!foundUser) {
      foundUser = {
        uid,
        email,
        displayName: `Phone User (${phoneNumber})`,
        phoneNumber,
        addresses: [],
        cards: [],
        newsletterSubscribed: false
      };
      db.users[email] = foundUser;
      writeDB(db);
    }

    res.json({
      uid: foundUser.uid,
      email: foundUser.email,
      displayName: foundUser.displayName
    });
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 18. Promotion Broadcast
app.post("/api/promotion/broadcast", (req, res) => {
  try {
    const { title, subtitle, description, code, discount } = req.body;
    const db = readDB();

    const subscribers: any[] = [];
    for (const key in db.users) {
      const user = db.users[key];
      if (user.newsletterSubscribed && user.email) {
        subscribers.push({
          email: user.email.toLowerCase().trim(),
          displayName: user.displayName || "LuxeCart Customer"
        });
      }
    }

    res.json({ success: true, sentCount: subscribers.length, subscribers });
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 19. Advertisements: Add custom advertisement
app.post("/api/advertisements", (req, res) => {
  try {
    const adData = req.body;
    const db = readDB();

    const id = "ad-custom-" + Math.floor(100000 + Math.random() * 900000);
    const fullAd = {
      ...adData,
      id
    };

    if (!db.advertisements) {
      db.advertisements = [];
    }
    db.advertisements.push(fullAd);
    writeDB(db);

    res.json(fullAd);
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 20. Advertisements: Get custom advertisements
app.get("/api/advertisements", (req, res) => {
  try {
    const db = readDB();
    res.json(db.advertisements || []);
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// 21. Advertisements: Delete custom advertisement
app.delete("/api/advertisements/:id", (req, res) => {
  try {
    const { id } = req.params;
    const db = readDB();
    if (db.advertisements) {
      db.advertisements = db.advertisements.filter((ad: any) => ad.id !== id);
      writeDB(db);
    }
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Internal server error" });
  }
});

// Vite server integration or production dist asset serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
