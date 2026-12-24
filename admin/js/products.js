"use strict";
// MODULE A2 · Products table
const allowed = requireAdmin();
if (allowed) renderHeader("products");



let page = 1;
let search = "";
let requestId = 0;
const rows = $("#rows");
const statusEl = $("#status");

async function load() {
  const id = ++requestId;
  statusEl.textContent = "Loading…";
  showMessage("#msg", "");
  const params = new URLSearchParams({ page: page, per_page: 10 });
  if (search) params.set("search", search);
  try {
    const result = await api("/products?" + params.toString());
    if (id !== requestId) return;
    const items = listOf(result);
    rows.textContent = "";
    statusEl.textContent = "";
    $("#table-wrap").hidden = !items.length;
    if (!items.length) {
      statusEl.textContent = "No products found.";
    }
    items.forEach((p) => {
      const low = Number(p.stock) < 5;
      const del = el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "Delete" });
      del.addEventListener("click", () => remove(p, del));
      rows.appendChild(el("tr", { class: low ? "row-low" : null },
        el("td", {}, productImage(p, "thumb")),
        el("td", { text: p.name }),
        el("td", { text: p.category ? p.category.name : "—" }),
        el("td", { class: "num", text: formatPrice(p.price) }),
        el("td", { class: "num" }, low ? el("span", { class: "badge badge-low", text: String(p.stock) }) : String(p.stock)),
        el("td", {}, el("div", { class: "actions" }, el("a", { class: "btn btn-ghost btn-sm", href: "product-form.html?id=" + encodeURIComponent(p.id), text: "Edit" }), del))));
    });
    renderPagination($("#pagination"), result.current_page || 1, result.last_page || 1, (n) => { page = n; load(); });
  } catch (err) {
    statusEl.textContent = "";
    showMessage("#msg", err.message);
  }
}

async function remove(product, button) {
  if (!(await confirmAction('Delete "' + product.name + '"? This cannot be undone.', "Delete"))) return;
  button.disabled = true;
  try {
    await api("/products/" + product.id, { method: "DELETE" });
    toast("Product deleted");
    load();
  } catch (err) {
    showMessage("#msg", err.message);
    button.disabled = false;
  }
}

if (allowed) {
  $("#filters").addEventListener("submit", (e) => e.preventDefault());
  $("#search").addEventListener("input", debounce((e) => { search = e.target.value.trim(); page = 1; load(); }, 400));
  load();
}

