// src/api.js
const API_BASE = process.env.API_URL || "http://localhost:8080";

/**
 * Create a new fragment (POST /v1/fragments)
 */
export async function createFragment(idToken, text, type = "text/plain") {
  console.log("➡️ POST /v1/fragments", { size: text.length, type });
  const res = await fetch(`${API_BASE}/v1/fragments`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": type,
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
  throw new Error(`${res.status} ${err?.error?.message || "POST failed"}`);
}

/**
 * List fragments (GET /v1/fragments)
 */
export async function listFragments(idToken, { expand = false } = {}) {
  const url = new URL(`${API_BASE}/v1/fragments`);
  if (expand) url.searchParams.set("expand", "1");

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) throw new Error(`GET /fragments failed (${res.status})`);
  return res.json();
}

/**
 * Get raw fragment text
 */
export async function getFragmentText(idToken, id) {
  const res = await fetch(`${API_BASE}/v1/fragments/${id}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) throw new Error(`GET /v1/fragments/${id} failed`);
  return res.text();
}

/**
 * Get Markdown fragment converted to HTML
 */
export async function getFragmentHTML(idToken, id) {
  const res = await fetch(`${API_BASE}/v1/fragments/${id}.html`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) throw new Error(`Conversion failed (${res.status})`);
  return res.text();
}
