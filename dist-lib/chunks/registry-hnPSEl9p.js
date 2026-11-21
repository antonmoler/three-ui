import { B as r } from "./Block-DrLr4MgG.js";
import { V as a, B as i } from "./View-B2FGxqMG.js";
const e = /* @__PURE__ */ new Map();
function o(t, n) {
  if (!t) throw new TypeError("UI component type cannot be empty");
  e.set(t, n);
}
function g(t) {
  const n = e.get(t);
  if (!n) throw new Error(`Unknown declarative UI component: ${t}`);
  return n;
}
o("Panel", () => new a({ width: 1, height: 1, backgroundOpacity: 0 }));
o("Image", () => new r({ width: 1, height: 1, backgroundOpacity: 0 }));
o("Button", () => new i({ width: 1, height: 1, backgroundOpacity: 0 }));
export {
  g,
  o as r
};
