// src/api.js

const API_BASE = process.env.API_URL || "http://localhost:8080";

/**
 * Create a new fragment (POST /v1/fragments)
 * @param {string} idToken - Cognito ID token
 * @param {string} text - Raw text to store
 * @returns {Promise<{location: string, status: string, fragment: object}>}
 */
export async function createFragment(idToken, text) {
  console.log("➡️ POST /v1/fragments", { size: text.length });
  const res = await fetch(`${API_BASE}/v1/fragments`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "text/plain",
    },
    body: text,
  });

  if (res.status === 201) {
    const location = res.headers.get("Location");
    const data = await res.json();
    console.log("✅ POST /v1/fragments", {
      status: res.status,
      location,
      data,
    });
    return { location, ...data };
  }

  const err = await res.json().catch(() => ({}));
  console.error("❌ POST /v1/fragments", { status: res.status, error: err });
  throw new Error(`${res.status} ${err?.error?.message || "POST failed"}`);
}

/**
 * List fragments (GET /v1/fragments)
 * @param {string} idToken - Cognito ID token
 * @param {object} opts - { expand: boolean }
 * @returns {Promise<{status: string, fragments: Array}>}
 */
export async function listFragments(idToken, { expand = false } = {}) {
  console.log("➡️ GET /v1/fragments", { expand });
  const url = new URL(`${API_BASE}/v1/fragments`);
  if (expand) url.searchParams.set("expand", "1");

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${idToken}` },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error("❌ GET /v1/fragments", { status: res.status, error: err });
    throw new Error(
      `${res.status} ${err?.error?.message || "GET /fragments failed"}`
    );
  }
  const data = await res.json();
  console.log("✅ GET /v1/fragments", { status: res.status, data });
  return data;
}

/**
 * Get fragment raw text (GET /v1/fragments/:id)
 * @param {string} idToken - Cognito ID token
 * @param {string} id - Fragment ID
 * @returns {Promise<string>} - Raw text content
 */
export async function getFragmentText(idToken, id) {
  console.log("➡️ GET /v1/fragments/:id", id);
  const res = await fetch(`${API_BASE}/v1/fragments/${id}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });

  if (!res.ok) {
    const maybeJson = await res
      .clone()
      .json()
      .catch(() => null);
    const msg = maybeJson?.error?.message || "GET /fragments/:id failed";
    console.error("❌ GET /v1/fragments/:id", {
      status: res.status,
      error: msg,
    });
    throw new Error(`${res.status} ${msg}`);
  }

  const ct = res.headers.get("Content-Type") || "";
  if (!ct.startsWith("text/")) {
    throw new Error(`Unexpected content-type: ${ct}`);
  }

  const text = await res.text();
  console.log("✅ GET /v1/fragments/:id", {
    contentType: ct,
    preview: text.slice(0, 80),
  });
  return text;
}
