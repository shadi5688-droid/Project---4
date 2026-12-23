"use strict";

const form = $("#form");
const button = $("#submit");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  showMessage("#msg", "");
  setLoading(button, true, "Signing in…");
  try {
    const result = await api("/auth/login", {
      method: "POST",
      body: { email: form.email.value.trim(), password: form.password.value },
    });
    if (!result.user || result.user.role !== "admin") throw new Error("This account is not an admin.");
    auth.save(result.token, result.user);
    location.href = "orders.html";
  } catch (err) {
    showMessage("#msg", err.message);
    setLoading(button, false);
  }
});
