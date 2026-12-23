"use strict";
// Shared UI helpers. All API text is inserted with textContent (never innerHTML).

// =====================================================================
// Constants
// =====================================================================
const STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"];
const PLACEHOLDER_IMG = "../assets/images/placeholder.svg";
const LOGO_IMG = "../assets/images/logo.svg";

const ADMIN_LINKS = [
  ["index.html", "Dashboard", "dashboard", "▦"],
  ["products.html", "Products", "products", "▣"],
  ["categories.html", "Categories", "categories", "◈"],
  ["orders.html", "Orders", "orders", "▤"],
  ["customers.html", "Customers", "customers", "♙"],
];

const ADMIN_TITLES = {
  dashboard: "Dashboard",
  products: "Products",
  categories: "Categories",
  orders: "Orders",
  customers: "Customers",
};

const SHOP_LINKS = [
  ["index.html", "Shop", "shop"],
  ["index.html#categories", "Collections", "collections"],
  ["cart.html", "Bag", "cart"],
  ["orders.html", "My orders", "orders"],
];

// =====================================================================
// DOM utilities
// =====================================================================
const $ = (selector, root) => (root || document).querySelector(selector);
const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
const getParam = (name) => new URLSearchParams(location.search).get(name);

// Small element builder: el("div", {class:"x", text:"hi", onclick: fn}, child1, child2)
function el(tag, props, ...children) {
  const node = document.createElement(tag);

  Object.entries(props || {}).forEach(([key, value]) => {
    if (value === null || value === undefined || value === false) return;

    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key.indexOf("on") === 0 && typeof value === "function") node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : value);
  });

  const add = (child) => {
    if (child === null || child === undefined || child === false) return;

    if (Array.isArray(child)) child.forEach(add);
    else node.appendChild(typeof child === "object" ? child : document.createTextNode(String(child)));
  };
  children.forEach(add);

  return node;
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// =====================================================================
// Formatting
// =====================================================================
function formatPrice(value) {
  return "$" + Number(value || 0).toFixed(2);
}

function formatDate(value) {
  const d = new Date(value);
  if (isNaN(d)) return "";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

// =====================================================================
// API data helpers
// =====================================================================
function listOf(result) {
  if (Array.isArray(result)) return result;
  if (result && Array.isArray(result.data)) return result.data;
  return [];
}

function unwrapData(result) {
  return result && result.data !== undefined ? result.data : result;
}

function itemName(item) {
  return item.name
    || item.product_name
    || (item.product && item.product.name)
    || "Product #" + (item.product_id || "");
}

function itemPrice(item) {
  let raw;
  if (item.price !== undefined) raw = item.price;
  else if (item.unit_price !== undefined) raw = item.unit_price;
  else raw = item.product ? item.product.price : 0;

  return Number(raw || 0);
}

// =====================================================================
// UI components
// =====================================================================
function productImage(product, className) {
  const url = product && product.image_url;
  const ok = typeof url === "string" && /^https?:\/\//i.test(url);

  const img = el("img", {
    class: className || "",
    src: ok ? url : PLACEHOLDER_IMG,
    alt: product && product.name ? product.name : "Product image",
    loading: "lazy",
  });

  img.addEventListener("error", () => {
    if (!img.src.endsWith("placeholder.svg")) img.src = PLACEHOLDER_IMG;
  });

  return img;
}

function statusBadge(status) {
  return el("span", { class: "badge badge-" + String(status), text: String(status) });
}

function emptyState(text) {
  return el("p", { class: "empty", text: text });
}

function skeletonCards(count) {
  const nodes = [];
  for (let i = 0; i < count; i++) {
    nodes.push(
      el("div", { class: "card skeleton-card", "aria-hidden": "true" },
        el("div", { class: "skeleton skeleton-img" }),
        el("div", { class: "skeleton skeleton-line" }),
        el("div", { class: "skeleton skeleton-line short" })
      )
    );
  }
  return nodes;
}

// =====================================================================
// Messages and feedback
// =====================================================================
function resolveTarget(target) {
  return typeof target === "string" ? $(target) : target;
}

function showMessage(target, text, type) {
  const box = resolveTarget(target);
  if (!box) return;

  box.textContent = text || "";
  box.className = "message message-" + (type || "error");
  box.hidden = !text;
}

function toast(text, type) {
  let box = $("#toasts");
  if (!box) {
    box = el("div", { id: "toasts", class: "toasts", role: "status", "aria-live": "polite" });
    document.body.appendChild(box);
  }

  const t = el("div", { class: "toast toast-" + (type || "success"), text: text });
  box.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

function confirmAction(message, okLabel) {
  return new Promise((resolve) => {
    const dialog = el("dialog", { class: "dialog" });
    const ok = el("button", { type: "button", class: "btn btn-danger", text: okLabel || "Confirm" });
    const cancel = el("button", { type: "button", class: "btn btn-ghost", text: "Cancel" });
    let result = false;

    dialog.append(
      el("p", { text: message }),
      el("div", { class: "dialog-actions" }, cancel, ok)
    );

    ok.addEventListener("click", () => {
      result = true;
      dialog.close();
    });
    cancel.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      dialog.remove();
      resolve(result);
    });

    document.body.appendChild(dialog);
    dialog.showModal();
    cancel.focus();
  });
}

// =====================================================================
// Forms
// =====================================================================
function clearFieldErrors(form) {
  $$(".field-error", form).forEach((n) => n.remove());
  $$("[aria-invalid]", form).forEach((n) => n.removeAttribute("aria-invalid"));
}

function showFieldErrors(form, errors) {
  clearFieldErrors(form);

  Object.entries(errors || {}).forEach(([name, messages]) => {
    const input = form.elements[name];
    if (!input || !input.parentNode) return;

    const text = Array.isArray(messages) ? messages.join(" ") : String(messages);
    const note = el("p", { class: "field-error", id: "err-" + name, text: text });

    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", "err-" + name);
    input.insertAdjacentElement("afterend", note);
  });
}

function setLoading(button, loading, text) {
  if (!button) return;

  if (loading) {
    button.dataset.label = button.textContent;
    button.textContent = text || "Please wait…";
    button.disabled = true;
  } else {
    if (button.dataset.label) button.textContent = button.dataset.label;
    button.disabled = false;
  }
}

// =====================================================================
// Pagination (numbered)
// =====================================================================
function renderPagination(container, current, last, onChange) {
  container.textContent = "";
  if (!last || last <= 1) return;

  const button = (label, page, opts) =>
    el("button", {
      type: "button",
      class: "btn btn-ghost btn-sm" + (opts.current ? " is-current" : ""),
      text: label,
      disabled: opts.disabled,
      "aria-label": opts.aria,
      "aria-current": opts.current ? "page" : null,
      onclick: () => onChange(page),
    });

  let start = Math.max(1, current - 2);
  const end = Math.min(last, start + 4);
  start = Math.max(1, end - 4);

  container.appendChild(button("Previous", current - 1, { disabled: current <= 1, aria: "Previous page" }));
  for (let p = start; p <= end; p++) {
    container.appendChild(button(String(p), p, { current: p === current, aria: "Page " + p }));
  }
  container.appendChild(button("Next", current + 1, { disabled: current >= last, aria: "Next page" }));
  container.appendChild(el("span", { class: "page-info", text: "Page " + current + " of " + last }));
}

// =====================================================================
// Cart count
// =====================================================================
function updateCartCount(count) {
  const badge = $("#cart-count");
  if (!badge) return;

  badge.textContent = String(count || 0);
  badge.hidden = !Number(count || 0);
}

async function loadCartCount() {
  if (!auth.token() || AREA !== "shop") return updateCartCount(0);

  try {
    const cart = await api("/cart", { noRedirect: true });
    updateCartCount(cart && cart.count);
  } catch (e) {
    updateCartCount(0);
  }
}

// =====================================================================
// Headers
// =====================================================================
function renderHeader(active) {
  const header = $("#site-header");
  if (!header) return;

  const user = auth.user();
  if (AREA === "admin" && $("#admin-sidebar")) {
    renderAdminHeader(header, active, user);
  } else {
    renderShopHeader(header, active, user);
  }
}

// ---- admin ----
function renderAdminSidebar(sidebar, active, user) {
  const brand = el("a", { class: "sidebar-brand", href: "index.html" },
    el("img", { src: LOGO_IMG, alt: "", width: "34", height: "34" }),
    el("span", { text: SHOP_NAME }),
    el("span", { class: "admin-pill", text: "Admin" })
  );

  const nav = el("nav", { class: "sidebar-nav", "aria-label": "Admin navigation" });
  ADMIN_LINKS.forEach(([href, label, key, icon]) => {
    nav.appendChild(
      el("a", {
        href: href,
        class: "sidebar-link" + (active === key ? " is-active" : ""),
        "aria-current": active === key ? "page" : null,
      },
        el("span", { class: "ui-icon", "aria-hidden": "true", text: icon }),
        el("span", { text: label })
      )
    );
  });

  const initials = (user && user.name ? user.name : "Admin")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  const name = user && user.name ? user.name : "Store Administrator";

  const profile = el("div", { class: "sidebar-user" },
    el("div", { class: "sidebar-avatar", text: initials || "AD" }),
    el("div", {},
      el("strong", { text: name }),
      el("small", { text: "Store administrator" })
    )
  );

  const logoutButton = el("button", { type: "button", class: "sidebar-logout" },
    el("span", { class: "ui-icon", "aria-hidden": "true", text: "↗" }),
    el("span", { text: "Sign out" })
  );
  logoutButton.addEventListener("click", logout);

  sidebar.textContent = "";
  sidebar.append(
    brand,
    el("div", {}, el("p", { class: "sidebar-label", text: "WORKSPACE" }), nav),
    el("div", { class: "sidebar-bottom" }, profile, logoutButton)
  );

  return nav;
}

function createSidebarToggle(sidebar, nav) {
  const toggle = el("button", {
    type: "button",
    class: "sidebar-toggle",
    "aria-label": "Open navigation",
    "aria-expanded": "false",
  }, el("span", { class: "ui-icon", text: "☰" }));

  toggle.addEventListener("click", () => {
    const open = sidebar.classList.toggle("is-open");
    document.body.classList.toggle("sidebar-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  });

  const outsideClose = () => {
    if (window.matchMedia && window.matchMedia("(max-width: 760px)").matches) {
      sidebar.classList.remove("is-open");
      document.body.classList.remove("sidebar-open");
      toggle.setAttribute("aria-expanded", "false");
    }
  };

  nav.addEventListener("click", outsideClose);
  document.body.addEventListener("click", (event) => {
    if (!sidebar.classList.contains("is-open")) return;
    if (sidebar.contains(event.target) || toggle.contains(event.target)) return;
    outsideClose();
  });

  return toggle;
}

function renderAdminHeader(header, active, user) {
  const sidebar = $("#admin-sidebar");
  const nav = renderAdminSidebar(sidebar, active, user);
  const toggle = createSidebarToggle(sidebar, nav);

  const pageTitle = el("div", { class: "admin-topbar-title", text: ADMIN_TITLES[active] || "Admin workspace" });
  const shopLink = el("a", { class: "btn btn-outline", href: "../shop/index.html", target: "_blank", rel: "noopener" },
    el("span", { text: "View shop" }),
    el("span", { "aria-hidden": "true", text: "↗" })
  );

  header.textContent = "";
  header.append(
    el("div", { class: "admin-topbar-left" }, toggle, pageTitle),
    el("div", { class: "admin-topbar-actions" }, shopLink)
  );
}

// ---- shop ----
function createShopNav(active) {
  const nav = el("nav", { class: "nav", "aria-label": "Main navigation" });

  SHOP_LINKS.forEach(([href, label, key]) => {
    const link = el("a", {
      href: href,
      class: "nav-link" + (active === key ? " is-active" : ""),
      "aria-current": active === key ? "page" : null,
    });
    link.appendChild(document.createTextNode(label));

    if (key === "cart") {
      link.appendChild(el("span", { id: "cart-count", class: "count-badge", hidden: true, text: "0" }));
    }
    nav.appendChild(link);
  });

  return nav;
}

function createShopActions(user) {
  const actions = el("div", { class: "header-actions" });

  if (user) {
    actions.append(
      el("span", { class: "hello", text: "Hi, " + (user.name || "there") }),
      el("button", { type: "button", class: "btn btn-outline btn-sm", text: "Log out", onclick: logout })
    );
  } else {
    actions.append(
      el("a", { class: "btn btn-text btn-sm", href: "login.html", text: "Sign in" }),
      el("a", { class: "btn btn-primary btn-sm", href: "register.html", text: "Join us" })
    );
  }

  return actions;
}

function renderShopHeader(header, active, user) {
  const nav = createShopNav(active);
  const actions = createShopActions(user);
  const brand = el("a", { class: "brand", href: "index.html" },
    el("img", { src: LOGO_IMG, alt: "", width: "34", height: "34" }),
    el("span", { class: "brand-name" },
      el("span", { text: "NUVORA" }),
      el("small", { text: "MARKET" })
    )
  );

  header.textContent = "";
  header.appendChild(el("div", { class: "header-inner" }, brand, nav, actions));
  loadCartCount();
}