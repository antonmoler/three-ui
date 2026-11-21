var B = Object.defineProperty;
var T = (I, d, o) => d in I ? B(I, d, { enumerable: !0, configurable: !0, writable: !0, value: o }) : I[d] = o;
var p = (I, d, o) => T(I, typeof d != "symbol" ? d + "" : d, o);
import { Mesh as k, PlaneGeometry as b, Vector2 as N, Object3D as z } from "three";
import { C as R, a as O, R as W, b as _, c as P, j as C, d as L, t as D, s as U, e as v, m as A, M as y, f as G } from "./mix-B6d9xkEA.js";
function j(I) {
  class d extends I {
    constructor(...t) {
      super(...t), this.isBoxComponent = !0, this.childrenPos = {};
    }
    /** Get width of this component minus its padding */
    getInnerWidth() {
      const t = this.getContentDirection();
      switch (t) {
        case "row":
        case "row-reverse":
          return this.width - (this.padding * 2 || 0) || this.getChildrenSideSum("width");
        case "column":
        case "column-reverse":
          return this.getHighestChildSizeOn("width");
        default:
          return console.error(`Invalid contentDirection : ${t}`), 0;
      }
    }
    /** Get height of this component minus its padding */
    getInnerHeight() {
      const t = this.getContentDirection();
      switch (t) {
        case "row":
        case "row-reverse":
          return this.getHighestChildSizeOn("height");
        case "column":
        case "column-reverse":
          return this.height - (this.padding * 2 || 0) || this.getChildrenSideSum("height");
        default:
          return console.error(`Invalid contentDirection : ${t}`), 0;
      }
    }
    /** Return the sum of all this component's children sides + their margin */
    getChildrenSideSum(t) {
      return this.childrenBoxes.reduce((s, i) => {
        const c = i.margin * 2 || 0, a = t === "width" ? i.getWidth() + c : i.getHeight() + c;
        return s + a;
      }, 0);
    }
    /** Look in parent record what is the instructed position for this component, then set its position */
    setPosFromParentRecords() {
      if (this.parentUI && this.parentUI.childrenPos[this.id]) {
        const t = this.parentUI.childrenPos[this.id];
        this.position.x = t.x, this.position.y = t.y;
      }
    }
    /** Position inner elements according to dimensions and layout parameters. */
    computeChildrenPosition() {
      if (this.children.length > 0) {
        const t = this.getContentDirection();
        let s = 0;
        switch (t) {
          case _:
            s = -this.getInnerWidth() / 2;
            break;
          case W:
            s = this.getInnerWidth() / 2;
            break;
          case O:
            s = this.getInnerHeight() / 2;
            break;
          case R:
            s = -this.getInnerHeight() / 2;
            break;
        }
        const i = -Math.sign(s);
        P(this, t, s, i), C(this, t, s, i), L(this, t);
      }
    }
    /**
     * Returns the highest linear dimension among all the children of the passed component
     * MARGIN INCLUDED
     */
    getHighestChildSizeOn(t) {
      return this.childrenBoxes.reduce((s, i) => {
        const c = i.margin || 0, a = t === "width" ? i.getWidth() + c * 2 : i.getHeight() + c * 2;
        return Math.max(s, a);
      }, 0);
    }
    /**
     * Get width of this element
     * With padding, without margin
     */
    getWidth() {
      if (this.parentUI && this.parentUI.getAlignItems() === "stretch") {
        const t = this.parentUI;
        if (t.getContentDirection().indexOf("column") !== -1)
          return t.getWidth() - (t.padding * 2 || 0);
      }
      return this.width || this.getInnerWidth() + (this.padding * 2 || 0);
    }
    /**
     * Get height of this element
     * With padding, without margin
     */
    getHeight() {
      if (this.parentUI && this.parentUI.getAlignItems() === "stretch") {
        const t = this.parentUI;
        if (t.getContentDirection().indexOf("row") !== -1)
          return t.getHeight() - (t.padding * 2 || 0);
      }
      return this.height || this.getInnerHeight() + (this.padding * 2 || 0);
    }
  }
  return d;
}
function X(I) {
  class d extends I {
    /** Compute children .inlines objects position, according to their pre-computed dimensions */
    computeInlinesPosition() {
      const t = this, s = t.getWidth() - (t.padding * 2 || 0), i = t.getHeight() - (t.padding * 2 || 0), c = this.getJustifyContent(), a = this.getTextAlign(), g = this.getInterLine(), n = this.computeLines();
      n.interLine = g;
      const e = Math.abs(n.height), r = (() => {
        switch (c) {
          case "start":
            return i / 2;
          case "end":
            return e - i / 2;
          case "center":
            return e / 2;
          default:
            return console.warn(`justifyContent: '${c}' is not valid`), 0;
        }
      })();
      n.forEach((h) => {
        h.y += r, h.forEach((l) => {
          l.offsetY += r;
        });
      }), D(n, a, s), this.lines = n;
    }
    calculateBestFit(t) {
      if (this.childrenInlines.length !== 0)
        switch (t) {
          case "grow":
            this.calculateGrowFit();
            break;
          case "shrink":
            this.calculateShrinkFit();
            break;
          case "auto":
            this.calculateAutoFit();
            break;
        }
    }
    calculateGrowFit() {
      const t = this, s = t.getHeight() - (t.padding * 2 || 0);
      let i = 1;
      const c = 0.075, a = this.childrenInlines.find((h) => h.isText);
      let g = 1, n = 2, e = a._fitFontSize ? a._fitFontSize / a.getFontSize() : 1, r;
      do
        if (r = this.calculateHeight(e), r > s) {
          if (e <= g) {
            this.childrenInlines.forEach((h) => {
              h.isInlineBlock || (h._fitFontSize = h.getFontSize());
            });
            break;
          }
          n = e, e -= (n - g) / 2;
        } else {
          if (Math.abs(s - r) < c) break;
          Math.abs(e - n) < 5e-10 && (n *= 2), g = e, e += (n - g) / 2;
        }
      while (++i <= 10);
    }
    calculateShrinkFit() {
      const t = this, s = t.getHeight() - (t.padding * 2 || 0);
      let i = 1;
      const c = 0.075, a = this.childrenInlines.find((h) => h.isText);
      let g = 0, n = 1, e = a._fitFontSize ? a._fitFontSize / a.getFontSize() : 1, r;
      do
        if (r = this.calculateHeight(e), r > s)
          n = e, e -= (n - g) / 2;
        else {
          if (e >= n) {
            this.childrenInlines.forEach((h) => {
              h.isInlineBlock || (h._fitFontSize = h.getFontSize());
            });
            break;
          }
          if (Math.abs(s - r) < c) break;
          g = e, e += (n - g) / 2;
        }
      while (++i <= 10);
    }
    calculateAutoFit() {
      const t = this, s = t.getHeight() - (t.padding * 2 || 0);
      let i = 1;
      const c = 0.075, a = this.childrenInlines.find((h) => h.isText);
      let g = 0, n = 2, e = a._fitFontSize ? a._fitFontSize / a.getFontSize() : 1, r;
      do
        if (r = this.calculateHeight(e), r > s)
          n = e, e -= (n - g) / 2;
        else {
          if (Math.abs(s - r) < c) break;
          Math.abs(e - n) < 5e-10 && (n *= 2), g = e, e += (n - g) / 2;
        }
      while (++i <= 10);
    }
    /**
     * computes lines based on children's inlines array.
     * @private
     */
    computeLines() {
      const t = this, s = t.getWidth() - (t.padding * 2 || 0), i = [[]];
      i.height = 0;
      const c = this.getInterLine();
      this.childrenInlines.reduce((e, r) => {
        if (!r.inlines) return e;
        const h = r._fitFontSize || r.getFontSize(), l = r.isText ? r.getLetterSpacing() * h : 0, u = r.getWhiteSpace(), E = r.getBreakOn(), w = {
          WHITESPACE: u,
          LETTERSPACING: l,
          BREAKON: E,
          INNER_WIDTH: s
        };
        return r.inlines.reduce((x, f, F, M) => {
          const m = f.kerning ? f.kerning : 0, H = f.xoffset ? f.xoffset : 0, S = f.xadvance ? f.xadvance : f.width;
          return U(M, F, x, w) ? (i.push([f]), f.offsetX = H, f.width === 0 ? 0 : S + l) : (i[i.length - 1].push(f), f.offsetX = x + H + m, x + S + m + l);
        }, e);
      }, 0);
      let a = 0, g = 0, n = -c / 2;
      return i.forEach((e) => {
        if (e.lineHeight = e.reduce((h, l) => {
          const u = l.lineHeight !== void 0 ? l.lineHeight : l.height;
          return Math.max(h, u);
        }, 0), e.lineBase = e.reduce((h, l) => {
          const u = l.lineBase !== void 0 ? l.lineBase : l.height;
          return Math.max(h, u);
        }, 0), e.width = 0, e.height = e.lineHeight, e[0]) {
          const h = this.getWhiteSpace(), l = v(e, h);
          e.forEach((u) => {
            u.offsetX -= l;
          }), e.width = this.computeLineWidth(e), e.width > a && (a = e.width), e.forEach((u) => {
            u.offsetY = n - u.height - (u.anchor ?? 0), (u.lineHeight ?? 0) < e.lineHeight && (u.offsetY -= e.lineBase - (u.lineBase ?? 0));
          }), e.y = n, g += e.lineHeight + c, n = n - (e.lineHeight + c);
        }
      }), i.height = g, i.width = a, i;
    }
    calculateHeight(t) {
      this.childrenInlines.forEach((i) => {
        i.isInlineBlock || (i._fitFontSize = i.getFontSize() * t, i.calculateInlines(i._fitFontSize));
      });
      const s = this.computeLines();
      return Math.abs(s.height);
    }
    /**
     * Compute the width of a line
     */
    computeLineWidth(t) {
      const s = t[0], i = t[t.length - 1];
      return i.offsetX + i.width + s.offsetX;
    }
  }
  return d;
}
class $ extends k {
  constructor(d) {
    const o = new b();
    super(o, d), this.castShadow = !0, this.receiveShadow = !0, this.name = "MeshUI-Frame";
  }
}
const V = A.withBase(z)(
  j,
  X,
  y,
  G
);
class Q extends V {
  constructor(o) {
    super(o);
    p(this, "isBlock", !0);
    p(this, "size", new N(1, 1));
    p(this, "frame");
    this.frame = new $(this.getBackgroundMaterial()), this.frame.onBeforeRender = () => {
      const t = this;
      t.updateClippingPlanes && t.updateClippingPlanes();
    }, this.add(this.frame), this.set(o ?? {});
  }
  ////////////
  //  UPDATE
  ////////////
  parseParams() {
    const o = this.getBestFit();
    o != "none" && this.childrenTexts.length ? this.calculateBestFit(o) : this.childrenTexts.forEach((t) => {
      t._fitFontSize = void 0;
    });
  }
  updateLayout() {
    const o = this.getWidth(), t = this.getHeight();
    if (!o || !t) {
      console.warn("Block got no dimension from its parameters or from children parameters");
      return;
    }
    this.size.set(o, t), this.frame.scale.set(o, t, 1), this.frame && this.updateBackgroundMaterial(), this.frame.renderOrder = this.getParentsNumber(), this.autoLayout && this.setPosFromParentRecords(), this.childrenInlines.length && this.computeInlinesPosition(), this.computeChildrenPosition(), this.parentUI && (this.position.z = this.getOffset());
  }
  //
  updateInner() {
    this.parentUI && (this.position.z = this.getOffset()), this.frame && this.updateBackgroundMaterial();
  }
}
export {
  Q as B,
  $ as F,
  X as I,
  j as a
};
