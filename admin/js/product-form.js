"use strict";
// MODULE A2 · Product form (create + edit)
const allowed = requireAdmin();
if (allowed) renderHeader("products");

const form = $("#form");
const editId = getParam("id");

function updatePreview() {
  const url = form.image_url.value.trim();
  const preview = $("#preview");
  preview.src = /^https?:\/\//i.test(url) ? url : "../assets/images/placeholder.svg";
}

async function init() {
  form.hidden = true;
  $("#status").textContent = "Loading…";
  try {
    const categories = listOf(await api("/categories"));
    categories.forEach((c) => form.category_id.appendChild(el("option", { value: c.id, text: c.name })));
    if (editId) {
      $("#title").textContent = "Edit product";
      const raw = await api("/products/" + encodeURIComponent(editId));
      const p = raw.data && raw.data.id ? raw.data : raw;
      form.name.value = p.name || "";
      form.category_id.value = p.category_id || (p.category ? p.category.id : "");
      form.price.value = p.price;
      form.stock.value = p.stock;
      form.image_url.value = p.image_url || "";
      form.description.value = p.description || "";
      updatePreview();
    }
    $("#status").textContent = "";
    form.hidden = false;
  } catch (err) {
    $("#status").textContent = "";
    form.hidden = true;
    showMessage("#msg", err.status === 404 ? "Product not found." : err.message);
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearFieldErrors(form);
  showMessage("#msg", "");
  const button = $("#save");
  const body = {
    name: form.name.value.trim(),
    category_id: form.category_id.value ? Number(form.category_id.value) : null,
    price: form.price.value === "" ? null : Number(form.price.value),
    stock: form.stock.value === "" ? 0 : parseInt(form.stock.value, 10),
    image_url: form.image_url.value.trim() || null,
    description: form.description.value.trim() || null,
  };
  setLoading(button, true, "Saving…");
  try {
    if (editId) await api("/products/" + encodeURIComponent(editId), { method: "PUT", body: body });
    else await api("/products", { method: "POST", body: body });
    showMessage("#msg", "Saved.", "success");
    toast("Saved");
    if (!editId) setTimeout(() => { location.href = "products.html"; }, 700);
    setLoading(button, false);
  } catch (err) {
    showFieldErrors(form, err.errors);
    showMessage("#msg", err.message);
    setLoading(button, false);
  }
});

if (allowed) {
  form.image_url.addEventListener("input", debounce(updatePreview, 300));
  init();
}
