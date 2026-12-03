const $ = (id) => document.getElementById(id);

const products = [1, 2, 3, 4, 5].map((number) => ({
  id: number,
  name: `[Product ${number} name]`,
  brand: "[Confirmed brand]",
  category: number % 2 ? "electronics" : "gifts",
  price: null,
  availability: "in-stock",
  badge: number === 1 ? "New" : "",
  specs: ["[Confirmed specification 1]", "[Confirmed specification 2]"],
}));

const compareIds = new Set();
const wishlistIds = new Set();

function cardTemplate(product) {
  const isWished = wishlistIds.has(product.id);
  return `
    <article class="card" data-product-id="${product.id}">
      ${product.badge ? `<span class="nw">${product.badge}</span>` : ""}
      <button class="wishlist-button" type="button" data-wishlist="${product.id}" aria-label="${isWished ? "Remove from" : "Add to"} wishlist">${isWished ? "♥" : "♡"}</button>
      <button class="pm product-view" type="button" data-view="${product.id}" aria-label="View ${product.name}">[Product image or video]</button>
      <div class="cb">
        <small>${product.brand}</small>
        <h3>${product.name}</h3>
        <p class="pr">[Confirmed price]</p>
        <details class="card-description">
          <summary>${product.category === "electronics" ? "Electronic product template" : "Gift product template"}</summary>
          <p>[Confirmed full product description]</p>
        </details>
        <p><small>In stock</small></p>
        <label class="compare-option"><input type="checkbox" data-compare="${product.id}" /> Compare</label>
        <div class="qr"><a class="add" href="#contact-support">Ask a question</a></div>
      </div>
    </article>`;
}

function renderProducts(list = products) {
  $("cards").innerHTML = list.length
    ? list.map(cardTemplate).join("")
    : '<p class="empty-state">No products match these filters.</p>';
  $("catalog-status").textContent = `${list.length} product${list.length === 1 ? "" : "s"} shown`;
}

function applyFilters() {
  const category = $("category-filter")?.value || "all";
  const brand = $("brand-filter")?.value || "all";
  const maxPrice = Number($("price-filter")?.value);
  const availability = $("availability-filter")?.value || "all";
  const sort = $("sort-products")?.value || "featured";

  let filtered = products.filter(
    (product) =>
      (category === "all" || product.category === category) &&
      (brand === "all" || product.brand === "[Confirmed brand]") &&
      (!maxPrice || product.price === null || product.price <= maxPrice) &&
      (availability === "all" || product.availability === availability),
  );

  if (sort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "price-low") filtered.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  if (sort === "price-high") filtered.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
  renderProducts(filtered);
}

["category-filter", "brand-filter", "price-filter", "availability-filter", "sort-products"].forEach(
  (id) => $(id)?.addEventListener("change", applyFilters),
);

$("cards")?.addEventListener("change", (event) => {
  const checkbox = event.target.closest("[data-compare]");
  if (!checkbox) return;
  const id = Number(checkbox.dataset.compare);

  if (checkbox.checked && compareIds.size >= 3) {
    checkbox.checked = false;
    alert("You can compare up to three products.");
    return;
  }

  checkbox.checked ? compareIds.add(id) : compareIds.delete(id);
  $("compare-count").textContent = compareIds.size;
  $("compare-button").disabled = compareIds.size < 2;
});

$("cards")?.addEventListener("click", (event) => {
  const wishlistButton = event.target.closest("[data-wishlist]");
  if (wishlistButton) {
    const id = Number(wishlistButton.dataset.wishlist);
    wishlistIds.has(id) ? wishlistIds.delete(id) : wishlistIds.add(id);
    $("wishlist-count").textContent = wishlistIds.size;
    wishlistButton.textContent = wishlistIds.has(id) ? "♥" : "♡";
    return;
  }

  const viewButton = event.target.closest("[data-view]");
  if (viewButton) openProductView(Number(viewButton.dataset.view));
});

function openProductView(id) {
  const product = products.find((item) => item.id === id);
  $("recently-viewed-products").innerHTML = `
    <article class="card"><div class="pm">${product.name}</div>
      <div class="cb"><h3>${product.name}</h3><p>${product.brand}</p><p class="pr">[Confirmed price]</p></div>
    </article>`;
  $("compare-panel").hidden = false;
  $("compare-results").innerHTML = `
    <article class="box"><h3>${product.name}</h3><p>${product.brand}</p>
      <div class="media">Photo gallery: [Confirmed product photos]</div>
      <p>[Confirmed product video]</p>
      <h4>Specifications</h4><ul>${product.specs.map((spec) => `<li>${spec}</li>`).join("")}</ul>
      <h4>Customer reviews</h4><p><span class="ph">[Show only verified customer reviews]</span></p>
      <h4>You may also like</h4><p><span class="ph">[Related products]</span></p>
      <h4>Bundle</h4><p><span class="ph">[Compatible gadget and accessory bundle]</span></p>
    </article>`;
  $("compare-panel").scrollIntoView({ behavior: "smooth" });
}

$("compare-button")?.addEventListener("click", () => {
  const compared = products.filter((product) => compareIds.has(product.id));
  $("compare-panel").hidden = false;
  $("compare-results").innerHTML = `<div class="compare-grid">${compared
    .map(
      (
        product,
      ) => `<article class="box"><h3>${product.name}</h3><p>${product.brand}</p><p>[Confirmed price]</p>
        <h4>Specifications</h4><ul>${product.specs.map((spec) => `<li>${spec}</li>`).join("")}</ul>
      </article>`,
    )
    .join("")}</div>`;
});

$("gift-finder-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const budget = $("gift-budget").value;
  const occasion = $("gift-occasion").value;
  const recipient = $("gift-recipient").value;
  $("gift-result").textContent =
    `Suggested direction: ${recipient === "any" ? "a thoughtful gift" : recipient}, for ${occasion === "any" ? "any occasion" : occasion}, within the ${budget === "any" ? "chosen" : budget} budget. Confirm available products before publishing suggestions.`;
});

document.querySelectorAll(".tabs button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tabs button").forEach((item) => {
      item.classList.remove("on");
      item.setAttribute("aria-selected", "false");
    });
    button.classList.add("on");
    button.setAttribute("aria-selected", "true");
  });
});

["contact-form", "callback-form", "newsletter-form", "stock-form"].forEach((id) => {
  $(id)?.addEventListener("submit", (event) => {
    event.preventDefault();
    const status =
      event.currentTarget.querySelector(".form-status") ||
      event.currentTarget.parentElement.querySelector(".form-status");
    if (status)
      status.textContent = "Service not configured. Connect a trusted provider before launch.";
  });
});

const cookieBanner = $("cookie-banner");
if (cookieBanner && !localStorage.getItem("cookieNoticeClosed")) cookieBanner.hidden = false;
["close-cookies", "accept-cookies"].forEach((id) => {
  $(id)?.addEventListener("click", () => {
    cookieBanner.hidden = true;
    localStorage.setItem("cookieNoticeClosed", "1");
  });
});

const backToTop = $("back-to-top");
window.addEventListener("scroll", () => {
  if (backToTop) backToTop.hidden = window.scrollY < 500;
});
backToTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

renderProducts();
