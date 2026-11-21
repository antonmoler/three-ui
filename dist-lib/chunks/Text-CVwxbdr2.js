var T = Object.defineProperty;
var M = (i, t, e) => t in i ? T(i, t, { enumerable: !0, configurable: !0, writable: !0, value: e }) : i[t] = e;
var x = (i, t, e) => M(i, typeof t != "symbol" ? t + "" : t, e);
import { PlaneGeometry as F, Mesh as S, Object3D as b } from "three";
import { U as G, F as C, h as v, N as I, n as O, m as k, M as U, f as P } from "./mix-B6d9xkEA.js";
import { mergeGeometries as B } from "three/examples/jsm/utils/BufferGeometryUtils.js";
function D(i) {
  class t extends i {
    constructor(...n) {
      super(...n), this.isInline = !0;
    }
  }
  return t;
}
class z extends F {
  constructor(t, e) {
    const n = t.glyph, s = t.fontSize;
    super(t.width, t.height), n.match(/\s/g) === null ? (e.info.charset.indexOf(n) === -1 && console.error(`The character '${n}' is not included in the font characters set.`), this.mapUVs(e, n), this.transformGeometry(t)) : (this.nullifyUVs(), this.scale(0, 0, 1), this.translate(0, s / 2, 0));
  }
  /**
   * Compute the right UVs that will map the MSDF texture so that the passed character
   * will appear centered in full size
   * @private
   */
  mapUVs(t, e) {
    const n = t.chars.find((a) => a.char === e), s = t.common, o = n.x / s.scaleW, r = (n.x + n.width) / s.scaleW, h = 1 - (n.y + n.height) / s.scaleH, m = 1 - n.y / s.scaleH, u = this.attributes.uv;
    for (let a = 0; a < u.count; a++) {
      let f = u.getX(a), l = u.getY(a);
      [f, l] = (() => {
        switch (a) {
          case 0:
            return [o, m];
          case 1:
            return [r, m];
          case 2:
            return [o, h];
          case 3:
            return [r, h];
          default:
            return [f, l];
        }
      })(), u.setXY(a, f, l);
    }
  }
  /** Set all UVs to 0, so that none of the glyphs on the texture will appear */
  nullifyUVs() {
    const t = this.attributes.uv;
    for (let e = 0; e < t.count; e++)
      t.setXY(e, 0, 0);
  }
  /** Gives the previously computed scale and offset to the geometry */
  transformGeometry(t) {
    this.translate(
      t.width / 2,
      t.height / 2,
      0
    );
  }
}
function Y(i) {
  const t = i.font, e = i.fontSize, n = i.glyph, s = e / t.info.size, o = t.chars.find((f) => f.char === n);
  let r = o ? o.width * s : e / 3, h = o ? o.height * s : 0;
  r === 0 && (r = o ? o.xadvance * s : e), h === 0 && (h = e * 0.7), n === `
` && (r = 0);
  const m = o ? o.xadvance * s : r, u = o ? o.xoffset * s : 0, a = o ? o.yoffset * s : 0;
  return {
    // lineHeight,
    width: r,
    height: h,
    anchor: a,
    xadvance: m,
    xoffset: u
  };
}
function E(i, t) {
  const e = i._kernings;
  return e[t] ? e[t] : 0;
}
function K() {
  const i = this.inlines.map((n) => {
    const s = new z(n, this.getFontFamily());
    return s.translate(n.offsetX, n.offsetY, 0), s;
  }), t = B(i);
  return new S(t, this.getFontMaterial());
}
const d = {
  getGlyphDimensions: Y,
  getGlyphPairKerning: E,
  buildText: K
};
function N(i) {
  class t extends i {
    createText() {
      const n = this, s = (() => {
        if (this.getTextType() === "MSDF")
          return d.buildText.call(this);
        console.warn(`'${this.getTextType()}' is not a supported text type.
See https://github.com/felixmariotto/three-mesh-ui/wiki/Using-a-custom-text-type`);
      })();
      if (!s) throw new Error(`createText(): unsupported textType '${this.getTextType()}'`);
      return s.renderOrder = 1 / 0, s.onBeforeRender = function() {
        const o = n;
        o.updateClippingPlanes && o.updateClippingPlanes();
      }, s;
    }
    /**
     * Called by Text to get the dimensions of a particular glyph,
     * in order for InlineManager to compute its position
     */
    getGlyphDimensions(n) {
      if (n.textType === "MSDF")
        return d.getGlyphDimensions(n);
      console.warn(`'${n.textType}' is not a supported text type.
See https://github.com/felixmariotto/three-mesh-ui/wiki/Using-a-custom-text-type`);
    }
    /**
     * Called by Text to get the amount of kerning for pair of glyph
     */
    getGlyphPairKerning(n, s, o) {
      if (n === "MSDF")
        return d.getGlyphPairKerning(s, o);
      console.warn(`'${n}' is not a supported text type.
See https://github.com/felixmariotto/three-mesh-ui/wiki/Using-a-custom-text-type`);
    }
  }
  return t;
}
function y(i) {
  i.children.forEach((t) => {
    t.children.length > 0 && y(t), i.remove(t), G.disposeOf(t);
    const e = t;
    e.material && e.material.dispose(), e.geometry && e.geometry.dispose();
  }), i.children = [];
}
const A = k.withBase(b)(
  D,
  N,
  U,
  P
);
class $ extends A {
  constructor(e) {
    super(e);
    x(this, "isInline", !0);
    x(this, "isText", !0);
    x(this, "textContent");
    this.isText = !0, this.set(e ?? {});
  }
  ///////////
  // UPDATES
  ///////////
  /**
   * Here we compute each glyph dimension, and we store it in this
   * component's inlines parameter. This way the parent Block will
   * compute each glyph position on updateLayout.
   */
  parseParams() {
    this.calculateInlines(this._fitFontSize || this.getFontSize());
  }
  /**
   * Create text content
   *
   * At this point, text.inlines should have been modified by the parent
   * component, to add xOffset and yOffset properties to each inlines.
   * This way, TextContent knows were to position each character.
   */
  updateLayout() {
    y(this), this.inlines && (this.textContent = this.createText(), this.updateTextMaterial(), this.add(this.textContent)), this.position.z = this.getOffset();
  }
  updateInner() {
    this.position.z = this.getOffset(), this.textContent && this.updateTextMaterial();
  }
  calculateInlines(e) {
    const n = this.content, s = this.getFontFamily(), o = this.getBreakOn(), r = this.getTextType(), h = this.getWhiteSpace();
    if (!s || typeof s == "string") {
      C.getFontOf(this) || console.warn("no font was found");
      return;
    }
    if (!n) {
      this.inlines = null;
      return;
    }
    if (!r) {
      console.error(`You must provide a 'textType' attribute so three-mesh-ui knows how to render your text.
 See https://github.com/felixmariotto/three-mesh-ui/wiki/Using-a-custom-text-type`);
      return;
    }
    const m = v(n, h), u = Array.from(m), a = s.common.lineHeight * (e / s.info.size), f = s.common.base * (e / s.info.size), l = u.map((c) => {
      const p = this.getGlyphDimensions({
        textType: r,
        glyph: c,
        font: s,
        fontSize: e
      });
      let g;
      return h !== I && (o.includes(c) || c.match(/\s/g)) && (g = "possible"), c.match(new RegExp(`
`, "g")) && (g = O(h)), {
        height: p.height,
        width: p.width,
        anchor: p.anchor,
        xadvance: p.xadvance,
        xoffset: p.xoffset,
        lineBreak: g,
        glyph: c,
        fontSize: e,
        lineHeight: a,
        lineBase: f,
        offsetX: 0,
        offsetY: 0
      };
    });
    if (this.getFontKerning() !== "none")
      for (let c = 1; c < l.length; c++) {
        const p = l[c], g = l[c - 1].glyph + l[c].glyph, w = this.getGlyphPairKerning(r, s, g);
        p.kerning = w * (e / s.info.size);
      }
    this.inlines = l;
  }
}
export {
  D as I,
  $ as T
};
