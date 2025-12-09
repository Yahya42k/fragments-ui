// src/app.js
import { signIn, signOut, getUser } from "./auth";
import {
  createFragment,
  updateFragment,
  deleteFragmentApi,
  listFragments,
  getFragmentInfo,
  getFragmentRaw,
  getConvertedByType,
  mimeToExt,
} from "./api";

// Conversion rules (mirrors your backend spec)
const CONVERSIONS = {
  "text/plain": ["text/plain"],
  "text/markdown": ["text/markdown", "text/html", "text/plain"],
  "text/html": ["text/html", "text/plain"],
  "text/csv": ["text/csv", "text/plain", "application/json"],
  "application/json": ["application/json", "application/yaml", "text/plain"],
  "application/yaml": ["application/yaml", "text/plain"],
  "image/png": [
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "image/avif",
  ],
  "image/jpeg": [
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "image/avif",
  ],
  "image/webp": [
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "image/avif",
  ],
  "image/avif": [
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "image/avif",
  ],
  "image/gif": [
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "image/avif",
  ],
};

const ALL_TYPES = Object.keys(CONVERSIONS);

function isImageType(type) {
  return type.startsWith("image/");
}

function setDownloadLink(linkEl, url, filename) {
  if (!linkEl) return;
  linkEl.href = url;
  linkEl.download = filename;
  linkEl.hidden = false;
}

function clearDownloadLink(linkEl) {
  if (!linkEl) return;
  linkEl.removeAttribute("href");
  linkEl.removeAttribute("download");
  linkEl.hidden = true;
}

function setSelectOptions(selectEl, options, selectedValue) {
  selectEl.innerHTML = "";
  for (const opt of options) {
    const o = document.createElement("option");
    o.value = opt;
    o.textContent = opt;
    if (selectedValue && selectedValue === opt) o.selected = true;
    selectEl.appendChild(o);
  }
}

function toggleCreateInputs(type) {
  const textArea = document.querySelector("#createText");
  const fileInput = document.querySelector("#createFile");
  if (isImageType(type)) {
    textArea.style.display = "none";
    fileInput.style.display = "block";
  } else {
    textArea.style.display = "block";
    fileInput.style.display = "none";
  }
}

function toggleUpdateInputs(type) {
  const textArea = document.querySelector("#updateText");
  const fileInput = document.querySelector("#updateFile");
  if (isImageType(type)) {
    textArea.style.display = "none";
    fileInput.style.display = "block";
  } else {
    textArea.style.display = "block";
    fileInput.style.display = "none";
  }
}

function renderBinaryAsImage(arrayBuffer, mimeType, imgEl, wrapEl) {
  const blob = new Blob([arrayBuffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  imgEl.src = url;
  wrapEl.hidden = false;
  return url; // important for download links
}

function clearImage(imgEl, wrapEl) {
  imgEl.src = "";
  wrapEl.hidden = true;
}

async function init() {
  // Auth UI
  const userSection = document.querySelector("#user");
  const loginBtn = document.querySelector("#login");
  const logoutBtn = document.querySelector("#logout");

  loginBtn.onclick = () => signIn();
  logoutBtn.onclick = () => signOut();

  const user = await getUser();
  if (!user) return;

  userSection.hidden = false;
  userSection.querySelector(".username").innerText = user.username;
  loginBtn.disabled = true;

  // --- Create ---
  const createType = document.querySelector("#createType");
  const createText = document.querySelector("#createText");
  const createFile = document.querySelector("#createFile");
  const btnCreate = document.querySelector("#btnCreate");

  toggleCreateInputs(createType.value);
  createType.onchange = () => toggleCreateInputs(createType.value);

  btnCreate.onclick = async () => {
    try {
      const type = createType.value;

      let body;
      if (isImageType(type)) {
        const file = createFile.files?.[0];
        if (!file) return alert("Please select an image file.");
        body = file;
      } else {
        const text = createText.value.trim();
        if (!text) return alert("Please enter some content.");
        body = text;
      }

      const result = await createFragment(user.idToken, body, type);
      alert(`✅ Fragment created!\nLocation: ${result.location}`);
      createText.value = "";
      createFile.value = "";
    } catch (err) {
      alert(`❌ Error: ${err.message}`);
    }
  };

  // --- Update ---
  const updateId = document.querySelector("#updateId");
  const updateType = document.querySelector("#updateType");
  const updateText = document.querySelector("#updateText");
  const updateFile = document.querySelector("#updateFile");
  const btnUpdate = document.querySelector("#btnUpdate");

  toggleUpdateInputs(updateType.value);
  updateType.onchange = () => toggleUpdateInputs(updateType.value);

  btnUpdate.onclick = async () => {
    try {
      const id = updateId.value.trim();
      const type = updateType.value;
      if (!id) return alert("Enter a Fragment ID.");

      let body;
      if (isImageType(type)) {
        const file = updateFile.files?.[0];
        if (!file) return alert("Please select an image file.");
        body = file;
      } else {
        const text = updateText.value.trim();
        if (!text) return alert("Please enter updated content.");
        body = text;
      }

      const data = await updateFragment(user.idToken, id, body, type);
      alert(`✅ Updated!\nNew size: ${data.fragment?.size ?? "?"}`);
      updateText.value = "";
      updateFile.value = "";
    } catch (err) {
      alert(`❌ Error: ${err.message}`);
    }
  };

  // --- List ---
  const btnFetchAll = document.querySelector("#btnFetchAll");
  const fragmentsList = document.querySelector("#fragmentsList");

  btnFetchAll.onclick = async () => {
    try {
      fragmentsList.innerHTML = "<div>Loading fragments...</div>";
      const data = await listFragments(user.idToken, { expand: true });
      fragmentsList.innerHTML = "";

      if (!data.fragments.length) {
        fragmentsList.innerHTML = "<div>No fragments found.</div>";
        return;
      }

      for (const frag of data.fragments) {
        const item = document.createElement("div");
        item.className = "fragment-item";

        const meta = document.createElement("div");
        meta.className = "fragment-meta";
        meta.innerHTML = `
          <div>
            <b>${frag.id}</b>
            <small> (${frag.type}, ${frag.size} bytes)</small>
          </div>
          <div class="fragment-actions">
            <button data-id="${frag.id}" class="btn-delete">Delete</button>
          </div>
        `;

        const content = document.createElement("div");

        try {
          if (frag.type.startsWith("image/")) {
            const { arrayBuffer } = await getFragmentRaw(user.idToken, frag.id);
            const img = document.createElement("img");
            img.style.maxWidth = "100%";
            img.style.borderRadius = "6px";

            const blob = new Blob([arrayBuffer], { type: frag.type });
            const url = URL.createObjectURL(blob);
            img.src = url;

            content.appendChild(img);

            // ✅ Add download link for images
            const actions = meta.querySelector(".fragment-actions");
            const ext = mimeToExt(frag.type) || "img";
            const dl = document.createElement("a");
            dl.className = "download-link";
            dl.textContent = "Download";
            dl.href = url;
            dl.download = `${frag.id}.${ext}`;
            actions.appendChild(dl);
          } else if (frag.type === "text/markdown") {
            // Show HTML conversion
            const { arrayBuffer } = await getFragmentRaw(
              user.idToken,
              `${frag.id}.html`
            );
            const html = new TextDecoder().decode(arrayBuffer);
            const div = document.createElement("div");
            div.className = "fragment-html markdown";
            div.innerHTML = html;
            content.appendChild(div);
          } else {
            const { arrayBuffer } = await getFragmentRaw(user.idToken, frag.id);
            const text = new TextDecoder().decode(arrayBuffer);
            const pre = document.createElement("pre");
            pre.className = "fragment-text";
            pre.textContent = text;
            content.appendChild(pre);
          }
        } catch (err) {
          content.innerHTML = `<div style="color:red;">[Error: ${err.message}]</div>`;
        }

        item.appendChild(meta);
        item.appendChild(content);
        fragmentsList.appendChild(item);
      }

      // Attach delete handlers
      fragmentsList.querySelectorAll(".btn-delete").forEach((btn) => {
        btn.onclick = async () => {
          const id = btn.getAttribute("data-id");
          if (!confirm(`Delete fragment ${id}?`)) return;
          try {
            await deleteFragmentApi(user.idToken, id);
            btnFetchAll.click();
          } catch (err) {
            alert(`❌ Delete failed: ${err.message}`);
          }
        };
      });
    } catch (err) {
      fragmentsList.innerHTML = `<div style="color:red;">Error: ${err.message}</div>`;
    }
  };

  // --- Fetch by ID ---
  const fetchId = document.querySelector("#fetchId");
  const btnFetchById = document.querySelector("#btnFetchById");
  const fragmentText = document.querySelector("#fragmentText");
  const fragmentImageWrap = document.querySelector("#fragmentImageWrap");
  const fragmentImage = document.querySelector("#fragmentImage");
  const downloadById = document.querySelector("#downloadById");

  btnFetchById.onclick = async () => {
    try {
      const id = fetchId.value.trim();
      if (!id) return alert("Enter a Fragment ID.");

      fragmentText.textContent = "Loading...";
      clearImage(fragmentImage, fragmentImageWrap);
      clearDownloadLink(downloadById);

      // Get metadata first to know how to render
      const info = await getFragmentInfo(user.idToken, id);
      const type = info.fragment.type;

      const { arrayBuffer } = await getFragmentRaw(user.idToken, id);

      if (isImageType(type)) {
        fragmentText.textContent = "";
        const url = renderBinaryAsImage(
          arrayBuffer,
          type,
          fragmentImage,
          fragmentImageWrap
        );
        const ext = mimeToExt(type) || "img";
        setDownloadLink(downloadById, url, `${id}.${ext}`);
      } else {
        const text = new TextDecoder().decode(arrayBuffer);
        fragmentText.textContent = text;
        clearDownloadLink(downloadById);
      }
    } catch (err) {
      fragmentText.textContent = `Error: ${err.message}`;
      clearImage(fragmentImage, fragmentImageWrap);
      clearDownloadLink(downloadById);
    }
  };

  // --- Convert UI setup ---
  const currentType = document.querySelector("#currentType");
  const targetType = document.querySelector("#targetType");
  const convertId = document.querySelector("#convertId");
  const btnConvert = document.querySelector("#btnConvert");
  const convertedText = document.querySelector("#convertedText");
  const convertedImageWrap = document.querySelector("#convertedImageWrap");
  const convertedImage = document.querySelector("#convertedImage");
  const downloadConverted = document.querySelector("#downloadConverted");

  // Populate current types dropdown
  setSelectOptions(currentType, ALL_TYPES, "text/markdown");

  // When current type changes, update target options
  function refreshTargetOptions() {
    const ct = currentType.value;
    const allowed = CONVERSIONS[ct] || [ct];
    setSelectOptions(targetType, allowed, allowed[0]);
  }
  currentType.onchange = refreshTargetOptions;
  refreshTargetOptions();

  btnConvert.onclick = async () => {
    try {
      const id = convertId.value.trim();
      if (!id) return alert("Enter a Fragment ID.");

      const tt = targetType.value;

      convertedText.textContent = "Converting...";
      clearImage(convertedImage, convertedImageWrap);
      clearDownloadLink(downloadConverted);

      // Use extension-based conversion
      const { arrayBuffer, contentType } = await getConvertedByType(
        user.idToken,
        id,
        tt
      );
      const finalType = contentType || tt;

      if (isImageType(finalType)) {
        convertedText.textContent = "";
        const url = renderBinaryAsImage(
          arrayBuffer,
          finalType,
          convertedImage,
          convertedImageWrap
        );
        const ext = mimeToExt(finalType) || "img";
        setDownloadLink(downloadConverted, url, `${id}.${ext}`);
      } else {
        const text = new TextDecoder().decode(arrayBuffer);
        convertedText.textContent = text;
        clearDownloadLink(downloadConverted);
      }
    } catch (err) {
      convertedText.textContent = `Error: ${err.message}`;
      clearImage(convertedImage, convertedImageWrap);
      clearDownloadLink(downloadConverted);
    }
  };
}

addEventListener("DOMContentLoaded", init);
