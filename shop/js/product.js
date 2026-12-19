"use strict";
// MODULE S1 (product display)
// MODULE S3 (add-to-cart interaction)
renderHeader("shop");

const box = $("#product");
const statusEl = $("#status");

async function addToCart(product, qtyInput, button) {
  if (!auth.token()) {
    location.href = "login.html?next=" + encodeURIComponent(currentPage());
    return;
  }
  const quantity = parseInt(qtyInput.value, 10);
  if (!quantity || quantity < 1 || quantity > product.stock) {
    showMessage("#msg", "Choose a quantity between 1 and " + product.stock + ".");
    return;
  }
  setLoading(button, true, "Adding…");
  showMessage("#msg", "");
  try {
    const cart = await api("/cart", { method: "POST", body: { product_id: product.id, quantity: quantity } });
    updateCartCount(cart.count);
    showMessage("#msg", "Added to your cart.", "success");
    toast("Added to cart");
  } catch (err) {
    showMessage("#msg", err.message);
  } finally {
    setLoading(button, false);
  }
}

function render(p) {
  const inStock = Number(p.stock) > 0;
  const category = p.category && p.category.name ? p.category.name : "Everyday essentials";
  const info = el("div", { class: "info" },
    el("p", { class: "eyebrow", text: category }),
    el("h1", { text: p.name || "Product details" }),
    el("p", { class: "price", text: formatPrice(p.price) }),
    el("div", { class: "product-stock" }, inStock ? el("span", { class: "badge badge-ok", text: "Available · " + p.stock + " in stock" }) : el("span", { class: "badge badge-out", text: "Currently unavailable" })),
    el("p", { class: "description", text: p.description || "A considered piece, selected to bring a little more ease and character to your everyday." })
  );
  if (inStock) {
    const qty = el("input", { id: "qty", type: "number", min: "1", max: String(p.stock), value: "1", inputmode: "numeric", "aria-label": "Quantity" });
    const add = el("button", { type: "button", class: "btn btn-primary", text: "Add to bag" });
    add.addEventListener("click", () => addToCart(p, qty, add));
    info.appendChild(el("div", { class: "purchase-row" }, el("div", { class: "field" }, el("label", { for: "qty", text: "Quantity" }), qty), add));
  }
  const meta = el("div", { class: "detail-meta" },
    el("span", {}, el("span", { class: "ui-icon", "aria-hidden": "true", text: "↗" }), " Carefully packed"),
    el("span", {}, el("span", { class: "ui-icon", "aria-hidden": "true", text: "♧" }), " Thoughtfully selected")
  );
  info.appendChild(meta);
  box.textContent = "";
  box.append(productImage(p, "detail-img"), info);
  document.title = (p.name || "Product") + " · " + SHOP_NAME;
}

async function load() {
  const id = getParam("id");
  if (!id) { statusEl.textContent = ""; showMessage("#msg", "Product not found."); return; }
  try {
    const p = await api("/products/" + encodeURIComponent(id));
    render(p.data && p.data.id ? p.data : p);
    statusEl.textContent = "";
    box.hidden = false;
  } catch (err) {
    statusEl.textContent = "";
    showMessage("#msg", err.status === 404 ? "Product not found." : err.message);
  }
}

load();
