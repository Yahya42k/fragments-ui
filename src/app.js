// src/app.js
import { signIn, signOut, getUser } from "./auth";
import {
  createFragment,
  listFragments,
  getFragmentText,
  getFragmentHTML,
} from "./api";

async function init() {
  const userSection = document.querySelector("#user");
  const loginBtn = document.querySelector("#login");
  const logoutBtn = document.querySelector("#logout");
  const btnAdd = document.querySelector("#btnAdd");
  const txtInput = document.querySelector("#txtInput");
  const fragType = document.querySelector("#fragType");
  const btnFetchAll = document.querySelector("#btnFetchAll");
  const fragmentsList = document.querySelector("#fragmentsList");
  const btnFetchById = document.querySelector("#btnFetchById");
  const btnConvert = document.querySelector("#btnConvert");
  const txtId = document.querySelector("#txtId");
  const fragmentText = document.querySelector("#fragmentText");
  const convertedHTML = document.querySelector("#convertedHTML");

  loginBtn.onclick = () => signIn();
  logoutBtn.onclick = () => signOut();

  const user = await getUser();
  if (!user) return;

  userSection.hidden = false;
  userSection.querySelector(".username").innerText = user.username;
  loginBtn.disabled = true;

  // ➕ Add Fragment
  btnAdd.onclick = async () => {
    try {
      const text = txtInput.value.trim();
      const type = fragType.value;
      if (!text) return alert("Please enter some content first.");
      const result = await createFragment(user.idToken, text, type);
      alert(`✅ Fragment created!\nLocation: ${result.location}`);
      txtInput.value = "";
    } catch (err) {
      alert(`❌ Error: ${err.message}`);
    }
  };

  // 📋 Fetch All Fragments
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
        let content = "";

        try {
          if (frag.type === "text/markdown") {
            const html = await getFragmentHTML(user.idToken, frag.id);
            content = `<div class="fragment-text markdown">${html}</div>`;
          } else {
            const text = await getFragmentText(user.idToken, frag.id);
            content = `<pre class="fragment-text">${text}</pre>`;
          }
        } catch (err) {
          content = `<div style="color:red;">[Error: ${err.message}]</div>`;
        }

        item.innerHTML = `
          <div><b>${frag.id}</b> <small>(${frag.type}, ${frag.size} bytes)</small></div>
          ${content}
        `;
        fragmentsList.appendChild(item);
      }
    } catch (err) {
      fragmentsList.innerHTML = `<div style="color:red;">Error: ${err.message}</div>`;
    }
  };

  // 🔍 Fetch Fragment by ID
  btnFetchById.onclick = async () => {
    try {
      const id = txtId.value.trim();
      if (!id) return alert("Enter a Fragment ID first.");
      fragmentText.textContent = "Loading...";
      const text = await getFragmentText(user.idToken, id);
      fragmentText.textContent = text;
      convertedHTML.innerHTML = "";
    } catch (err) {
      fragmentText.textContent = `Error: ${err.message}`;
    }
  };

  // 🪄 Convert Markdown → HTML
  btnConvert.onclick = async () => {
    try {
      const id = txtId.value.trim();
      if (!id) return alert("Enter a Fragment ID first.");
      convertedHTML.innerHTML = "Converting...";
      const html = await getFragmentHTML(user.idToken, id);
      convertedHTML.innerHTML = html;
    } catch (err) {
      convertedHTML.innerHTML = `<div style="color:red;">Error: ${err.message}</div>`;
    }
  };
}

addEventListener("DOMContentLoaded", init);
