// MODULE S3 · Cart · Owner: [shatha]
"use strict";

const allowed = requireLogin();

if (allowed) renderHeader("cart");

const statusEl = $("#status");

function render(cart) {
    const items = cart.items || [];
    const list = $("#items");

    list.textContent = "";
    statusEl.textContent = "";
    updateCartCount(cart.count);

    if (!items.length) {
        $("#cart").hidden = true;
        showMessage("#msg", "Your cart is empty. Browse the shop to add something.", "info");
        return;
    }

    showMessage("#msg", "");
    $("#cart").hidden = false;

    items.forEach((item) => list.appendChild(cartRow(item)));

    $("#count").textContent = String(cart.count);
    $("#total").textContent = formatPrice(cart.total);
}

function cartRow(item) {
    const p = item.product || {};
    const name = p.name || "Product";

    const minus = el("button", {
        type: "button",
        class: "btn btn-ghost btn-sm",
        "aria-label": "Decrease quantity of " + name,
        text: "−"
    });

    const plus = el("button", {
        type: "button",
        class: "btn btn-ghost btn-sm",
        "aria-label": "Increase quantity of " + name,
        text: "+",
        disabled: Number(item.quantity) >= Number(p.stock)
    });

    const remove = el("button", {
        type: "button",
        class: "btn btn-text remove-item",
        text: "Remove"
    });

    minus.addEventListener("click", () => change(item, Number(item.quantity) - 1, minus));
    plus.addEventListener("click", () => change(item, Number(item.quantity) + 1, plus));
    remove.addEventListener("click", () => removeItem(item, remove));

    return el("article", { class: "cart-item" },
        productImage(p),
        el("div", { class: "cart-product-info" },
            el("a", {
                class: "cart-item-title",
                href: "product.html?id=" + encodeURIComponent(item.product_id),
                text: name
            }),
            el("p", { class: "cart-item-meta", text: formatPrice(p.price) + " each" })
        ),
        el("div", { class: "controls" },
            el("span", { class: "qty" },
                minus,
                el("strong", { text: String(item.quantity), "aria-label": "Quantity" }),
                plus
            ),
            el("strong", { class: "item-subtotal", text: formatPrice(item.subtotal) })
        ),
        remove
    );
}

async function run(button, request) {
    showMessage("#msg", "");
    if (button) button.disabled = true;

    try {
        render(await request());
    } catch (err) {
        showMessage("#msg", err.message);
        if (button) button.disabled = false;
    }
}

function change(item, quantity, button) {
    if (quantity < 1) return removeItem(item, button);

    return run(button, () =>
        api("/cart/" + item.product_id, {
            method: "PATCH",
            body: { quantity: quantity }
        })
    );
}

function removeItem(item, button) {
    return run(button, () =>
        api("/cart/" + item.product_id, { method: "DELETE" })
    );
}

async function emptyCart() {
    if (!(await confirmAction("Empty your cart?", "Empty cart"))) return;

    await run($("#empty"), () => api("/cart", { method: "DELETE" }));
    $("#empty").disabled = false;
}

async function load() {
    try {
        render(await api("/cart"));
    } catch (err) {
        statusEl.textContent = "";
        showMessage("#msg", err.message);
    }
}

if (allowed) {
    $("#empty").addEventListener("click", emptyCart);
    load();
}
