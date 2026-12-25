// MODULE S4 · Checkout · Owner: [shatha]
"use strict";

const allowed = requireLogin();

if (allowed) renderHeader("cart");

const form = $("#form");
const statusEl = $("#status");

function summary(cart) {
    const lines = $("#lines");
    lines.textContent = "";  

    cart.items.forEach((item) => {
        const name = item.product ? item.product.name : "Product";

        lines.appendChild( 
            el("li", {},
                el("span", { text: name + " × " + item.quantity }),
                el("span", { text: formatPrice(item.subtotal) }) 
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

    const address = form.shipping_address.value.trim();

    if (!address) {
        showFieldErrors(form, {
            shipping_address: "Please enter your shipping address."
        });
        form.shipping_address.focus();
        return;
    }

    const button = $("#place");
    setLoading(button, true, "Placing order…");

    try {
        const order = await api("/orders", {
            method: "POST",
            body: { shipping_address: address }
        });

        const orderId = order.id || (order.data && order.data.id) || "";

        location.href = "orders.html?placed=" + encodeURIComponent(orderId);
    } catch (err) {
        showFieldErrors(form, err.errors);
        showMessage("#msg", err.message);
        setLoading(button, false);
    }
});

if (allowed) init();