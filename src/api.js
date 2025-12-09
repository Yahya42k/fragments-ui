// src/api.js
const API_BASE = process.env.API_URL || "http://localhost:8080";

/**
 * Map MIME type -> preferred extension for GET /fragments/:id.ext
 */
export const mimeToExt = (mime) => {
  switch (mime) {
    case "text/plain":
      return "txt";
    case "text/markdown":
      return "md";
    case "text/html":
      return "html";
    case "text/csv":
      return "csv";
    case "application/json":
      return "json";
    case "application/yaml":
      return "yaml";
    case "image/png":
      return "png";
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    case "image/avif":
      return "avif";
    case "image/gif":
      return "gif";
    default:
      return null;
  }
};

/**
 * Read File -> ArrayBuffer
 */
async function fileToArrayBuffer(file) {
  return await file.arrayBuffer();
}

/**
 * Create a new fragment (POST /v1/fragments)
 * body can be a string OR a File
 */
export async function createFragment(idToken, body, type = "text/plain") {
  let payload = body;

  if (body instanceof File) {
    payload = await fileToArrayBuffer(body);
  }

  const res = await fetch(`${API_BASE}/v1/fragments`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": type,
    },
    body: payload,
  });

  if (res.status === 201) {
    const location = res.headers.get("Location");
    const data = await res.json();
    return { location, ...data };
  }

  const err = await res.json().catch(() => ({}));
  throw new Error(`${res.status} ${err?.error?.message || "POST failed"}`);
}

/**
 * Update an existing fragment (PUT /v1/fragments/:id)
 * body can be a string OR a File
 */
export async function updateFragment(idToken, id, body, type) {
  let payload = body;

  if (body instanceof File) {
    payload = await fileToArrayBuffer(body);
  }

  const res = await fetch(`${API_BASE}/v1/fragments/${id}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": type,
    },
    body: payload,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`${res.status} ${data?.error?.message || "PUT failed"}`);
  }
  return data;
}

/**
 * Delete a fragment (DELETE /v1/fragments/:id)
 */
export async function deleteFragmentApi(idToken, id) {
  const res = await fetch(`${API_BASE}/v1/fragments/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${idToken}` },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`${res.status} ${data?.error?.message || "DELETE failed"}`);
  }
  return data;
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
 * Get fragment metadata (GET /v1/fragments/:id/info)
 */
export async function getFragmentInfo(idToken, id) {
  const res = await fetch(`${API_BASE}/v1/fragments/${id}/info`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok)
    throw new Error(`GET /fragments/${id}/info failed (${res.status})`);
  return res.json();
}

/**
 * Get raw fragment with content-type
 */
export async function getFragmentRaw(idToken, idOrIdWithExt) {
  const res = await fetch(`${API_BASE}/v1/fragments/${idOrIdWithExt}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`${res.status} ${err?.error?.message || "GET failed"}`);
  }

  const contentType = res.headers.get("Content-Type")?.split(";")[0] || "";
  const arrayBuffer = await res.arrayBuffer();
  return { contentType, arrayBuffer };
}

/**
 * Convenience: get text
 */
export async function getFragmentText(idToken, id) {
  const res = await fetch(`${API_BASE}/v1/fragments/${id}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) throw new Error(`GET /v1/fragments/${id} failed`);
  return res.text();
}

/**
 * Get converted fragment by target MIME type (uses extension)
 */
export async function getConvertedByType(idToken, id, targetMime) {
  const ext = mimeToExt(targetMime);
  if (!ext) throw new Error("Unknown target type");
  return getFragmentRaw(idToken, `${id}.${ext}`);
}
