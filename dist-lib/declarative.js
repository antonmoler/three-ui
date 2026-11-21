var z = Object.defineProperty;
var A = (r, e, t) => e in r ? z(r, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : r[e] = t;
var a = (r, e, t) => A(r, typeof e != "symbol" ? e + "" : e, t);
import { TextureLoader as L, Vector3 as x, LinearFilter as q, Color as m, Scene as V, OrthographicCamera as R } from "three";
import { B as M } from "./chunks/View-B2FGxqMG.js";
import { U as C } from "./chunks/mix-B6d9xkEA.js";
import { r as W } from "./chunks/dimension-BcJjNlpd.js";
import { g as F } from "./chunks/registry-hnPSEl9p.js";
import { r as ve } from "./chunks/registry-hnPSEl9p.js";
import b from "gsap";
function E(r, e) {
  if (r !== void 0)
    return typeof r == "number" ? r : e * parseFloat(r) / 100;
}
function k(r, e) {
  return {
    ...r.opacity !== void 0 ? { opacity: r.opacity } : {},
    ...r.scale !== void 0 ? { scale: r.scale } : {},
    ...r.x !== void 0 ? { x: E(r.x, e.size.w) } : {},
    ...r.y !== void 0 ? { y: E(r.y, e.size.h) } : {},
    ...r.rotation !== void 0 ? { rotation: r.rotation } : {}
  };
}
function H(r) {
  return {
    get opacity() {
      return r.block.getBackgroundOpacity();
    },
    set opacity(e) {
      r.block.set({ backgroundOpacity: e });
    },
    get scale() {
      return r.block.scale.x;
    },
    set scale(e) {
      r.block.scale.set(e, e, 1);
    },
    get x() {
      return r.block.position.x - r.baseX;
    },
    set x(e) {
      r.block.position.x = r.baseX + e;
    },
    get y() {
      return r.block.position.y - r.baseY;
    },
    set y(e) {
      r.block.position.y = r.baseY + e;
    },
    get rotation() {
      return r.block.rotation.z;
    },
    set rotation(e) {
      r.block.rotation.z = e;
    }
  };
}
class j {
  constructor() {
    a(this, "proxies", /* @__PURE__ */ new Map());
  }
  proxy(e) {
    let t = this.proxies.get(e.block.id);
    if (t)
      Object.assign(t.context, e);
    else {
      const i = { ...e };
      t = { proxy: H(i), context: i }, this.proxies.set(e.block.id, t);
    }
    return t.proxy;
  }
  play(e, t, i) {
    const o = this.proxy(e);
    b.killTweensOf(o);
    const s = {
      ...k(t.to, e),
      duration: t.duration ?? 0.3,
      delay: t.delay ?? 0,
      ease: t.ease ?? "power2.out",
      repeat: t.repeat ?? 0,
      yoyo: t.yoyo ?? !1,
      onComplete: i?.onComplete
    };
    return t.from ? b.fromTo(o, k(t.from, e), s) : b.to(o, s);
  }
  apply(e, t) {
    const i = this.proxy(e);
    b.set(i, k(t, e));
  }
  stop(e) {
    const t = this.proxies.get(e.id);
    t && b.killTweensOf(t.proxy);
  }
}
const $ = { "flex-start": "start", "flex-end": "end" }, B = { "flex-start": "start", "flex-end": "end" };
function T(r) {
  const e = r.image, t = e?.width ?? 0, i = e?.height ?? 0;
  return t > 0 && i > 0 ? { w: t, h: i, aspect: t / i } : void 0;
}
function Y(r) {
  return typeof r == "object" && !r.isTexture && "src" in r && "uv" in r;
}
function f(r, e, t) {
  return W(r, e, t);
}
function w(r) {
  const e = r.playback?.autoplay ?? !0, t = r.playback?.duration;
  if (t !== void 0 && t <= 0) throw new RangeError("Shader playback duration must be positive");
  return {
    name: r.name,
    autoplay: e,
    loop: r.playback?.loop ?? e,
    ...t !== void 0 ? { duration: t } : {},
    active: e,
    paused: !1,
    elapsed: 0
  };
}
function X(r) {
  if (r.type === "shine")
    return {
      type: "shine",
      playback: w(r),
      color: new m(r.color ?? 16777215),
      opacity: Math.min(1, Math.max(0, r.opacity ?? 0.65)),
      width: Math.max(1e-3, r.width ?? 0.16),
      angle: Math.min(80, Math.max(-80, r.angle ?? 20)),
      speed: Math.max(1e-3, r.speed ?? 0.7)
    };
  if (r.type === "blink")
    return {
      type: "blink",
      playback: w(r),
      color: new m(r.color ?? 16777215),
      opacity: Math.min(1, Math.max(0, r.opacity ?? 0.25)),
      speed: Math.max(1e-3, r.speed ?? 1)
    };
  if (r.type === "progress")
    return {
      type: "progress",
      playback: w(r),
      value: Math.min(1, Math.max(0, r.value ?? 0)),
      direction: r.direction ?? "horizontal",
      color: new m(r.color ?? 16777215),
      opacity: Math.min(1, Math.max(0, r.opacity ?? 1))
    };
  const e = Object.fromEntries(Object.entries(r.uniforms ?? {}).map(([t, i]) => [t, { value: i }]));
  return {
    type: "custom",
    playback: w(r),
    fragment: r.fragment,
    uniforms: e,
    ...r.update ? { update: (t) => r.update({ time: t, uniforms: e }) } : {}
  };
}
function _(r) {
  return (Array.isArray(r) ? r : [r]).map(X);
}
function G(r) {
  const e = r === "normal" ? 400 : r === "bold" ? 700 : Number(r);
  return Math.min(0.18, Math.max(-0.1, (e - 400) / 300 * 0.08));
}
function J(r, e) {
  const t = (r.fontSize ?? 24) * e.s;
  return {
    ...r.margin !== void 0 ? { margin: f(r.margin, e.h, e.s) } : {},
    ...r.padding !== void 0 ? { padding: f(r.padding, e.h, e.s) } : {},
    ...r.flexDirection ? { contentDirection: r.flexDirection } : {},
    ...r.justifyContent ? { justifyContent: $[r.justifyContent] ?? r.justifyContent } : {},
    ...r.alignItems ? { alignItems: B[r.alignItems] ?? r.alignItems } : {},
    ...r.backgroundColor !== void 0 ? { backgroundColor: new m(r.backgroundColor) } : {},
    ...r.opacity !== void 0 ? { backgroundOpacity: r.opacity } : {},
    ...r.borderColor !== void 0 ? { borderColor: new m(r.borderColor) } : {},
    ...r.borderOpacity !== void 0 ? { borderOpacity: r.borderOpacity } : {},
    ...r.borderRadius !== void 0 ? { borderRadius: r.borderRadius * e.s } : {},
    ...r.borderWidth !== void 0 ? { borderWidth: r.borderWidth * e.s } : {},
    ...r.fontSize !== void 0 ? { fontSize: t } : {},
    ...r.fontWeight !== void 0 ? { fontWeight: G(r.fontWeight) } : {},
    ...r.color !== void 0 ? { fontColor: new m(r.color) } : {},
    ...r.opacity !== void 0 ? { fontOpacity: Math.min(1, Math.max(0, r.opacity)) } : {},
    ...r.textAlign !== void 0 ? { textAlign: r.textAlign } : {},
    ...r.letterSpacing !== void 0 ? { letterSpacing: r.letterSpacing * e.s / t } : {},
    ...r.textStrokeWidth !== void 0 ? { fontOutlineWidth: Math.min(0.45, Math.max(0, r.textStrokeWidth * e.s / t)) } : {},
    ...r.textStrokeColor !== void 0 ? { fontOutlineColor: new m(r.textStrokeColor) } : {}
  };
}
function K(r) {
  const e = r.events;
  return !!(r.focusable || e?.press || e?.pressStart || e?.pressEnd || e?.pointerEnter || e?.pointerLeave);
}
function Q(r) {
  return r === "ArrowUp" || r === "ArrowDown" || r === "ArrowLeft" || r === "ArrowRight";
}
class N {
  constructor(e) {
    a(this, "descriptor");
    a(this, "scene");
    a(this, "root");
    a(this, "viewport");
    a(this, "textureLoader", new L());
    a(this, "animationDriver", new j());
    a(this, "nodes", []);
    a(this, "interactiveNodes", []);
    a(this, "interactiveNodeSet", /* @__PURE__ */ new Set());
    a(this, "focusableNodes", []);
    a(this, "byId", /* @__PURE__ */ new Map());
    a(this, "ownedTextures", /* @__PURE__ */ new Set());
    a(this, "textureCache", /* @__PURE__ */ new Map());
    a(this, "pressHandlers", /* @__PURE__ */ new Map());
    a(this, "pressed");
    a(this, "pressInteraction");
    a(this, "hovered");
    a(this, "focused");
    a(this, "enteredNodes", /* @__PURE__ */ new Set());
    a(this, "disabledNodes", /* @__PURE__ */ new Set());
    a(this, "elements", /* @__PURE__ */ new WeakMap());
    a(this, "hitPoint", new x());
    a(this, "focusOrigin", new x());
    a(this, "focusCandidate", new x());
    this.descriptor = e;
  }
  async mount(e, t) {
    if (this.root) throw new Error("Declarative UI is already mounted");
    this.scene = e, this.viewport = t.viewport, this.textureLoader = t.textureLoader ?? this.textureLoader, this.animationDriver = t.animationDriver ?? this.animationDriver;
    const i = [];
    this.root = this.build(this.descriptor, null, i), e.add(this.root.block);
    try {
      await Promise.all(i);
    } catch (o) {
      throw this.destroy(), o;
    }
    return this.resize(t.viewport), this;
  }
  build(e, t, i) {
    const o = F(e.type)({ descriptor: e });
    e.shader && o.set({ backgroundShader: _(e.shader) });
    const s = {
      order: this.nodes.length,
      descriptor: e,
      block: o,
      parent: t,
      children: [],
      size: { w: 1, h: 1 },
      baseX: 0,
      baseY: 0,
      variantTextures: /* @__PURE__ */ new Map(),
      imageRequest: 0,
      ...e.text !== void 0 ? { currentText: e.text } : {}
    };
    if (this.nodes.push(s), (K(e) || e.id && this.pressHandlers.has(e.id)) && this.ensureInteractive(s), e.focusable && this.focusableNodes.push(s), e.id) {
      if (this.byId.has(e.id)) throw new Error(`Duplicate declarative UI id: ${e.id}`);
      this.byId.set(e.id, s);
    }
    e.style?.position === "absolute" && (o.autoLayout = !1), t?.descriptor.style?.display === "grid" && e.style?.position !== "absolute" && (o.autoLayout = !1), o.visible = e.visible ?? !0, e.image && i.push(this.applyImage(s, e.image));
    for (const [n, h] of Object.entries(e.variants ?? {}))
      i.push(this.resolveImage(h).then((d) => {
        s.variantTextures.set(n, d);
      }));
    for (const n of e.children ?? []) {
      const h = this.build(n, s, i);
      s.children.push(h), o.add(h.block);
    }
    return s;
  }
  async resolveImage(e) {
    return typeof e == "string" ? { texture: await this.loadTexture(e), uv: [0, 0, 1, 1] } : Y(e) ? { texture: await this.loadTexture(e.src), width: e.width, height: e.height, uv: e.uv } : { texture: e, uv: [0, 0, 1, 1] };
  }
  applyTexture(e, t) {
    const { texture: i, uv: o } = t, s = t.width && t.height ? { w: t.width, h: t.height, aspect: t.width / t.height } : T(i);
    e.imageAspect = s?.aspect, e.block.set({ backgroundTexture: i, backgroundUV: o, backgroundOpacity: e.descriptor.style?.opacity ?? 1, backgroundSize: "stretch" });
  }
  async applyImage(e, t) {
    this.applyTexture(e, await this.resolveImage(t));
  }
  loadTexture(e) {
    const t = this.textureCache.get(e);
    if (t) return t;
    const i = new Promise((o, s) => {
      this.textureLoader.load(e, (n) => {
        n.minFilter = q, this.ownedTextures.add(n), o(n);
      }, void 0, s);
    });
    return this.textureCache.set(e, i), i;
  }
  resize(e) {
    if (!this.root) throw new Error("Mount the declarative UI before resizing it");
    if (e.w <= 0 || e.h <= 0 || e.s <= 0) throw new RangeError("Viewport values must be positive");
    this.viewport = e;
    for (const t of this.nodes) this.animationDriver.stop(t.block);
    this.layoutNode(this.root, { w: e.w, h: e.h, s: e.s }), C.update();
    for (const t of this.nodes)
      t.baseX = t.block.position.x, t.baseY = t.block.position.y, this.enteredNodes.has(t) && t.descriptor.animation?.enter && this.animationDriver.apply(this.animationContext(t), t.descriptor.animation.enter.to);
  }
  updateShaders(e) {
    for (const t of this.nodes)
      t.descriptor.shader && this.isVisible(t) && t.block.updateBackgroundShaderTime(e);
  }
  requireNodeShader(e, t) {
    const i = e.block.getBackgroundShader(), s = (i ? Array.isArray(i) ? i : [i] : []).find((n) => n.playback.name === t);
    if (!s) throw new Error(`Unknown shader "${t}" for UI node "${e.descriptor.id ?? e.descriptor.type}"`);
    return s;
  }
  requireShader(e, t) {
    return this.requireNodeShader(this.requireNode(e), t);
  }
  playShader(e, t) {
    const i = this.requireShader(e, t).playback;
    i.active = !0, i.paused = !1, i.startedAt = void 0, i.elapsed = 0;
  }
  pauseShader(e, t) {
    const i = this.requireShader(e, t).playback;
    i.active && (i.paused = !0);
  }
  resumeShader(e, t) {
    const i = this.requireShader(e, t).playback;
    i.active && (i.paused = !1, i.startedAt = void 0);
  }
  stopShader(e, t) {
    const i = this.requireShader(e, t).playback;
    i.active = !1, i.paused = !1, i.startedAt = void 0, i.elapsed = 0;
  }
  setShaderProgress(e, t, i) {
    this.setNodeShaderProgress(this.requireNode(e), t, i);
  }
  setNodeShaderProgress(e, t, i) {
    const o = e.block.getBackgroundShader(), s = o ? Array.isArray(o) ? o : [o] : [], n = s.findIndex((u) => u.playback.name === t), h = s[n];
    if (!h) throw new Error(`Unknown shader "${t}" for UI node "${e.descriptor.id ?? e.descriptor.type}"`);
    if (h.type !== "progress") throw new TypeError(`UI shader "${t}" is not a progress shader`);
    h.value = Math.min(1, Math.max(0, i));
    const d = e.block.backgroundEffectUniforms[n];
    d && (d.value.value = h.value);
  }
  layoutNode(e, t) {
    const i = e.descriptor.style ?? {}, o = e.descriptor.image instanceof Object ? T(e.descriptor.image) : void 0, s = i.aspectRatio ?? e.imageAspect;
    let n = f(i.width, t.w, t.s), h = f(i.height, t.h, t.s);
    if (n !== void 0 && h === void 0 && s && (h = n / s), h !== void 0 && n === void 0 && s && (n = h * s), n === void 0 && (n = o ? o.w * t.s : e === this.root ? t.w : 1), h === void 0 && (h = o ? o.h * t.s : e === this.root ? t.h : 1), e.size = { w: n, h }, e.block.set({ width: n, height: h, ...J(i, t) }), i.position === "absolute" || e === this.root) {
      let d = f(i.x, t.w, t.s) ?? 0, u = f(i.y, t.h, t.s) ?? 0;
      const c = f(i.left, t.w, t.s), l = f(i.right, t.w, t.s), v = f(i.top, t.h, t.s), g = f(i.bottom, t.h, t.s);
      c !== void 0 ? d = -t.w / 2 + c + n / 2 : l !== void 0 && (d = t.w / 2 - l - n / 2), v !== void 0 ? u = t.h / 2 - v - h / 2 : g !== void 0 && (u = -t.h / 2 + g + h / 2), e.block.position.set(d, u, e.block.position.z);
    }
    if (i.display === "grid") {
      const d = Math.max(1, Math.floor(i.gridTemplateColumns ?? 1)), u = e.children.filter((p) => p.descriptor.style?.position !== "absolute"), c = Math.max(1, Math.ceil(u.length / d)), l = f(i.gap, n, t.s) ?? 0, v = Math.max(0, (n - l * (d - 1)) / d), g = Math.max(0, (h - l * (c - 1)) / c);
      let P = 0;
      for (const p of e.children) {
        if (p.descriptor.style?.position === "absolute") {
          this.layoutNode(p, { w: n, h, s: t.s });
          continue;
        }
        const S = P++, D = S % d, O = Math.floor(S / d);
        this.layoutNode(p, { w: v, h: g, s: t.s }), p.block.position.set(
          -n / 2 + v / 2 + D * (v + l),
          h / 2 - g / 2 - O * (g + l),
          p.block.position.z
        );
      }
    } else
      for (const d of e.children) this.layoutNode(d, { w: n, h, s: t.s });
  }
  animationContext(e) {
    return { block: e.block, size: e.size, baseX: e.baseX, baseY: e.baseY };
  }
  play(e) {
    for (const t of this.nodes) {
      const i = t.descriptor.animation?.[e];
      i && this.animationDriver.play(this.animationContext(t), i);
    }
  }
  animate(e, t, i) {
    const o = this.byId.get(e);
    return o ? this.animateNode(o, t, i) : !1;
  }
  animateNode(e, t, i) {
    const o = e.descriptor.animation?.[t];
    return o ? (t === "enter" && this.enteredNodes.add(e), t === "exit" && this.enteredNodes.delete(e), this.animationDriver.play(this.animationContext(e), o, i), !0) : !1;
  }
  show(e) {
    const t = this.requireNode(e);
    t.block.visible = !0, this.animate(e, "enter") || this.enteredNodes.add(t);
  }
  hide(e) {
    const t = this.requireNode(e);
    this.enteredNodes.delete(t), this.animate(e, "exit", { onComplete: () => {
      t.block.visible = !1;
    } }) || (t.block.visible = !1);
  }
  visit(e, t) {
    t(e);
    for (const i of e.children) this.visit(i, t);
  }
  activate(e) {
    const t = this.requireNode(e);
    t.block.visible && !this.disabledNodes.has(t) || (this.disabledNodes.delete(t), t.block.visible = !0, this.animateNode(t, "enter") || this.enteredNodes.add(t));
  }
  deactivate(e) {
    const t = this.requireNode(e);
    for (let o = this.focused; o; o = o.parent)
      if (o === t) {
        this.clearFocus();
        break;
      }
    this.disabledNodes.add(t), this.visit(t, (o) => this.animationDriver.stop(o.block));
    const i = () => {
      this.visit(t, (o) => this.animationDriver.stop(o.block)), t.block.visible = !1;
    };
    this.animateNode(t, "exit", { onComplete: i }) || i();
  }
  setImage(e, t) {
    this.setNodeImage(this.requireNode(e), t);
  }
  setNodeImage(e, t) {
    const i = ++e.imageRequest;
    this.resolveImage(t).then((o) => {
      i === e.imageRequest && this.applyTexture(e, o);
    });
  }
  setVariant(e, t) {
    this.setNodeVariant(this.requireNode(e), t);
  }
  setNodeVariant(e, t) {
    const i = e.variantTextures.get(t);
    if (!i) throw new Error(`Unknown image variant "${t}" for UI node "${e.descriptor.id ?? e.descriptor.type}"`);
    ++e.imageRequest, this.applyTexture(e, i);
  }
  setText(e, t) {
    this.setNodeText(this.requireNode(e), t);
  }
  setNodeText(e, t) {
    e.currentText !== t && (e.currentText = t, e.block.set({ content: t }));
  }
  element(e) {
    let t = this.elements.get(e);
    return t || (t = {
      setImage: (i) => {
        this.setNodeImage(e, i);
      },
      setVariant: (i) => {
        this.setNodeVariant(e, i);
      },
      setText: (i) => {
        this.setNodeText(e, i);
      },
      show: () => {
        e.block.visible = !0, this.animateNode(e, "enter") || this.enteredNodes.add(e);
      },
      hide: () => {
        this.enteredNodes.delete(e), this.animateNode(e, "exit", { onComplete: () => {
          e.block.visible = !1;
        } }) || (e.block.visible = !1);
      },
      animate: (i, o) => {
        if (!this.animateNode(e, i, o)) throw new Error(`Unknown animation "${i}" for UI node "${e.descriptor.id ?? e.descriptor.type}"`);
      },
      playShader: (i) => {
        const o = this.requireNodeShader(e, i).playback;
        o.active = !0, o.paused = !1, o.startedAt = void 0, o.elapsed = 0;
      },
      stopShader: (i) => {
        const o = this.requireNodeShader(e, i).playback;
        o.active = !1, o.paused = !1, o.startedAt = void 0, o.elapsed = 0;
      },
      setShaderProgress: (i, o) => {
        this.setNodeShaderProgress(e, i, o);
      }
    }, this.elements.set(e, t), t);
  }
  interactionEvent(e, t = e) {
    return {
      target: this.element(e),
      currentTarget: this.element(t),
      ui: this
    };
  }
  onPress(e, t) {
    let i = this.pressHandlers.get(e);
    i || (i = /* @__PURE__ */ new Set(), this.pressHandlers.set(e, i)), i.add(t);
    const o = this.byId.get(e);
    o && this.ensureInteractive(o);
  }
  focus(e) {
    const t = this.requireNode(e);
    if (!t.descriptor.focusable) throw new Error(`UI node "${e}" is not keyboard-focusable`);
    this.isVisible(t) && this.setFocused(t);
  }
  clearFocus() {
    this.setFocused(void 0);
  }
  setFocused(e) {
    if (e === this.focused) return;
    const t = this.focused;
    this.focused = e, t && t.descriptor.events?.blur?.(this.interactionEvent(t)), e && e.descriptor.events?.focus?.(this.interactionEvent(e));
  }
  moveFocus(e) {
    const t = this.topModal(), i = (n) => this.isVisible(n) && (!t || this.isInside(n, t));
    if (!this.focused || !i(this.focused)) {
      for (const n of this.focusableNodes)
        if (i(n))
          return this.setFocused(n), !0;
      return !1;
    }
    this.root?.block.updateMatrixWorld(!0), this.focused.block.getWorldPosition(this.focusOrigin);
    let o, s = Number.POSITIVE_INFINITY;
    for (const n of this.focusableNodes) {
      if (n === this.focused || !i(n)) continue;
      n.block.getWorldPosition(this.focusCandidate);
      const h = this.focusCandidate.x - this.focusOrigin.x, d = this.focusCandidate.y - this.focusOrigin.y, u = e === "ArrowRight" ? h : e === "ArrowLeft" ? -h : e === "ArrowUp" ? d : -d;
      if (u <= 1e-3) continue;
      const c = Math.abs(e === "ArrowRight" || e === "ArrowLeft" ? d : h), l = u + c * 2;
      l < s && (o = n, s = l);
    }
    return o ? (this.setFocused(o), !0) : !1;
  }
  dispatchPress(e) {
    if (e.descriptor.events?.press?.(this.interactionEvent(e)), e.descriptor.id) for (const t of this.pressHandlers.get(e.descriptor.id) ?? []) t();
  }
  keyDown(e) {
    const t = this.topModal(), i = this.focused && this.isVisible(this.focused) && (!t || this.isInside(this.focused, t)) ? this.focused : void 0;
    let o = !1, s = !1, n, h = !1;
    if (i) {
      const d = this, u = {
        key: e,
        target: this.element(i),
        get currentTarget() {
          return n;
        },
        ui: d,
        preventDefault: () => {
          o = !0;
        },
        stopPropagation: () => {
          s = !0;
        },
        get defaultPrevented() {
          return o;
        }
      };
      for (let c = i; c && !s; c = c.parent) {
        const l = c.descriptor.events?.keyDown;
        l && (n = this.element(c), l(u), h = !0);
      }
    }
    return o ? !0 : Q(e) ? this.moveFocus(e) || h : e === "Enter" && i ? (this.dispatchPress(i), !0) : h;
  }
  ensureInteractive(e) {
    this.interactiveNodeSet.has(e) || (this.interactiveNodeSet.add(e), this.interactiveNodes.push(e), this.interactiveNodes.sort((t, i) => t.order - i.order));
  }
  requireNode(e) {
    const t = this.byId.get(e);
    if (!t) throw new Error(`Unknown UI node: "${e}"`);
    return t;
  }
  enter() {
    for (const e of this.nodes) this.enteredNodes.add(e);
    this.play("enter"), this.play("idle");
  }
  exit() {
    this.enteredNodes.clear(), this.play("exit");
  }
  find(e) {
    return this.byId.get(e);
  }
  hit(e, t, i) {
    const o = e.block.worldToLocal(this.hitPoint.set(t, i, 0));
    return Math.abs(o.x) <= e.size.w / 2 && Math.abs(o.y) <= e.size.h / 2;
  }
  isVisible(e) {
    for (let t = e; t; t = t.parent)
      if (!t.block.visible || this.disabledNodes.has(t)) return !1;
    return !0;
  }
  isRendered(e) {
    for (let t = e; t; t = t.parent)
      if (!t.block.visible) return !1;
    return !0;
  }
  isInside(e, t) {
    for (let i = e; i; i = i.parent)
      if (i === t) return !0;
    return !1;
  }
  topModal() {
    for (let e = this.nodes.length - 1; e >= 0; e--) {
      const t = this.nodes[e];
      if (t.descriptor.modal && this.isRendered(t)) return t;
    }
  }
  hitInteractive(e, t) {
    this.root?.block.updateMatrixWorld(!0);
    const i = this.topModal();
    for (let o = this.interactiveNodes.length - 1; o >= 0; o--) {
      const s = this.interactiveNodes[o];
      if (!(i && !this.isInside(s, i)) && this.isVisible(s) && this.hit(s, e, t))
        return s;
    }
  }
  pointerMove(e, t) {
    const i = this.hitInteractive(e, t);
    if (i === this.hovered) return i !== void 0;
    const o = this.hovered;
    return this.hovered = i, o && o.descriptor.events?.pointerLeave?.(this.interactionEvent(o)), i && i.descriptor.events?.pointerEnter?.(this.interactionEvent(i)), i !== void 0;
  }
  pointerDown(e, t) {
    if (this.pressInteraction?.released) return !0;
    const i = this.hitInteractive(e, t);
    if (!i) return !1;
    this.pressed = i, i.descriptor.focusable && this.setFocused(i), i.block instanceof M && i.block.press(), i.descriptor.events?.pressStart?.(this.interactionEvent(i));
    const o = i.descriptor.animation?.press;
    if (o) {
      const s = { node: i, released: !1, inside: !1, completed: !1, releasing: !1 };
      this.pressInteraction = s, this.animationDriver.play(this.animationContext(i), o, { onComplete: () => {
        s.completed = !0, s.released && this.finishPressInteraction(s);
      } });
    } else this.pressInteraction = void 0;
    return !0;
  }
  finishPressInteraction(e) {
    if (this.pressInteraction !== e) return;
    const t = e.node.descriptor.animation?.release;
    if (t && !e.releasing) {
      e.releasing = !0, this.animationDriver.play(this.animationContext(e.node), t, { onComplete: () => {
        this.completePressInteraction(e);
      } });
      return;
    }
    this.completePressInteraction(e);
  }
  completePressInteraction(e) {
    if (this.pressInteraction !== e) return;
    this.pressInteraction = void 0;
    const t = e.node.descriptor.animation?.press;
    t?.from && this.animationDriver.apply(this.animationContext(e.node), t.from), e.inside && this.dispatchPress(e.node);
  }
  pointerUp(e, t) {
    const i = this.pressed;
    if (!i) return !1;
    this.pressed = void 0, this.hovered = void 0, i.block instanceof M && i.block.release(), i.descriptor.events?.pressEnd?.(this.interactionEvent(i));
    const o = this.hitInteractive(e, t) === i, s = this.pressInteraction;
    return s?.node === i ? (s.released = !0, s.inside = o, s.completed && this.finishPressInteraction(s)) : o && this.dispatchPress(i), !0;
  }
  destroy() {
    if (this.root) {
      for (const e of this.nodes) this.animationDriver.stop(e.block);
      this.scene?.remove(this.root.block), this.root.block.clear();
      for (const e of this.ownedTextures) e.dispose();
      this.ownedTextures.clear(), this.textureCache.clear(), this.pressHandlers.clear(), this.interactiveNodes.length = 0, this.interactiveNodeSet.clear(), this.focusableNodes.length = 0, this.nodes.length = 0, this.byId.clear(), this.enteredNodes.clear(), this.disabledNodes.clear(), this.root = void 0, this.scene = void 0, this.pressed = void 0, this.pressInteraction = void 0, this.focused = void 0;
    }
  }
}
function y(r, e) {
  const t = r.getBoundingClientRect();
  return {
    x: e.clientX - t.left - t.width / 2,
    y: -(e.clientY - t.top - t.height / 2)
  };
}
class Z {
  constructor(e) {
    a(this, "layout");
    /** Dedicated Three.js scene containing only UI objects. */
    a(this, "scene", new V());
    /** Responsive orthographic camera used for the UI overlay pass. */
    a(this, "camera", new R());
    /** Low-level declarative tree controller. */
    a(this, "root");
    a(this, "renderer");
    a(this, "mounted", !1);
    a(this, "designWidth", 390);
    a(this, "designHeight", 844);
    this.layout = e, this.root = new N(e);
  }
  /** Loads assets, builds the UI tree, and attaches resize and pointer input to the renderer canvas. */
  async mount(e) {
    if (this.mounted) throw new Error("UI runtime is already mounted");
    this.renderer = e.renderer, this.designWidth = e.designWidth ?? this.designWidth, this.designHeight = e.designHeight ?? this.designHeight;
    const t = e.renderer.domElement, i = this.readViewport();
    await this.root.mount(this.scene, { viewport: i }), this.resize(i), t.addEventListener("pointerdown", (s) => {
      const n = y(t, s);
      this.root.pointerDown(n.x, n.y);
    }), t.addEventListener("pointerup", (s) => {
      const n = y(t, s);
      this.root.pointerUp(n.x, n.y);
    }), t.addEventListener("pointercancel", (s) => {
      const n = y(t, s);
      this.root.pointerUp(n.x, n.y);
    }), t.addEventListener("pointermove", (s) => {
      const n = y(t, s);
      this.root.pointerMove(n.x, n.y);
    }), t.addEventListener("pointerleave", () => {
      this.root.pointerMove(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY);
    }), window.addEventListener("keydown", (s) => {
      const n = s.target;
      n instanceof HTMLInputElement || n instanceof HTMLSelectElement || n instanceof HTMLTextAreaElement || n instanceof HTMLElement && n.isContentEditable || this.root.keyDown(s.key) && s.preventDefault();
    });
    const o = () => this.resize(this.readViewport());
    typeof ResizeObserver < "u" && new ResizeObserver(o).observe(t), window.addEventListener("resize", o), window.addEventListener("orientationchange", o), this.mounted = !0;
  }
  readViewport() {
    if (!this.renderer) throw new Error("Mount UI before reading its viewport");
    const e = this.renderer.domElement.getBoundingClientRect(), t = e.width || window.innerWidth, i = e.height || window.innerHeight;
    return { w: t, h: i, s: Math.min(t / this.designWidth, i / this.designHeight) };
  }
  resize(e) {
    this.camera.left = -e.w / 2, this.camera.right = e.w / 2, this.camera.top = e.h / 2, this.camera.bottom = -e.h / 2, this.camera.near = -1, this.camera.far = 1, this.camera.updateProjectionMatrix(), this.root.resize(e);
  }
  /** Updates mesh UI and renders it over the already-rendered world scene. */
  render() {
    if (!this.renderer) throw new Error("Mount UI before rendering it");
    this.root.updateShaders(performance.now() * 1e-3), C.update(), this.renderer.clearDepth(), this.renderer.render(this.scene, this.camera);
  }
  /** Makes a node visible and starts its explicit `enter` animation, if declared. */
  show(e) {
    this.root.show(e);
  }
  /** Starts the explicit `exit` animation and hides the node when it finishes. */
  hide(e) {
    this.root.hide(e);
  }
  /** Enables a component subtree and starts its explicit `enter` animation. */
  activate(e) {
    this.root.activate(e);
  }
  /** Disables input immediately, exits, then stops and removes a subtree from rendering. */
  deactivate(e) {
    this.root.deactivate(e);
  }
  /** Starts a named animation such as `enter`, `press`, `click`, or a custom name. */
  animate(e, t, i) {
    if (!this.root.animate(e, t, i)) throw new Error(`Unknown animation "${t}" for UI node "${e}"`);
  }
  /** Restarts a named shader with its local time set to zero. */
  playShader(e, t) {
    this.root.playShader(e, t);
  }
  /** Pauses a named shader at its current local time. */
  pauseShader(e, t) {
    this.root.pauseShader(e, t);
  }
  /** Continues a paused named shader. */
  resumeShader(e, t) {
    this.root.resumeShader(e, t);
  }
  /** Stops and resets a named shader. */
  stopShader(e, t) {
    this.root.stopShader(e, t);
  }
  /** Changes a named progress shader without rebuilding the component. */
  setShaderProgress(e, t, i) {
    this.root.setShaderProgress(e, t, i);
  }
  /** Replaces a node image with a URL or Three.js texture. */
  setImage(e, t) {
    this.root.setImage(e, t);
  }
  /** Instantly switches to an image preloaded through the node's `variants` property. */
  setVariant(e, t) {
    this.root.setVariant(e, t);
  }
  /** Replaces the content of a registered text component. */
  setText(e, t) {
    this.root.setText(e, t);
  }
  /** Registers game logic for a completed click without embedding it in the layout. */
  onPress(e, t) {
    this.root.onPress(e, t);
  }
  /** Selects one node for arrow-key navigation and Enter confirmation. */
  focus(e) {
    this.root.focus(e);
  }
  /** Clears the current keyboard selection. */
  clearFocus() {
    this.root.clearFocus();
  }
  /** Dispatches a key manually, useful for native wrappers and tests. */
  keyDown(e) {
    return this.root.keyDown(e);
  }
  /** Returns the mounted node and its underlying Block, or `undefined` when absent. */
  get(e) {
    return this.root.find(e);
  }
}
function de(r) {
  return new Z(r);
}
const I = /* @__PURE__ */ Symbol("UIBinding");
class U {
  constructor(e) {
    a(this, "current");
    a(this, "listeners", /* @__PURE__ */ new Set());
    this.current = e;
  }
  get value() {
    return this.current;
  }
  set(e) {
    if (!Object.is(this.current, e)) {
      this.current = e;
      for (const t of this.listeners) t(e);
    }
  }
  update(e) {
    this.set(e(this.current));
  }
  map(e) {
    const t = this;
    return {
      get value() {
        return e(t.value);
      },
      [I]: (i) => t[I]((o) => i(e(o)))
    };
  }
  [I](e) {
    return this.listeners.add(e), () => {
      this.listeners.delete(e);
    };
  }
}
class ee extends U {
  toggle() {
    const e = !this.value;
    return this.set(e), e;
  }
}
function ce(r) {
  return typeof r == "boolean" ? new ee(r) : new U(r);
}
class te {
  constructor(e) {
    a(this, "value");
    a(this, "listeners", /* @__PURE__ */ new Map());
    this.value = { ...e };
  }
  get(e) {
    return e === void 0 ? { ...this.value } : this.value[e];
  }
  /** Replaces one value and synchronously notifies its subscribers when it changed. */
  set(e, t) {
    const i = this.value[e];
    if (!Object.is(i, t)) {
      this.value[e] = t;
      for (const o of this.listeners.get(e) ?? []) o(t, i, this.value);
    }
  }
  /** Updates several keys using the same per-key notification rules as `set`. */
  patch(e) {
    for (const t of Object.keys(e)) this.set(t, e[t]);
  }
  /** Inverts a boolean key and returns its new value. */
  toggle(e) {
    const t = !this.value[e];
    return this.set(e, t), t;
  }
  /** Watches one key. Returns a function that removes this listener. */
  subscribe(e, t, i = {}) {
    let o = this.listeners.get(e);
    return o || (o = /* @__PURE__ */ new Set(), this.listeners.set(e, o)), o.add(t), i.immediate && t(this.value[e], this.value[e], this.value), () => {
      o.delete(t);
    };
  }
}
function le(r) {
  return new te(r);
}
function ue(r) {
  return new N(r);
}
async function fe(r, e, t) {
  return new N(e).mount(r, t);
}
export {
  j as GsapUIAnimationDriver,
  N as UIRoot,
  Z as UIRuntime,
  te as UIState,
  ue as createUI,
  le as createUIState,
  de as defineUI,
  fe as mountUI,
  ve as registerUIComponent,
  ce as state
};
