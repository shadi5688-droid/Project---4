"use strict";
// MODULE S2 · Customer login
renderHeader("shop");
if (auth.token()) location.replace("index.html");

const form = $("#form");
const button = $("#submit");

$("#toggle").addEventListener("click", (e) => {
  const input = $("#password");
  const show = input.type === "password"; 
  input.type = show ? "text" : "password";
  e.target.textContent = show ? "Hide" : "Show";
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearFieldErrors(form);
  showMessage("#msg", "");
  setLoading(button, true, "Logging in…");
  try {
    const result = await api("/auth/login", { method: "POST", body: { email: form.email.value.trim(), password: form.password.value } });
    auth.save(result.token, result.user);
    location.href = safeNext("index.html");
  } catch (err) {
    showFieldErrors(form, err.errors);
    showMessage("#msg", err.message);
    setLoading(button, false);
  }
});
