const form = document.getElementById("product-form");
const productId = document.getElementById("productid");
const productname = document.getElementById("productname");
const productprice = document.getElementById("productprice");
const productpicture = document.getElementById("productpicture");
const submit = document.getElementById("submit");
const clearBtn = document.getElementById("clear");
const searchInput = document.getElementById("search");
const adminProducts = document.getElementById("admin-products");
const stats = document.getElementById("stats");

let allProducts = [];

const placeholderImage =
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <rect width="600" height="600" rx="36" fill="#e8e4df"/>
  <rect x="66" y="66" width="468" height="468" rx="28" fill="#f7f4f1" stroke="#c6bfb8" stroke-width="10"/>
  <circle cx="230" cy="220" r="40" fill="#c6bfb8"/>
  <path d="M130 420l100-110 70 80 70-70 100 100v44H130z" fill="#c6bfb8"/>
  <text x="300" y="520" text-anchor="middle" font-family="Arial" font-size="34" fill="#867d74">No Image</text>
</svg>`);

function splitValues(value) {
    const text = String(value || "").replace(/\r/g, "\n").trim();
    if (!text) return [];
    if (text.includes("\n")) return text.split("\n").map(v => v.trim()).filter(Boolean);
    if (text.includes(",")) return text.split(",").map(v => v.trim()).filter(Boolean);
    return [text];
}

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}

function normalizeText(value) {
    return String(value ?? "").trim();
}

function resetForm() {
    form.reset();
    productId.value = "";
    submit.textContent = "إضافة المادة";
    productpicture.value = "";
}

function getFilteredProducts() {
    const q = normalizeText(searchInput.value).toLowerCase();
    if (!q) return allProducts;
    return allProducts.filter(product => {
        return String(product.name ?? "").toLowerCase().includes(q) ||
               String(product.price ?? "").toLowerCase().includes(q);
    });
}

function render() {
    const products = getFilteredProducts();
    stats.textContent = `عدد المواد: ${products.length} / ${allProducts.length}`;
    adminProducts.innerHTML = "";

    if (!products.length) {
        adminProducts.innerHTML = '<div class="empty-state">لا توجد مواد مطابقة</div>';
        return;
    }

    for (const product of products) {
        const card = document.createElement("article");
        card.className = "admin-card";

        const img = document.createElement("img");
        img.className = "admin-image";
        img.src = product.picture || placeholderImage;
        img.alt = product.name || "product";
        img.addEventListener("error", () => {
            img.src = placeholderImage;
        });

        const content = document.createElement("div");
        content.className = "admin-content";

        const title = document.createElement("h3");
        title.textContent = product.name || "";

        const price = document.createElement("p");
        price.className = "admin-price";
        price.textContent = product.price || "";

        const meta = document.createElement("p");
        meta.className = "admin-meta";
        meta.textContent = `ID: ${product.id}`;

        const actions = document.createElement("div");
        actions.className = "admin-actions";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "edit-btn";
        editBtn.textContent = "تعديل";
        editBtn.addEventListener("click", () => {
            productId.value = product.id;
            productname.value = product.name || "";
            productprice.value = product.price || "";
            productpicture.value = "";
            submit.textContent = "حفظ التعديل";
            window.scrollTo({ top: 0, behavior: "smooth" });
        });

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "حذف";
        deleteBtn.addEventListener("click", async () => {
            if (!confirm(`حذف "${product.name}" ؟`)) return;

            const response = await fetch(`/api/products/${product.id}`, {
                method: "DELETE"
            });

            if (response.ok) {
                await loadProducts();
                if (String(productId.value) === String(product.id)) {
                    resetForm();
                }
            } else {
                alert("فشل حذف المادة");
            }
        });

        actions.appendChild(editBtn);
        actions.appendChild(deleteBtn);

        content.appendChild(title);
        content.appendChild(price);
        content.appendChild(meta);
        content.appendChild(actions);

        card.appendChild(img);
        card.appendChild(content);
        adminProducts.appendChild(card);
    }
}

async function loadProducts() {
    const response = await fetch("/api/products");
    allProducts = await response.json();
    render();
}

async function uploadFileAsDataURL(file) {
    if (!file) return "";
    return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(String(e.target.result || ""));
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = normalizeText(productId.value);
    const names = splitValues(productname.value);
    const prices = splitValues(productprice.value);
    const file = productpicture.files[0];
    const pictureData = file ? await uploadFileAsDataURL(file) : undefined;

    if (!names.length) {
        alert("اكتب اسم مادة واحدة على الأقل");
        return;
    }

    if (id) {
        const response = await fetch(`/api/products/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: names[0],
                price: prices[0] ?? prices[prices.length - 1] ?? "",
                picture: pictureData
            })
        });

        if (response.ok) {
            resetForm();
            await loadProducts();
        } else {
            alert("فشل حفظ التعديل");
        }
        return;
    }

    const products = names.map((name, index) => ({
        name,
        price: prices[index] ?? prices[prices.length - 1] ?? prices[0] ?? "",
        picture: pictureData || ""
    }));

    const response = await fetch("/api/products", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ products })
    });

    if (response.ok) {
        alert("تمت الإضافة");
        resetForm();
        await loadProducts();
    } else {
        alert("فشل إضافة المواد");
    }
});

clearBtn.addEventListener("click", resetForm);
searchInput.addEventListener("input", render);

loadProducts();
