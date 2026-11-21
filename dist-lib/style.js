import { r as d } from "./chunks/dimension-BcJjNlpd.js";
import { Color as u } from "three";
function C(n, o, r) {
  return -r.h / 2 + n * r.s / 2 + o * r.s;
}
function T(n, o, r) {
  return r.h / 2 - n * r.s / 2 - o * r.s;
}
function B(n, o, r = 40) {
  return -o.h / 2 - n * o.s / 2 - r * o.s;
}
function a(n, o, r) {
  return -r.h / 2 + n / 2 + o * r.s;
}
function p(n, o, r) {
  return r.h / 2 - n / 2 - o * r.s;
}
function h(n, o, r = 40) {
  return -o.h / 2 - n / 2 - r * o.s;
}
const v = 700;
function I(n, o = v) {
  return n.w > n.h ? "landscape" : Math.min(n.w, n.h) >= o ? "tablet" : "portrait";
}
function O(n) {
  return n;
}
const m = {
  "flex-start": "start",
  "flex-end": "end",
  center: "center",
  "space-between": "space-between",
  "space-around": "space-around",
  "space-evenly": "space-evenly"
}, g = {
  "flex-start": "start",
  "flex-end": "end",
  center: "center",
  stretch: "stretch"
};
function f(n) {
  return typeof n == "number" ? { w: n, h: n, s: 1 } : n;
}
function k(n, o, r) {
  const t = f(r), i = {}, c = d(o.width, t.w, t.s), e = d(o.height, t.h, t.s);
  return c !== void 0 && (i.width = c), e !== void 0 && (i.height = e), o.margin !== void 0 && (i.margin = d(o.margin, t.h, t.s)), o.padding !== void 0 && (i.padding = d(o.padding, t.h, t.s)), o.flexDirection !== void 0 && (i.contentDirection = o.flexDirection), o.justifyContent !== void 0 && (i.justifyContent = m[o.justifyContent]), o.alignItems !== void 0 && (i.alignItems = g[o.alignItems]), o.backgroundColor !== void 0 && (i.backgroundColor = new u(o.backgroundColor)), o.backgroundOpacity !== void 0 && (i.backgroundOpacity = o.backgroundOpacity), o.borderColor !== void 0 && (i.borderColor = new u(o.borderColor)), o.borderOpacity !== void 0 && (i.borderOpacity = o.borderOpacity), o.borderRadius !== void 0 && (i.borderRadius = o.borderRadius * t.s), o.borderWidth !== void 0 && (i.borderWidth = o.borderWidth * t.s), n.set(i), e !== void 0 && (o.bottom !== void 0 ? n.position.y = a(e, o.bottom, t) : o.top !== void 0 && (n.position.y = p(e, o.top, t))), { width: c, height: e };
}
function x(n, o, r) {
  const t = f(r);
  return n.bottom !== void 0 ? a(o, n.bottom, t) : n.top !== void 0 ? p(o, n.top, t) : 0;
}
function E(n, o, r = 40) {
  const t = f(o);
  return h(n, t, r);
}
export {
  v as DEFAULT_TABLET_MIN_PX,
  B as anchorBelowScreen,
  h as anchorBelowScreenReal,
  C as anchorBottom,
  a as anchorBottomReal,
  T as anchorTop,
  p as anchorTopReal,
  k as applyStyle,
  O as createStyles,
  E as hiddenEdgeY,
  I as pickBreakpoint,
  d as resolveDimension,
  x as resolveEdgeY
};
