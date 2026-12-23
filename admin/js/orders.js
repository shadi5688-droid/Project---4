"use strict";

// MODULE A4 · Admin orders · Owner: [shatha]

const allowed = requireAdmin();
if (allowed) renderHeader("orders");

const statusEl = $("#status");
const filter = $("#status-filter");
let page = 1;
let orders = [];
let latest = 0; // ignores responses of older requests

function customerName(order) {
  return (order.user && order.user.name) || (order.customer && order.customer.name) || "User #" + order.user_id;
}

function itemsCount(order) {
  return order.items ? order.items.reduce((sum, it) => sum + Number(it.quantity || 0), 0) : "—";
}

function row(order) {
  const link = el("a", {
    href: "order.html?id=" + encodeURIComponent(order.id),
    text: "#" + order.id,
    "aria-label": "View order " + order.id,
  });
  return el("tr", {},
    el("td", {}, link),
    el("td", { text: customerName(order) }),
    el("td", { text: formatDate(order.created_at) }),
    el("td", { class: "num", text: String(itemsCount(order)) }),
    el("td", { class: "num", text: formatPrice(order.total) }),
    el("td", {}, statusBadge(order.status))
  );
}

async function load() {
  const request = ++latest;
  const params = new URLSearchParams({ page: page, per_page: 20 });
  if (filter.value) params.set("status", filter.value);

  statusEl.textContent = "Loading orders…";
  showMessage("#msg", "");

  try {
    const result = await api("/admin/orders?" + params);
    if (request !== latest) return;

    orders = listOf(result);
    const rows = $("#rows");
    rows.textContent = "";
    orders.forEach((order) => rows.appendChild(row(order)));

    statusEl.textContent = orders.length ? "" : "No orders found.";
    $("#table-wrap").hidden = !orders.length;
    renderPagination($("#pagination"), result.current_page, result.last_page, (p) => {
      page = p;
      load();
    });
  } catch (err) {
    if (request !== latest) return;
    statusEl.textContent = "";
    showMessage("#msg", err.message);
  }
}

// exports the orders shown on the current page
function exportCsv() {
  const cell = (value) => {
    let text = String(value);
    if (/^[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  };
  const lines = [["Order", "Customer", "Date", "Items", "Total", "Status"]].concat(
    orders.map((o) => [o.id, customerName(o), o.created_at, itemsCount(o), o.total, o.status]));
  const csv = "\uFEFF" + lines.map((line) => line.map(cell).join(",")).join("\r\n");

  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  el("a", { href: url, download: "orders.csv" }).click();
  URL.revokeObjectURL(url);
}

if (allowed) {
  filter.addEventListener("change", () => {
    page = 1;
    load();
  });
  $("#filters").addEventListener("submit", (e) => e.preventDefault());
  $("#export").addEventListener("click", exportCsv);
  load();
}