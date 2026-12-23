"use strict";

// MODULE S4 · Customer order history · Owner: [shatha]
const allowed = requireLogin();

if (allowed) renderHeader("orders");


const statusEl = $("#status");


function orderCard(order) {
    const items = order.items || [];

    const list = el("ul", {
        class: "order-items",
        hidden: true
    });

    items.forEach((it) =>
        list.appendChild(
            el("li", {
                text: itemName(it) + " × " +
                      it.quantity + " — " +
                      formatPrice(itemPrice(it) * it.quantity)
            })
        )
    );

    const toggle = el("button", {
        type: "button",
        class: "btn btn-ghost btn-sm",
        "aria-expanded": "false",
        text: "Show items (" + items.length + ")"
    });

    toggle.addEventListener("click", () => {
        list.hidden = !list.hidden;

        toggle.setAttribute(
            "aria-expanded",
            String(!list.hidden)
        );

        toggle.textContent =
            (list.hidden ? "Show items (" : "Hide items (") +
            items.length + ")";
    });

    return el("article", { class: "card order-card" },

        el("div", { class: "order-head" },

            el("h2", {
                text: "Order #" + order.id
            }),

            statusBadge(order.status)
        ),

        el("div", { class: "row muted" },

            el("span", {
                text: formatDate(order.created_at)
            }),

            el("strong", {
                text: formatPrice(order.total)
            })
        ),

        toggle,
        list
    );
}


async function init() {
    const placed = getParam("placed");

    if (placed) {
        showMessage(
            "#msg",
            "Thank you! Order #" + placed + " was placed.",
            "success"
        );
    }

    try {
        const orders = listOf(await api("/orders"))
            .slice()
            .sort((a, b) =>
                new Date(b.created_at) - new Date(a.created_at) ||
                b.id - a.id
            );

        statusEl.textContent = "";

        const box = $("#orders");

        if (!orders.length) {
            box.appendChild(
                emptyState("You have no orders yet.")
            );
        }

        orders.forEach((o) =>
            box.appendChild(orderCard(o))
        );

    } catch (err) {
        statusEl.textContent = "";
        showMessage("#msg", err.message);
    }
}


if (allowed) init();