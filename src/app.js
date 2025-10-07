// src/app.js

import { signIn, signOut, getUser } from "./auth";
import { createFragment, listFragments, getFragmentText } from "./api";

async function init() {
  // UI elements
  const userSection = document.querySelector("#user");
  const loginBtn = document.querySelector("#login");
  const logoutBtn = document.querySelector("#logout");

  // Add Fragment
  const btnAdd = document.querySelector("#btnAdd");
  const txtInput = document.querySelector("#txtInput");

  // Fetch All Fragments
  const btnFetchAll = document.querySelector("#btnFetchAll");
  const fragmentsList = document.querySelector("#fragmentsList");

  // Fetch Fragment by ID
  const btnFetchById = document.querySelector("#btnFetchById");
  const txtId = document.querySelector("#txtId");
  const fragmentText = document.querySelector("#fragmentText");

  loginBtn.onclick = () => signIn();
  logoutBtn.onclick = () => signOut();

  const user = await getUser();
  if (!user) return;

  userSection.hidden = false;
  userSection.querySelector(".username").innerText = user.username;
  loginBtn.disabled = true;

  // Add Fragment
  btnAdd.onclick = async () => {
    try {
      const text = txtInput.value;
      const result = await createFragment(user.idToken, text);
      alert(`Fragment created!\nLocation: ${result.location}`);
      txtInput.value = "";
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  // Fetch All Fragments (show only text content)
  btnFetchAll.onclick = async () => {
    try {
      fragmentsList.innerHTML = "<div>Loading fragments...</div>";
      const data = await listFragments(user.idToken, { expand: true });
      fragmentsList.innerHTML = "";
      if (data.fragments.length === 0) {
        fragmentsList.innerHTML = "<div>No fragments found.</div>";
        return;
      }
      // Fetch text for each fragment and display
      for (const frag of data.fragments) {
        const item = document.createElement("div");
        item.className = "fragment-item";
        let textContent = "";
        try {
          textContent = await getFragmentText(user.idToken, frag.id);
        } catch (err) {
          textContent = `[Error loading text: ${err.message}]`;
        }
        item.innerHTML = `
          <div style="margin-bottom: 0.5em;">
            <span style="font-weight:bold;">${frag.id}</span>
            <span style="color: #888;">(${frag.type}, ${frag.size} bytes)</span>
          </div>
          <div style="background:#f9f9f9; padding:0.5em; border-radius:4px; margin-bottom:1em;">
            ${textContent}
          </div>
        `;
        fragmentsList.appendChild(item);
      }
    } catch (err) {
      fragmentsList.innerHTML = `<div style="color:red;">Error: ${err.message}</div>`;
    }
  };

  // Fetch Fragment by ID
  btnFetchById.onclick = async () => {
    try {
      const id = txtId.value;
      fragmentText.textContent = "Loading...";
      const text = await getFragmentText(user.idToken, id);
      fragmentText.textContent = text;
    } catch (err) {
      fragmentText.textContent = `Error: ${err.message}`;
    }
  };
}

addEventListener("DOMContentLoaded", init);
