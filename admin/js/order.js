"use strict";

// MODULE A4 · Admin order details · Owner: [shatha]

const allowed = requireAdmin();
if (allowed) renderHeader("orders");

const statusEl = $("#status");
const select = $("#new-status");
const button = $("#save");
const id = getParam("id");

// pending → paid → shipped → delivered, or cancelled
const NEXT = {
  pending: ["paid", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
};

function render(order) {
  const user = order.user || {};
  $("#title").textContent = "Order #" + order.id;
  $("#customer").textContent = user.name || "User #" + order.user_id;
  $("#email").textContent = user.email || "";
  $("#address").textContent = order.shipping_address || "No shipping address";
  $("#date").textContent = formatDate(order.created_at);
  $("#badge").textContent = "";
  $("#badge").appendChild(statusBadge(order.status));
  $("#total").textContent = formatPrice(order.total);

  const rows = $("#rows");
  rows.textContent = "";
  (order.items || []).forEach((item) => {
    const price = itemPrice(item);
    rows.appendChild(el("tr", {},
      el("td", { text: itemName(item) }),
      el("td", { class: "num", text: formatPrice(price) }),
      el("td", { class: "num", text: String(item.quantity) }),
      el("td", { class: "num", text: formatPrice(item.subtotal !== undefined ? item.subtotal : price * item.quantity) })
    ));
  });

  const options = NEXT[order.status] || [];
  select.textContent = "";
  options.forEach((s) => select.appendChild(el("option", { value: s, text: s })));
  $("#status-form").hidden = !options.length;
  $("#order").hidden = false;
}

async function load() {
  try {
    render(unwrapData(await api("/admin/orders/" + encodeURIComponent(id))));
    statusEl.textContent = "";
  } catch (err) {
    statusEl.textContent = "";
    showMessage("#msg", err.status === 404 ? "Order not found." : err.message);
  }
}

$("#status-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const status = select.value;
  if (status === "cancelled" && !(await confirmAction("Cancel this order? Items return to stock.", "Cancel order"))) return;

  showMessage("#msg", "");
  setLoading(button, true, "Saving…");
  try {
    await api("/admin/orders/" + encodeURIComponent(id), { method: "PATCH", body: { status: status } });
    toast("Status changed to " + status);
    await load();
  } catch (err) {
    showMessage("#msg", err.message);
  } finally {
    setLoading(button, false);
  }
});

if (allowed) {
  if (id) load();
  else {
    statusEl.textContent = "";
    showMessage("#msg", "Order not found.");
  }
}
