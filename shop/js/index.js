"use strict";
// MODULE S1 · Catalogue
// NOTE: the sort values below must match GET /products?sort= in /docs/api. Change them here if the docs differ.
renderHeader("shop");

const state = { search: "", category: "", sort: "newest", min_price: "", max_price: "", page: 1 };
let requestId = 0;

const form = $("#filters");
const grid = $("#products");
const statusEl = $("#status");

async function loadCategories() {
  const tileBox = $("#category-tiles");
  try {
    const categories = listOf(await api("/categories"));
    $("#category").textContent = "";
    $("#category").appendChild(el("option", { value: "", text: "All categories" }));
    tileBox.textContent = "";
    categories.forEach((category, index) => {
      $("#category").appendChild(el("option", { value: category.id, text: category.name }));
      const tile = el("button", { type: "button", class: "category-tile", "aria-label": "Browse " + category.name },
        el("span", {}, el("small", { text: "COLLECTION " + String(index + 1).padStart(2, "0") }), el("strong", { text: category.name })),
        el("span", { class: "tile-index", "aria-hidden": "true", text: "↗" })
      );
      tile.addEventListener("click", () => {
        $("#category").value = String(category.id);
        state.category = String(category.id);
        state.page = 1;
        load();
        location.hash = "catalogue";
      });
      tileBox.appendChild(tile);
    });
    if (!categories.length) tileBox.appendChild(emptyState("New collections will appear here."));
  } catch (e) {
    tileBox.textContent = "";
    tileBox.appendChild(el("p", { class: "muted", text: "Categories are temporarily unavailable. You can still browse all products below." }));
    showMessage("#msg", e.message, "error");
  }
}

function productCard(p) {
  const href = "product.html?id=" + encodeURIComponent(p.id);
  const out = Number(p.stock) <= 0;
  const category = p.category && p.category.name ? p.category.name : "Everyday essentials";
  const card = el("article", { class: "product-card" },
    el("a", { class: "thumb-link", href: href, "aria-label": "View " + p.name }, productImage(p)),
    el("div", { class: "card-body" },
      el("span", { class: "product-category", text: category }),
      el("h2", {}, el("a", { href: href, text: p.name || "Untitled product" })),
      el("div", { class: "product-foot" },
        el("span", { class: "price", text: formatPrice(p.price) }),
        out ? el("span", { class: "badge badge-out", text: "Out of stock" }) : el("span", { class: "badge badge-ok", text: "In stock" })
      )
    )
  );
  return card;
}

async function load() {
  const id = ++requestId;
  grid.textContent = "";
  grid.append(...skeletonCards(8));
  statusEl.textContent = "Loading products…";
  showMessage("#msg", "");
  const params = new URLSearchParams({ page: state.page, per_page: 12, sort: state.sort });
  ["search", "category", "min_price", "max_price"].forEach((k) => { if (state[k] !== "") params.set(k, state[k]); });
  try {
    const result = await api("/products?" + params.toString());
    if (id !== requestId) return;
    const items = listOf(result);
    grid.textContent = "";
    if (!items.length) {
      grid.appendChild(emptyState("No products found. Try a different search or filter."));
      statusEl.textContent = "";
    } else {
      items.forEach((p) => grid.appendChild(productCard(p)));
      statusEl.textContent = (result.total !== undefined ? result.total : items.length) + " pieces to explore";
    }
    renderPagination($("#pagination"), result.current_page || 1, result.last_page || 1, (p) => { state.page = p; load(); window.scrollTo(0, 0); });
  } catch (err) {
    if (id !== requestId) return;
    grid.textContent = "";
    statusEl.textContent = "";
    showMessage("#msg", err.message);
  }
}

function changed() { state.page = 1; load(); }
const debouncedSearch = debounce(() => { state.search = $("#search").value.trim(); changed(); }, 400);

$("#search").addEventListener("input", debouncedSearch);
$("#category").addEventListener("change", (e) => { state.category = e.target.value; changed(); });
$("#sort").addEventListener("change", (e) => { state.sort = e.target.value; changed(); });
["min_price", "max_price"].forEach((name) => $("#" + name).addEventListener("change", (e) => { state[name] = e.target.value; changed(); }));
form.addEventListener("submit", (e) => e.preventDefault());
$("#reset").addEventListener("click", () => {
  form.reset();
  Object.assign(state, { search: "", category: "", sort: "newest", min_price: "", max_price: "", page: 1 });
  load();
});

loadCategories();
load();
