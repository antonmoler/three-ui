var I = Object.defineProperty;
var y = (h, r, a) => r in h ? I(h, r, { enumerable: !0, configurable: !0, writable: !0, value: a }) : h[r] = a;
var c = (h, r, a) => y(h, typeof r != "symbol" ? r + "" : r, a);
import { F as L, a as g, I as M, B as u } from "./chunks/Block-DrLr4MgG.js";
import { Vector2 as f, Object3D as b, TextureLoader as E, LinearFilter as O } from "three";
import { I as H, T as A } from "./chunks/Text-CVwxbdr2.js";
import { m as k, M as F, f as x, U as v } from "./chunks/mix-B6d9xkEA.js";
import { A as Z, g as _, F as $, J as ee, T as ae, W as se } from "./chunks/mix-B6d9xkEA.js";
const z = k.withBase(b)(
  H,
  g,
  M,
  F,
  x
);
class D extends z {
  constructor(a) {
    super(a);
    c(this, "isInline", !0);
    c(this, "isInlineBlock", !0);
    c(this, "size", new f(1, 1));
    c(this, "frame");
    this.isInlineBlock = !0, this.size = new f(1, 1), this.frame = new L(this.getBackgroundMaterial()), this.frame.onBeforeRender = () => {
      const e = this;
      e.updateClippingPlanes && e.updateClippingPlanes();
    }, this.add(this.frame), this.set(a ?? {});
  }
  ///////////
  // UPDATES
  ///////////
  parseParams() {
    this.width || console.warn("inlineBlock has no width. Set to 0.3 by default"), this.height || console.warn("inlineBlock has no height. Set to 0.3 by default"), this.inlines = [{
      height: this.height || 0.3,
      width: this.width || 0.3,
      anchor: 0,
      lineBreak: "possible",
      offsetX: 0,
      offsetY: 0
    }];
  }
  //
  /**
   * Create text content
   *
   * At this point, text.inlines should have been modified by the parent
   * component, to add xOffset and yOffset properties to each inlines.
   * This way, TextContent knows were to position each character.
   *
   */
  updateLayout() {
    const a = this.getWidth(), e = this.getHeight();
    if (this.inlines) {
      const s = this.inlines[0];
      this.position.set(s.width / 2, s.height / 2, 0), this.position.x += s.offsetX, this.position.y += s.offsetY;
    }
    this.size.set(a, e), this.frame.scale.set(a, e, 1), this.frame && this.updateBackgroundMaterial(), this.frame.renderOrder = this.getParentsNumber(), this.childrenInlines.length && this.computeInlinesPosition(), this.computeChildrenPosition(), this.position.z = this.getOffset();
  }
  //
  updateInner() {
    this.position.z = this.getOffset(), this.frame && this.updateBackgroundMaterial();
  }
}
const i = {
  fr: [
    [
      [
        { width: 0.1, chars: [{ lowerCase: "a", upperCase: "A" }] },
        { width: 0.1, chars: [{ lowerCase: "z", upperCase: "Z" }] },
        { width: 0.1, chars: [{ lowerCase: "e", upperCase: "E" }] },
        { width: 0.1, chars: [{ lowerCase: "r", upperCase: "R" }] },
        { width: 0.1, chars: [{ lowerCase: "t", upperCase: "T" }] },
        { width: 0.1, chars: [{ lowerCase: "y", upperCase: "Y" }] },
        { width: 0.1, chars: [{ lowerCase: "u", upperCase: "U" }] },
        { width: 0.1, chars: [{ lowerCase: "i", upperCase: "I" }] },
        { width: 0.1, chars: [{ lowerCase: "o", upperCase: "O" }] },
        { width: 0.1, chars: [{ lowerCase: "p", upperCase: "P" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "q", upperCase: "Q" }] },
        { width: 0.1, chars: [{ lowerCase: "s", upperCase: "S" }] },
        { width: 0.1, chars: [{ lowerCase: "d", upperCase: "D" }] },
        { width: 0.1, chars: [{ lowerCase: "f", upperCase: "F" }] },
        { width: 0.1, chars: [{ lowerCase: "g", upperCase: "G" }] },
        { width: 0.1, chars: [{ lowerCase: "h", upperCase: "H" }] },
        { width: 0.1, chars: [{ lowerCase: "j", upperCase: "J" }] },
        { width: 0.1, chars: [{ lowerCase: "k", upperCase: "K" }] },
        { width: 0.1, chars: [{ lowerCase: "l", upperCase: "L" }] },
        { width: 0.1, chars: [{ lowerCase: "m", upperCase: "M" }] }
      ],
      [
        { width: 0.2, command: "shift", chars: [{ icon: "shift" }] },
        { width: 0.1, chars: [{ lowerCase: "w", upperCase: "W" }] },
        { width: 0.1, chars: [{ lowerCase: "x", upperCase: "X" }] },
        { width: 0.1, chars: [{ lowerCase: "c", upperCase: "C" }] },
        { width: 0.1, chars: [{ lowerCase: "v", upperCase: "V" }] },
        { width: 0.1, chars: [{ lowerCase: "b", upperCase: "B" }] },
        { width: 0.1, chars: [{ lowerCase: "n", upperCase: "N" }] },
        { width: 0.2, command: "backspace", chars: [{ icon: "backspace" }] }
      ],
      [
        { width: 0.2, command: "switch", chars: [{ lowerCase: ".?12" }] },
        { width: 0.1, chars: [{ lowerCase: "," }] },
        { width: 0.4, command: "space", chars: [{ icon: "space" }] },
        { width: 0.1, chars: [{ lowerCase: "." }] },
        { width: 0.2, command: "enter", chars: [{ icon: "enter" }] }
      ]
    ],
    [
      [
        { width: 0.1, chars: [{ lowerCase: "1" }] },
        { width: 0.1, chars: [{ lowerCase: "2" }] },
        { width: 0.1, chars: [{ lowerCase: "3" }] },
        { width: 0.1, chars: [{ lowerCase: "4" }] },
        { width: 0.1, chars: [{ lowerCase: "5" }] },
        { width: 0.1, chars: [{ lowerCase: "6" }] },
        { width: 0.1, chars: [{ lowerCase: "7" }] },
        { width: 0.1, chars: [{ lowerCase: "8" }] },
        { width: 0.1, chars: [{ lowerCase: "9" }] },
        { width: 0.1, chars: [{ lowerCase: "0" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "@" }] },
        { width: 0.1, chars: [{ lowerCase: "#" }] },
        { width: 0.1, chars: [{ lowerCase: "|" }] },
        { width: 0.1, chars: [{ lowerCase: "_" }] },
        { width: 0.1, chars: [{ lowerCase: "&" }] },
        { width: 0.1, chars: [{ lowerCase: "-" }] },
        { width: 0.1, chars: [{ lowerCase: "+" }] },
        { width: 0.1, chars: [{ lowerCase: "(" }] },
        { width: 0.1, chars: [{ lowerCase: ")" }] },
        { width: 0.1, chars: [{ lowerCase: "/" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "=" }] },
        { width: 0.1, chars: [{ lowerCase: "*" }] },
        { width: 0.1, chars: [{ lowerCase: '"' }] },
        { width: 0.1, chars: [{ lowerCase: "'" }] },
        { width: 0.1, chars: [{ lowerCase: ":" }] },
        { width: 0.1, chars: [{ lowerCase: ";" }] },
        { width: 0.1, chars: [{ lowerCase: "!" }] },
        { width: 0.1, chars: [{ lowerCase: "?" }] },
        { width: 0.2, command: "backspace", chars: [{ icon: "backspace" }] }
      ],
      [
        { width: 0.2, command: "switch", chars: [{ lowerCase: ".?12" }] },
        { width: 0.1, chars: [{ lowerCase: "," }] },
        { width: 0.4, command: "space", chars: [{ icon: "space" }] },
        { width: 0.1, chars: [{ lowerCase: "." }] },
        { width: 0.2, command: "enter", chars: [{ icon: "enter" }] }
      ]
    ]
  ],
  ///////////////////////////////////////////////////////////
  eng: [
    [
      [
        { width: 0.1, chars: [{ lowerCase: "q", upperCase: "Q" }] },
        { width: 0.1, chars: [{ lowerCase: "w", upperCase: "W" }] },
        { width: 0.1, chars: [{ lowerCase: "e", upperCase: "E" }] },
        { width: 0.1, chars: [{ lowerCase: "r", upperCase: "R" }] },
        { width: 0.1, chars: [{ lowerCase: "t", upperCase: "T" }] },
        { width: 0.1, chars: [{ lowerCase: "y", upperCase: "Y" }] },
        { width: 0.1, chars: [{ lowerCase: "u", upperCase: "U" }] },
        { width: 0.1, chars: [{ lowerCase: "i", upperCase: "I" }] },
        { width: 0.1, chars: [{ lowerCase: "o", upperCase: "O" }] },
        { width: 0.1, chars: [{ lowerCase: "p", upperCase: "P" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "a", upperCase: "A" }] },
        { width: 0.1, chars: [{ lowerCase: "s", upperCase: "S" }] },
        { width: 0.1, chars: [{ lowerCase: "d", upperCase: "D" }] },
        { width: 0.1, chars: [{ lowerCase: "f", upperCase: "F" }] },
        { width: 0.1, chars: [{ lowerCase: "g", upperCase: "G" }] },
        { width: 0.1, chars: [{ lowerCase: "h", upperCase: "H" }] },
        { width: 0.1, chars: [{ lowerCase: "j", upperCase: "J" }] },
        { width: 0.1, chars: [{ lowerCase: "k", upperCase: "K" }] },
        { width: 0.1, chars: [{ lowerCase: "l", upperCase: "L" }] }
      ],
      [
        { width: 0.15, command: "shift", chars: [{ icon: "shift" }] },
        { width: 0.1, chars: [{ lowerCase: "z", upperCase: "Z" }] },
        { width: 0.1, chars: [{ lowerCase: "x", upperCase: "X" }] },
        { width: 0.1, chars: [{ lowerCase: "c", upperCase: "C" }] },
        { width: 0.1, chars: [{ lowerCase: "v", upperCase: "V" }] },
        { width: 0.1, chars: [{ lowerCase: "b", upperCase: "B" }] },
        { width: 0.1, chars: [{ lowerCase: "n", upperCase: "N" }] },
        { width: 0.1, chars: [{ lowerCase: "m", upperCase: "M" }] },
        { width: 0.15, command: "backspace", chars: [{ icon: "backspace" }] }
      ],
      [
        { width: 0.2, command: "switch", chars: [{ lowerCase: ".?12" }] },
        { width: 0.1, chars: [{ lowerCase: "," }] },
        { width: 0.4, command: "space", chars: [{ icon: "space" }] },
        { width: 0.1, chars: [{ lowerCase: "." }] },
        { width: 0.2, command: "enter", chars: [{ icon: "enter" }] }
      ]
    ],
    [
      [
        { width: 0.1, chars: [{ lowerCase: "1" }] },
        { width: 0.1, chars: [{ lowerCase: "2" }] },
        { width: 0.1, chars: [{ lowerCase: "3" }] },
        { width: 0.1, chars: [{ lowerCase: "4" }] },
        { width: 0.1, chars: [{ lowerCase: "5" }] },
        { width: 0.1, chars: [{ lowerCase: "6" }] },
        { width: 0.1, chars: [{ lowerCase: "7" }] },
        { width: 0.1, chars: [{ lowerCase: "8" }] },
        { width: 0.1, chars: [{ lowerCase: "9" }] },
        { width: 0.1, chars: [{ lowerCase: "0" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "@" }] },
        { width: 0.1, chars: [{ lowerCase: "#" }] },
        { width: 0.1, chars: [{ lowerCase: "|" }] },
        { width: 0.1, chars: [{ lowerCase: "_" }] },
        { width: 0.1, chars: [{ lowerCase: "&" }] },
        { width: 0.1, chars: [{ lowerCase: "-" }] },
        { width: 0.1, chars: [{ lowerCase: "+" }] },
        { width: 0.1, chars: [{ lowerCase: "(" }] },
        { width: 0.1, chars: [{ lowerCase: ")" }] },
        { width: 0.1, chars: [{ lowerCase: "/" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "=" }] },
        { width: 0.1, chars: [{ lowerCase: "*" }] },
        { width: 0.1, chars: [{ lowerCase: '"' }] },
        { width: 0.1, chars: [{ lowerCase: "'" }] },
        { width: 0.1, chars: [{ lowerCase: ":" }] },
        { width: 0.1, chars: [{ lowerCase: ";" }] },
        { width: 0.1, chars: [{ lowerCase: "!" }] },
        { width: 0.1, chars: [{ lowerCase: "?" }] },
        { width: 0.2, command: "backspace", chars: [{ icon: "backspace" }] }
      ],
      [
        { width: 0.2, command: "switch", chars: [{ lowerCase: ".?12" }] },
        { width: 0.1, chars: [{ lowerCase: "," }] },
        { width: 0.4, command: "space", chars: [{ icon: "space" }] },
        { width: 0.1, chars: [{ lowerCase: "." }] },
        { width: 0.2, command: "enter", chars: [{ icon: "enter" }] }
      ]
    ]
  ],
  ////////////////////////////////////////////////////////////
  ru: [
    [
      [
        { width: 1 / 12, chars: [{ lowerCase: "й", upperCase: "Й" }, { lowerCase: "q", upperCase: "Q" }] },
        { width: 1 / 12, chars: [{ lowerCase: "ц", upperCase: "Ц" }, { lowerCase: "w", upperCase: "W" }] },
        { width: 1 / 12, chars: [{ lowerCase: "у", upperCase: "У" }, { lowerCase: "e", upperCase: "E" }] },
        { width: 1 / 12, chars: [{ lowerCase: "к", upperCase: "К" }, { lowerCase: "r", upperCase: "R" }] },
        { width: 1 / 12, chars: [{ lowerCase: "е", upperCase: "Е" }, { lowerCase: "t", upperCase: "T" }] },
        { width: 1 / 12, chars: [{ lowerCase: "н", upperCase: "Н" }, { lowerCase: "y", upperCase: "Y" }] },
        { width: 1 / 12, chars: [{ lowerCase: "г", upperCase: "Г" }, { lowerCase: "u", upperCase: "U" }] },
        { width: 1 / 12, chars: [{ lowerCase: "ш", upperCase: "Ш" }, { lowerCase: "i", upperCase: "I" }] },
        { width: 1 / 12, chars: [{ lowerCase: "щ", upperCase: "Щ" }, { lowerCase: "o", upperCase: "O" }] },
        { width: 1 / 12, chars: [{ lowerCase: "з", upperCase: "З" }, { lowerCase: "p", upperCase: "P" }] },
        { width: 1 / 12, chars: [{ lowerCase: "х", upperCase: "Х" }, { lowerCase: "{", upperCase: "[" }] },
        { width: 1 / 12, chars: [{ lowerCase: "ъ", upperCase: "Ъ" }, { lowerCase: "}", upperCase: "]" }] }
      ],
      [
        { width: 1 / 12, chars: [{ lowerCase: "ф", upperCase: "Ф" }, { lowerCase: "a", upperCase: "A" }] },
        { width: 1 / 12, chars: [{ lowerCase: "ы", upperCase: "Ы" }, { lowerCase: "s", upperCase: "S" }] },
        { width: 1 / 12, chars: [{ lowerCase: "в", upperCase: "В" }, { lowerCase: "d", upperCase: "D" }] },
        { width: 1 / 12, chars: [{ lowerCase: "а", upperCase: "А" }, { lowerCase: "f", upperCase: "F" }] },
        { width: 1 / 12, chars: [{ lowerCase: "п", upperCase: "П" }, { lowerCase: "g", upperCase: "G" }] },
        { width: 1 / 12, chars: [{ lowerCase: "р", upperCase: "Р" }, { lowerCase: "h", upperCase: "H" }] },
        { width: 1 / 12, chars: [{ lowerCase: "о", upperCase: "О" }, { lowerCase: "j", upperCase: "J" }] },
        { width: 1 / 12, chars: [{ lowerCase: "л", upperCase: "Л" }, { lowerCase: "k", upperCase: "K" }] },
        { width: 1 / 12, chars: [{ lowerCase: "д", upperCase: "Д" }, { lowerCase: "l", upperCase: "L" }] },
        { width: 1 / 12, chars: [{ lowerCase: "ж", upperCase: "Ж" }, { lowerCase: ":", upperCase: ";" }] },
        { width: 1 / 12, chars: [{ lowerCase: "э", upperCase: "Э" }, { lowerCase: '"', upperCase: "'" }] },
        { width: 1 / 12, chars: [{ lowerCase: "ё", upperCase: "Ё" }, { lowerCase: "|", upperCase: "\\" }] }
      ],
      [
        { width: 1.5 / 12, command: "shift", chars: [{ icon: "shift" }] },
        { width: 1 / 12, chars: [{ lowerCase: "я", upperCase: "Я" }, { lowerCase: "z", upperCase: "Z" }] },
        { width: 1 / 12, chars: [{ lowerCase: "ч", upperCase: "Ч" }, { lowerCase: "x", upperCase: "X" }] },
        { width: 1 / 12, chars: [{ lowerCase: "с", upperCase: "С" }, { lowerCase: "c", upperCase: "C" }] },
        { width: 1 / 12, chars: [{ lowerCase: "м", upperCase: "М" }, { lowerCase: "v", upperCase: "V" }] },
        { width: 1 / 12, chars: [{ lowerCase: "и", upperCase: "И" }, { lowerCase: "b", upperCase: "B" }] },
        { width: 1 / 12, chars: [{ lowerCase: "т", upperCase: "Т" }, { lowerCase: "n", upperCase: "N" }] },
        { width: 1 / 12, chars: [{ lowerCase: "ь", upperCase: "Ь" }, { lowerCase: "m", upperCase: "M" }] },
        { width: 1 / 12, chars: [{ lowerCase: "б", upperCase: "Б" }, { lowerCase: ",", upperCase: "" }] },
        { width: 1 / 12, chars: [{ lowerCase: "ю", upperCase: "Ю" }, { lowerCase: ".", upperCase: "" }] },
        { width: 1.5 / 12, command: "backspace", chars: [{ icon: "backspace" }] }
      ],
      [
        { width: 0.15, command: "switch-set", chars: [{ lowerCase: "eng" }] },
        { width: 0.15, command: "switch", chars: [{ lowerCase: ".?12" }] },
        { width: 0.4, command: "space", chars: [{ icon: "space" }] },
        { width: 0.1, chars: [{ lowerCase: "?" }] },
        { width: 0.2, command: "enter", chars: [{ icon: "enter" }] }
      ]
    ],
    [
      [
        { width: 0.1, chars: [{ lowerCase: "1" }] },
        { width: 0.1, chars: [{ lowerCase: "2" }] },
        { width: 0.1, chars: [{ lowerCase: "3" }] },
        { width: 0.1, chars: [{ lowerCase: "4" }] },
        { width: 0.1, chars: [{ lowerCase: "5" }] },
        { width: 0.1, chars: [{ lowerCase: "6" }] },
        { width: 0.1, chars: [{ lowerCase: "7" }] },
        { width: 0.1, chars: [{ lowerCase: "8" }] },
        { width: 0.1, chars: [{ lowerCase: "9" }] },
        { width: 0.1, chars: [{ lowerCase: "0" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "@" }] },
        { width: 0.1, chars: [{ lowerCase: "#" }] },
        { width: 0.1, chars: [{ lowerCase: "|" }] },
        { width: 0.1, chars: [{ lowerCase: "_" }] },
        { width: 0.1, chars: [{ lowerCase: "&" }] },
        { width: 0.1, chars: [{ lowerCase: "-" }] },
        { width: 0.1, chars: [{ lowerCase: "+" }] },
        { width: 0.1, chars: [{ lowerCase: "(" }] },
        { width: 0.1, chars: [{ lowerCase: ")" }] },
        { width: 0.1, chars: [{ lowerCase: "/" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "=" }] },
        { width: 0.1, chars: [{ lowerCase: "*" }] },
        { width: 0.1, chars: [{ lowerCase: '"' }] },
        { width: 0.1, chars: [{ lowerCase: "'" }] },
        { width: 0.1, chars: [{ lowerCase: ":" }] },
        { width: 0.1, chars: [{ lowerCase: ";" }] },
        { width: 0.1, chars: [{ lowerCase: "!" }] },
        { width: 0.1, chars: [{ lowerCase: "?" }] },
        { width: 0.2, command: "backspace", chars: [{ icon: "backspace" }] }
      ],
      [
        { width: 0.3, command: "switch", chars: [{ lowerCase: "АБВ" }] },
        { width: 0.4, command: "space", chars: [{ icon: "space" }] },
        { width: 0.1, chars: [{ lowerCase: "." }] },
        { width: 0.2, command: "enter", chars: [{ icon: "enter" }] }
      ]
    ]
  ],
  /////////////////////////////////////////////////////////
  de: [
    [
      [
        { width: 1 / 11, chars: [{ lowerCase: "q", upperCase: "Q" }] },
        { width: 1 / 11, chars: [{ lowerCase: "w", upperCase: "W" }] },
        { width: 1 / 11, chars: [{ lowerCase: "e", upperCase: "E" }] },
        { width: 1 / 11, chars: [{ lowerCase: "r", upperCase: "R" }] },
        { width: 1 / 11, chars: [{ lowerCase: "t", upperCase: "T" }] },
        { width: 1 / 11, chars: [{ lowerCase: "z", upperCase: "Z" }] },
        { width: 1 / 11, chars: [{ lowerCase: "u", upperCase: "U" }] },
        { width: 1 / 11, chars: [{ lowerCase: "i", upperCase: "I" }] },
        { width: 1 / 11, chars: [{ lowerCase: "o", upperCase: "O" }] },
        { width: 1 / 11, chars: [{ lowerCase: "p", upperCase: "P" }] },
        { width: 1 / 11, chars: [{ lowerCase: "ü", upperCase: "Ü" }] }
      ],
      [
        { width: 1 / 11, chars: [{ lowerCase: "a", upperCase: "A" }] },
        { width: 1 / 11, chars: [{ lowerCase: "s", upperCase: "S" }] },
        { width: 1 / 11, chars: [{ lowerCase: "d", upperCase: "D" }] },
        { width: 1 / 11, chars: [{ lowerCase: "f", upperCase: "F" }] },
        { width: 1 / 11, chars: [{ lowerCase: "g", upperCase: "G" }] },
        { width: 1 / 11, chars: [{ lowerCase: "h", upperCase: "H" }] },
        { width: 1 / 11, chars: [{ lowerCase: "j", upperCase: "J" }] },
        { width: 1 / 11, chars: [{ lowerCase: "k", upperCase: "K" }] },
        { width: 1 / 11, chars: [{ lowerCase: "l", upperCase: "L" }] },
        { width: 1 / 11, chars: [{ lowerCase: "ö", upperCase: "Ö" }] },
        { width: 1 / 11, chars: [{ lowerCase: "ä", upperCase: "Ä" }] }
      ],
      [
        { width: 2 / 11, command: "shift", chars: [{ icon: "shift" }] },
        { width: 1 / 11, chars: [{ lowerCase: "y", upperCase: "Y" }] },
        { width: 1 / 11, chars: [{ lowerCase: "x", upperCase: "X" }] },
        { width: 1 / 11, chars: [{ lowerCase: "c", upperCase: "C" }] },
        { width: 1 / 11, chars: [{ lowerCase: "v", upperCase: "V" }] },
        { width: 1 / 11, chars: [{ lowerCase: "b", upperCase: "B" }] },
        { width: 1 / 11, chars: [{ lowerCase: "n", upperCase: "N" }] },
        { width: 1 / 11, chars: [{ lowerCase: "m", upperCase: "M" }] },
        { width: 2 / 11, command: "backspace", chars: [{ icon: "backspace" }] }
      ],
      [
        { width: 0.2, command: "switch", chars: [{ lowerCase: ".?12" }] },
        { width: 0.1, chars: [{ lowerCase: "," }] },
        { width: 0.4, command: "space", chars: [{ icon: "space" }] },
        { width: 0.1, chars: [{ lowerCase: "." }] },
        { width: 0.2, command: "enter", chars: [{ icon: "enter" }] }
      ]
    ],
    [
      [
        { width: 0.1, chars: [{ lowerCase: "1" }] },
        { width: 0.1, chars: [{ lowerCase: "2" }] },
        { width: 0.1, chars: [{ lowerCase: "3" }] },
        { width: 0.1, chars: [{ lowerCase: "4" }] },
        { width: 0.1, chars: [{ lowerCase: "5" }] },
        { width: 0.1, chars: [{ lowerCase: "6" }] },
        { width: 0.1, chars: [{ lowerCase: "7" }] },
        { width: 0.1, chars: [{ lowerCase: "8" }] },
        { width: 0.1, chars: [{ lowerCase: "9" }] },
        { width: 0.1, chars: [{ lowerCase: "0" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "@" }] },
        { width: 0.1, chars: [{ lowerCase: "#" }] },
        { width: 0.1, chars: [{ lowerCase: "|" }] },
        { width: 0.1, chars: [{ lowerCase: "_" }] },
        { width: 0.1, chars: [{ lowerCase: "&" }] },
        { width: 0.1, chars: [{ lowerCase: "-" }] },
        { width: 0.1, chars: [{ lowerCase: "+" }] },
        { width: 0.1, chars: [{ lowerCase: "(" }] },
        { width: 0.1, chars: [{ lowerCase: ")" }] },
        { width: 0.1, chars: [{ lowerCase: "/" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "=" }] },
        { width: 0.1, chars: [{ lowerCase: "*" }] },
        { width: 0.1, chars: [{ lowerCase: '"' }] },
        { width: 0.1, chars: [{ lowerCase: "'" }] },
        { width: 0.1, chars: [{ lowerCase: ":" }] },
        { width: 0.1, chars: [{ lowerCase: ";" }] },
        { width: 0.1, chars: [{ lowerCase: "!" }] },
        { width: 0.1, chars: [{ lowerCase: "?" }] },
        { width: 0.2, command: "backspace", chars: [{ icon: "backspace" }] }
      ],
      [
        { width: 0.2, command: "switch", chars: [{ lowerCase: ".?12" }] },
        { width: 0.1, chars: [{ lowerCase: "," }] },
        { width: 0.4, command: "space", chars: [{ icon: "space" }] },
        { width: 0.1, chars: [{ lowerCase: "." }] },
        { width: 0.2, command: "enter", chars: [{ icon: "enter" }] }
      ]
    ]
  ],
  ///////////////////////////////////////////////////////////
  es: [
    [
      [
        { width: 0.1, chars: [{ lowerCase: "q", upperCase: "Q" }] },
        { width: 0.1, chars: [{ lowerCase: "w", upperCase: "W" }] },
        { width: 0.1, chars: [{ lowerCase: "e", upperCase: "E" }] },
        { width: 0.1, chars: [{ lowerCase: "r", upperCase: "R" }] },
        { width: 0.1, chars: [{ lowerCase: "t", upperCase: "T" }] },
        { width: 0.1, chars: [{ lowerCase: "y", upperCase: "Y" }] },
        { width: 0.1, chars: [{ lowerCase: "u", upperCase: "U" }] },
        { width: 0.1, chars: [{ lowerCase: "i", upperCase: "I" }] },
        { width: 0.1, chars: [{ lowerCase: "o", upperCase: "O" }] },
        { width: 0.1, chars: [{ lowerCase: "p", upperCase: "P" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "a", upperCase: "A" }] },
        { width: 0.1, chars: [{ lowerCase: "s", upperCase: "S" }] },
        { width: 0.1, chars: [{ lowerCase: "d", upperCase: "D" }] },
        { width: 0.1, chars: [{ lowerCase: "f", upperCase: "F" }] },
        { width: 0.1, chars: [{ lowerCase: "g", upperCase: "G" }] },
        { width: 0.1, chars: [{ lowerCase: "h", upperCase: "H" }] },
        { width: 0.1, chars: [{ lowerCase: "j", upperCase: "J" }] },
        { width: 0.1, chars: [{ lowerCase: "k", upperCase: "K" }] },
        { width: 0.1, chars: [{ lowerCase: "l", upperCase: "L" }] },
        { width: 0.1, chars: [{ lowerCase: "ñ", upperCase: "Ñ" }] }
      ],
      [
        { width: 0.15, command: "shift", chars: [{ icon: "shift" }] },
        { width: 0.1, chars: [{ lowerCase: "z", upperCase: "Z" }] },
        { width: 0.1, chars: [{ lowerCase: "x", upperCase: "X" }] },
        { width: 0.1, chars: [{ lowerCase: "c", upperCase: "C" }] },
        { width: 0.1, chars: [{ lowerCase: "v", upperCase: "V" }] },
        { width: 0.1, chars: [{ lowerCase: "b", upperCase: "B" }] },
        { width: 0.1, chars: [{ lowerCase: "n", upperCase: "N" }] },
        { width: 0.1, chars: [{ lowerCase: "m", upperCase: "M" }] },
        { width: 0.15, command: "backspace", chars: [{ icon: "backspace" }] }
      ],
      [
        { width: 0.2, command: "switch", chars: [{ lowerCase: ".?12" }] },
        { width: 0.1, chars: [{ lowerCase: "," }] },
        { width: 0.4, command: "space", chars: [{ icon: "space" }] },
        { width: 0.1, chars: [{ lowerCase: "." }] },
        { width: 0.2, command: "enter", chars: [{ icon: "enter" }] }
      ]
    ],
    [
      [
        { width: 0.1, chars: [{ lowerCase: "1" }] },
        { width: 0.1, chars: [{ lowerCase: "2" }] },
        { width: 0.1, chars: [{ lowerCase: "3" }] },
        { width: 0.1, chars: [{ lowerCase: "4" }] },
        { width: 0.1, chars: [{ lowerCase: "5" }] },
        { width: 0.1, chars: [{ lowerCase: "6" }] },
        { width: 0.1, chars: [{ lowerCase: "7" }] },
        { width: 0.1, chars: [{ lowerCase: "8" }] },
        { width: 0.1, chars: [{ lowerCase: "9" }] },
        { width: 0.1, chars: [{ lowerCase: "0" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "@" }] },
        { width: 0.1, chars: [{ lowerCase: "#" }] },
        { width: 0.1, chars: [{ lowerCase: "|" }] },
        { width: 0.1, chars: [{ lowerCase: "_" }] },
        { width: 0.1, chars: [{ lowerCase: "&" }] },
        { width: 0.1, chars: [{ lowerCase: "-" }] },
        { width: 0.1, chars: [{ lowerCase: "+" }] },
        { width: 0.1, chars: [{ lowerCase: "(" }] },
        { width: 0.1, chars: [{ lowerCase: ")" }] },
        { width: 0.1, chars: [{ lowerCase: "/" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "=" }] },
        { width: 0.1, chars: [{ lowerCase: "*" }] },
        { width: 0.1, chars: [{ lowerCase: '"' }] },
        { width: 0.1, chars: [{ lowerCase: "'" }] },
        { width: 0.1, chars: [{ lowerCase: ":" }] },
        { width: 0.1, chars: [{ lowerCase: ";" }] },
        { width: 0.1, chars: [{ lowerCase: "!" }] },
        { width: 0.1, chars: [{ lowerCase: "?" }] },
        { width: 0.2, command: "backspace", chars: [{ icon: "backspace" }] }
      ],
      [
        { width: 0.2, command: "switch", chars: [{ lowerCase: ".?12" }] },
        { width: 0.1, chars: [{ lowerCase: "," }] },
        { width: 0.4, command: "space", chars: [{ icon: "space" }] },
        { width: 0.1, chars: [{ lowerCase: "." }] },
        { width: 0.2, command: "enter", chars: [{ icon: "enter" }] }
      ]
    ]
  ],
  //////////////////////////////////////////////////////////////////////
  el: [
    [
      [
        { width: 0.1, chars: [{ lowerCase: ";", upperCase: ":" }, { lowerCase: "q", upperCase: "Q" }] },
        { width: 0.1, chars: [{ lowerCase: "ς", upperCase: "ς" }, { lowerCase: "w", upperCase: "W" }] },
        { width: 0.1, chars: [{ lowerCase: "ε", upperCase: "Ε" }, { lowerCase: "e", upperCase: "E" }] },
        { width: 0.1, chars: [{ lowerCase: "ρ", upperCase: "Ρ" }, { lowerCase: "r", upperCase: "R" }] },
        { width: 0.1, chars: [{ lowerCase: "τ", upperCase: "Τ" }, { lowerCase: "t", upperCase: "T" }] },
        { width: 0.1, chars: [{ lowerCase: "υ", upperCase: "Υ" }, { lowerCase: "y", upperCase: "Y" }] },
        { width: 0.1, chars: [{ lowerCase: "θ", upperCase: "Θ" }, { lowerCase: "u", upperCase: "U" }] },
        { width: 0.1, chars: [{ lowerCase: "ι", upperCase: "Ι" }, { lowerCase: "i", upperCase: "I" }] },
        { width: 0.1, chars: [{ lowerCase: "ο", upperCase: "Ο" }, { lowerCase: "o", upperCase: "O" }] },
        { width: 0.1, chars: [{ lowerCase: "π", upperCase: "Π" }, { lowerCase: "p", upperCase: "P" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "α", upperCase: "Α" }, { lowerCase: "a", upperCase: "A" }] },
        { width: 0.1, chars: [{ lowerCase: "σ", upperCase: "Σ" }, { lowerCase: "s", upperCase: "S" }] },
        { width: 0.1, chars: [{ lowerCase: "δ", upperCase: "Δ" }, { lowerCase: "d", upperCase: "D" }] },
        { width: 0.1, chars: [{ lowerCase: "φ", upperCase: "Φ" }, { lowerCase: "f", upperCase: "F" }] },
        { width: 0.1, chars: [{ lowerCase: "γ", upperCase: "Γ" }, { lowerCase: "g", upperCase: "G" }] },
        { width: 0.1, chars: [{ lowerCase: "η", upperCase: "Η" }, { lowerCase: "h", upperCase: "H" }] },
        { width: 0.1, chars: [{ lowerCase: "ξ", upperCase: "Ξ" }, { lowerCase: "j", upperCase: "J" }] },
        { width: 0.1, chars: [{ lowerCase: "κ", upperCase: "Κ" }, { lowerCase: "k", upperCase: "K" }] },
        { width: 0.1, chars: [{ lowerCase: "λ", upperCase: "Λ" }, { lowerCase: "l", upperCase: "L" }] }
      ],
      [
        { width: 0.15, command: "shift", chars: [{ icon: "shift" }] },
        { width: 0.1, chars: [{ lowerCase: "ζ", upperCase: "Ζ" }, { lowerCase: "z", upperCase: "Z" }] },
        { width: 0.1, chars: [{ lowerCase: "χ", upperCase: "Χ" }, { lowerCase: "x", upperCase: "X" }] },
        { width: 0.1, chars: [{ lowerCase: "ψ", upperCase: "Ψ" }, { lowerCase: "c", upperCase: "C" }] },
        { width: 0.1, chars: [{ lowerCase: "ω", upperCase: "Ω" }, { lowerCase: "v", upperCase: "V" }] },
        { width: 0.1, chars: [{ lowerCase: "β", upperCase: "Β" }, { lowerCase: "b", upperCase: "B" }] },
        { width: 0.1, chars: [{ lowerCase: "ν", upperCase: "Ν" }, { lowerCase: "n", upperCase: "N" }] },
        { width: 0.1, chars: [{ lowerCase: "μ", upperCase: "Μ" }, { lowerCase: "m", upperCase: "M" }] },
        { width: 0.15, command: "backspace", chars: [{ icon: "backspace" }] }
      ],
      [
        { width: 0.15, command: "switch-set", chars: [{ lowerCase: "eng" }] },
        { width: 0.15, command: "switch", chars: [{ lowerCase: ".?12" }] },
        { width: 0.4, command: "space", chars: [{ icon: "space" }] },
        { width: 0.1, chars: [{ lowerCase: "?" }] },
        { width: 0.2, command: "enter", chars: [{ icon: "enter" }] }
      ]
    ],
    [
      [
        { width: 0.1, chars: [{ lowerCase: "1" }] },
        { width: 0.1, chars: [{ lowerCase: "2" }] },
        { width: 0.1, chars: [{ lowerCase: "3" }] },
        { width: 0.1, chars: [{ lowerCase: "4" }] },
        { width: 0.1, chars: [{ lowerCase: "5" }] },
        { width: 0.1, chars: [{ lowerCase: "6" }] },
        { width: 0.1, chars: [{ lowerCase: "7" }] },
        { width: 0.1, chars: [{ lowerCase: "8" }] },
        { width: 0.1, chars: [{ lowerCase: "9" }] },
        { width: 0.1, chars: [{ lowerCase: "0" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "@" }] },
        { width: 0.1, chars: [{ lowerCase: "#" }] },
        { width: 0.1, chars: [{ lowerCase: "|" }] },
        { width: 0.1, chars: [{ lowerCase: "_" }] },
        { width: 0.1, chars: [{ lowerCase: "&" }] },
        { width: 0.1, chars: [{ lowerCase: "-" }] },
        { width: 0.1, chars: [{ lowerCase: "+" }] },
        { width: 0.1, chars: [{ lowerCase: "(" }] },
        { width: 0.1, chars: [{ lowerCase: ")" }] },
        { width: 0.1, chars: [{ lowerCase: "/" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "=" }] },
        { width: 0.1, chars: [{ lowerCase: "*" }] },
        { width: 0.1, chars: [{ lowerCase: '"' }] },
        { width: 0.1, chars: [{ lowerCase: "'" }] },
        { width: 0.1, chars: [{ lowerCase: ":" }] },
        { width: 0.1, chars: [{ lowerCase: ";" }] },
        { width: 0.1, chars: [{ lowerCase: "!" }] },
        { width: 0.1, chars: [{ lowerCase: "?" }] },
        { width: 0.2, command: "backspace", chars: [{ icon: "backspace" }] }
      ],
      [
        { width: 0.2, command: "switch", chars: [{ lowerCase: ".?12" }] },
        { width: 0.1, chars: [{ lowerCase: "," }] },
        { width: 0.4, command: "space", chars: [{ icon: "space" }] },
        { width: 0.1, chars: [{ lowerCase: "." }] },
        { width: 0.2, command: "enter", chars: [{ icon: "enter" }] }
      ]
    ]
  ],
  ////////////////////////////////////////////////////////////////////////////////
  nord: [
    [
      [
        { width: 1 / 11, chars: [{ lowerCase: "q", upperCase: "Q" }] },
        { width: 1 / 11, chars: [{ lowerCase: "w", upperCase: "W" }] },
        { width: 1 / 11, chars: [{ lowerCase: "e", upperCase: "E" }] },
        { width: 1 / 11, chars: [{ lowerCase: "r", upperCase: "R" }] },
        { width: 1 / 11, chars: [{ lowerCase: "t", upperCase: "T" }] },
        { width: 1 / 11, chars: [{ lowerCase: "y", upperCase: "Y" }] },
        { width: 1 / 11, chars: [{ lowerCase: "u", upperCase: "U" }] },
        { width: 1 / 11, chars: [{ lowerCase: "i", upperCase: "I" }] },
        { width: 1 / 11, chars: [{ lowerCase: "o", upperCase: "O" }] },
        { width: 1 / 11, chars: [{ lowerCase: "p", upperCase: "P" }] },
        { width: 1 / 11, chars: [{ lowerCase: "å", upperCase: "Å" }] }
      ],
      [
        { width: 1 / 11, chars: [{ lowerCase: "a", upperCase: "A" }] },
        { width: 1 / 11, chars: [{ lowerCase: "s", upperCase: "S" }] },
        { width: 1 / 11, chars: [{ lowerCase: "d", upperCase: "D" }] },
        { width: 1 / 11, chars: [{ lowerCase: "f", upperCase: "F" }] },
        { width: 1 / 11, chars: [{ lowerCase: "g", upperCase: "G" }] },
        { width: 1 / 11, chars: [{ lowerCase: "h", upperCase: "H" }] },
        { width: 1 / 11, chars: [{ lowerCase: "j", upperCase: "J" }] },
        { width: 1 / 11, chars: [{ lowerCase: "k", upperCase: "K" }] },
        { width: 1 / 11, chars: [{ lowerCase: "l", upperCase: "L" }] },
        { width: 1 / 11, chars: [{ lowerCase: "æ", upperCase: "Æ" }] },
        { width: 1 / 11, chars: [{ lowerCase: "ø", upperCase: "Ø" }] }
      ],
      [
        { width: 2 / 11, command: "shift", chars: [{ icon: "shift" }] },
        { width: 1 / 11, chars: [{ lowerCase: "z", upperCase: "Z" }] },
        { width: 1 / 11, chars: [{ lowerCase: "x", upperCase: "X" }] },
        { width: 1 / 11, chars: [{ lowerCase: "c", upperCase: "C" }] },
        { width: 1 / 11, chars: [{ lowerCase: "v", upperCase: "V" }] },
        { width: 1 / 11, chars: [{ lowerCase: "b", upperCase: "B" }] },
        { width: 1 / 11, chars: [{ lowerCase: "n", upperCase: "N" }] },
        { width: 1 / 11, chars: [{ lowerCase: "m", upperCase: "M" }] },
        { width: 2 / 11, command: "backspace", chars: [{ icon: "backspace" }] }
      ],
      [
        { width: 0.2, command: "switch", chars: [{ lowerCase: ".?12" }] },
        { width: 0.1, chars: [{ lowerCase: "," }] },
        { width: 0.4, command: "space", chars: [{ icon: "space" }] },
        { width: 0.1, chars: [{ lowerCase: "." }] },
        { width: 0.2, command: "enter", chars: [{ icon: "enter" }] }
      ]
    ],
    [
      [
        { width: 0.1, chars: [{ lowerCase: "1" }] },
        { width: 0.1, chars: [{ lowerCase: "2" }] },
        { width: 0.1, chars: [{ lowerCase: "3" }] },
        { width: 0.1, chars: [{ lowerCase: "4" }] },
        { width: 0.1, chars: [{ lowerCase: "5" }] },
        { width: 0.1, chars: [{ lowerCase: "6" }] },
        { width: 0.1, chars: [{ lowerCase: "7" }] },
        { width: 0.1, chars: [{ lowerCase: "8" }] },
        { width: 0.1, chars: [{ lowerCase: "9" }] },
        { width: 0.1, chars: [{ lowerCase: "0" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "@" }] },
        { width: 0.1, chars: [{ lowerCase: "#" }] },
        { width: 0.1, chars: [{ lowerCase: "|" }] },
        { width: 0.1, chars: [{ lowerCase: "_" }] },
        { width: 0.1, chars: [{ lowerCase: "&" }] },
        { width: 0.1, chars: [{ lowerCase: "-" }] },
        { width: 0.1, chars: [{ lowerCase: "+" }] },
        { width: 0.1, chars: [{ lowerCase: "(" }] },
        { width: 0.1, chars: [{ lowerCase: ")" }] },
        { width: 0.1, chars: [{ lowerCase: "/" }] }
      ],
      [
        { width: 0.1, chars: [{ lowerCase: "=" }] },
        { width: 0.1, chars: [{ lowerCase: "*" }] },
        { width: 0.1, chars: [{ lowerCase: '"' }] },
        { width: 0.1, chars: [{ lowerCase: "'" }] },
        { width: 0.1, chars: [{ lowerCase: ":" }] },
        { width: 0.1, chars: [{ lowerCase: ";" }] },
        { width: 0.1, chars: [{ lowerCase: "!" }] },
        { width: 0.1, chars: [{ lowerCase: "?" }] },
        { width: 0.2, command: "backspace", chars: [{ icon: "backspace" }] }
      ],
      [
        { width: 0.2, command: "switch", chars: [{ lowerCase: ".?12" }] },
        { width: 0.1, chars: [{ lowerCase: "," }] },
        { width: 0.4, command: "space", chars: [{ icon: "space" }] },
        { width: 0.1, chars: [{ lowerCase: "." }] },
        { width: 0.2, command: "enter", chars: [{ icon: "enter" }] }
      ]
    ]
  ]
}, S = new E(), U = k.withBase(b)(
  g,
  x
);
class R extends U {
  constructor(a) {
    const e = a ?? {};
    e.width || (e.width = 1), e.height || (e.height = 0.4), e.margin || (e.margin = 3e-3), e.padding || (e.padding = 0.01);
    super(e);
    c(this, "currentPanel", 0);
    c(this, "isLowerCase", !0);
    c(this, "charsetCount", 1);
    c(this, "keys", []);
    c(this, "panels", []);
    this.currentPanel = 0, this.isLowerCase = !0, this.charsetCount = 1;
    let s;
    const w = e.language || (typeof navigator < "u" ? navigator.language : void 0);
    if (w)
      switch (w) {
        case "fr":
        case "fr-CH":
        case "fr-CA":
          s = i.fr;
          break;
        case "ru":
          this.charsetCount = 2, s = i.ru;
          break;
        case "de":
        case "de-DE":
        case "de-AT":
        case "de-LI":
        case "de-CH":
          s = i.de;
          break;
        case "es":
        case "es-419":
        case "es-AR":
        case "es-CL":
        case "es-CO":
        case "es-ES":
        case "es-CR":
        case "es-US":
        case "es-HN":
        case "es-MX":
        case "es-PE":
        case "es-UY":
        case "es-VE":
          s = i.es;
          break;
        case "el":
          this.charsetCount = 2, s = i.el;
          break;
        case "nord":
          s = i.nord;
          break;
        default:
          s = i.eng;
          break;
      }
    else
      s = i.eng;
    this.keys = [], this.panels = s.map((d) => {
      const p = e.height / d.length - e.margin * 2, o = new u({
        width: e.width + e.padding * 2,
        height: e.height + e.padding * 2,
        offset: 0,
        padding: e.padding,
        fontFamily: e.fontFamily,
        fontTexture: e.fontTexture,
        backgroundColor: e.backgroundColor,
        backgroundOpacity: e.backgroundOpacity
      });
      return o.charset = 0, o.add(...d.map((T) => {
        const n = new u({
          width: e.width,
          height: p,
          margin: e.margin,
          contentDirection: "row",
          justifyContent: "center"
        });
        n.frame.visible = !1;
        const m = [];
        return T.forEach((l) => {
          const t = new u({
            width: e.width * l.width - e.margin * 2,
            height: p,
            margin: e.margin,
            justifyContent: "center",
            offset: 0
          }), C = l.chars[o.charset]?.lowerCase || l.chars[o.charset]?.icon || "undif";
          if (C === "enter" && e.enterTexture || C === "shift" && e.shiftTexture || C === "backspace" && e.backspaceTexture) {
            const B = (() => {
              switch (C) {
                case "backspace":
                  return e.backspaceTexture;
                case "enter":
                  return e.enterTexture;
                case "shift":
                  return e.shiftTexture;
                default:
                  console.warn("There is no icon image for this key");
                  return;
              }
            })();
            S.load(B, (P) => {
              t.add(
                new D({
                  width: t.width * 0.65,
                  height: t.height * 0.65,
                  backgroundSize: "contain",
                  backgroundTexture: P
                })
              );
            });
          } else
            t.add(
              new A({
                content: C,
                offset: 0
              })
            );
          t.type = "Key", t.info = l, t.info.input = C, t.panel = o, m.push(t), this.keys.push(t);
        }), n.add(...m), n;
      })), o;
    }), this.add(this.panels[0]), this.set(e);
  }
  /**
   * Used to switch to an entirely different panel of this keyboard,
   * with potentially a completely different layout
   */
  setNextPanel() {
    this.panels.forEach((a) => {
      this.remove(a);
    }), this.currentPanel = (this.currentPanel + 1) % this.panels.length, this.add(this.panels[this.currentPanel]), this.update(!0, !0, !0);
  }
  /*
   * Used to change the keys charset. Some layout support this,
   * like the Russian or Greek keyboard, to be able to switch to
   * English layout when necessary
   */
  setNextCharset() {
    const a = this.panels[this.currentPanel];
    a.charset = (a.charset + 1) % this.charsetCount, this.keys.forEach((e) => {
      if (!a.getObjectById(e.id)) return;
      const w = e.info.chars[e.panel.charset] || e.info.chars[0], d = this.isLowerCase || !w.upperCase ? w.lowerCase : w.upperCase;
      if (!e.childrenTexts.length) return;
      const p = e.childrenTexts[0];
      e.info.input = d, p.set({
        content: d
      }), p.update(!0, !0, !0);
    });
  }
  /** Toggle case for characters that support it. */
  toggleCase() {
    this.isLowerCase = !this.isLowerCase, this.keys.forEach((a) => {
      const e = a.info.chars[a.panel.charset] || a.info.chars[0], s = this.isLowerCase || !e.upperCase ? e.lowerCase : e.upperCase;
      if (!a.childrenTexts.length) return;
      const w = a.childrenTexts[0];
      a.info.input = s, w.set({
        content: s
      }), w.update(!0, !0, !0);
    });
  }
  ////////////
  //  UPDATE
  ////////////
  parseParams() {
  }
  updateLayout() {
  }
  updateInner() {
  }
}
function X(h, r, a, e) {
  h.load(r, (s) => {
    s.minFilter = O, a.set({ backgroundTexture: s, backgroundOpacity: 1, backgroundSize: "stretch" });
    const w = s.image.width / s.image.height;
    a.userData.aspect = w, e?.(w);
  });
}
function J(h, r = 1) {
  return h.userData.aspect ?? r;
}
function V(h, r = 1) {
  let a = r;
  return {
    get value() {
      return a;
    },
    set value(e) {
      a = e, h.set({ backgroundOpacity: e });
    }
  };
}
const G = () => v.update();
export {
  Z as AlignItems,
  u as Block,
  _ as ContentDirection,
  $ as FontLibrary,
  D as InlineBlock,
  ee as JustifyContent,
  R as Keyboard,
  ae as TextAlign,
  se as Whitespace,
  J as blockAspect,
  X as loadBlockTexture,
  V as opacityHandle,
  G as update
};
