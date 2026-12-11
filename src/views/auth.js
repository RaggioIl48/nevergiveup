import { api } from "../api.js";
import { h, mount } from "../dom.js";

// mode: "login", "register" or "reset" (redeem a recovery code from the person who runs Upword).
export function authView(root, ctx) {
  let mode = "login";
  const render = (error = "") => {
    const isReg = mode === "register";
    const isReset = mode === "reset";
    const name = h("input", { id: "f-name", class: "answer-input", autocomplete: "username", required: true, maxlength: "24" });
    const password = h("input", { id: "f-pass", class: "answer-input", type: "password", autocomplete: isReg || isReset ? "new-password" : "current-password", required: true, minlength: "6" });
    const invite = h("input", { id: "f-invite", class: "answer-input", autocomplete: "off", required: true });
    const code = h("input", { id: "f-code", class: "answer-input", autocomplete: "one-time-code", autocapitalize: "characters", required: true, maxlength: "12", placeholder: "ABCD-EFGH" });
    const form = h("form", { class: "auth-form", onSubmit: async (event) => {
      event.preventDefault();
      const submit = form.querySelector("button[type=submit]");
      submit.disabled = true;
      try {
        if (isReset) await api("/password/reset", { name: name.value, code: code.value, password: password.value });
        else await api(isReg ? "/register" : "/login", { name: name.value, password: password.value, invite: invite.value });
        await ctx.refresh();
        ctx.go(ctx.me.user.level ? "#/home" : "#/diagnostic");
      } catch (e) {
        render(e.message);
      }
    } },
      h("label", { for: "f-name" }, "Name"), name,
      isReset ? [h("label", { for: "f-code" }, "Recovery code"), code, h("p", { class: "hint" }, "Ask the person who runs Upword for a recovery code. It works once, for 24 hours.")] : null,
      h("label", { for: "f-pass" }, isReset ? "New password" : "Password"), password,
      isReg ? [h("label", { for: "f-invite" }, "Invite code"), invite, h("p", { class: "hint" }, "Ask the person who invited you.")] : null,
      error ? h("p", { class: "form-error", role: "alert" }, error) : null,
      h("button", { class: "key key-primary wide", type: "submit" }, isReg ? "Create account" : isReset ? "Set new password" : "Log in"),
    );
    const switchTo = (next, label) => h("button", { class: "link", type: "button", onClick: () => { mode = next; render(); } }, label);
    mount(root, h("main", { class: "auth" },
      h("h1", { class: "brand" }, "Upword"),
      h("p", { class: "tagline" }, isReset ? "Reset your password." : "English from A1 to C2: understand it, remember it, use it."),
      form,
      mode === "login" ? switchTo("reset", "Forgot your password?") : null,
      isReg ? switchTo("login", "I already have an account") : isReset ? switchTo("login", "Back to log in") : switchTo("register", "Create a new account"),
    ));
    name.focus();
  };
  render();
}
