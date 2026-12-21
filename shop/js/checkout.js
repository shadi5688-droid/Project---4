"use strict";

// MODULE S4 · Checkout

const allowed = requireLogin();

if (allowed) renderHeader("cart");


const form = $("#form");
const statusEl = $("#status");


function summary(cart) {
    const lines = $("#lines");

    lines.textContent = "";

    cart.items.forEach((item) => {
        lines.appendChild(
            el("li", {},

                el("span", {
                    text: (item.product ? item.product.name : "Product") +
                          " × " + item.quantity
                }),

                el("span", {
                    text: formatPrice(item.subtotal)
                })
            )
        );
    });

    $("#total").textContent = formatPrice(cart.total);
}


async function init() {
    try {
        const cart = await api("/cart");

        statusEl.textContent = "";

        if (!cart.items || !cart.items.length) {
            showMessage(
                "#msg",
                "Your cart is empty. Add something before checking out.",
                "info"
            );

            return;
        }

        summary(cart);
        $("#checkout").hidden = false;

    } catch (err) {
        statusEl.textContent = "";
        showMessage("#msg", err.message);
    }
}


form.addEventListener("submit", async (e) => {
    e.preventDefault();

    clearFieldErrors(form);
    showMessage("#msg", "");

    const button = $("#place");

    setLoading(button, true, "Placing order…");

    try {
        const order = await api("/orders", {
            method: "POST",
            body: {
                shipping_address: form.shipping_address.value.trim()
            }
        });

        const orderId =
            order.id ||
            (order.data && order.data.id) ||
            "";

        location.href =
            "orders.html?placed=" + encodeURIComponent(orderId);

    } catch (err) {
        showFieldErrors(form, err.errors);
        showMessage("#msg", err.message);
        setLoading(button, false);
    }
});


if (allowed) init();