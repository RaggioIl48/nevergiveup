// The few DOM features src/dom.js uses, enough to drive a view from node:test. Install before importing a view.
export class FakeElement {
  constructor(tag) {
    Object.assign(this, { tagName: String(tag).toUpperCase(), children: [], attrs: {}, dataset: {}, style: {}, events: {}, value: "", className: "" });
  }
  addEventListener(type, fn) { (this.events[type] ??= []).push(fn); }
  setAttribute(name, value) { this.attrs[name] = value; if (["disabled", "hidden"].includes(name)) this[name] = true; }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.children.push(node); return node; }
  replaceChildren(...nodes) { this.children = nodes; }
  set textContent(text) { this.children = [{ text: String(text) }]; }
  get textContent() { return this.children.map((c) => (typeof c === "string" ? c : c.text ?? c.textContent)).join(""); }
  get all() { return this.children.flatMap((c) => (c instanceof FakeElement ? [c, ...c.all] : [])); }
  byClass(name) { return this.all.filter((e) => e.className.split(" ").includes(name)); }
  byTag(name) { return this.all.filter((e) => e.tagName === name.toUpperCase()); }
  button(text) { return this.byTag("button").find((b) => b.textContent === text); }
  click() { return Promise.all((this.events.click || []).map((fn) => fn({ currentTarget: this, preventDefault() {} }))); }
}

export function installFakeDom({ Recognition, speechSynthesis, fetch }) {
  const body = new FakeElement("body");
  body.classList = { add() {}, remove() {} };
  const define = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  const make = (tag) => { const e = new FakeElement(tag); e.classList = { add() {}, remove() {}, toggle() {} }; if (tag === "template") e.content = { firstElementChild: make("svg") }; return e; };
  define("Node", FakeElement);
  define("document", { body, createElement: make, createElementNS: (_, tag) => make(tag), createTextNode: (text) => { const e = make("#text"); e.textContent = text; return e; }, querySelector: () => null });
  const listeners = {};
  define("window", { SpeechRecognition: Recognition, speechSynthesis, scrollTo() {}, addEventListener: (type, fn) => { (listeners[type] ??= []).push(fn); }, removeEventListener: (type, fn) => { listeners[type] = (listeners[type] || []).filter((f) => f !== fn); } });
  define("localStorage", { getItem: () => null, setItem() {} });
  define("fetch", fetch);
  return { root: make("div"), fire: (type) => (listeners[type] || []).splice(0).forEach((fn) => fn()) };
}
