var l = Object.defineProperty;
var a = (n, e, t) => e in n ? l(n, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : n[e] = t;
var r = (n, e, t) => a(n, typeof e != "symbol" ? e + "" : e, t);
import { Color as i } from "three";
import { B as c } from "./chunks/Block-DrLr4MgG.js";
import { T as u } from "./chunks/Text-CVwxbdr2.js";
import { r as g } from "./chunks/registry-hnPSEl9p.js";
const f = /* @__PURE__ */ new Map();
function w(n) {
  return n;
}
function s(n) {
  for (const [e, t] of Object.entries(n)) f.set(e, t);
}
function h(n) {
  const e = n.style?.fontFamily ?? n.font;
  if (!e) throw new TypeError(`Declarative Text "${n.id ?? "<anonymous>"}" requires style.fontFamily`);
  if (typeof e != "string") return e;
  const t = f.get(e);
  if (!t) throw new Error(`Unknown declarative font "${e}"`);
  return t;
}
class d extends c {
  constructor(t) {
    const o = h(t);
    super({
      width: 1,
      height: 1,
      backgroundOpacity: 0,
      justifyContent: "center",
      alignItems: "center"
    });
    r(this, "label");
    this.label = new u({
      content: t.text ?? "",
      fontFamily: o.family,
      fontTexture: o.texture,
      fontSize: 24,
      fontColor: new i(16777215),
      fontOpacity: 1,
      fontWeight: 0,
      fontOutlineWidth: 0,
      fontOutlineColor: new i(0),
      textAlign: "center"
    }), this.add(this.label);
  }
  set(t) {
    if (super.set(t), !this.label) return;
    const o = {
      ...typeof t.content == "string" ? { content: t.content } : {},
      ...t.fontSize !== void 0 ? { fontSize: t.fontSize } : {},
      ...t.fontColor !== void 0 ? { fontColor: t.fontColor } : {},
      ...t.fontOpacity !== void 0 ? { fontOpacity: t.fontOpacity } : {},
      ...t.fontWeight !== void 0 ? { fontWeight: t.fontWeight } : {},
      ...t.fontOutlineWidth !== void 0 ? { fontOutlineWidth: t.fontOutlineWidth } : {},
      ...t.fontOutlineColor !== void 0 ? { fontOutlineColor: t.fontOutlineColor } : {},
      ...t.textAlign !== void 0 ? { textAlign: t.textAlign } : {},
      ...t.letterSpacing !== void 0 ? { letterSpacing: t.letterSpacing } : {}
    };
    Object.keys(o).length && this.label.set(o);
  }
}
function C(n) {
  n && s(n), g("Text", ({ descriptor: e }) => new d(e));
}
export {
  w as defineMSDFFonts,
  s as registerMSDFFonts,
  C as registerMSDFText
};
