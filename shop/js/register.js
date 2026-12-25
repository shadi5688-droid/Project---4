"use strict";

// MODULE S2 · Customer registration
renderHeader("shop");

if (auth.token()) {
  location.replace("index.html");
}

const form = $("#form"); 
const button = $("#submit"); 

$("#toggle").addEventListener("click", (e) => { 
  const show = $("#password").type === "password";
  $("#password").type = show ? "text" : "password";
  $("#password_confirmation").type = show ? "text" : "password";
  e.target.textContent = show ? "Hide" : "Show";
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearFieldErrors(form);
  showMessage("#msg", "");

  if (form.password.value !== form.password_confirmation.value) {
    showFieldErrors(form, {
      password_confirmation: "The passwords do not match.",
    });
    return;
  }

  setLoading(button, true, "Creating account…");

  try {
    const body = {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      password: form.password.value,
      password_confirmation: form.password_confirmation.value,
    };

    const result = await api("/auth/register", {
      method: "POST",
      body: body,
    });

    auth.save(result.token, result.user);
    location.href = safeNext("index.html");
  } catch (err) {
    showFieldErrors(form, err.errors);
    showMessage("#msg", err.message);
    setLoading(button, false);
  }
});
