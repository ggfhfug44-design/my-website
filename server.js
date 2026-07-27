const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
app.use(express.json({ limit: "15mb" }));

const DATA_DIR = path.join(__dirname, "data");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");

app.use(express.static(path.join(__dirname, "public")));

function ensureDataFile() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    if (!fs.existsSync(PRODUCTS_FILE)) {
        fs.writeFileSync(PRODUCTS_FILE, "[]", "utf8");
    }
}

function readProducts() {
    ensureDataFile();

    try {
        const raw = fs.readFileSync(PRODUCTS_FILE, "utf8");
        const products = JSON.parse(raw);
        return Array.isArray(products) ? products : [];
    } catch {
        return [];
    }
}

function writeProducts(products) {
    ensureDataFile();
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
}

function sortProducts(products) {
    const collator = new Intl.Collator("ar", {
        sensitivity: "base",
        numeric: true
    });

    return [...products].sort((a, b) => {
        const nameA = String(a?.name ?? "");
        const nameB = String(b?.name ?? "");
        return collator.compare(nameA, nameB) || Number(a?.id ?? 0) - Number(b?.id ?? 0);
    });
}

function splitTextValues(value) {
    if (Array.isArray(value)) {
        return value.map(v => String(v).trim()).filter(Boolean);
    }

    if (value === null || value === undefined) {
        return [];
    }

    const text = String(value).replace(/\r/g, "\n").trim();
    if (!text) {
        return [];
    }

    if (text.includes("\n")) {
        return text.split("\n").map(v => v.trim()).filter(Boolean);
    }

    if (text.includes(",")) {
        return text.split(",").map(v => v.trim()).filter(Boolean);
    }

    return [text];
}

function normalizePicture(value) {
    if (Array.isArray(value)) {
        return String(value[0] ?? "").trim();
    }
    return String(value ?? "").trim();
}

function nextId(products) {
    const maxId = products.reduce((max, product) => Math.max(max, Number(product?.id) || 0), 0);
    return Math.max(Date.now(), maxId + 1);
}

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/api/products", (req, res) => {
    const products = sortProducts(readProducts());
    res.json(products);
});

app.post("/api/products", (req, res) => {
    const products = readProducts();
    const entries = Array.isArray(req.body?.products) ? req.body.products : [req.body];

    let addedCount = 0;
    let currentId = nextId(products);

    for (const entry of entries) {
        const names = splitTextValues(entry?.name);
        const prices = splitTextValues(entry?.price);
        const picture = normalizePicture(entry?.picture);

        const total = Math.max(names.length, prices.length, 1);

        for (let i = 0; i < total; i++) {
            const name = names[i] ?? names[names.length - 1] ?? "";
            const price = prices[i] ?? prices[prices.length - 1] ?? "";

            if (!String(name).trim()) {
                continue;
            }

            products.push({
                id: currentId++,
                name: String(name).trim(),
                price: String(price).trim(),
                picture
            });
            addedCount++;
        }
    }

    writeProducts(sortProducts(products));
    res.json({ message: "تمت الإضافة", added: addedCount });
});

app.put("/api/products/:id", (req, res) => {
    const products = readProducts();
    const id = Number(req.params.id);
    const index = products.findIndex(product => Number(product?.id) === id);

    if (index === -1) {
        return res.status(404).json({ message: "المادة غير موجودة" });
    }

    const current = products[index];
    const name = String(req.body?.name ?? current.name ?? "").trim();
    const price = String(req.body?.price ?? current.price ?? "").trim();
    const picture = req.body?.picture === undefined
        ? current.picture ?? ""
        : String(req.body.picture ?? "").trim();

    products[index] = {
        ...current,
        name,
        price,
        picture
    };

    writeProducts(sortProducts(products));
    res.json({ message: "تم حفظ التعديل" });
});

app.delete("/api/products/:id", (req, res) => {
    const products = readProducts();
    const id = Number(req.params.id);
    const before = products.length;
    const next = products.filter(product => Number(product?.id) !== id);

    if (next.length === before) {
        return res.status(404).json({ message: "المادة غير موجودة" });
    }

    writeProducts(sortProducts(next));
    res.json({ message: "تم الحذف" });
});

app.listen(3000, () => {
    console.log("Server Running");
});
