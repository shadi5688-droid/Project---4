"use strict";
// Shared API + auth helpers. The shop and the admin keep separate logins.
const AREA = location.pathname.indexOf("/admin/") !== -1 ? "admin" : "shop";

const auth = {
  save(token, user) {
    localStorage.setItem(AREA + "_token", token);
    localStorage.setItem(AREA + "_user", JSON.stringify(user));
  },
  token() {
    return localStorage.getItem(AREA + "_token");
  },
  user() {
    try {
      return JSON.parse(localStorage.getItem(AREA + "_user"));
    } catch (e) {
      return null;
    }
  },
  clear() {
    localStorage.removeItem(AREA + "_token");
    localStorage.removeItem(AREA + "_user");
  },
};

function currentPage() {
  return location.pathname.split("/").pop() + location.search;
}

function goToLogin() {
  location.href = "login.html?next=" + encodeURIComponent(currentPage());
}

function makeError(message, status, errors) {
  const err = new Error(message);
  err.status = status;
  err.errors = errors || {};
  return err;
}

// The ONLY place that calls fetch(). Returns JSON (or null for 204).
async function api(path, options) {
  const opts = options || {};
  const method = opts.method || "GET";
  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  const token = auth.token();
  if (token) headers.Authorization = "Bearer " + token;

  let response;
  try {
    response = await fetch(API_BASE + path, {
      method: method,
      headers: headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch (e) {
    throw makeError(
      "Cannot reach the server. Check your connection, or wait a minute if the API is waking up.",
      0,
      {}
    );
  }

  if (response.status === 204) return null;

  let data = null;
  try {
    data = await response.json();
  } catch (e) {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && token && path.indexOf("/auth/login") !== 0) {
      auth.clear();
      if (!opts.noRedirect) goToLogin();
    }
    const message =
      data && data.message ? data.message : "Request failed (status " + response.status + ").";
    throw makeError(message, response.status, (data && data.errors) || {});
  }
  return data;
}

// Page guards: first line of protected pages.
function requireLogin() {
  if (!auth.token()) {
    goToLogin();
    return false;
  }
  return true;
}

function requireAdmin() {
  const user = auth.user();
  if (!auth.token() || !user || user.role !== "admin") {
    auth.clear();
    location.href = "login.html";
    return false;
  }
  return true;
}

async function logout() {
  try {
    await api("/auth/logout", { method: "POST" });
  } catch (e) {
    /* token may already be invalid; log out locally anyway */
  }
  auth.clear();
  location.href = AREA === "admin" ? "login.html" : "index.html";
}

// Only allow redirects to a page inside the same folder.
function safeNext(fallback) {
  const next = new URLSearchParams(location.search).get("next");
  if (next && /^[A-Za-z0-9_-]+\.html(\?[A-Za-z0-9_=&%.-]*)?$/.test(next)) return next;
  return fallback;
}
