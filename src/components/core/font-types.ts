/**
 * The MSDF/BMFont JSON shape three-mesh-ui loads for text rendering — only
 * the fields actually read across the codebase (FontLibrary/Text/MSDFGlyph/
 * MSDFText/TextManager) are required; the rest of the real BMFont schema is
 * allowed to ride along via the index signature rather than being modeled
 * field-by-field.
 */

export interface FontChar {
	char: string;
	id?: number;
	index?: number;
	x?: number;
	y?: number;
	width: number;
	height: number;
	xoffset: number;
	yoffset: number;
	xadvance: number;
	chnl?: number;
	page?: number;
	[ key: string ]: unknown;
}

export interface FontKerning {
	first: number;
	second: number;
	amount: number;
}

export interface FontCommon {
	lineHeight: number;
	base: number;
	scaleW?: number;
	scaleH?: number;
	[ key: string ]: unknown;
}

export interface FontInfo {
	size: number;
	charset: string;
	[ key: string ]: unknown;
}

export interface FontJSON {
	info: FontInfo;
	common: FontCommon;
	chars: FontChar[];
	kernings: FontKerning[];
	/** Built once by FontLibrary's `_buildFriendlyKerningValues`: `{"ij":-2,"WA":-3,...}`. */
	_kernings?: Record<string, number>;
	[ key: string ]: unknown;
}
