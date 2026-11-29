import { api } from "../api.js";
import { h, mount } from "../dom.js";

// Owner tools, opened at #/admin with the server's ADMIN_KEY (works while logged out).
// The key is kept for this tab only, never in long-term storage.
const KEY = "upword-admin-key";
const readKey = () => { try { return sessionStorage.getItem(KEY) || ""; } catch { return ""; } };
const saveKey = (value) => { try { sessionStorage.setItem(KEY, value); } catch { /* not kept */ } };

export function adminView(root) {
  let adminKey = readKey();
  const status = h("p", { class: "form-error", role: "alert" });
  const list = h("ul", { class: "rows" });
  const issued = h("div", { class: "admin-issued", "aria-live": "polite" });

  const call = (path, body) => api(path, body, { "x-admin-key": adminKey });

  const issue = async (name, button) => {
    button.disabled = true;
    try {
      const res = await call("/admin/reset-code", { name });
      issued.replaceChildren(h("div", { class: "tip-box" },
        h("p", {}, "Recovery code for ", h("b", {}, res.name), ":"),
        h("p", { class: "admin-code" }, res.code),
        h("p", { class: "hint" }, `Valid until ${new Date(res.expiresAt).toLocaleString()}. They open Upword, tap “Forgot your password?”, and enter their name, this code and a new password.`)));
      issued.scrollIntoView({ block: "nearest" });
    } catch (e) {
      status.textContent = e.message;
    } finally {
      button.disabled = false;
    }
  };

  const load = async () => {
    status.textContent = "";
    try {
      const { users } = await call("/admin/users");
      list.replaceChildren(...users.map((u) => {
        const button = h("button", { class: "key key-quiet", type: "button" }, "Recovery code");
        button.addEventListener("click", () => issue(u.name, button));
        return h("li", { class: "row admin-row" },
          h("span", { class: "row-text" }, h("b", {}, u.name), h("small", {}, `${u.level || "no level yet"} · last active ${u.lastActive || "never"}`)),
          button);
      }));
      if (!users.length) list.replaceChildren(h("p", { class: "muted" }, "No accounts yet."));
    } catch (e) {
      list.replaceChildren();
      status.textContent = e.message;
    }
  };

  const keyInput = h("input", { id: "f-admin", class: "answer-input", type: "password", autocomplete: "off", value: adminKey });
  const form = h("form", { class: "auth-form", onSubmit: (event) => {
    event.preventDefault();
    adminKey = keyInput.value.trim();
    saveKey(adminKey);
    load();
  } },
    h("label", { for: "f-admin" }, "Admin key"), keyInput,
    h("button", { class: "key key-primary wide", type: "submit" }, "Show accounts"));

  mount(root, h("main", { class: "auth admin" },
    h("h1", { class: "brand" }, "Upword admin"),
    h("p", { class: "tagline" }, "Give a learner a one-time code to reset a forgotten password."),
    form, status, issued, list,
    h("a", { class: "link", href: "#/home" }, "Back to Upword")));
  if (adminKey) load();
}
