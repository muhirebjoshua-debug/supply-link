"""Seed categories, suppliers, and products on startup."""
from datetime import datetime, timezone
from auth_utils import hash_password


CATEGORIES = [
    {"name": "Agriculture", "icon": "sprout", "description": "Fresh produce, grains, livestock feed"},
    {"name": "Building Materials", "icon": "hammer", "description": "Cement, steel, bricks, timber"},
    {"name": "Food & Beverage", "icon": "utensils", "description": "Packaged foods, drinks, ingredients"},
    {"name": "Electronics", "icon": "cpu", "description": "Devices, accessories, tools"},
    {"name": "Household", "icon": "house", "description": "Cleaning, furniture, utilities"},
    {"name": "Textiles", "icon": "shirt", "description": "Fabrics, uniforms, packaging"},
    {"name": "Coffee & Tea", "icon": "coffee", "description": "Rwandan single-origin coffee, tea, accessories"},
    {"name": "Industrial Equipment", "icon": "wrench", "description": "Generators, machinery, power tools"},
]


SUPPLIERS = [
    {"email": "akagera@supplylink.rw", "name": "Akagera Agro Ltd", "phone": "+250788111222", "business_name": "Akagera Agro", "password": "Supplier@123"},
    {"email": "rwanda-build@supplylink.rw", "name": "Rwanda Build Co.", "phone": "+250788333444", "business_name": "Rwanda Build Co.", "password": "Supplier@123"},
    {"email": "kigalifoods@supplylink.rw", "name": "Kigali Foods Group", "phone": "+250788555666", "business_name": "Kigali Foods Group", "password": "Supplier@123"},
    {"email": "inyange@supplylink.rw", "name": "Inyange Industries Distrib.", "phone": "+250788777800", "business_name": "Inyange Industries", "password": "Supplier@123"},
    {"email": "azam@supplylink.rw", "name": "AZAM Foods Rwanda", "phone": "+250788777801", "business_name": "AZAM Foods Rwanda", "password": "Supplier@123"},
    {"email": "questioncoffee@supplylink.rw", "name": "Question Coffee Roasters", "phone": "+250788777802", "business_name": "Question Coffee", "password": "Supplier@123"},
    {"email": "sinapower@supplylink.rw", "name": "Sina Power Systems", "phone": "+250788777803", "business_name": "Sina Power Systems", "password": "Supplier@123"},
    {"email": "sorwathe@supplylink.rw", "name": "Sorwathe Tea Co.", "phone": "+250788777804", "business_name": "Sorwathe Tea", "password": "Supplier@123"},
]


PRODUCTS = [
    {
        "name": "Premium Maize 50kg Bag",
        "description": "Grade A yellow maize, locally sourced from Eastern Province. Ideal for milling and animal feed.",
        "category": "Agriculture",
        "supplier_email": "akagera@supplylink.rw",
        "images": [
            "https://images.pexels.com/photos/36874145/pexels-photo-36874145.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
        ],
        "stock": 120,
        "base_price_rwf": 22000,
        "selling_price_rwf": 26000,
        "location": "Kigali",
    },
    {
        "name": "Fresh Irish Potatoes 100kg",
        "description": "Freshly harvested potatoes from Musanze highlands. Size graded, disease-free.",
        "category": "Agriculture",
        "supplier_email": "akagera@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=940&q=80"
        ],
        "stock": 60,
        "base_price_rwf": 38000,
        "selling_price_rwf": 45000,
        "location": "Musanze",
    },
    {
        "name": "Cement Bag 50kg - Cimerwa",
        "description": "Local Rwandan cement bags for construction. CEM II 42.5N. Pallet orders available.",
        "category": "Building Materials",
        "supplier_email": "rwanda-build@supplylink.rw",
        "images": [
            "https://images.pexels.com/photos/36003981/pexels-photo-36003981.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
        ],
        "stock": 500,
        "base_price_rwf": 9500,
        "selling_price_rwf": 11500,
        "location": "Kigali",
    },
    {
        "name": "Steel Rebar 12mm - 12m Length",
        "description": "Deformed steel reinforcement bars. Bundle of 10 pieces.",
        "category": "Building Materials",
        "supplier_email": "rwanda-build@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=940&q=80"
        ],
        "stock": 80,
        "base_price_rwf": 85000,
        "selling_price_rwf": 98000,
        "location": "Kigali",
    },
    {
        "name": "Sunflower Cooking Oil 20L",
        "description": "Refined sunflower oil in food-grade jerrycans. Wholesale price.",
        "category": "Food & Beverage",
        "supplier_email": "kigalifoods@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=940&q=80"
        ],
        "stock": 200,
        "base_price_rwf": 48000,
        "selling_price_rwf": 56000,
        "location": "Kigali",
    },
    {
        "name": "Rice 25kg - Pakistani Basmati",
        "description": "Premium basmati rice for restaurants and hotels.",
        "category": "Food & Beverage",
        "supplier_email": "kigalifoods@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=940&q=80"
        ],
        "stock": 150,
        "base_price_rwf": 35000,
        "selling_price_rwf": 42000,
        "location": "Kigali",
    },
    {
        "name": "LED Industrial Bulb 24W (Pack of 10)",
        "description": "High-efficiency LED bulbs for warehouses and shops. 2-year warranty.",
        "category": "Electronics",
        "supplier_email": "rwanda-build@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1565636192335-cb524ae95ef9?w=940&q=80"
        ],
        "stock": 300,
        "base_price_rwf": 18000,
        "selling_price_rwf": 23000,
        "location": "Kigali",
    },
    {
        "name": "Detergent Powder 25kg",
        "description": "Industrial laundry detergent, hotel grade.",
        "category": "Household",
        "supplier_email": "kigalifoods@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1610557892470-55d9e80c0bce?w=940&q=80"
        ],
        "stock": 90,
        "base_price_rwf": 28000,
        "selling_price_rwf": 34000,
        "location": "Kigali",
    },
    # ========= Inyange Industries =========
    {
        "name": "Inyange UHT Milk 1L (Carton of 12)",
        "description": "Long-life full-cream UHT milk from Inyange Industries. Carton of 12 × 1L tetrapaks for shops, hotels and schools.",
        "category": "Food & Beverage",
        "supplier_email": "inyange@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1563636619-e9143da7973b?w=940&q=80"
        ],
        "stock": 240,
        "base_price_rwf": 14400,
        "selling_price_rwf": 17000,
        "location": "Kigali",
    },
    {
        "name": "Inyange Mineral Water 500ml (Pack of 24)",
        "description": "Inyange natural mineral water, 24 × 500ml bottles. Best-seller for offices, events and supermarkets.",
        "category": "Food & Beverage",
        "supplier_email": "inyange@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=940&q=80"
        ],
        "stock": 500,
        "base_price_rwf": 6500,
        "selling_price_rwf": 8000,
        "location": "Kigali",
    },
    {
        "name": "Inyange Tropical Fruit Juice 1L (Pack of 12)",
        "description": "Inyange tropical mixed-fruit juice, 12 × 1L cartons. No added preservatives.",
        "category": "Food & Beverage",
        "supplier_email": "inyange@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1622597467836-f3e6f7e3a884?w=940&q=80"
        ],
        "stock": 180,
        "base_price_rwf": 18000,
        "selling_price_rwf": 22000,
        "location": "Kigali",
    },
    {
        "name": "Inyange Drinking Yoghurt 200ml (Pack of 24)",
        "description": "Strawberry & vanilla drinking yoghurt, 24 × 200ml bottles. Cold-chain delivered.",
        "category": "Food & Beverage",
        "supplier_email": "inyange@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1571212515416-fef01fc43637?w=940&q=80"
        ],
        "stock": 90,
        "base_price_rwf": 12000,
        "selling_price_rwf": 15500,
        "location": "Kigali",
    },
    # ========= Akabanga (Sina Gerard) =========
    {
        "name": "Akabanga Chili Oil 25ml (Pack of 24)",
        "description": "The legendary Rwandan Akabanga pili-pili oil — pack of 24 × 25ml bottles. A few drops set any meal on fire.",
        "category": "Food & Beverage",
        "supplier_email": "kigalifoods@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1599045118108-bf9954418b76?w=940&q=80"
        ],
        "stock": 320,
        "base_price_rwf": 9000,
        "selling_price_rwf": 12000,
        "location": "Kigali",
    },
    {
        "name": "Akabanga Chili Oil 100ml (Pack of 12)",
        "description": "Bigger format Akabanga pili-pili oil — 12 × 100ml. Restaurants, butcheries, kebab stands.",
        "category": "Food & Beverage",
        "supplier_email": "kigalifoods@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1612966935326-13ce62da7d4f?w=940&q=80"
        ],
        "stock": 140,
        "base_price_rwf": 24000,
        "selling_price_rwf": 30000,
        "location": "Kigali",
    },
    # ========= AZAM =========
    {
        "name": "AZAM Long-Grain Rice 25kg",
        "description": "AZAM premium long-grain rice in 25kg sacks. Perfect for restaurants and resellers.",
        "category": "Food & Beverage",
        "supplier_email": "azam@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=940&q=80"
        ],
        "stock": 200,
        "base_price_rwf": 32000,
        "selling_price_rwf": 38000,
        "location": "Kigali",
    },
    {
        "name": "AZAM Cooking Oil 5L (Carton of 4)",
        "description": "AZAM refined sunflower cooking oil — carton of 4 × 5L jerrycans.",
        "category": "Food & Beverage",
        "supplier_email": "azam@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=940&q=80"
        ],
        "stock": 160,
        "base_price_rwf": 42000,
        "selling_price_rwf": 50000,
        "location": "Kigali",
    },
    {
        "name": "AZAM Instant Noodles (Carton of 60)",
        "description": "AZAM chicken-flavoured instant noodles, carton of 60 single-serve packs. High-margin shelf product.",
        "category": "Food & Beverage",
        "supplier_email": "azam@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=940&q=80"
        ],
        "stock": 220,
        "base_price_rwf": 14000,
        "selling_price_rwf": 18000,
        "location": "Kigali",
    },
    {
        "name": "AZAM Wheat Flour 50kg",
        "description": "AZAM bread-grade wheat flour in 50kg sacks for bakeries and chapati stands.",
        "category": "Food & Beverage",
        "supplier_email": "azam@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1568254183919-78a4f43a2877?w=940&q=80"
        ],
        "stock": 95,
        "base_price_rwf": 38000,
        "selling_price_rwf": 45000,
        "location": "Kigali",
    },
    # ========= Coffee & Tea =========
    {
        "name": "Rwandan Bourbon Coffee Beans 1kg",
        "description": "Single-origin Bourbon Arabica from Lake Kivu washing stations. Whole bean, medium roast. 1kg foil bag.",
        "category": "Coffee & Tea",
        "supplier_email": "questioncoffee@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1559925393-8be0ec4767c8?w=940&q=80"
        ],
        "stock": 80,
        "base_price_rwf": 16000,
        "selling_price_rwf": 21000,
        "location": "Kigali",
    },
    {
        "name": "Maraba Ground Coffee 250g (Box of 12)",
        "description": "Maraba cooperative ground coffee, fine grind for filter and French press. Box of 12 × 250g pouches.",
        "category": "Coffee & Tea",
        "supplier_email": "questioncoffee@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=940&q=80"
        ],
        "stock": 110,
        "base_price_rwf": 36000,
        "selling_price_rwf": 44000,
        "location": "Huye",
    },
    {
        "name": "Sorwathe Black Tea 250g (Box of 24)",
        "description": "Premium Rwandan black tea from Kinihira estates, box of 24 × 250g. Suitable for hotels and offices.",
        "category": "Coffee & Tea",
        "supplier_email": "sorwathe@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1597481499750-3e6b22637e12?w=940&q=80"
        ],
        "stock": 70,
        "base_price_rwf": 28000,
        "selling_price_rwf": 35000,
        "location": "Rulindo",
    },
    {
        "name": "Sorwathe Green Tea Sachets (Carton of 200)",
        "description": "Pyramid green tea sachets, carton of 200. Hotel and restaurant staple.",
        "category": "Coffee & Tea",
        "supplier_email": "sorwathe@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=940&q=80"
        ],
        "stock": 60,
        "base_price_rwf": 22000,
        "selling_price_rwf": 28000,
        "location": "Rulindo",
    },
    # ========= Industrial Equipment & Electronics =========
    {
        "name": "Diesel Generator 5kVA Silent",
        "description": "Single-phase silent diesel generator, 5kVA. Auto voltage regulation. 1-year warranty. Ideal for shops and offices.",
        "category": "Industrial Equipment",
        "supplier_email": "sinapower@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=940&q=80"
        ],
        "stock": 12,
        "base_price_rwf": 1450000,
        "selling_price_rwf": 1690000,
        "location": "Kigali",
    },
    {
        "name": "Solar Hybrid Inverter 3kW (24V)",
        "description": "MPPT solar hybrid inverter, 3kW, 24V battery system. Pure sine wave. Includes display and remote monitoring.",
        "category": "Industrial Equipment",
        "supplier_email": "sinapower@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1466611653911-95081537e5b7?w=940&q=80"
        ],
        "stock": 22,
        "base_price_rwf": 620000,
        "selling_price_rwf": 745000,
        "location": "Kigali",
    },
    {
        "name": "Industrial Welding Machine 250A",
        "description": "Inverter MMA welding machine 250A, suitable for 2.5–4mm electrodes. Comes with leads and helmet.",
        "category": "Industrial Equipment",
        "supplier_email": "sinapower@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1581094271901-8022df4466f9?w=940&q=80"
        ],
        "stock": 18,
        "base_price_rwf": 240000,
        "selling_price_rwf": 295000,
        "location": "Kigali",
    },
    {
        "name": "Concrete Mixer 350L (Petrol)",
        "description": "Heavy-duty 350L drum concrete mixer, 5.5HP petrol engine. Used by construction sites across Kigali.",
        "category": "Industrial Equipment",
        "supplier_email": "rwanda-build@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1581094288338-2314dddb7ece?w=940&q=80"
        ],
        "stock": 8,
        "base_price_rwf": 980000,
        "selling_price_rwf": 1180000,
        "location": "Kigali",
    },
    {
        "name": "Submersible Water Pump 1HP",
        "description": "Stainless-steel submersible water pump, 1HP, with 50m cable. For boreholes up to 60m.",
        "category": "Industrial Equipment",
        "supplier_email": "sinapower@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1581092919535-94e3a6e4d3f5?w=940&q=80"
        ],
        "stock": 25,
        "base_price_rwf": 175000,
        "selling_price_rwf": 215000,
        "location": "Kigali",
    },
    {
        "name": "Smart POS Terminal (Android, 4G)",
        "description": "Android-based POS with thermal printer, 4G + WiFi, MTN MoMo & Airtel Money integration ready. Bulk pricing for SMEs.",
        "category": "Electronics",
        "supplier_email": "sinapower@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1556742111-a301076d9d18?w=940&q=80"
        ],
        "stock": 40,
        "base_price_rwf": 195000,
        "selling_price_rwf": 245000,
        "location": "Kigali",
    },
    {
        "name": "CCTV 4-Camera Kit 1080p",
        "description": "4-channel CCTV kit with NVR, 1TB HDD, 4 × 1080p IR cameras and cabling. Mobile app monitoring.",
        "category": "Electronics",
        "supplier_email": "sinapower@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1558002038-1055907df827?w=940&q=80"
        ],
        "stock": 30,
        "base_price_rwf": 285000,
        "selling_price_rwf": 345000,
        "location": "Kigali",
    },
    {
        "name": "Commercial Refrigerator 400L Display",
        "description": "Glass-door commercial display fridge, 400L. Ideal for shops and hotels stocking Inyange & Bralirwa products.",
        "category": "Electronics",
        "supplier_email": "sinapower@supplylink.rw",
        "images": [
            "https://images.unsplash.com/photo-1542838132-92c53300491e?w=940&q=80"
        ],
        "stock": 14,
        "base_price_rwf": 520000,
        "selling_price_rwf": 625000,
        "location": "Kigali",
    },
]


async def seed_all(db):
    now = datetime.now(timezone.utc).isoformat()

    # Admin
    import os
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@supplylink.rw")
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@123")
    admin = await db.users.find_one({"email": admin_email})
    from models import new_id
    if not admin:
        await db.users.insert_one({
            "_id": new_id(), "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "SupplyLink Admin", "role": "admin",
            "phone": None, "business_name": None, "created_at": now,
        })

    # Suppliers
    supplier_map = {}
    for s in SUPPLIERS:
        existing = await db.users.find_one({"email": s["email"]})
        if not existing:
            sid = new_id()
            await db.users.insert_one({
                "_id": sid, "email": s["email"],
                "password_hash": hash_password(s["password"]),
                "name": s["name"], "role": "supplier",
                "phone": s["phone"], "business_name": s["business_name"],
                "created_at": now,
            })
            supplier_map[s["email"]] = sid
        else:
            supplier_map[s["email"]] = existing["_id"]

    # Demo buyer
    buyer_email = "buyer@supplylink.rw"
    if not await db.users.find_one({"email": buyer_email}):
        await db.users.insert_one({
            "_id": new_id(), "email": buyer_email,
            "password_hash": hash_password("Buyer@123"),
            "name": "Demo Buyer", "role": "buyer",
            "phone": "+250788999000", "business_name": "Demo Shop",
            "created_at": now,
        })

    # Categories
    cat_map = {}
    for c in CATEGORIES:
        existing = await db.categories.find_one({"name": c["name"]})
        if not existing:
            cid = new_id()
            await db.categories.insert_one({"_id": cid, **c})
            cat_map[c["name"]] = cid
        else:
            cat_map[c["name"]] = existing["_id"]

    # Products
    for p in PRODUCTS:
        if await db.products.find_one({"name": p["name"]}):
            continue
        pid = new_id()
        await db.products.insert_one({
            "_id": pid,
            "name": p["name"],
            "description": p["description"],
            "category_id": cat_map[p["category"]],
            "supplier_id": supplier_map[p["supplier_email"]],
            "images": p["images"],
            "stock": p["stock"],
            "base_price_rwf": p["base_price_rwf"],
            "selling_price_rwf": p["selling_price_rwf"],
            "location": p["location"],
            "created_at": now,
        })

    # AI settings
    if not await db.settings.find_one({"_id": "ai"}):
        await db.settings.insert_one({
            "_id": "ai",
            "recommendations_enabled": True,
            "auto_description_enabled": True,
            "chat_assistant_enabled": True,
        })
