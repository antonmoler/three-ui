var g = Object.defineProperty;
var b = (a, n, t) => n in a ? g(a, n, { enumerable: !0, configurable: !0, writable: !0, value: t }) : a[n] = t;
var s = (a, n, t) => b(a, typeof n != "symbol" ? n + "" : n, t);
import { B as u } from "./chunks/View-B2FGxqMG.js";
import { V as L } from "./chunks/View-B2FGxqMG.js";
import { B as h } from "./chunks/Block-DrLr4MgG.js";
import { T as k } from "./chunks/Text-CVwxbdr2.js";
class O extends h {
  constructor(t) {
    const { checked: e, onChange: i, checkedOpacityMult: c, ...l } = t ?? {};
    super(l);
    s(this, "checked");
    s(this, "onChange");
    this.checked = e ?? !1, this.onChange = i;
    const o = this.getBackgroundOpacity(), d = c ?? 1;
    this.setupState({ state: "unchecked", attributes: { backgroundOpacity: o } }), this.setupState({ state: "checked", attributes: { backgroundOpacity: o * d } }), this.setState(this.checked ? "checked" : "unchecked");
  }
  toggle() {
    this.setChecked(!this.checked);
  }
  setChecked(t) {
    t !== this.checked && (this.checked = t, this.setState(t ? "checked" : "unchecked"), this.onChange?.(t));
  }
}
class x extends h {
  constructor(t) {
    const { selected: e, onSelect: i, selectedOpacityMult: c, ...l } = t ?? {};
    super(l);
    s(this, "selected");
    s(this, "onSelect");
    this.selected = e ?? !1, this.onSelect = i;
    const o = this.getBackgroundOpacity(), d = c ?? 1;
    this.setupState({ state: "unselected", attributes: { backgroundOpacity: o } }), this.setupState({ state: "selected", attributes: { backgroundOpacity: o * d } }), this.setState(this.selected ? "selected" : "unselected");
  }
  setSelected(t) {
    t !== this.selected && (this.selected = t, this.setState(t ? "selected" : "unselected"), this.onSelect?.(t));
  }
}
class y {
  constructor(n, t) {
    s(this, "radios");
    s(this, "onChange");
    this.radios = n, this.onChange = t;
  }
  pick(n) {
    if (this.radios.includes(n)) {
      for (const t of this.radios) t.setSelected(t === n);
      this.onChange?.(n);
    }
  }
}
class S extends h {
  constructor(t) {
    const { value: e, onChange: i, knobSizeFrac: c, ...l } = t ?? {};
    super(l);
    s(this, "value");
    s(this, "onChange");
    s(this, "knob");
    this.value = e ?? !1, this.onChange = i;
    const o = c ?? 0.8, r = (this.height ?? 1) * o;
    this.knob = new h({ width: r, height: r }), this.knob.autoLayout = !1, this.add(this.knob), this.updateKnobPosition();
  }
  toggle() {
    this.setValue(!this.value);
  }
  setValue(t) {
    t !== this.value && (this.value = t, this.updateKnobPosition(), this.onChange?.(t));
  }
  /** Re-run this after resizing the track (`.set({width, height})`) — the
   *  knob's own size/position are relative to the track's dimensions at
   *  construction time and don't auto-follow later resizes. */
  updateKnobPosition() {
    const t = this.width ?? 1, e = this.knob.width ?? 0, i = (t - e) / 2;
    this.knob.position.x = this.value ? i : -i;
  }
}
class m extends h {
  constructor(t) {
    const { value: e, onChange: i, knobSizeFrac: c, ...l } = t ?? {};
    super(l);
    s(this, "value");
    s(this, "onChange");
    s(this, "knob");
    this.value = p(e ?? 0), this.onChange = i;
    const o = c ?? 1, r = (this.height ?? 1) * o;
    this.knob = new h({ width: r, height: r }), this.knob.autoLayout = !1, this.add(this.knob), this.updateKnobPosition();
  }
  setValue(t) {
    const e = p(t);
    e !== this.value && (this.value = e, this.updateKnobPosition(), this.onChange?.(e));
  }
  /** Re-run this after resizing the track — see `Switch.updateKnobPosition()`. */
  updateKnobPosition() {
    const t = this.width ?? 1, e = this.knob.width ?? 0, i = t - e;
    this.knob.position.x = -i / 2 + this.value * i;
  }
}
function p(a) {
  return Math.min(1, Math.max(0, a));
}
class I extends h {
  constructor(t) {
    const { onScroll: e, ...i } = t ?? {};
    super({ hiddenOverflow: !0, ...i });
    s(this, "container");
    s(this, "onScroll");
    /** Current scroll offset in the same px units as `.position`, `0` at the
     *  top. Named `scrollOffset` (not `offset`) — `offset` is already this
     *  library's own z-depth-stacking option (`MeshUIOptions.offset`). */
    s(this, "scrollOffset", 0);
    this.onScroll = e, this.container = new h({ width: 0, height: 0, backgroundOpacity: 0 }), this.container.autoLayout = !1, this.add(this.container);
  }
  scrollTo(t) {
    const e = this.maxScroll();
    this.scrollOffset = Math.min(e, Math.max(0, t)), this.container.position.y = this.scrollOffset, this.onScroll?.(this.scrollOffset);
  }
  scrollBy(t) {
    this.scrollTo(this.scrollOffset + t);
  }
  /** How far `container` can scroll before its bottom edge reaches the
   *  viewport's bottom edge — `0` if container is shorter than the viewport. */
  maxScroll() {
    const t = this.height ?? 0, e = this.container.height ?? 0;
    return Math.max(0, e - t);
  }
}
class B extends h {
  constructor(t) {
    const { onClose: e, backdrop: i = !0, backdropSize: c, backdropOpacity: l, ...o } = t ?? {};
    super({ backgroundOpacity: 0, ...o });
    s(this, "container");
    s(this, "backdrop");
    s(this, "onClose");
    s(this, "open_", !1);
    this.onClose = e, this.visible = !1, this.backdrop = i ? new h({
      width: c?.width ?? 2e3,
      height: c?.height ?? 2e3,
      backgroundOpacity: l ?? 0.6,
      offset: 0
    }) : null, this.backdrop && (this.backdrop.autoLayout = !1, this.add(this.backdrop)), this.container = new h({ width: 0, height: 0, backgroundOpacity: 0 }), this.container.autoLayout = !1, this.add(this.container);
  }
  get isOpen() {
    return this.open_;
  }
  open() {
    this.open_ = !0, this.visible = !0;
  }
  close() {
    this.open_ = !1, this.visible = !1, this.onClose?.();
  }
}
class _ extends h {
  constructor(t) {
    const { tabs: e, activeIndex: i, onChange: c, ...l } = t;
    super(l);
    s(this, "header");
    s(this, "container");
    s(this, "buttons");
    s(this, "pages");
    s(this, "activeIndex");
    s(this, "onChange");
    this.onChange = c, this.header = new h({ contentDirection: "row", justifyContent: "center", alignItems: "center", width: 0, height: 0 }), this.add(this.header), this.container = new h({ width: 0, height: 0, backgroundOpacity: 0 }), this.add(this.container), this.buttons = e.map((o, d) => {
      const r = new u(o.button);
      return r.onClick = () => this.setActiveIndex(d), this.header.add(r), r;
    }), this.pages = e.map((o) => {
      const d = o.container ?? new h({ width: 0, height: 0, backgroundOpacity: 0 });
      return this.container.add(d), d;
    }), this.activeIndex = i ?? 0, this.applyActiveIndex();
  }
  setActiveIndex(t) {
    t === this.activeIndex || !this.pages[t] || (this.activeIndex = t, this.applyActiveIndex(), this.onChange?.(t));
  }
  applyActiveIndex() {
    this.pages.forEach((t, e) => {
      t.visible = e === this.activeIndex;
    });
  }
}
class M extends h {
  constructor(t) {
    const { options: e, selectedIndex: i, onChange: c, ...l } = t;
    super({ width: 0, height: 0, ...l });
    s(this, "toggleButton");
    s(this, "list");
    s(this, "optionButtons");
    s(this, "options");
    s(this, "selectedIndex");
    s(this, "onChange");
    s(this, "open_", !1);
    this.options = e, this.selectedIndex = i ?? 0, this.onChange = c, this.toggleButton = new u(e[this.selectedIndex]?.button), this.toggleButton.onClick = () => this.toggle(), this.add(this.toggleButton), this.list = new h({ contentDirection: "column", width: 0, height: 0 }), this.list.autoLayout = !1, this.list.visible = !1, this.add(this.list), this.optionButtons = e.map((o, d) => {
      const r = new u(o.button);
      return r.onClick = () => this.select(d), this.list.add(r), r;
    });
  }
  get isOpen() {
    return this.open_;
  }
  toggle() {
    this.open_ = !this.open_, this.list.visible = this.open_;
  }
  select(t) {
    const e = this.options[t];
    e && (this.selectedIndex = t, this.open_ = !1, this.list.visible = !1, this.onChange?.(e.value, t));
  }
}
class V extends h {
  constructor(t) {
    const { value: e, placeholder: i, onChange: c, textOptions: l, ...o } = t ?? {};
    super({ contentDirection: "row", alignItems: "center", ...o });
    s(this, "value");
    s(this, "placeholder");
    s(this, "onChange");
    s(this, "label");
    this.value = e ?? "", this.placeholder = i ?? "", this.onChange = c, this.label = new k({ content: this.displayContent(), ...l }), this.add(this.label);
  }
  setValue(t) {
    t !== this.value && (this.value = t, this.label.set({ content: this.displayContent() }), this.onChange?.(t));
  }
  displayContent() {
    return this.value.length > 0 ? this.value : this.placeholder;
  }
}
export {
  u as Button,
  O as Checkbox,
  M as Dropdown,
  V as Input,
  B as Modal,
  x as Radio,
  y as RadioGroup,
  I as ScrollView,
  m as Slider,
  S as Switch,
  _ as Tabs,
  L as View
};
