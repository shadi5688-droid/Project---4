"use strict";
// MODULE A1 · Dashboard
const allowed = requireAdmin();
if (allowed) { renderHeader("dashboard"); init(); }

function statusCounts(raw) {
  if (Array.isArray(raw)) return raw.map((r) => [r.status, Number(r.count !== undefined ? r.count : r.total)]);
  return Object.entries(raw || {}).map(([k, v]) => [k, Number(v)]);
}

function render(raw) {
  const s = unwrapData(raw) || {};
  const stats = $("#stats");
  stats.textContent = "";
  [
    ["Revenue", formatPrice(s.revenue), "$"],
    ["Total orders", s.orders, "↗"],
    ["Customers", s.customers, "♙"],
    ["Products", s.products, "▣"],
  ].forEach(([label, value, icon]) => {
    stats.appendChild(el("article", { class: "stat" },
      el("div", { class: "stat-top" }, el("span", { text: label }), el("span", { class: "stat-icon" }, el("span", { class: "ui-icon", "aria-hidden": "true", text: icon }))),
      el("div", { class: "value", text: String(value === undefined || value === null ? "—" : value) }),
      el("div", { class: "label", text: label === "Revenue" ? "Total recorded revenue" : "Across your store" })
    ));
  });

  const counts = statusCounts(s.orders_by_status);
  const max = Math.max(1, ...counts.map((c) => c[1]));
  const chart = $("#by-status");
  chart.textContent = "";
  if (!counts.length) chart.appendChild(emptyState("No orders have been placed yet."));
  counts.forEach(([status, count]) => {
    const progress = el("progress", { class: "status-progress", max: String(max), value: String(count), "aria-label": status + ": " + count });
    chart.appendChild(el("div", { class: "bar-row" }, statusBadge(status), progress, el("strong", { text: String(count) })));
  });

  const low = $("#low");
  low.textContent = "";
  const lowItems = (s.low_stock || []).filter((p) => Number(p.stock) < 5);
  if (!lowItems.length) low.appendChild(el("li", { class: "muted", text: "All products are well stocked." }));
  lowItems.forEach((p) => low.appendChild(el("li", {}, el("a", { href: "product-form.html?id=" + encodeURIComponent(p.id), text: p.name }), el("span", { class: "badge badge-low", text: p.stock + " left" }))));

  const recent = $("#recent");
  recent.textContent = "";
  const orders = (s.recent_orders || []).slice(0, 5);
  if (!orders.length) recent.appendChild(el("tr", {}, el("td", { colspan: "5", class: "muted", text: "No recent orders to display." })));
  orders.forEach((o) => recent.appendChild(el("tr", {},
    el("td", {}, el("a", { href: "order.html?id=" + encodeURIComponent(o.id), text: "#" + o.id })),
    el("td", { text: o.user ? o.user.name : "—" }),
    el("td", { text: formatDate(o.created_at) }),
    el("td", {}, statusBadge(o.status)),
    el("td", { class: "num", text: formatPrice(o.total) }))));
}


async function init() {
  try {
    render(await api("/admin/stats"));
    $("#status").textContent = "";
    $("#dash").hidden = false;
  } catch (err) {
    $("#status").textContent = "";
    showMessage("#msg", err.status === 403 ? "You do not have permission to view this page." : err.message);
  }
}
