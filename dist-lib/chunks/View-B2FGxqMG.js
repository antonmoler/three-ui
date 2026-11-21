var d = Object.defineProperty;
var h = (s, t, e) => t in s ? d(s, t, { enumerable: !0, configurable: !0, writable: !0, value: e }) : s[t] = e;
var i = (s, t, e) => h(s, typeof t != "symbol" ? t + "" : t, e);
import { B as r } from "./Block-DrLr4MgG.js";
class u extends r {
  constructor(e) {
    const { onClick: o, pressedOpacityMult: a, ...p } = e ?? {};
    super(p);
    i(this, "onClick");
    i(this, "hasPressedOpacity");
    if (this.onClick = o, this.hasPressedOpacity = a !== void 0, this.hasPressedOpacity) {
      const c = this.getBackgroundOpacity();
      this.setupState({ state: "idle", attributes: { backgroundOpacity: c } }), this.setupState({ state: "pressed", attributes: { backgroundOpacity: c * a } }), this.setState("idle");
    }
  }
  /** Call once the consumer has hit-tested a tap against this button. Fires `onClick`. */
  press() {
    this.hasPressedOpacity && this.setState("pressed"), this.onClick?.();
  }
  /** Call on pointer-up/pointer-leave to restore the idle visual. */
  release() {
    this.hasPressedOpacity && this.setState("idle");
  }
}
class O extends r {
  constructor(t) {
    super(t);
  }
}
export {
  u as B,
  O as V
};
