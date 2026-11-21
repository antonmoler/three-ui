var ge = Object.defineProperty;
var pe = (t, r, n) => r in t ? ge(t, r, { enumerable: !0, configurable: !0, writable: !0, value: n }) : t[r] = n;
var x = (t, r, n) => pe(t, typeof r != "symbol" ? r + "" : r, n);
import { LinearFilter as T, TextureLoader as ve, FileLoader as me, Color as _, CanvasTexture as _e, Plane as k, Vector3 as U, Vector4 as be, Vector2 as Z, ShaderMaterial as Q } from "three";
const C = "row", ye = "row-reverse", W = "column", xe = "column-reverse";
function ke(t, r, n, i) {
  let e = n, o = "getWidth", a = "x", s = "y";
  r.indexOf(W) === 0 && (o = "getHeight", a = "y", s = "x");
  for (let c = 0; c < t.childrenBoxes.length; c++) {
    const l = t.childrenBoxes[c], h = l.id, p = l[o](), u = l.margin || 0;
    e += u * i, t.childrenPos[h] = {
      [a]: e + p / 2 * i,
      [s]: 0
    }, e += i * (p + u);
  }
}
const rt = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  COLUMN: W,
  COLUMN_REVERSE: xe,
  ROW: C,
  ROW_REVERSE: ye,
  contentDirection: ke
}, Symbol.toStringTag, { value: "Module" })), $ = "start", z = "center", j = "end", ae = "stretch";
function Ue(t, r) {
  const n = t.getAlignItems();
  Se.indexOf(n) === -1 && console.warn(`alignItems === '${n}' is not supported`);
  let i = "getWidth", e = "x";
  r.indexOf(C) === 0 && (i = "getHeight", e = "y");
  const o = t[i]() / 2 - (t.padding || 0);
  t.childrenBoxes.forEach((a) => {
    let s;
    switch (n) {
      case j:
      case "right":
      // @TODO : Deprecated and will be remove upon 7.x.x
      case "bottom":
        r.indexOf(C) === 0 ? s = -o + a[i]() / 2 + (a.margin || 0) : s = o - a[i]() / 2 - (a.margin || 0);
        break;
      case $:
      case "left":
      // @TODO : Deprecated and will be remove upon 7.x.x
      case "top":
        r.indexOf(C) === 0 ? s = o - a[i]() / 2 - (a.margin || 0) : s = -o + a[i]() / 2 + (a.margin || 0);
        break;
    }
    t.childrenPos[a.id][e] = s || 0;
  });
}
function oe(t) {
  Ce.indexOf(t) !== -1 && console.warn(`alignItems === '${t}' is deprecated and will be remove in 7.x.x. Fallback are 'start'|'end'`);
}
const Se = [
  $,
  z,
  j,
  ae,
  "top",
  // @TODO: Be remove upon 7.x.x
  "right",
  // @TODO: Be remove upon 7.x.x
  "bottom",
  // @TODO: Be remove upon 7.x.x
  "left"
  // @TODO: Be remove upon 7.x.x
], Ce = [
  "top",
  "right",
  "bottom",
  "left"
], it = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  CENTER: z,
  END: j,
  START: $,
  STRETCH: ae,
  alignItems: Ue,
  warnAboutDeprecatedAlignItems: oe
}, Symbol.toStringTag, { value: "Module" })), V = "start", N = "center", X = "end", q = "space-around", H = "space-between", J = "space-evenly";
function Re(t, r, n, i) {
  const e = t.getJustifyContent();
  Oe.indexOf(e) === -1 && console.warn(`justifyContent === '${e}' is not supported`);
  const o = r.indexOf("row") === 0 ? "width" : "height", a = t.getChildrenSideSum(o), c = (o === "width" ? t.getInnerWidth() : t.getInnerHeight()) - a, l = n * 2 - a * Math.sign(n), h = we(e, l), p = Te(t.childrenBoxes, c, e, i), u = r.indexOf("row") === 0 ? "x" : "y";
  t.childrenBoxes.forEach((f, v) => {
    t.childrenPos[f.id][u] -= h - p[v];
  });
}
const Oe = [
  V,
  N,
  X,
  q,
  H,
  J
];
function we(t, r) {
  switch (t) {
    case X:
      return r;
    case N:
      return r / 2;
  }
  return 0;
}
function Te(t, r, n, i) {
  const e = Array(t.length).fill(0);
  if (r > 0)
    switch (n) {
      case H:
        if (t.length > 1) {
          const o = r / (t.length - 1) * i;
          e[0] = 0;
          for (let a = 1; a < t.length; a++)
            e[a] = o * a;
        }
        break;
      case J:
        if (t.length > 1) {
          const o = r / (t.length + 1) * i;
          for (let a = 0; a < t.length; a++)
            e[a] = o * (a + 1);
        }
        break;
      case q:
        if (t.length > 1) {
          const o = r / t.length * i, a = o / 2;
          e[0] = a;
          for (let s = 1; s < t.length; s++)
            e[s] = a + o * s;
        }
        break;
    }
  return e;
}
const nt = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  CENTER: N,
  END: X,
  SPACE_AROUND: q,
  SPACE_BETWEEN: H,
  SPACE_EVENLY: J,
  START: V,
  justifyContent: Re
}, Symbol.toStringTag, { value: "Module" })), ee = "	", y = `
`, te = "\r", M = { [ee]: ee, [y]: y, [te]: te, " ": " " }, I = "normal", P = "nowrap", F = "pre", m = "pre-line", A = "pre-wrap", Be = new RegExp(y, "g"), Ie = function(t, r) {
  switch (r) {
    case P:
    case I:
      t = t.replace(Be, " "), t = t.replace(/[ ]{2,}/g, " ");
      break;
    case m:
      t = t.replace(/[ ]{2,}/g, " ");
      break;
  }
  return t;
}, Pe = function(t) {
  switch (t) {
    case F:
    case A:
    case m:
      return "mandatory";
  }
}, Fe = function(t, r, n, i) {
  const e = t[r];
  switch (i.WHITESPACE) {
    case I:
    case m:
    case A: {
      if (e.lineBreak === "mandatory") return !0;
      const o = e.kerning ? e.kerning : 0, a = e.xoffset ? e.xoffset : 0, s = e.xadvance ? e.xadvance : e.width;
      if (n + s + a + o > i.INNER_WIDTH) return !0;
      const c = se(t, r, i);
      return Ee(t[r - 1], n, c, i);
    }
    case F:
      return e.lineBreak === "mandatory";
    case P:
    default:
      return !1;
  }
}, Ae = function(t, r) {
  const n = t[0], i = t[t.length - 1];
  switch (r) {
    // trim/collapse first and last whitespace characters of a line
    case A:
      n.glyph && n.glyph === y && t.length > 1 && ie([n], t[1]), i.glyph && i.glyph === y && t.length > 1 && re([i], t[t.length - 2]);
      break;
    case m:
    case P:
    case I: {
      let e = [], o;
      for (let a = 0; a < t.length; a++) {
        const s = t[a];
        if (s.glyph && M[s.glyph] && t.length > a) {
          e.push(s), o = t[a + 1];
          continue;
        }
        break;
      }
      ie(e, o), e = [], o = void 0;
      for (let a = t.length - 1; a > 0; a--) {
        const s = t[a];
        if (s.glyph && M[s.glyph] && a > 0) {
          e.push(s), o = t[a - 1];
          continue;
        }
        break;
      }
      re(e, o);
      break;
    }
    case F:
      break;
    default:
      return console.warn(`whiteSpace: '${r}' is not valid`), 0;
  }
  return n.offsetX;
};
function re(t, r) {
  if (r)
    for (let n = 0; n < t.length; n++) {
      const i = t[n];
      i.width = 0, i.height = 0, i.offsetX = r.offsetX + r.width;
    }
}
function ie(t, r) {
  if (r)
    for (let n = 0; n < t.length; n++) {
      const i = t[n];
      i.width = 0, i.height = 0, i.offsetX = r.offsetX;
    }
}
function se(t, r, n, i) {
  if (i = i || 0, !t[r]) return i;
  const e = t[r], o = e.kerning ? e.kerning : 0, a = e.xoffset ? e.xoffset : 0, s = e.xadvance ? e.xadvance : e.width;
  return e.lineBreak ? i + s : se(
    t,
    r + 1,
    n,
    i + s + n.LETTERSPACING + a + o
  );
}
function Ee(t, r, n, i) {
  return !t || !t.glyph || r + n < i.INNER_WIDTH ? !1 : i.BREAKON.indexOf(t.glyph) > -1;
}
const at = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  NORMAL: I,
  NOWRAP: P,
  PRE: F,
  PRE_LINE: m,
  PRE_WRAP: A,
  WHITE_CHARS: M,
  collapseWhitespaceOnInlines: Ae,
  collapseWhitespaceOnString: Ie,
  newlineBreakability: Pe,
  shouldBreak: Fe
}, Symbol.toStringTag, { value: "Module" })), ue = "left", le = "right", Y = "center", G = "justify", ce = "justify-left", B = "justify-right", fe = "justify-center";
function Me(t, r, n) {
  for (let i = 0; i < t.length; i++) {
    const e = t[i], o = De(e, r, n, i === t.length - 1);
    for (let a = 0; a < e.length; a++)
      e[a].offsetX += o;
    e.x = o;
  }
  if (r.indexOf(G) === 0)
    for (let i = 0; i < t.length; i++) {
      const e = t[i];
      if (r.indexOf("-") !== -1 && i === t.length - 1) return;
      const o = n - e.width;
      if (o <= 0) return;
      let a = 0;
      for (let h = 1; h < e.length - 1; h++)
        a += e[h].glyph === " " ? 1 : 0;
      const s = o / a;
      let c = 1;
      r === B && (e.reverse(), c = -1);
      let l = 0;
      for (let h = 1; h <= e.length - 1; h++) {
        const p = e[h];
        p.offsetX += l * c, l += p.glyph === " " ? s : 0;
      }
      r === B && e.reverse();
    }
}
const De = (t, r, n, i) => {
  switch (r) {
    case ce:
    case G:
    case ue:
      return -n / 2;
    case B:
    case le:
      return -t.width + n / 2;
    case Y:
      return -t.width / 2;
    case fe:
      return i ? -t.width / 2 : -n / 2;
    default:
      return console.warn(`textAlign: '${r}' is not valid`), 0;
  }
}, ot = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  CENTER: Y,
  JUSTIFY: G,
  JUSTIFY_CENTER: fe,
  JUSTIFY_LEFT: ce,
  JUSTIFY_RIGHT: B,
  LEFT: ue,
  RIGHT: le,
  textAlign: Me
}, Symbol.toStringTag, { value: "Module" })), Le = new me(), D = [], R = {}, We = new ve(), L = [], O = {}, g = {};
function $e(t, r) {
  typeof r == "string" ? je(t, r) : (g[t.id] || (g[t.id] = { component: t }), K(r), g[t.id].json = r, t._updateFontFamily(r));
}
function ze(t, r) {
  L.indexOf(r) === -1 && (L.push(r), We.load(r, (n) => {
    n.generateMipmaps = !1, n.minFilter = T, n.magFilter = T, O[r] = n;
    for (const i of Object.keys(g)) {
      const e = g[i];
      r === e.textureURL && e.component._updateFontTexture(n);
    }
  })), g[t.id] || (g[t.id] = { component: t }), g[t.id].textureURL = r, O[r] && t._updateFontTexture(O[r]);
}
function de(t) {
  const r = g[t.id];
  return !r && t.parentUI ? de(t.parentUI) : r;
}
function je(t, r) {
  D.indexOf(r) === -1 && (D.push(r), Le.load(r, (n) => {
    const i = JSON.parse(n);
    K(i), R[r] = i;
    for (const e of Object.keys(g)) {
      const o = g[e];
      r === o.jsonURL && o.component._updateFontFamily(i);
    }
  })), g[t.id] || (g[t.id] = { component: t }), g[t.id].jsonURL = r, R[r] && t._updateFontFamily(R[r]);
}
function K(t) {
  if (t._kernings) return;
  const r = {};
  for (let n = 0; n < t.kernings.length; n++) {
    const i = t.kernings[n];
    if (i.amount === 0) continue;
    const e = String.fromCharCode(i.first, i.second);
    r[e] = i.amount;
  }
  t._kernings = r;
}
function Ve(t, r, n) {
  n && (n.generateMipmaps = !1, n.minFilter = T, n.magFilter = T), D.push(t), R[t] = r, K(r), n && (L.push(t), O[t] = n);
}
const ne = {
  setFontFamily: $e,
  setFontTexture: ze,
  getFontOf: de,
  addFont: Ve
};
class b {
  /*
   * get called by MeshUIComponent when component.set has been used.
   * It registers this component and all its descendants for the different types of updates that were required.
   */
  static requestUpdate(r, n, i, e) {
    r.traverse((o) => {
      const a = o;
      a.isUI && (this.requestedUpdates[a.id] ? (n && (this.requestedUpdates[a.id].updateParsing = !0), i && (this.requestedUpdates[a.id].updateLayout = !0), e && (this.requestedUpdates[a.id].updateInner = !0)) : this.requestedUpdates[a.id] = {
        updateParsing: n,
        updateLayout: i,
        updateInner: e,
        needCallback: !!(n || i || e)
      });
    });
  }
  /** Register a passed component for later updates */
  static register(r) {
    this.components.includes(r) || this.components.push(r);
  }
  /** Unregister a component (when it's deleted for instance) */
  static disposeOf(r) {
    const n = this.components.indexOf(r);
    n > -1 && this.components.splice(n, 1);
  }
  /** Trigger all requested updates of registered components */
  static update() {
    if (Object.keys(this.requestedUpdates).length > 0) {
      const r = this.components.filter((n) => !n.parentUI);
      r.forEach((n) => this.traverseParsing(n)), r.forEach((n) => this.traverseUpdates(n));
    }
  }
  /**
   * Calls parseParams update of all components from parent to children
   * @private
   */
  static traverseParsing(r) {
    const n = this.requestedUpdates[r.id];
    n && n.updateParsing && (r.parseParams(), n.updateParsing = !1), r.childrenUIs.forEach((i) => this.traverseParsing(i));
  }
  /**
   * Calls updateLayout and updateInner functions of components that need an update
   * @private
   */
  static traverseUpdates(r) {
    const n = this.requestedUpdates[r.id];
    delete this.requestedUpdates[r.id], n && n.updateLayout && (n.updateLayout = !1, r.updateLayout()), n && n.updateInner && (n.updateInner = !1, r.updateInner()), r.childrenUIs.forEach((i) => {
      this.traverseUpdates(i);
    }), n && n.needCallback && r.onAfterUpdate();
  }
}
x(b, "components", []), x(b, "requestedUpdates", {});
const d = {
  container: null,
  fontFamily: null,
  fontSize: 0.05,
  fontKerning: "normal",
  // FontKerning would act like css : "none"|"normal"|"auto"("auto" not yet implemented)
  bestFit: "none",
  offset: 0.01,
  interLine: 0.01,
  breakOn: `- ,.:?!
`,
  // added a friendly-break newline too, same as upstream's '- ,.:?!\n'
  whiteSpace: m,
  contentDirection: W,
  alignItems: z,
  justifyContent: V,
  textAlign: Y,
  textType: "MSDF",
  fontColor: new _(16777215),
  fontOpacity: 1,
  fontWeight: 0,
  fontOutlineWidth: 0,
  fontOutlineColor: new _(0),
  fontPXRange: 4,
  fontSupersampling: !0,
  borderRadius: 0.01,
  borderWidth: 0,
  borderColor: new _("black"),
  borderOpacity: 1,
  backgroundSize: "cover",
  backgroundColor: new _(2236962),
  backgroundWhiteColor: new _(16777215),
  backgroundOpacity: 0.8,
  backgroundOpaqueOpacity: 1,
  // this default value is a function to avoid initialization issues (see issue #126)
  getDefaultTexture: Ne,
  hiddenOverflow: !1,
  letterSpacing: 0
};
let S;
function Ne() {
  if (!S) {
    const t = document.createElement("canvas").getContext("2d");
    t.canvas.width = 1, t.canvas.height = 1, t.fillStyle = "#ffffff", t.fillRect(0, 0, 1, 1), S = new _e(t.canvas), S.isDefault = !0;
  }
  return S;
}
function st(t) {
  class r extends t {
    constructor(...e) {
      super(...e);
      /**
       * Try to retrieve parentUI after each structural change
       * @private
       */
      x(this, "_rebuildParentUI", () => {
        const e = this.parent;
        e && e.isUI ? this.parentUI = e : this.parentUI = null;
      });
      this.states = {}, this.currentState = void 0, this.isUI = !0, this.autoLayout = !0, this.childrenUIs = [], this.childrenBoxes = [], this.childrenTexts = [], this.childrenInlines = [], this.parentUI = null, this.addEventListener("added", this._rebuildParentUI), this.addEventListener("removed", this._rebuildParentUI);
    }
    /////////////
    /// GETTERS
    /////////////
    getClippingPlanes() {
      const e = [];
      if (this.parentUI) {
        if (this.isBlock && this.parentUI.getHiddenOverflow()) {
          const o = this.parentUI, a = o.getHeight() / 2 - (o.padding || 0), s = o.getWidth() / 2 - (o.padding || 0), c = [
            new k(new U(0, 1, 0), a),
            new k(new U(0, -1, 0), a),
            new k(new U(1, 0, 0), s),
            new k(new U(-1, 0, 0), s)
          ];
          c.forEach((l) => {
            l.applyMatrix4(this.parent.matrixWorld);
          }), e.push(...c);
        }
        this.parentUI.parentUI && e.push(...this.parentUI.getClippingPlanes());
      }
      return e;
    }
    /** Get the highest parent of this component (the parent that has no parent on top of it) */
    getHighestParent() {
      return this.parentUI ? this.parent.getHighestParent() : this;
    }
    /**
     * look for a property in this object, and if does not find it, find in parents or return default value
     * @private
     */
    _getProperty(e) {
      const o = this;
      return o[e] === void 0 && this.parentUI ? this.parent._getProperty(e) : o[e] !== void 0 ? o[e] : d[e];
    }
    //
    getFontSize() {
      return this._getProperty("fontSize");
    }
    getFontKerning() {
      return this._getProperty("fontKerning");
    }
    getLetterSpacing() {
      return this._getProperty("letterSpacing");
    }
    getFontTexture() {
      const e = this;
      return e.fontTexture === void 0 && this.parentUI ? this.parent._getProperty("fontTexture") : e.fontTexture !== void 0 ? e.fontTexture : d.getDefaultTexture();
    }
    getFontFamily() {
      return this._getProperty("fontFamily");
    }
    getBreakOn() {
      return this._getProperty("breakOn");
    }
    getWhiteSpace() {
      return this._getProperty("whiteSpace");
    }
    getTextAlign() {
      return this._getProperty("textAlign");
    }
    getTextType() {
      return this._getProperty("textType");
    }
    getFontColor() {
      return this._getProperty("fontColor");
    }
    getFontSupersampling() {
      return this._getProperty("fontSupersampling");
    }
    getFontOpacity() {
      return this._getProperty("fontOpacity");
    }
    getFontWeight() {
      return this._getProperty("fontWeight");
    }
    getFontOutlineWidth() {
      return this._getProperty("fontOutlineWidth");
    }
    getFontOutlineColor() {
      return this._getProperty("fontOutlineColor");
    }
    getFontPXRange() {
      return this._getProperty("fontPXRange");
    }
    getBorderRadius() {
      return this._getProperty("borderRadius");
    }
    getBorderWidth() {
      return this._getProperty("borderWidth");
    }
    getBorderColor() {
      return this._getProperty("borderColor");
    }
    getBorderOpacity() {
      return this._getProperty("borderOpacity");
    }
    /// SPECIALS
    /** return the first parent with a 'threeOBJ' property */
    getContainer() {
      const e = this;
      return !e.threeOBJ && this.parent ? this.parent.getContainer() : e.threeOBJ ? this : d.container;
    }
    /** Get the number of UI parents above this elements (0 if no parent) */
    getParentsNumber(e) {
      return e = e || 0, this.parentUI ? this.parentUI.getParentsNumber(e + 1) : e;
    }
    ////////////////////////////////////
    /// GETTERS WITH NO PARENTS LOOKUP
    ////////////////////////////////////
    getBackgroundOpacity() {
      const e = this;
      return !e.backgroundOpacity && e.backgroundOpacity !== 0 ? d.backgroundOpacity : e.backgroundOpacity;
    }
    getBackgroundColor() {
      return this.backgroundColor || d.backgroundColor;
    }
    getBackgroundTexture() {
      return this.backgroundTexture || d.getDefaultTexture();
    }
    getBackgroundUV() {
      return this.backgroundUV ?? [0, 0, 1, 1];
    }
    getBackgroundShader() {
      return this.backgroundShader;
    }
    /**
     * @deprecated
     */
    getAlignContent() {
      return this.alignContent || d.alignContent || "";
    }
    getAlignItems() {
      return this.alignItems || d.alignItems;
    }
    getContentDirection() {
      return this.contentDirection || d.contentDirection;
    }
    getJustifyContent() {
      return this.justifyContent || d.justifyContent;
    }
    getInterLine() {
      const e = this;
      return e.interLine === void 0 ? d.interLine : e.interLine;
    }
    getOffset() {
      const e = this;
      return e.offset === void 0 ? d.offset : e.offset;
    }
    getBackgroundSize() {
      const e = this;
      return e.backgroundSize === void 0 ? d.backgroundSize : e.backgroundSize;
    }
    getHiddenOverflow() {
      const e = this;
      return e.hiddenOverflow === void 0 ? d.hiddenOverflow : e.hiddenOverflow;
    }
    getBestFit() {
      const e = this;
      return e.bestFit === void 0 ? d.bestFit : e.bestFit;
    }
    ///////////////
    ///  UPDATE
    ///////////////
    /**
     * Filters children in order to compute only one times children lists
     * @private
     */
    _rebuildChildrenLists() {
      this.childrenUIs = this.children.filter((e) => e.isUI), this.childrenBoxes = this.children.filter((e) => e.isBoxComponent), this.childrenInlines = this.children.filter((e) => e.isInline), this.childrenTexts = this.children.filter((e) => e.isText);
    }
    /**
     * When the user calls component.add, it registers for updates,
     * then call THREE.Object3D.add.
     */
    add(...e) {
      for (const a of e)
        a.isInline && this.update(void 0, !0);
      const o = super.add(...e);
      return this._rebuildChildrenLists(), o;
    }
    /**
     * When the user calls component.remove, it registers for updates,
     * then call THREE.Object3D.remove.
     */
    remove(...e) {
      for (const a of e)
        a.isInline && this.update(void 0, !0);
      const o = super.remove(...e);
      return this._rebuildChildrenLists(), o;
    }
    //
    update(e, o, a) {
      b.requestUpdate(this, e, o, a);
    }
    onAfterUpdate() {
    }
    /**
     * Called by FontLibrary when the font requested for the current component is ready.
     * Trigger an update for the component whose font is now available.
     * @private - "package protected"
     */
    _updateFontFamily(e) {
      this.fontFamily = e, this.traverse((o) => {
        o.isUI && o.update(!0, !0, !1);
      }), this.getHighestParent().update(!1, !0, !1);
    }
    /** @private - "package protected" */
    _updateFontTexture(e) {
      this.fontTexture = e, this.getHighestParent().update(!1, !0, !1);
    }
    /**
     * Set this component's passed parameters.
     * If necessary, take special actions.
     * Update this component unless otherwise specified.
     */
    set(e) {
      let o, a, s;
      if (b.register(this), !e || Object.keys(e).length === 0) return;
      e.alignContent && (e.alignItems = e.alignContent, e.textAlign || (e.textAlign = e.alignContent), console.warn("`alignContent` property has been deprecated, please rely on `alignItems` and `textAlign` instead."), delete e.alignContent), e.alignItems && oe(e.alignItems);
      const c = this;
      for (const l of Object.keys(e))
        if (c[l] != e[l])
          switch (l) {
            case "content":
            case "fontSize":
            case "fontKerning":
            case "breakOn":
            case "whiteSpace":
              this.isText && (o = !0), a = !0, c[l] = e[l];
              break;
            case "bestFit":
              this.isBlock && (o = !0, a = !0), c[l] = e[l];
              break;
            case "width":
            case "height":
            case "padding":
              (this.isInlineBlock || this.isBlock && this.getBestFit() != "none") && (o = !0), a = !0, c[l] = e[l];
              break;
            case "letterSpacing":
            case "interLine":
              this.isBlock && this.getBestFit() != "none" && (o = !0), a = !0, c[l] = e[l];
              break;
            case "margin":
            case "contentDirection":
            case "justifyContent":
            case "alignContent":
            case "alignItems":
            case "textAlign":
            case "textType":
              a = !0, c[l] = e[l];
              break;
            case "fontColor":
            case "fontOpacity":
            case "fontWeight":
            case "fontOutlineWidth":
            case "fontOutlineColor":
            case "fontSupersampling":
            case "offset":
            case "backgroundColor":
            case "backgroundOpacity":
            case "backgroundTexture":
            case "backgroundUV":
              s = !0, c[l] = e[l];
              break;
            case "backgroundShader":
              s = !0, c[l] = e[l], this.rebuildBackgroundMaterial?.();
              break;
            case "backgroundSize":
            case "borderRadius":
            case "borderWidth":
            case "borderColor":
            case "borderOpacity":
              s = !0, c[l] = e[l];
              break;
            case "hiddenOverflow":
              c[l] = e[l];
              break;
          }
      e.fontFamily && ne.setFontFamily(this, e.fontFamily), e.fontTexture && ne.setFontTexture(this, e.fontTexture), this.parentUI && this.parentUI.getBestFit() != "none" && this.parentUI.update(!0, !0, !1), this.update(o, a, s), a && this.getHighestParent().update(!1, !0, !1);
    }
    /////////////////////
    // STATES MANAGEMENT
    /////////////////////
    /** Store a new state in this component, with linked attributes */
    setupState(e) {
      this.states[e.state] = {
        attributes: e.attributes,
        onSet: e.onSet
      };
    }
    /** Set the attributes of a stored state of this component */
    setState(e) {
      const o = this.states[e];
      if (!o) {
        console.warn(`state "${e}" does not exist within this component:`, this.name);
        return;
      }
      e !== this.currentState && (this.currentState = e, o.onSet && o.onSet(), o.attributes && this.set(o.attributes));
    }
    /** Get completely rid of this component and its children, also unregister it for updates.
     *  `Object3D.clear()` returns `this`; the original untyped version returned nothing —
     *  returning `this` here is behavior-compatible (nothing here read the old return value)
     *  and satisfies the override contract. */
    clear() {
      return this.traverse((e) => {
        b.disposeOf(e);
        const o = e;
        o.material && o.material.dispose(), o.geometry && o.geometry.dispose();
      }), this;
    }
  }
  return r;
}
const Xe = `uniform vec3 u_shineColor;
uniform float u_shineOpacity;
uniform float u_shineWidth;
uniform float u_shineAngle;
uniform float u_shineSpeed;

vec4 applyShineShader(vec4 color, vec2 uv, float localTime) {
	float stripeWidth = max( u_shineWidth, 0.001 );
	float travel = mod( localTime * max( u_shineSpeed, 0.001 ), 1.0 + stripeWidth * 4.0 );
	float centerX = 1.0 + stripeWidth * 2.0 - travel;
	float tilt = ( uv.y - 0.5 ) * tan( radians( u_shineAngle ) );
	float stripeDistance = abs( uv.x - centerX - tilt );
	float shine = 1.0 - smoothstep( stripeWidth * 0.18, stripeWidth * 0.5, stripeDistance );
	float amount = shine * clamp( u_shineOpacity, 0.0, 1.0 ) * color.a;
	return vec4( mix( color.rgb, u_shineColor, amount ), color.a );
}
`, qe = `uniform vec3 u_blinkColor;
uniform float u_blinkOpacity;
uniform float u_blinkSpeed;

vec4 applyBlinkShader(vec4 color, vec2 uv, float localTime) {
	float pulse = sin( localTime * u_blinkSpeed * 6.28318530718 ) * 0.5 + 0.5;
	float amount = pulse * clamp( u_blinkOpacity, 0.0, 1.0 ) * color.a;
	return vec4( mix( color.rgb, u_blinkColor, amount ), color.a );
}
`, He = `vec4 applyProgressShader(
	vec4 color,
	vec2 uv,
	float value,
	float direction,
	vec3 fillColor,
	float fillOpacity
) {
	float axis = direction < 0.5 ? uv.x : uv.y;
	float edge = max( fwidth( axis ), 0.001 );
	float fill = 1.0 - smoothstep( value - edge, value + edge, axis );
	float amount = fill * clamp( fillOpacity, 0.0, 1.0 );
	return vec4( mix( color.rgb, fillColor, amount ), color.a );
}
`;
function E(t) {
  return t ? Array.isArray(t) ? t : [t] : [];
}
function Je(t) {
  if (typeof t == "number") return "float";
  if (typeof t == "boolean") return "bool";
  const r = t;
  if (r?.isColor) return "vec3";
  if (r?.isVector2) return "vec2";
  if (r?.isVector3) return "vec3";
  if (r?.isVector4) return "vec4";
  if (r?.isMatrix3) return "mat3";
  if (r?.isMatrix4) return "mat4";
  if (r?.isTexture) return "sampler2D";
  throw new TypeError("Unsupported custom UI shader uniform value. Use a number, boolean, THREE.Color, vector, matrix, or texture.");
}
function ut(t) {
  class r extends t {
    constructor(...i) {
      super(...i), this.textUniforms = {
        u_texture: { value: this.getFontTexture() },
        u_color: { value: this.getFontColor() },
        u_opacity: { value: this.getFontOpacity() },
        u_weight: { value: this.getFontWeight() },
        u_outlineWidth: { value: this.getFontOutlineWidth() },
        u_outlineColor: { value: this.getFontOutlineColor() },
        u_pxRange: { value: this.getFontPXRange() },
        u_useRGSS: { value: this.getFontSupersampling() }
      }, this.backgroundUniforms = {
        u_texture: { value: this.getBackgroundTexture() },
        u_color: { value: this.getBackgroundColor() },
        u_opacity: { value: this.getBackgroundOpacity() },
        u_backgroundMapping: { value: void 0 },
        u_borderWidth: { value: this.getBorderWidth() },
        u_borderColor: { value: this.getBorderColor() },
        u_borderRadiusTopLeft: { value: this.getBorderRadius() },
        u_borderRadiusTopRight: { value: this.getBorderRadius() },
        u_borderRadiusBottomRight: { value: this.getBorderRadius() },
        u_borderRadiusBottomLeft: { value: this.getBorderRadius() },
        u_borderOpacity: { value: this.getBorderOpacity() },
        u_size: { value: new Z(1, 1) },
        u_tSize: { value: new Z(1, 1) },
        u_uvRect: { value: new be(0, 0, 1, 1) },
        u_shaderType: { value: 0 },
        u_shaderTime: { value: 0 },
        u_shineColor: { value: d.backgroundWhiteColor.clone() },
        u_shineOpacity: { value: 0.65 },
        u_shineWidth: { value: 0.16 },
        u_shineAngle: { value: 20 },
        u_shineSpeed: { value: 0.7 },
        u_blinkColor: { value: d.backgroundWhiteColor.clone() },
        u_blinkOpacity: { value: 0.25 },
        u_blinkSpeed: { value: 1 }
      }, this.backgroundEffectUniforms = [];
    }
    /**
     * Update backgroundMaterial uniforms.
     * Used within MaterialManager and in Block and InlineBlock innerUpdates.
     */
    updateBackgroundMaterial() {
      const i = this.getBackgroundTexture();
      this.backgroundUniforms.u_texture.value = i;
      const e = this.getBackgroundUV();
      if (this.backgroundUniforms.u_uvRect.value.set(e[0], e[1], e[2], e[3]), this.backgroundUniforms.u_tSize.value.set(i.image.width * e[2], i.image.height * e[3]), this.size && this.backgroundUniforms.u_size.value.copy(this.size), i.isDefault)
        this.backgroundUniforms.u_color.value = this.getBackgroundColor(), this.backgroundUniforms.u_opacity.value = this.getBackgroundOpacity();
      else {
        this.backgroundUniforms.u_color.value = this.backgroundColor || d.backgroundWhiteColor;
        const l = this.backgroundOpacity;
        this.backgroundUniforms.u_opacity.value = !l && l !== 0 ? d.backgroundOpaqueOpacity : l;
      }
      this.backgroundUniforms.u_backgroundMapping.value = (() => {
        switch (this.getBackgroundSize()) {
          case "stretch":
            return 0;
          case "contain":
            return 1;
          case "cover":
            return 2;
        }
      })();
      const o = E(this.getBackgroundShader()), a = o.find((l) => l.type === "shine"), s = o.find((l) => l.type === "blink");
      this.backgroundUniforms.u_shaderType.value = a ? 1 : 0, a?.type === "shine" && (this.backgroundUniforms.u_shineColor.value.copy(a.color), this.backgroundUniforms.u_shineOpacity.value = a.opacity, this.backgroundUniforms.u_shineWidth.value = a.width, this.backgroundUniforms.u_shineAngle.value = a.angle, this.backgroundUniforms.u_shineSpeed.value = a.speed), s?.type === "blink" && (this.backgroundUniforms.u_blinkColor.value.copy(s.color), this.backgroundUniforms.u_blinkOpacity.value = s.opacity, this.backgroundUniforms.u_blinkSpeed.value = s.speed);
      const c = this.getBorderRadius();
      this.backgroundUniforms.u_borderWidth.value = this.getBorderWidth(), this.backgroundUniforms.u_borderColor.value = this.getBorderColor(), this.backgroundUniforms.u_borderOpacity.value = this.getBorderOpacity(), Array.isArray(c) ? (this.backgroundUniforms.u_borderRadiusTopLeft.value = c[0], this.backgroundUniforms.u_borderRadiusTopRight.value = c[1], this.backgroundUniforms.u_borderRadiusBottomRight.value = c[2], this.backgroundUniforms.u_borderRadiusBottomLeft.value = c[3]) : (this.backgroundUniforms.u_borderRadiusTopLeft.value = c, this.backgroundUniforms.u_borderRadiusTopRight.value = c, this.backgroundUniforms.u_borderRadiusBottomRight.value = c, this.backgroundUniforms.u_borderRadiusBottomLeft.value = c);
    }
    updateBackgroundShaderTime(i) {
      this.backgroundUniforms.u_shaderTime.value = i;
      const e = E(this.getBackgroundShader());
      for (let o = 0; o < e.length; o++) {
        const a = e[o], s = a.playback, c = this.backgroundEffectUniforms[o];
        s.active && !s.paused && (s.startedAt === void 0 && (s.startedAt = i - s.elapsed), s.elapsed = Math.max(0, i - s.startedAt), s.duration !== void 0 && s.elapsed >= s.duration && (s.loop ? (s.elapsed %= s.duration, s.startedAt = i - s.elapsed) : (s.elapsed = s.duration, s.active = !1))), c && (c.active.value = s.active ? 1 : 0, c.time.value = s.elapsed, c.progress.value = s.duration ? Math.min(1, s.elapsed / s.duration) : 0), a.type === "custom" && a.update?.(i, a.uniforms);
      }
    }
    /**
     * Update backgroundMaterial uniforms.
     * Used within MaterialManager and in Text innerUpdates.
     */
    updateTextMaterial() {
      this.textUniforms.u_texture.value = this.getFontTexture(), this.textUniforms.u_color.value = this.getFontColor(), this.textUniforms.u_opacity.value = this.getFontOpacity(), this.textUniforms.u_weight.value = this.getFontWeight(), this.textUniforms.u_outlineWidth.value = this.getFontOutlineWidth(), this.textUniforms.u_outlineColor.value = this.getFontOutlineColor(), this.textUniforms.u_pxRange.value = this.getFontPXRange(), this.textUniforms.u_useRGSS.value = this.getFontSupersampling();
    }
    /** Called by Block, which needs the background material to create a mesh */
    getBackgroundMaterial() {
      return (!this.backgroundMaterial || !this.backgroundUniforms) && (this.backgroundMaterial = this._makeBackgroundMaterial()), this.backgroundMaterial;
    }
    /** Called by Text to get the font material */
    getFontMaterial() {
      return (!this.fontMaterial || !this.textUniforms) && (this.fontMaterial = this._makeTextMaterial()), this.fontMaterial;
    }
    /** @private */
    _makeTextMaterial() {
      return new Q({
        uniforms: this.textUniforms,
        transparent: !0,
        clipping: !0,
        vertexShader: Ye,
        fragmentShader: Ge
        // `extensions.derivatives` (OES_standard_derivatives) dropped: this
        // three.js version is WebGL2-only, where dFdx/dFdy/fwidth (used by
        // this shader) are core GLSL ES 3.0 builtins — confirmed nothing in
        // three.js's own Material/WebGLProgram source reads that flag anymore.
      });
    }
    /** @private */
    _makeBackgroundMaterial() {
      const i = E(this.getBackgroundShader());
      this.backgroundEffectUniforms = i.map((u) => ({
        active: { value: u.playback.active ? 1 : 0 },
        time: { value: u.playback.elapsed },
        progress: { value: 0 },
        value: { value: u.type === "progress" ? u.value : 0 },
        direction: { value: u.type === "progress" && u.direction === "vertical" ? 1 : 0 },
        color: { value: u.type === "progress" ? u.color : d.backgroundWhiteColor.clone() },
        opacity: { value: u.type === "progress" ? u.opacity : 1 }
      }));
      const e = {}, o = [];
      for (let u = 0; u < this.backgroundEffectUniforms.length; u++) {
        const f = this.backgroundEffectUniforms[u];
        e[`u_effectActive${u}`] = f.active, e[`u_effectTime${u}`] = f.time, e[`u_effectProgress${u}`] = f.progress, e[`u_effectValue${u}`] = f.value, e[`u_effectDirection${u}`] = f.direction, e[`u_effectColor${u}`] = f.color, e[`u_effectOpacity${u}`] = f.opacity, o.push(`uniform float u_effectActive${u};
uniform float u_effectTime${u};
uniform float u_effectProgress${u};
uniform float u_effectValue${u};
uniform float u_effectDirection${u};
uniform vec3 u_effectColor${u};
uniform float u_effectOpacity${u};`);
      }
      const a = i.filter((u) => u.type === "custom"), s = {};
      for (const u of a)
        for (const [f, v] of Object.entries(u.uniforms)) {
          if (f in s) throw new Error(`Duplicate custom UI shader uniform "${f}"`);
          s[f] = v;
        }
      for (const u of Object.keys(s)) {
        if (u in this.backgroundUniforms || u === "u_time") throw new Error(`Custom UI shader uniform "${u}" is reserved`);
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(u)) throw new Error(`Invalid custom UI shader uniform name: "${u}"`);
      }
      const c = Object.entries(s).map(([u, f]) => `uniform ${Je(f.value)} ${u};`).join(`
`);
      let l = 0;
      const h = [], p = i.map((u, f) => {
        if (u.type === "shine") return `if ( u_effectActive${f} > 0.5 ) shadedColor = applyShineShader( shadedColor, vUv, u_effectTime${f} );`;
        if (u.type === "blink") return `if ( u_effectActive${f} > 0.5 ) shadedColor = applyBlinkShader( shadedColor, vUv, u_effectTime${f} );`;
        if (u.type === "progress") return `if ( u_effectActive${f} > 0.5 ) shadedColor = applyProgressShader( shadedColor, vUv, u_effectValue${f}, u_effectDirection${f}, u_effectColor${f}, u_effectOpacity${f} );`;
        const v = `applyCustomShader${l++}`;
        return h.push(u.fragment.replace(/\bapplyCustomShader\b/g, v).replace(/\bu_localTime\b/g, `u_effectTime${f}`).replace(/\bu_progress\b/g, `u_effectProgress${f}`)), `if ( u_effectActive${f} > 0.5 ) shadedColor = ${v}( shadedColor, vUv );`;
      }).join(`
	`);
      return new Q({
        uniforms: { ...this.backgroundUniforms, ...s, ...e, u_time: this.backgroundUniforms.u_shaderTime },
        transparent: !0,
        clipping: !0,
        vertexShader: Ke,
        fragmentShader: Ze(h, `${c}
${o.join(`
`)}`, p)
        // see the same note in _makeTextMaterial() above
      });
    }
    rebuildBackgroundMaterial() {
      const i = this.backgroundMaterial, e = this._makeBackgroundMaterial();
      e.clippingPlanes = this.clippingPlanes ?? null, this.backgroundMaterial = e;
      const o = this.frame;
      o && (o.material = e), i?.dispose();
    }
    /**
     * Update a component's materials clipping planes.
     * Called every frame.
     */
    updateClippingPlanes(i) {
      const e = i !== void 0 ? i : this.getClippingPlanes();
      JSON.stringify(e) !== JSON.stringify(this.clippingPlanes) && (this.clippingPlanes = e, this.fontMaterial && (this.fontMaterial.clippingPlanes = this.clippingPlanes), this.backgroundMaterial && (this.backgroundMaterial.clippingPlanes = this.clippingPlanes));
    }
  }
  return r;
}
const Ye = `
varying vec2 vUv;

#include <clipping_planes_pars_vertex>

void main() {

	vUv = uv;
	vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
	gl_Position = projectionMatrix * mvPosition;
	gl_Position.z -= 0.00001;

	#include <clipping_planes_vertex>

}
`, Ge = `

uniform sampler2D u_texture;
uniform vec3 u_color;
uniform float u_opacity;
uniform float u_weight;
uniform float u_outlineWidth;
uniform vec3 u_outlineColor;
uniform float u_pxRange;
uniform bool u_useRGSS;

varying vec2 vUv;

#include <clipping_planes_pars_fragment>

// functions from the original msdf repo:
// https://github.com/Chlumsky/msdfgen#using-a-multi-channel-distance-field

float median(float r, float g, float b) {
	return max(min(r, g), min(max(r, g), b));
}

float screenPxRange() {
	vec2 unitRange = vec2(u_pxRange)/vec2(textureSize(u_texture, 0));
	vec2 screenTexSize = vec2(1.0)/fwidth(vUv);
	return max(0.5*dot(unitRange, screenTexSize), 1.0);
}

float tap(vec2 offsetUV, float threshold) {
	vec3 msd = texture( u_texture, offsetUV ).rgb;
	float sd = median(msd.r, msd.g, msd.b);
	float screenPxDistance = screenPxRange() * (sd - threshold);
	float alpha = clamp(screenPxDistance + 0.5, 0.0, 1.0);
	return alpha;
}

float sampleAlpha(float threshold) {

	if ( u_useRGSS ) {

		// shader-based supersampling based on https://bgolus.medium.com/sharper-mipmapping-using-shader-based-supersampling-ed7aadb47bec
		// per pixel partial derivatives
		vec2 dx = dFdx(vUv);
		vec2 dy = dFdy(vUv);

		// rotated grid uv offsets
		vec2 uvOffsets = vec2(0.125, 0.375);
		vec2 offsetUV = vec2(0.0, 0.0);

		// supersampled using 2x2 rotated grid
		float alpha = 0.0;
		offsetUV.xy = vUv + uvOffsets.x * dx + uvOffsets.y * dy;
		alpha += tap(offsetUV, threshold);
		offsetUV.xy = vUv - uvOffsets.x * dx - uvOffsets.y * dy;
		alpha += tap(offsetUV, threshold);
		offsetUV.xy = vUv + uvOffsets.y * dx - uvOffsets.x * dy;
		alpha += tap(offsetUV, threshold);
		offsetUV.xy = vUv - uvOffsets.y * dx + uvOffsets.x * dy;
		alpha += tap(offsetUV, threshold);
		return alpha * 0.25;

	}

	return tap( vUv, threshold );

}

void main() {

	// MSDF glyphs are rendered on rectangular quads. At very small screen sizes,
	// antialiasing can otherwise turn the atlas' far outside field into a faint panel.
	vec3 rawMSD = texture( u_texture, vUv ).rgb;
	float rawDistance = median( rawMSD.r, rawMSD.g, rawMSD.b );
	if ( rawDistance < 0.08 ) discard;

	float fillAlpha = sampleAlpha( 0.5 - u_weight );
	float outlineAlpha = sampleAlpha( 0.5 - u_weight - u_outlineWidth );

	fillAlpha *= u_opacity;
	outlineAlpha *= u_opacity;

	// this is useful to avoid z-fighting when quads overlap because of kerning
	if ( outlineAlpha < 0.02) discard;

	float fillMix = clamp( fillAlpha / max( outlineAlpha, 0.0001 ), 0.0, 1.0 );
	gl_FragColor = vec4( mix( u_outlineColor, u_color, fillMix ), outlineAlpha );

	#include <clipping_planes_fragment>

}
`, Ke = `
varying vec2 vUv;

#include <clipping_planes_pars_vertex>

void main() {

	vUv = uv;
	vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
	gl_Position = projectionMatrix * mvPosition;

	#include <clipping_planes_vertex>

}
`;
function Ze(t = [], r = "", n = "") {
  return `

uniform sampler2D u_texture;
uniform vec3 u_color;
uniform float u_opacity;

uniform float u_borderRadiusTopLeft;
uniform float u_borderRadiusTopRight;
uniform float u_borderRadiusBottomLeft;
uniform float u_borderRadiusBottomRight;
uniform float u_borderWidth;
uniform vec3 u_borderColor;
uniform float u_borderOpacity;
uniform vec2 u_size;
uniform vec2 u_tSize;
uniform vec4 u_uvRect;
uniform int u_shaderType;
uniform float u_time;
${r}
uniform int u_backgroundMapping;

varying vec2 vUv;

#include <clipping_planes_pars_fragment>

${Xe}
${qe}
${He}
${t.join(`
`)}

float getEdgeDist() {
	vec2 ndc = vec2( vUv.x * 2.0 - 1.0, vUv.y * 2.0 - 1.0 );
	vec2 planeSpaceCoord = vec2( u_size.x * 0.5 * ndc.x, u_size.y * 0.5 * ndc.y );
	vec2 corner = u_size * 0.5;
	vec2 offsetCorner = corner - abs( planeSpaceCoord );
	float innerRadDist = min( offsetCorner.x, offsetCorner.y ) * -1.0;
	if (vUv.x < 0.5 && vUv.y >= 0.5) {
		float roundedDist = length( max( abs( planeSpaceCoord ) - u_size * 0.5 + u_borderRadiusTopLeft, 0.0 ) ) - u_borderRadiusTopLeft;
		float s = step( innerRadDist * -1.0, u_borderRadiusTopLeft );
		return mix( innerRadDist, roundedDist, s );
	}
	if (vUv.x >= 0.5 && vUv.y >= 0.5) {
		float roundedDist = length( max( abs( planeSpaceCoord ) - u_size * 0.5 + u_borderRadiusTopRight, 0.0 ) ) - u_borderRadiusTopRight;
		float s = step( innerRadDist * -1.0, u_borderRadiusTopRight );
		return mix( innerRadDist, roundedDist, s );
	}
	if (vUv.x >= 0.5 && vUv.y < 0.5) {
		float roundedDist = length( max( abs( planeSpaceCoord ) - u_size * 0.5 + u_borderRadiusBottomRight, 0.0 ) ) - u_borderRadiusBottomRight;
		float s = step( innerRadDist * -1.0, u_borderRadiusBottomRight );
		return mix( innerRadDist, roundedDist, s );
	}
	if (vUv.x < 0.5 && vUv.y < 0.5) {
		float roundedDist = length( max( abs( planeSpaceCoord ) - u_size * 0.5 + u_borderRadiusBottomLeft, 0.0 ) ) - u_borderRadiusBottomLeft;
		float s = step( innerRadDist * -1.0, u_borderRadiusBottomLeft );
		return mix( innerRadDist, roundedDist, s );
	}
}

vec4 sampleTexture() {
	float textureRatio = u_tSize.x / u_tSize.y;
	float panelRatio = u_size.x / u_size.y;
	vec2 uv = vUv;
	if ( u_backgroundMapping == 1 ) { // contain
		if ( textureRatio < panelRatio ) { // repeat on X
			float newX = uv.x * ( panelRatio / textureRatio );
			newX += 0.5 - 0.5 * ( panelRatio / textureRatio );
			uv.x = newX;
		} else { // repeat on Y
			float newY = uv.y * ( textureRatio / panelRatio );
			newY += 0.5 - 0.5 * ( textureRatio / panelRatio );
			uv.y = newY;
		}
	} else if ( u_backgroundMapping == 2 ) { // cover
		if ( textureRatio < panelRatio ) { // stretch on Y
			float newY = uv.y * ( textureRatio / panelRatio );
			newY += 0.5 - 0.5 * ( textureRatio / panelRatio );
			uv.y = newY;
		} else { // stretch on X
			float newX = uv.x * ( panelRatio / textureRatio );
			newX += 0.5 - 0.5 * ( panelRatio / textureRatio );
			uv.x = newX;
		}
	}
	uv = u_uvRect.xy + uv * u_uvRect.zw;
	return texture2D( u_texture, uv ).rgba;
}

void main() {

	float edgeDist = getEdgeDist();
	float change = fwidth( edgeDist );

	vec4 textureSample = sampleTexture();
	vec4 shadedColor = vec4( textureSample.rgb * u_color, textureSample.a );
	${n}

	float alpha = smoothstep( change, 0.0, edgeDist );
	float blendedOpacity = u_opacity * shadedColor.a * alpha;

	vec4 frameColor = vec4( shadedColor.rgb, blendedOpacity );

	if ( u_borderWidth <= 0.0 ) {
		gl_FragColor = frameColor;
	} else {
		vec4 borderColor = vec4( u_borderColor, u_borderOpacity * alpha );
		float stp = smoothstep( edgeDist + change, edgeDist, u_borderWidth * -1.0 );
		gl_FragColor = mix( frameColor, borderColor, stp );
	}

	#include <clipping_planes_fragment>
}
`;
}
let w = null;
function he(...t) {
  if (!w)
    throw new Error("Cannot use mixins with Base null");
  let r = w;
  w = null;
  let n = t.length;
  for (; --n >= 0; )
    r = t[n](r);
  return r;
}
const Qe = (t) => (w = t, he), lt = Object.assign(he, { withBase: Qe });
export {
  it as A,
  xe as C,
  ne as F,
  nt as J,
  ut as M,
  P as N,
  ye as R,
  ot as T,
  b as U,
  at as W,
  W as a,
  C as b,
  ke as c,
  Ue as d,
  Ae as e,
  st as f,
  rt as g,
  Ie as h,
  Re as j,
  lt as m,
  Pe as n,
  Fe as s,
  Me as t
};
