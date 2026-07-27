function normalizeProducts(products) {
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

async function loadProducts() {
    const response = await fetch("/api/products");
    const products = normalizeProducts(await response.json());

    const container = document.getElementById("products");
    container.innerHTML = "";

    products.forEach((product) => {
        const card = document.createElement("div");
        card.className = "pcard";

        const img = document.createElement("img");
        img.className = "pfp";
        img.src = product.picture || placeholderImage;
        img.alt = product.name || "product";
        img.addEventListener("error", () => {
            img.src = placeholderImage;
        });

        const pname = document.createElement("p");
        pname.className = "pname";
        pname.textContent = product.name || "";

        const pprice = document.createElement("p");
        pprice.className = "pprice";
        pprice.textContent = product.price || "";

        card.appendChild(img);
        card.appendChild(pname);
        card.appendChild(pprice);

        container.appendChild(card);
    });
}

loadProducts();
