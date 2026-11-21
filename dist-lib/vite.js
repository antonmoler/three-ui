import { createHash as q } from "node:crypto";
import { rm as tt, mkdir as K, readFile as I, stat as j, readdir as Q, writeFile as C } from "node:fs/promises";
import y from "node:path";
import A from "sharp";
const R = "\0three-ui-atlas:", et = /(?:from\s*|import\s*)[ '"`]([^'"`]+\.(?:webp|png|jpe?g))[ '"`]/gi;
function st(t) {
  return t.map((e) => `${e.file}\0${e.width}x${e.height}\0${e.contentHash ?? ""}`).join(`
`);
}
async function V(t) {
  const e = [];
  for (const n of await Q(t, { withFileTypes: !0 })) {
    const a = y.join(t, n.name);
    n.isDirectory() ? e.push(...await V(a)) : /\.[cm]?[jt]sx?$/.test(n.name) && e.push(a);
  }
  return e;
}
function J(t, e) {
  return e.some((n) => t === n || t.startsWith(`${n}${y.sep}`));
}
async function at(t, e) {
  const n = /* @__PURE__ */ new Set();
  for (const i of t) for (const o of await V(i)) {
    const c = await I(o, "utf8");
    for (const d of c.matchAll(et)) {
      const u = d[1];
      u.startsWith(".") && n.add(y.resolve(y.dirname(o), u));
    }
  }
  const a = [];
  for (const i of n) {
    const o = await j(i);
    let c = e.get(i);
    if (!c || c.size !== o.size || c.mtimeMs !== o.mtimeMs) {
      const d = await I(i), u = await A(d).metadata();
      if (!u.width || !u.height) throw new Error(`Cannot read UI image dimensions: ${i}`);
      c = {
        size: o.size,
        mtimeMs: o.mtimeMs,
        width: u.width,
        height: u.height,
        contentHash: q("sha256").update(d.toString("base64")).digest("hex")
      }, e.set(i, c);
    }
    a.push({ file: i, width: c.width, height: c.height, contentHash: c.contentHash });
  }
  return a.sort((i, o) => o.width * o.height - i.width * i.height || Math.max(o.width, o.height) - Math.max(i.width, i.height) || i.file.localeCompare(o.file));
}
function it(t, e) {
  return t.x < e.x + e.width && t.x + t.width > e.x && t.y < e.y + e.height && t.y + t.height > e.y;
}
function nt(t, e) {
  return e.x >= t.x && e.y >= t.y && e.x + e.width <= t.x + t.width && e.y + e.height <= t.y + t.height;
}
function rt(t, e) {
  const n = [];
  for (const a of t) {
    if (!it(a, e)) {
      n.push(a);
      continue;
    }
    e.x > a.x && n.push({ x: a.x, y: a.y, width: e.x - a.x, height: a.height }), e.x + e.width < a.x + a.width && n.push({
      x: e.x + e.width,
      y: a.y,
      width: a.x + a.width - e.x - e.width,
      height: a.height
    }), e.y > a.y && n.push({ x: a.x, y: a.y, width: a.width, height: e.y - a.y }), e.y + e.height < a.y + a.height && n.push({
      x: a.x,
      y: e.y + e.height,
      width: a.width,
      height: a.y + a.height - e.y - e.height
    });
  }
  return n.filter((a, i, o) => a.width > 0 && a.height > 0 && !o.some((c, d) => d !== i && nt(c, a)));
}
function U(t, e, n) {
  const a = [];
  for (const i of t) {
    if (i.width + n * 2 > e || i.height + n * 2 > e)
      throw new Error(`UI image exceeds the ${e}x${e} atlas limit: ${i.file} (${i.width}x${i.height})`);
    const o = i.width + n * 2, c = i.height + n * 2;
    let d;
    for (let h = 0; h < a.length; h++) {
      const m = a[h];
      for (let $ = 0; $ < m.free.length; $++) {
        const x = m.free[$];
        if (o > x.width || c > x.height) continue;
        const p = Math.max(m.usedWidth, x.x + o), l = Math.max(m.usedHeight, x.y + c), f = {
          pageIndex: h,
          freeIndex: $,
          projectedArea: p * l,
          areaWaste: x.width * x.height - o * c,
          shortSideWaste: Math.min(x.width - o, x.height - c)
        };
        (!d || f.projectedArea < d.projectedArea || f.projectedArea === d.projectedArea && f.areaWaste < d.areaWaste || f.projectedArea === d.projectedArea && f.areaWaste === d.areaWaste && f.shortSideWaste < d.shortSideWaste) && (d = f);
      }
    }
    d || (a.push({ placements: [], free: [{ x: 0, y: 0, width: e, height: e }], usedWidth: 0, usedHeight: 0 }), d = { pageIndex: a.length - 1, freeIndex: 0, projectedArea: o * c, areaWaste: e * e - o * c, shortSideWaste: e - Math.max(o, c) });
    const u = a[d.pageIndex], S = u.free[d.freeIndex], r = { x: S.x, y: S.y, width: o, height: c };
    u.placements.push({ ...i, page: d.pageIndex, x: r.x + n, y: r.y + n }), u.usedWidth = Math.max(u.usedWidth, r.x + r.width), u.usedHeight = Math.max(u.usedHeight, r.y + r.height), u.free = rt(u.free, r);
  }
  return a;
}
function ot(t) {
  const e = t.width > 1 ? 0.5 : 0, n = t.height > 1 ? 0.5 : 0;
  return [
    (t.x + e) / t.atlasWidth,
    (t.atlasHeight - t.y - t.height + n) / t.atlasHeight,
    (t.width - e * 2) / t.atlasWidth,
    (t.height - n * 2) / t.atlasHeight
  ];
}
function xt(t) {
  if (t.enabled === !1) return { name: "three-ui-atlas-disabled" };
  const e = t.maxSize ?? 2048, n = t.padding ?? 2;
  if (e < 1 || e > 2048) throw new Error("UI atlas maxSize must be between 1 and 2048");
  let a, i = [], o = "";
  const c = /* @__PURE__ */ new Map(), d = /* @__PURE__ */ new Map();
  let u, S = Promise.resolve(), r, h = !1, m = "";
  const $ = async (l = !1) => {
    const f = await at(i, d), w = st(f);
    if (!l && w === m) return !1;
    c.clear(), await tt(o, { recursive: !0, force: !0 }), await K(o, { recursive: !0 });
    const F = U(f, e, n);
    for (let M = 0; M < F.length; M++) {
      const b = F[M], W = Math.max(1, b.usedWidth), k = Math.max(1, b.usedHeight), E = y.join(o, `ui-atlas-${M}.webp`);
      await A({
        create: { width: W, height: k, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
      }).composite(b.placements.map((v) => ({ input: v.file, left: v.x, top: v.y }))).webp({
        quality: 90,
        alphaQuality: 100,
        effort: 4
      }).toFile(E);
      for (const v of b.placements) c.set(v.file, { ...v, atlasWidth: W, atlasHeight: k, atlasFile: E });
    }
    return m = w, !0;
  }, x = (l = !1) => {
    const f = S.then(() => $(l));
    return S = f.catch(() => {
    }), f;
  }, p = (l) => {
    u && (h || (h = l), r && clearTimeout(r), r = setTimeout(() => {
      const f = h;
      h = !1, x(f).then((w) => {
        w && (u.moduleGraph.invalidateAll(), u.ws.send({ type: "full-reload" }));
      }).catch((w) => u.config.logger.error(`[three-ui-atlas] ${String(w)}`));
    }, 40));
  };
  return {
    name: "three-ui-atlas",
    enforce: "pre",
    configResolved(l) {
      a = l, i = t.include.map((f) => y.resolve(a.root, f)), o = y.join(a.cacheDir, `three-ui-atlas-${a.command}`);
    },
    configureServer(l) {
      u = l;
      const f = (w) => {
        const F = y.resolve(w);
        c.has(F) ? (d.delete(F), p(!1)) : J(F, i) && p(!1);
      };
      l.watcher.on("add", f), l.watcher.on("change", f), l.watcher.on("unlink", f);
    },
    async buildStart() {
      await x(!0);
      for (const l of i) this.addWatchFile(l);
      for (const l of c.keys()) this.addWatchFile(l);
    },
    async resolveId(l, f) {
      if (!f || f.startsWith(R) || !J(f.split("?")[0], i) || !/^\.{1,2}\//.test(l)) return null;
      const w = y.resolve(y.dirname(f.split("?")[0]), l.split("?")[0]);
      return !c.has(w) && /\.(?:webp|png|jpe?g)$/i.test(w) && await x() && u && setTimeout(() => {
        u.moduleGraph.invalidateAll(), u.ws.send({ type: "full-reload" });
      }, 0), c.has(w) ? `${R}${w}` : null;
    },
    load(l) {
      if (!l.startsWith(R)) return null;
      const f = l.slice(R.length), w = c.get(f);
      if (!w) throw new Error(`UI atlas entry was not generated: ${f}`);
      const F = ot(w);
      return `import src from ${JSON.stringify(`${w.atlasFile}?url`)};
export default { src, width: ${w.width}, height: ${w.height}, uv: ${JSON.stringify(F)} };`;
    }
  };
}
async function ct(t, e, n, a, i, o) {
  const c = "@playcanvas/font-tools", d = "@playcanvas/font-tools/image-backend-node", u = "@playcanvas/font-tools/glyph-source-msdfgen", S = "@playcanvas/font-tools/kerning-fontkit", [r, h, m, $] = await Promise.all([
    import(
      /* @vite-ignore */
      c
    ),
    import(
      /* @vite-ignore */
      d
    ),
    import(
      /* @vite-ignore */
      u
    ),
    import(
      /* @vite-ignore */
      S
    )
  ]), x = await m.createMsdfgenGlyphSource(e);
  let p;
  try {
    p = await r.generateFont({
      chars: n,
      fontName: t,
      size: 64,
      pxrange: i,
      glyphSource: x,
      imageBackend: h.createNodeImageBackend(),
      kerningSource: $.fontkitKerningSource(e)
    });
  } finally {
    x.dispose?.();
  }
  const l = Object.values(p.data.chars), f = new Set(l.map((s) => s.letter)), w = [...n].filter((s) => !f.has(s) && !/\s/.test(s));
  if (w.length) throw new Error(`TTF font "${t}" does not contain: ${[...new Set(w)].join(" ")}`);
  const F = l.filter((s) => !/\s/.test(s.letter) && s.width > 0 && s.height > 0), M = U(F.map((s) => ({
    file: `${s.id}`,
    width: s.width,
    height: s.height
  })), a, 1);
  if (M.length !== 1) throw new Error(`TTF subset "${t}" needs ${M.length} atlas pages; raise maxSize`);
  const b = M[0];
  if (!b) throw new Error(`TTF subset "${t}" contains no drawable glyphs`);
  const W = Math.max(1, b.usedWidth), k = Math.max(1, b.usedHeight), E = new Map(l.map((s) => [`${s.id}`, s])), v = p.textures.map((s) => Buffer.from(s)), P = await Promise.all(b.placements.map(async (s) => {
    const g = E.get(s.file);
    return {
      input: await A(v[g.map]).extract({
        left: g.x,
        top: g.y,
        width: g.width,
        height: g.height
      }).png().toBuffer(),
      left: s.x,
      top: s.y
    };
  }));
  await A({
    create: { width: W, height: k, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
  }).composite(P).png({ compressionLevel: 9, adaptiveFiltering: !0 }).toFile(o);
  const H = new Map(b.placements.map((s) => [s.file, s])), N = l.map((s) => {
    const g = H.get(`${s.id}`), T = /\s/.test(s.letter);
    return {
      id: s.id,
      char: s.letter,
      width: T ? 0 : s.width,
      height: T ? 0 : s.height,
      x: g?.x ?? 0,
      y: g?.y ?? 0,
      xoffset: 0,
      yoffset: 0,
      xadvance: s.xadvance,
      page: 0
    };
  }), O = [];
  for (const [s, g] of Object.entries(p.data.kerning ?? {}))
    for (const [T, Z] of Object.entries(g)) O.push({ first: Number(s), second: Number(T), amount: Z });
  return {
    width: W,
    height: k,
    font: {
      pages: [y.basename(o)],
      info: { face: p.data.info.face ?? t, size: 32, charset: N.map((s) => s.char).join("") },
      common: { lineHeight: 32, base: 32, scaleW: W, scaleH: k, pages: 1 },
      chars: N,
      kernings: O
    }
  };
}
const D = "\0three-ui-msdf-font:", B = "virtual:three-ui-font/", _ = "msdf-font", L = /\.[cm]?[jt]sx?$/;
async function Y(t) {
  if ((await j(t)).isFile()) return L.test(t) ? [t] : [];
  const n = [];
  for (const a of await Q(t, { withFileTypes: !0 })) {
    const i = y.join(t, a.name);
    a.isDirectory() ? n.push(...await Y(i)) : L.test(a.name) && n.push(i);
  }
  return n;
}
function ht(t, e) {
  if (e === "`") return t.replace(/\$\{[\s\S]*?\}/g, "");
  try {
    return JSON.parse(`${e}${t}${e}`);
  } catch {
    return t;
  }
}
function lt(t) {
  const e = /* @__PURE__ */ new Set(), n = [
    /\btext\s*:\s*(['"`])((?:\\.|(?!\1)[\s\S])*?)\1/g,
    /\bsetText\s*\(\s*[^,]+,\s*(['"`])((?:\\.|(?!\1)[\s\S])*?)\1\s*\)/g
  ];
  for (const a of n) for (const i of t.matchAll(a))
    for (const o of ht(i[2] ?? "", i[1] ?? '"')) e.add(o);
  return [...e].join("");
}
function G(t, e) {
  return [...new Set(t === void 0 ? e : t)].sort((a, i) => a.codePointAt(0) - i.codePointAt(0)).join("");
}
async function ft(t) {
  if (t.characters !== void 0) return G(t.characters, "");
  const e = /* @__PURE__ */ new Set();
  for (const n of t.scan) for (const a of await Y(n)) {
    const i = await I(a, "utf8");
    for (const o of lt(i)) e.add(o);
  }
  return G(void 0, [...e].join(""));
}
function dt(t, e, n, a, i) {
  return q("sha256").update("three-ui-msdf-subset-v4\0").update(t.toString("base64")).update("\0").update(e?.toString("base64") ?? "").update("\0").update(n).update(String(a)).update(String(i)).digest("hex");
}
function z(t, e) {
  return `${t}#${e.id ?? e.char.codePointAt(0) ?? e.char}`;
}
async function X(t) {
  try {
    return await j(t), !0;
  } catch {
    return !1;
  }
}
async function ut(t, e) {
  const [n, a, i] = await Promise.all([
    I(t.source),
    t.texture ? I(t.texture) : Promise.resolve(void 0),
    ft(t)
  ]);
  if (!i) throw new Error(`MSDF font "${t.name}" has an empty character set`);
  const o = t.maxSize ?? 512, c = t.pxRange ?? 4;
  if (o < 1 || o > 2048) throw new RangeError(`MSDF font "${t.name}" maxSize must be between 1 and 2048`);
  if (c <= 0) throw new RangeError(`MSDF font "${t.name}" pxRange must be positive`);
  const d = dt(n, a, i, o, c), u = `${t.name}-${d.slice(0, 12)}`, S = y.join(e, `${u}.json`), r = y.join(e, `${u}.png`);
  if (await X(S) && await X(r)) {
    const s = JSON.parse(await I(S, "utf8")), g = await j(r), T = await j(S);
    return {
      jsonFile: S,
      textureFile: r,
      signature: d,
      glyphs: s.chars.length,
      width: s.common.scaleW ?? 1,
      height: s.common.scaleH ?? 1,
      bytes: g.size + T.size
    };
  }
  if (/\.(?:ttf|otf)$/i.test(t.source)) {
    if (t.texture) throw new Error(`MSDF font "${t.name}" must not define texture for a TTF/OTF source`);
    const s = await ct(t.name, Uint8Array.from(n), i, o, c, r);
    await C(S, JSON.stringify(s.font));
    const [g, T] = await Promise.all([j(r), j(S)]);
    return {
      jsonFile: S,
      textureFile: r,
      signature: d,
      glyphs: s.font.chars.length,
      width: s.width,
      height: s.height,
      bytes: g.size + T.size
    };
  }
  if (!t.texture || !a) throw new Error(`MSDF font "${t.name}" requires texture for JSON source ${t.source}`);
  const h = JSON.parse(n.toString("utf8")), m = new Set(i), $ = h.chars.filter((s) => m.has(s.char)), x = new Set($.map((s) => s.char)), p = [...m].filter((s) => !x.has(s) && !/\s/.test(s));
  if (p.length) throw new Error(`MSDF font "${t.name}" does not contain: ${p.join(" ")}`);
  const l = $.filter((s) => s.width > 0 && s.height > 0 && s.x !== void 0 && s.y !== void 0), f = l.map((s) => ({
    file: z(t.name, s),
    width: s.width,
    height: s.height
  })).sort((s, g) => g.width * g.height - s.width * s.height || s.file.localeCompare(g.file)), w = U(f, o, 1);
  if (w.length !== 1) throw new Error(`MSDF subset "${t.name}" needs ${w.length} atlas pages; raise maxSize`);
  const F = w[0];
  if (!F) throw new Error(`MSDF subset "${t.name}" contains no drawable glyphs`);
  const M = Math.max(1, F.usedWidth), b = Math.max(1, F.usedHeight), W = new Map(l.map((s) => [z(t.name, s), s])), k = await Promise.all(F.placements.map(async (s) => {
    const g = W.get(s.file);
    return {
      input: await A(a).extract({ left: g.x, top: g.y, width: g.width, height: g.height }).png().toBuffer(),
      left: s.x,
      top: s.y
    };
  }));
  await A({
    create: { width: M, height: b, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
  }).composite(k).png({ compressionLevel: 9, adaptiveFiltering: !0 }).toFile(r);
  const E = new Map(F.placements.map((s) => [s.file, s])), v = $.map((s) => {
    const g = E.get(z(t.name, s));
    return g ? { ...s, x: g.x, y: g.y, page: 0 } : s;
  }), P = new Set(v.map((s) => s.id).filter((s) => s !== void 0)), H = {
    ...h,
    pages: [y.basename(r)],
    info: { ...h.info, charset: v.map((s) => s.char).join("") },
    common: { ...h.common, scaleW: M, scaleH: b, pages: 1 },
    chars: v,
    kernings: h.kernings.filter((s) => P.has(s.first) && P.has(s.second))
  };
  delete H._kernings, await C(S, JSON.stringify(H));
  const [N, O] = await Promise.all([j(r), j(S)]);
  return { jsonFile: S, textureFile: r, signature: d, glyphs: v.length, width: M, height: b, bytes: N.size + O.size };
}
function yt(t) {
  let e, n = "", a = [], i;
  const o = /* @__PURE__ */ new Map();
  let c = Promise.resolve();
  const d = () => {
    a = Object.entries(t.fonts).map(([r, h]) => ({
      ...h,
      name: r,
      source: y.resolve(e.root, h.source),
      ...h.texture ? { texture: y.resolve(e.root, h.texture) } : {},
      scan: (h.scan ?? []).map((m) => y.resolve(e.root, m))
    }));
  }, u = async () => {
    await K(n, { recursive: !0 });
    for (const r of a) {
      const h = await ut(r, n);
      o.set(r.name, h), t.report !== !1 && e.logger.info(`[three-ui-font] ${r.name}: ${h.glyphs} glyphs, ${h.width}x${h.height}, ${(h.bytes / 1024).toFixed(1)} KB, cache ${h.signature.slice(0, 8)}`);
    }
  }, S = () => (c = c.then(u), c);
  return {
    name: "three-ui-msdf-font",
    enforce: "pre",
    configResolved(r) {
      e = r, n = y.join(e.cacheDir, `three-ui-msdf-font-${e.command}`), d();
    },
    configureServer(r) {
      i = r;
      const h = new Set(a.flatMap(($) => [$.source, ...$.texture ? [$.texture] : [], ...$.scan])), m = ($) => {
        const x = y.resolve($);
        [...h].some((p) => x === p || x.startsWith(`${p}${y.sep}`)) && S().then(() => {
          i.moduleGraph.invalidateAll(), i.ws.send({ type: "full-reload" });
        }).catch((p) => i.config.logger.error(`[three-ui-font] ${String(p)}`));
      };
      r.watcher.on("add", m), r.watcher.on("change", m), r.watcher.on("unlink", m);
    },
    async buildStart() {
      await S();
      for (const r of a) {
        this.addWatchFile(r.source), r.texture && this.addWatchFile(r.texture);
        for (const h of r.scan) this.addWatchFile(h);
      }
    },
    resolveId(r, h) {
      if (r.startsWith(B)) {
        const p = r.slice(B.length);
        if (!a.some((l) => l.name === p)) throw new Error(`Unknown virtual MSDF font "${p}"`);
        return `${D}${p}`;
      }
      if (!h || !r.endsWith(`?${_}`)) return null;
      const m = r.slice(0, -(_.length + 1)), $ = y.resolve(y.dirname(h.split("?")[0]), m), x = a.find((p) => p.source === $);
      if (!x) throw new Error(`No msdfFontPlugin entry configured for ${$}`);
      return `${D}${x.name}`;
    },
    load(r) {
      if (!r.startsWith(D)) return null;
      const h = r.slice(D.length), m = o.get(h);
      if (!m) throw new Error(`MSDF subset was not generated: ${h}`);
      return `import family from ${JSON.stringify(m.jsonFile)};
import texture from ${JSON.stringify(`${m.textureFile}?url`)};
export default { family, texture };`;
    }
  };
}
export {
  lt as collectStaticTextCharacters,
  yt as msdfFontPlugin,
  G as resolveFontCharacters,
  xt as uiAtlasPlugin
};
