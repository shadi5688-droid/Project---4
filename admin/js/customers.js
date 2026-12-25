"use strict";
// MODULE A3 · Customers
const allowed = requireAdmin();
if (allowed) renderHeader("customers");

let customers = [];
const rows = $("#rows");
const statusEl = $("#status");

function draw() {
  const q = $("#search").value.trim().toLowerCase();
  const list = customers.filter((c) => !q || String(c.name).toLowerCase().indexOf(q) !== -1);
  rows.textContent = "";
  $("#table-wrap").hidden = !list.length;
  statusEl.textContent = list.length ? "" : customers.length ? "No customers match your search." : "No customers yet.";
  list.forEach((c) => rows.appendChild(el("tr", {},
    el("td", { text: c.name }),
    el("td", { text: c.email }),
    el("td", { class: "num", text: String(c.orders_count || 0) }),
    el("td", { text: formatDate(c.created_at) }))));
}

async function init() {
  try {
    customers = listOf(await api("/admin/customers"));
    draw();
  } catch (err) {
    statusEl.textContent = "";
    showMessage("#msg", err.message);
  }
}

if (allowed) {
  $(".admin-toolbar").addEventListener("submit", (e) => e.preventDefault());
  $("#search").addEventListener("input", draw);
  init();
}
