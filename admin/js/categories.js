"use strict";
// MODULE A3 · Categories
const allowed = requireAdmin();
if (allowed) renderHeader("categories");

const rows = $("#rows");
const statusEl = $("#status");

function viewRow(c) {
  const rename = el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "Rename" });
  const del = el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "Delete" });
  const tr = el("tr", {}, el("td", { text: c.name }), el("td", { class: "num", text: String(c.products_count || 0) }), el("td", {}, el("div", { class: "actions" }, rename, del)));
  rename.addEventListener("click", () => tr.replaceWith(editRow(c)));
  del.addEventListener("click", () => remove(c, del));
  return tr;
}

function editRow(c) {
  const input = el("input", { type: "text", value: c.name, "aria-label": "Category name" });
  const save = el("button", { type: "button", class: "btn btn-primary btn-sm", text: "Save" });
  const cancel = el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "Cancel" });
  const tr = el("tr", {}, el("td", {}, input), el("td", { class: "num", text: String(c.products_count || 0) }), el("td", {}, el("div", { class: "actions" }, save, cancel)));
  cancel.addEventListener("click", () => tr.replaceWith(viewRow(c)));
  const submit = async () => {
    setLoading(save, true, "Saving…");
    showMessage("#msg", "");
    try {
      const newName = input.value.trim();
      if (!newName) {
        showMessage("#msg", "Enter a category name before saving.");
        setLoading(save, false);
        input.focus();
        return;
      }
      const updated = await api("/categories/" + c.id, { method: "PUT", body: { name: newName } });
      const payload = updated && updated.data ? updated.data : updated;
      tr.replaceWith(viewRow(Object.assign({}, c, payload || {}, { name: (payload && payload.name) || newName, products_count: c.products_count })));
      toast("Category renamed");
    } catch (err) {
      showMessage("#msg", errorText(err));
      setLoading(save, false);
    }
  };
  save.addEventListener("click", submit);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); if (e.key === "Escape") cancel.click(); });
  setTimeout(() => input.focus(), 0);
  return tr;
}

function errorText(err) {
  const first = err.errors && Object.values(err.errors)[0];
  return first ? [].concat(first).join(" ") : err.message;
}

async function remove(c, button) {
  if (!(await confirmAction('Delete category "' + c.name + '"? Its products will stay, without a category.', "Delete"))) return;
  button.disabled = true;
  try {
    await api("/categories/" + c.id, { method: "DELETE" });
    toast("Category deleted");
    load();
  } catch (err) {
    showMessage("#msg", err.message);
    button.disabled = false;
  }
}

async function load() {
  statusEl.textContent = "Loading…";
  try {
    const list = listOf(await api("/categories"));
    rows.textContent = "";
    statusEl.textContent = list.length ? "" : "No categories yet. Add your first one above.";
    $("#table-wrap").hidden = !list.length;
    list.forEach((c) => rows.appendChild(viewRow(c)));
  } catch (err) {
    statusEl.textContent = "";
    showMessage("#msg", err.message);
  }
}

if (allowed) {
  const form = $("#add-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearFieldErrors(form);
    showMessage("#msg", "");
    const button = $("#add");
    setLoading(button, true, "Adding…");
    try {
      await api("/categories", { method: "POST", body: { name: form.name.value.trim() } });
      form.reset();
      toast("Category added");
      load();
    } catch (err) {
      showFieldErrors(form, err.errors);
      showMessage("#msg", errorText(err));
    } finally {
      setLoading(button, false);
    }
  });
  load();
  
}
