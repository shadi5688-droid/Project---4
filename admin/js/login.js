"use strict";
// MODULE A1 · Admin login
const form = $("#form");
const button = $("#submit");

const existing = auth.user();
if (auth.token() && existing && existing.role === "admin") location.replace("index.html");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearFieldErrors(form);
  showMessage("#msg", "");
  setLoading(button, true, "Logging in…");
  try {
    const result = await api("/auth/login", { method: "POST", body: { email: form.email.value.trim(), password: form.password.value } });
    if (!result.user || result.user.role !== "admin") {
      // a customer account must not enter the dashboard
      try { auth.save(result.token, result.user); await api("/auth/logout", { method: "POST" }); } catch (e2) { /* ignore */ }
      auth.clear();
      showMessage("#msg", "This account is not an admin account.");
      setLoading(button, false);
      return;
    }
    auth.save(result.token, result.user);
    location.href = "index.html";
  } catch (err) {
    showFieldErrors(form, err.errors);
    showMessage("#msg", err.message);
    setLoading(button, false);
  }
});
