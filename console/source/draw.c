/* The 3D picture. Each part is one display list in the file, drawn with its own matrix. A corner's colour is an index into a palette, so recolouring the console means changing a few palette entries. */
#include <malloc.h>
#include <math.h>
#include <string.h>
#include "draw.h"
#include "gcdev.h"
#include "view.h"

static const Model *model; static inline f32 clampf(f32 v, f32 lo, f32 hi) { return v < lo ? lo : v > hi ? hi : v; }
static int disc = -1; static GXTexObj font_tex, shine_tex, dull_tex, soft_tex, tile_tex, label_tex, last_tex; static u8 *palette; static int font_w, font_h, pal_key = -1;
static f32 white_s, white_t; static GXColor tint_now; static u8 solid_now; static f32 view[3][4]; static Mtx44 lens;

/* A small picture of a studio, looked up by the direction a surface faces. It is what makes metal look like metal. Warm lamps, cool walls, and the violet of the table from below. Seen from the side everything shines more, so the rim is bright */
static V3 studio(f32 u, f32 v) {
	f32 q = fminf(u * u + v * v, 1), z = sqrtf(fmaxf(0, 1 - q)), x = 2 * u * z, y = 2 * v * z, f = 2 * z * z - 1, up = clampf(y * .5f + .5f, 0, 1);                       /* where the light that is thrown back comes from */
	V3 c = v3_mix(v3(.035f, .02f, .08f), v3(.21f, .215f, .24f), up * up * (3 - 2 * up)); c = v3_mul(c, .45f + .55f * clampf(1 - f, 0, 1));
	f32 box = clampf((.44f - fabsf(x + .48f)) * 9, 0, 1) * clampf((.26f - fabsf(y - .62f)) * 9, 0, 1), strip = clampf((.07f - fabsf(x - .93f)) * 14, 0, 1) * clampf((.7f - fabsf(y - .1f)) * 4, 0, 1), rim = q * q * q * q;
	c = v3_add(c, v3_mul(v3(1, .93f, .82f), box)); c = v3_add(c, v3_mul(v3(.74f, .80f, .95f), strip)); return v3_add(c, v3_mul(v3(.32f, .33f, .40f), rim));
}
static void put565(u8 *t, int i, V3 c) { u16 p = (int)(clampf(c.x, 0, 1) * 31 + .5f) << 11 | (int)(clampf(c.y, 0, 1) * 63 + .5f) << 5 | (int)(clampf(c.z, 0, 1) * 31 + .5f); t[i * 2] = p >> 8; t[i * 2 + 1] = p; }
static bool make_textures(void) {
	u8 *t = memalign(32, 128 * 128 * 2), *d = memalign(32, 32 * 32 * 2), *s = memalign(32, 64 * 64), *f = memalign(32, 5472); if (!t || !d || !s || !f) return false;
	for (int i = 0; i < 128 * 128; i++) { int b = i / 16, x = b % 32 * 4 + i % 4, y = b / 32 * 4 + i % 16 / 4; put565(t, i, studio((x - 63.5f) / 64, (63.5f - y) / 64)); }     /* GX_TF_RGB565 is stored in blocks of 4 by 4 */
	for (int i = 0; i < 32 * 32; i++) { int b = i / 16, x = b % 8 * 4 + i % 4, y = b / 8 * 4 + i % 16 / 4; V3 c = {0, 0, 0}; f32 all = 0; /* the same out of focus, for dull surfaces */
		for (int k = -4; k <= 4; k++) for (int l = -4; l <= 4; l++) { f32 w = 1.0f / (4 + k * k + l * l); c = v3_add(c, v3_mul(studio(clampf((x - 15.5f) / 16 + k * .11f, -.99f, .99f), clampf((15.5f - y) / 16 + l * .11f, -.99f, .99f)), w)); all += w; }
		put565(d, i, v3_mul(c, 1.15f / all)); /* plastic throws back little of it */ }
	for (int i = 0; i < 64 * 64; i++) { int b = i / 32, x = b % 8 * 8 + i % 8, y = b / 8 * 4 + i % 32 / 8; f32 u = (x - 31.5f) / 32, v = (31.5f - y) / 32, k = fmaxf(0, 1 - sqrtf(u * u + v * v)); s[i] = k * k * (3 - 2 * k) * 255; }     /* GX_TF_I8: blocks of 8 by 4 */
	u8 *q = f; for (int n = 64; n >= 8; n /= 2) for (int i = 0; i < n * n; i++) { /* a floor tile with round corners: bright along its edge, faint inside. 64, 32, 16 and 8 pixels */
		int b = i / 32, x = b % (n / 8) * 8 + i % 8, y = b / (n / 8) * 4 + i % 32 / 8; f32 all = 0;
		for (int k = 0; k < 16; k++) { f32 u = fabsf((x + (k % 4 + .5f) / 4) / n * 2 - 1), v = fabsf((y + (k / 4 + .5f) / 4) / n * 2 - 1), a = fmaxf(u - .72f, 0), c = fmaxf(v - .72f, 0), in = .2f - sqrtf(a * a + c * c); all += in < 0 ? 0 : in < .045f && (a > 0 || c > 0) ? 1 : .2f; }
		*q++ = all / 16 * 255; }
	DCFlushRange(f, 5472); GX_InitTexObj(&tile_tex, f, 64, 64, GX_TF_I8, GX_REPEAT, GX_REPEAT, GX_TRUE); GX_InitTexObjLOD(&tile_tex, GX_LIN_MIP_NEAR, GX_LINEAR, 0, 3, -.5f, GX_FALSE, GX_FALSE, GX_ANISO_1); /* the plainest way to read it: this covers half the screen */
	DCFlushRange(t, 128 * 128 * 2); DCFlushRange(d, 32 * 32 * 2); DCFlushRange(s, 64 * 64);
	GX_InitTexObj(&shine_tex, t, 128, 128, GX_TF_RGB565, GX_CLAMP, GX_CLAMP, GX_FALSE); GX_InitTexObj(&dull_tex, d, 32, 32, GX_TF_RGB565, GX_CLAMP, GX_CLAMP, GX_FALSE); GX_InitTexObj(&soft_tex, s, 64, 64, GX_TF_I8, GX_CLAMP, GX_CLAMP, GX_FALSE); return true;
}

static u8 *last; bool draw_always;
bool draw_start(const Model *m, const Font *f, const u8 *label) {
	int w = screen->fbWidth, h = screen->efbHeight; u32 size = GX_GetTexBufferSize(w, h, GX_TF_RGBA8, GX_FALSE, 0); last = memalign(32, size); if (last) DCInvalidateRange(last, size); /* without it, edges are not smoothed */ GX_InitTexObj(&last_tex, last, w, h, GX_TF_RGBA8, GX_CLAMP, GX_CLAMP, GX_FALSE); GX_InitTexObjLOD(&last_tex, GX_NEAR, GX_NEAR, 0, 0, 0, GX_FALSE, GX_FALSE, GX_ANISO_1);
	GX_InitTexObj(&label_tex, (void *)label, 256, 256, GX_TF_RGB565, GX_CLAMP, GX_CLAMP, GX_TRUE); GX_InitTexObjLOD(&label_tex, GX_LIN_MIP_LIN, GX_LINEAR, 0, 5, -.4f, GX_FALSE, GX_TRUE, GX_ANISO_2);
	model = m; palette = memalign(32, MAX_COLOURS * 4); if (!palette || !make_textures()) return false; font_w = f->w; font_h = f->h; { Glyph w = font_pic(f, PIC_WHITE); white_s = (w.x + 4.0f) / font_w; white_t = (w.y + 4.0f) / font_h; } GX_InitTexObj(&font_tex, (void *)f->pixels, f->w, f->h, GX_TF_I4, GX_CLAMP, GX_CLAMP, GX_FALSE);
	/* 0: the model. The size of a normal is set for stiff parts and cables in turn, because the lists name format 0. 1: flat things, sent directly */
	GX_SetVtxAttrFmt(GX_VTXFMT0, GX_VA_POS, GX_POS_XYZ, GX_S16, 0); GX_SetVtxAttrFmt(GX_VTXFMT0, GX_VA_CLR0, GX_CLR_RGBA, GX_RGBA8, 0);
	GX_SetVtxAttrFmt(GX_VTXFMT1, GX_VA_POS, GX_POS_XYZ, GX_F32, 0); GX_SetVtxAttrFmt(GX_VTXFMT1, GX_VA_CLR0, GX_CLR_RGBA, GX_RGBA8, 0); GX_SetVtxAttrFmt(GX_VTXFMT1, GX_VA_TEX0, GX_TEX_ST, GX_F32, 0);
	GX_SetVtxAttrFmt(GX_VTXFMT2, GX_VA_POS, GX_POS_XYZ, GX_F32, 0); GX_SetVtxAttrFmt(GX_VTXFMT2, GX_VA_NRM, GX_NRM_XYZ, GX_F32, 0); GX_SetVtxAttrFmt(GX_VTXFMT2, GX_VA_TEX0, GX_TEX_ST, GX_F32, 0);                /* 2: the picture on the disc */
	return true;
}

static void fill_palette(const App *a) {
	bool lit = a->power && a->blink == 0; int key = a->colour | lit << 4; if (key == pal_key) return;
	pal_key = key; memcpy(palette, model->palette[a->colour], model->colours * 4);
	if (lit) { static const u8 amber[4] = {255, 176, 60, 255}, green[4] = {90, 255, 120, 255}, yellow[4] = {255, 220, 80, 255}; memcpy(palette + 4 * model->led, amber, 4); memcpy(palette + 4 * model->lamp, amber, 4); memcpy(palette + 4 * model->led_link, green, 4); memcpy(palette + 4 * model->led_data, yellow, 4); memcpy(palette + 4 * model->led_pico, green, 4); }
	DCFlushRange(palette, MAX_COLOURS * 4);
}

/* ---- flat things ---- */
static void flat_state(void) {
	GX_ClearVtxDesc(); GX_SetVtxDesc(GX_VA_POS, GX_DIRECT); GX_SetVtxDesc(GX_VA_CLR0, GX_DIRECT); GX_SetVtxDesc(GX_VA_TEX0, GX_DIRECT);
	GX_SetNumChans(1); GX_SetChanCtrl(GX_COLOR0A0, GX_DISABLE, GX_SRC_REG, GX_SRC_VTX, 0, GX_DF_NONE, GX_AF_NONE); GX_SetNumTexGens(1); GX_SetTexCoordGen(GX_TEXCOORD0, GX_TG_MTX2x4, GX_TG_TEX0, GX_IDENTITY); GX_SetNumTevStages(1); GX_SetTevOrder(GX_TEVSTAGE0, GX_TEXCOORD0, GX_TEXMAP0, GX_COLOR0A0);
	/* the colour comes from the corner, and the picture says how solid it is */
	GX_SetTevColorIn(GX_TEVSTAGE0, GX_CC_ZERO, GX_CC_ZERO, GX_CC_ZERO, GX_CC_RASC); GX_SetTevColorOp(GX_TEVSTAGE0, GX_TEV_ADD, GX_TB_ZERO, GX_CS_SCALE_1, GX_TRUE, GX_TEVPREV);
	GX_SetTevAlphaIn(GX_TEVSTAGE0, GX_CA_ZERO, GX_CA_TEXA, GX_CA_RASA, GX_CA_ZERO); GX_SetTevAlphaOp(GX_TEVSTAGE0, GX_TEV_ADD, GX_TB_ZERO, GX_CS_SCALE_1, GX_TRUE, GX_TEVPREV);
	GX_SetBlendMode(GX_BM_BLEND, GX_BL_SRCALPHA, GX_BL_INVSRCALPHA, GX_LO_CLEAR); GX_SetCullMode(GX_CULL_NONE);
}
void draw_flat(float width) {
	Mtx44 p; Mtx id; flat_state(); GX_SetZMode(GX_FALSE, GX_ALWAYS, GX_FALSE); guOrtho(p, 0, 480, 0, width, 0, 1); GX_LoadProjectionMtx(p, GX_ORTHOGRAPHIC); guMtxIdentity(id); GX_LoadPosMtxImm(id, GX_PNMTX0); GX_SetCurrentMtx(GX_PNMTX0); GX_LoadTexObj(&font_tex, GX_TEXMAP0);
}
static void corner(f32 x, f32 y, f32 z, GXColor c, f32 s, f32 t) { GX_Position3f32(x, y, z); GX_Color4u8(c.r, c.g, c.b, c.a); GX_TexCoord2f32(s, t); }
void draw_image(float x, float y, float w, float h, Glyph g, GXColor c) {
	f32 s0 = (f32)g.x / font_w, t0 = (f32)g.y / font_h, s1 = (f32)(g.x + g.w) / font_w, t1 = (f32)(g.y + g.h) / font_h;
	GX_Begin(GX_QUADS, GX_VTXFMT1, 4); corner(x, y, 0, c, s0, t0); corner(x + w, y, 0, c, s1, t0); corner(x + w, y + h, 0, c, s1, t1); corner(x, y + h, 0, c, s0, t1); GX_End();
}
void draw_shape(const float *p, GXColor c) { GX_Begin(GX_QUADS, GX_VTXFMT1, 4); for (int i = 0; i < 4; i++) corner(p[i * 2], p[i * 2 + 1], 0, c, white_s, white_t); GX_End(); }
void draw_fade(float x, float y, float w, float h, GXColor top, GXColor bottom) {
	GX_Begin(GX_QUADS, GX_VTXFMT1, 4); corner(x, y, 0, top, white_s, white_t); corner(x + w, y, 0, top, white_s, white_t); corner(x + w, y + h, 0, bottom, white_s, white_t); corner(x, y + h, 0, bottom, white_s, white_t); GX_End();
}

/* ---- the console ---- */
static void lights(void) {
	static const struct { V3 at; GXColor c; } L[3] = {{{160, 420, 260}, {204, 194, 176, 255}}, {{-300, 180, -260}, {64, 74, 100, 255}}, {{0, 0, 0}, {46, 46, 50, 255}}};
	for (int i = 0; i < 3; i++) { GXLightObj o; V3 p = i == 2 ? v3(0, 0, 1) : m34_unpoint(view, v3(0, 0, 0)); if (i < 2) { V3 q = L[i].at; p = v3(view[0][0] * q.x + view[0][1] * q.y + view[0][2] * q.z, view[1][0] * q.x + view[1][1] * q.y + view[1][2] * q.z, view[2][0] * q.x + view[2][1] * q.y + view[2][2] * q.z); } /* very far away, so that it shines the same way everywhere. The main lamp is near enough to fall off across a large face */
		p = i ? v3_mul(v3_unit(p), 1e6f) : m34_point(view, v3(L[0].at.x * .9f, 60 + L[0].at.y * .9f, L[0].at.z * .9f)); GX_InitLightPos(&o, p.x, p.y, p.z); GX_InitLightColor(&o, L[i].c); GX_LoadLightObj(&o, GX_LIGHT0 << i); }
}
static bool cable; static int placed;
static void stage(int n, int coord, int map, int chan, int ca, int cb, int cc, int cd, int aa, int ab, int ac, int ad) {
	GX_SetTevOrder(n, coord, map, chan); GX_SetTevColorIn(n, ca, cb, cc, cd); GX_SetTevColorOp(n, GX_TEV_ADD, GX_TB_ZERO, GX_CS_SCALE_1, GX_TRUE, GX_TEVPREV); GX_SetTevAlphaIn(n, aa, ab, ac, ad); GX_SetTevAlphaOp(n, GX_TEV_ADD, GX_TB_ZERO, GX_CS_SCALE_1, GX_TRUE, GX_TEVPREV);
}
/* The model. 0: the studio out of focus. 1: the sharp one mixed in, by how glossy it is. 2: light × colour + that × how glossy. 3, only while something is tinted: mix in the tint. The disc: light × picture + a little studio, then the tint */
static int base;
static void stages(bool label) {
	#define SOLID GX_CA_ZERO, GX_CA_ZERO, GX_CA_ZERO, GX_CA_A1
	if (label) { base = 2; stage(0, GX_TEXCOORD1, GX_TEXMAP1, GX_COLORNULL, GX_CC_ZERO, GX_CC_TEXC, GX_CC_C1, GX_CC_ZERO, SOLID); stage(1, GX_TEXCOORD0, GX_TEXMAP2, GX_COLOR0A0, GX_CC_ZERO, GX_CC_TEXC, GX_CC_RASC, GX_CC_CPREV, SOLID); }
	else { base = 3; stage(0, GX_TEXCOORD0, GX_TEXMAP1, GX_COLORNULL, GX_CC_ZERO, GX_CC_ZERO, GX_CC_ZERO, GX_CC_TEXC, SOLID); stage(1, GX_TEXCOORD0, GX_TEXMAP0, GX_COLOR0A0, GX_CC_CPREV, GX_CC_TEXC, GX_CC_RASA, GX_CC_ZERO, SOLID); stage(2, GX_TEXCOORDNULL, GX_TEXMAP_NULL, GX_COLOR0A0, GX_CC_ZERO, GX_CC_CPREV, GX_CC_RASA, GX_CC_RASC, SOLID); }
	stage(base, GX_TEXCOORDNULL, GX_TEXMAP_NULL, GX_COLORNULL, GX_CC_CPREV, GX_CC_C0, GX_CC_A0, GX_CC_ZERO, SOLID); GX_SetNumTevStages(base);
}
static void model_state(void) {
	GX_ClearVtxDesc(); GX_SetVtxDesc(GX_VA_POS, GX_INDEX16); GX_SetVtxDesc(GX_VA_NRM, GX_DIRECT); GX_SetVtxAttrFmt(GX_VTXFMT0, GX_VA_NRM, GX_NRM_XYZ, GX_S8, 0); cable = false; placed = -1; GX_SetVtxDesc(GX_VA_CLR0, GX_INDEX8); GX_SetArray(GX_VA_CLR0, palette, 4);
	GX_SetNumChans(1); GX_SetChanAmbColor(GX_COLOR0A0, (GXColor){50, 51, 66, 255});
	GX_SetChanCtrl(GX_COLOR0, GX_ENABLE, GX_SRC_REG, GX_SRC_VTX, GX_LIGHT0 | GX_LIGHT1 | GX_LIGHT2, GX_DF_CLAMP, GX_AF_NONE); GX_SetChanCtrl(GX_ALPHA0, GX_DISABLE, GX_SRC_REG, GX_SRC_VTX, 0, GX_DF_NONE, GX_AF_NONE);
	GX_SetNumTexGens(1); GX_SetTexCoordGen(GX_TEXCOORD0, GX_TG_MTX2x4, GX_TG_NRM, GX_TEXMTX0); GX_LoadTexObj(&shine_tex, GX_TEXMAP0);
	GX_LoadTexObj(&dull_tex, GX_TEXMAP1); stages(false);
	GX_SetCullMode(GX_CULL_FRONT); /* GX calls clockwise the front; this model, like most, is the other way round */
	tint_now = (GXColor){1, 1, 1, 1}; solid_now = 1;
}
static void colours(GXColor tint, u8 solid) {
	if (memcmp(&tint, &tint_now, 4)) { tint_now = tint; GX_SetNumTevStages(base + (tint.a > 0)); if (tint.a) GX_SetTevColor(GX_TEVREG0, tint); }
	if (solid != solid_now) { solid_now = solid; GX_SetTevColor(GX_TEVREG1, (GXColor){70, 70, 70, solid}); }
}
static View seen; static int drawn, corners;
/* Sets up a part once, however many of its lists are drawn in a row */
static void place_part(int i, const Mesh *s) {
	if (placed == i) return;
	placed = i; M34 mv; Mtx at, n, t; m34_mul(view, (f32 (*)[4])model->part[i].world, mv);
	for (int r = 0; r < 3; r++) { for (int k = 0; k < 3; k++) { n[r][k] = mv[r][k]; at[r][k] = mv[r][k] * s->scale; } n[r][3] = 0; at[r][3] = mv[r][0] * s->mid.x + mv[r][1] * s->mid.y + mv[r][2] * s->mid.z + mv[r][3]; }
	for (int k = 0; k < 3; k++) { t[0][k] = n[0][k] * .48f; t[1][k] = n[1][k] * -.48f; } t[0][3] = t[1][3] = .5f; /* the way it faces, turned into a place in the picture of the studio */
	GX_LoadPosMtxImm(at, GX_PNMTX0); GX_LoadNrmMtxImm(n, GX_PNMTX0); GX_LoadTexMtxImm(t, GX_TEXMTX0, GX_MTX2x4);
	if (!s->keys != !cable) { cable = s->keys; GX_SetVtxDesc(GX_VA_NRM, cable ? GX_INDEX16 : GX_DIRECT); GX_SetVtxAttrFmt(GX_VTXFMT0, GX_VA_NRM, GX_NRM_XYZ, cable ? GX_S16 : GX_S8, 0); }
	if (cable) GX_SetArray(GX_VA_NRM, (void *)s->nrm, 6);
}
static void draw_part(int i, int batch) {
	const Mesh *s = &model->mesh[model->part[i].mesh]; int l = batch == CASE ? seen.shell[i] : seen.level[i], at[2] = {0, 0}, n; const List *q = &s->list[l][batch]; Run run[16];
	while ((n = model_runs(q, &seen.eye[i], at, run, 16))) {
		place_part(i, s); GX_SetArray(GX_VA_POS, (void *)s->pos[l], 6);
		for (int k = 0; k < n; k++) { GX_CallDispList(run[k].data, run[k].size); drawn += run[k].triangles; corners += run[k].corners; }
	}
}
/* The picture on the disc: a flat ring just above it */
static void draw_label(int i, GXColor tint, u8 solid) {
	static const f32 IN = 11.5f, OUT = 39.3f, HIGH = 1.26f; M34 mv; Mtx n, t; model_state(); m34_mul(view, (f32 (*)[4])model->part[i].world, mv); memcpy(n, mv, sizeof n); for (int r = 0; r < 3; r++) n[r][3] = 0;
	for (int k = 0; k < 3; k++) { t[0][k] = n[0][k] * .48f; t[1][k] = n[1][k] * -.48f; } t[0][3] = t[1][3] = .5f;
	GX_LoadPosMtxImm(mv, GX_PNMTX0); GX_LoadNrmMtxImm(n, GX_PNMTX0); GX_LoadTexMtxImm(t, GX_TEXMTX0, GX_MTX2x4); GX_ClearVtxDesc(); GX_SetVtxDesc(GX_VA_POS, GX_DIRECT); GX_SetVtxDesc(GX_VA_NRM, GX_DIRECT); GX_SetVtxDesc(GX_VA_TEX0, GX_DIRECT);
	GX_SetChanCtrl(GX_COLOR0, GX_ENABLE, GX_SRC_REG, GX_SRC_REG, GX_LIGHT0 | GX_LIGHT1 | GX_LIGHT2, GX_DF_CLAMP, GX_AF_NONE); GX_SetChanMatColor(GX_COLOR0A0, (GXColor){255, 255, 255, 255});
	GX_SetNumTexGens(2); GX_SetTexCoordGen(GX_TEXCOORD0, GX_TG_MTX2x4, GX_TG_TEX0, GX_IDENTITY); GX_SetTexCoordGen(GX_TEXCOORD1, GX_TG_MTX2x4, GX_TG_NRM, GX_TEXMTX0); GX_LoadTexObj(&label_tex, GX_TEXMAP2); GX_SetCullMode(GX_CULL_NONE); stages(true); colours(tint, solid);
	GX_Begin(GX_TRIANGLESTRIP, GX_VTXFMT2, 98); for (int k = 0; k <= 48; k++) for (int e = 0; e < 2; e++) { f32 w = k * (f32)M_PI / 24, d = e ? OUT : IN, x = d * cosf(w), z = d * sinf(w); GX_Position3f32(x, HIGH, z); GX_Normal3f32(0, 1, 0); GX_TexCoord2f32(.5f + x / (2 * OUT), .5f + z / (2 * OUT)); } GX_End();
	model_state(); GX_SetCurrentMtx(GX_PNMTX0);
}
static void draw_body(int i, GXColor tint, u8 solid) { colours(tint, solid); draw_part(i, BODY); if (i == disc) draw_label(i, tint, solid); }
/* The background goes behind what is already there: the parts of it that are covered are never shaded. A glow in the colour of the case, which costs no more than a plain picture because only the corners of a net are worked out, and a floor of tiles like those of the intro */
#define FLOOR_DROP 60
#define NET_W 12
#define NET_H 8
static const GXColor GLOW[] = {{104, 124, 172, 255}, {92, 126, 158, 255}, {154, 164, 192, 255}, {214, 138, 84, 255}}, TILE[] = {{176, 168, 255, 255}, {140, 190, 230, 255}, {214, 222, 246, 255}, {255, 196, 140, 255}};      /* indigo, black, platinum, spice */
static u8 blend(f32 a, f32 b, f32 k) { return a + (b - a) * k + .5f; }
static void behind(const App *a);
static void backdrop(const App *a) {
	if (a->mode == MODE_INTRO) { behind(a); return; }
	static const GXColor top = {78, 82, 108, 255}, bottom = {30, 31, 46, 255};
	Mtx44 p; Mtx id; flat_state(); GX_SetBlendMode(GX_BM_NONE, GX_BL_ONE, GX_BL_ZERO, GX_LO_CLEAR); GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_FALSE); guOrtho(p, 0, 480, 0, 640, 0, 1); GX_LoadProjectionMtx(p, GX_ORTHOGRAPHIC); guMtxIdentity(id); id[2][3] = -.99999f; GX_LoadPosMtxImm(id, GX_PNMTX0); GX_LoadTexObj(&font_tex, GX_TEXMAP0);
	GXColor g = GLOW[a->colour & 3], net[NET_H + 1][NET_W + 1]; V3 c = m34_point(view, a->cam.at); f32 z = fmaxf(-c.z, 40), gx = 320 + clampf(lens[0][0] * c.x / z, -1, 1) * 320, gy = 240 - clampf(lens[1][1] * c.y / z - lens[1][2], -1, 1) * 240;
	for (int y = 0; y <= NET_H; y++) for (int x = 0; x <= NET_W; x++) {
		f32 u = (x * 640.0f / NET_W - gx) / 430, v = (y * 480.0f / NET_H - gy + 40) / 330, k = fmaxf(0, 1 - u * u - v * v), t = (f32)y / NET_H; k = k * k * .62f; net[y][x] = (GXColor){blend(blend(top.r, bottom.r, t), g.r, k), blend(blend(top.g, bottom.g, t), g.g, k), blend(blend(top.b, bottom.b, t), g.b, k), 255};
	}
	for (int y = 0; y < NET_H; y++) { GX_Begin(GX_TRIANGLESTRIP, GX_VTXFMT1, 2 * NET_W + 2); for (int x = 0; x <= NET_W; x++) for (int e = 0; e < 2; e++) corner(x * 640.0f / NET_W, (y + e) * 480.0f / NET_H, 0, net[y + e][x], white_s, white_t); GX_End(); }
	/* the floor sinks as the console comes apart, and is gone from below and while a part is in the hand */
	f32 here = (1 - a->alone) * fminf(fmaxf(a->cam.pitch * 6, 0), 1), dark = here * (1 - fminf(a->apart * 6, 1)), low = -FLOOR_DROP * a->apart; GX_LoadProjectionMtx(lens, GX_PERSPECTIVE); if (here <= 0) return;
	GX_SetBlendMode(GX_BM_BLEND, GX_BL_SRCALPHA, GX_BL_INVSRCALPHA, GX_LO_CLEAR); GX_LoadPosMtxImm(view, GX_PNMTX0); GX_LoadTexObj(&tile_tex, GX_TEXMAP0);
	static const struct { f32 far; u8 a; } R[] = {{0, 96}, {260, 82}, {520, 34}, {860, 0}}; GXColor w = TILE[a->colour & 3];
	for (int k = 0; k < 3; k++) { GX_Begin(GX_TRIANGLESTRIP, GX_VTXFMT1, 50); for (int i = 0; i <= 24; i++) for (int e = 0; e < 2; e++) { f32 t = i * (f32)M_PI / 12, x = R[k + e].far * cosf(t), y = R[k + e].far * sinf(t); GXColor n = w; n.a = R[k + e].a * here; corner(x, low, y, n, x / 78 + .5f, y / 78 + .5f); } GX_End(); }
	/* a soft shadow, gone once things are in the air */
	if (dark > 0) { GXColor n = {8, 8, 14, 190 * dark}; GX_LoadTexObj(&soft_tex, GX_TEXMAP0); GX_Begin(GX_QUADS, GX_VTXFMT1, 4); corner(-150, 0, -160, n, 0, 0); corner(150, 0, -160, n, 1, 0); corner(150, 0, 160, n, 1, 1); corner(-150, 0, 160, n, 0, 1); GX_End();
		for (int k = 0; k < 2; k++) if (a->body[k] >= 0) { f32 x = k ? 165 : -165, z = 215 + 190 * (1 - a->in[k]); n.a = 150 * dark * a->in[k]; GX_Begin(GX_QUADS, GX_VTXFMT1, 4); corner(x - 118, 0, z - 88, n, 0, 0); corner(x + 118, 0, z - 88, n, 1, 0); corner(x + 118, 0, z + 98, n, 1, 1); corner(x - 118, 0, z + 98, n, 0, 1); GX_End(); } }
}
/* The ground of the intro, as far away as the backdrop */
static void behind(const App *a) {
	Mtx44 p; Mtx id; flat_state(); GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_FALSE); guOrtho(p, 0, 480, 0, a->wide ? 640 * 4 / 3.0f : 640, 0, 1); GX_LoadProjectionMtx(p, GX_ORTHOGRAPHIC); guMtxIdentity(id); id[2][3] = -.99999f; GX_LoadPosMtxImm(id, GX_PNMTX0); GX_SetCurrentMtx(GX_PNMTX0); GX_LoadTexObj(&font_tex, GX_TEXMAP0); ui_ground(a);
}
/* ---- smooth edges. Every picture is moved by less than a pixel and mixed with the ones before it. The faster things move, the less of the past is kept, or they would leave a trail. Once everything is still, 16 pictures are averaged and the result is shown again without drawing the console ---- */
#define ENOUGH 16
typedef struct { M34 view; Mtx44 lens; f32 v[32]; int32_t n[12]; } Look;
static Look before; static int still; static u32 frame;
static Look look_now(const App *a) { Look l; memset(&l, 0, sizeof l); memcpy(l.view, view, sizeof view); memcpy(l.lens, lens, sizeof lens); f32 v[32] = {a->apart * 500, a->lid * 160, a->alone * 200, a->glow * 6, a->press[0] * 6, a->press[1] * 6, a->disc_in * 120}; for (int i = 0; i < PLUGS; i++) v[8 + i] = a->in[i] * 250; if (a->body[0] >= 0 || a->body[1] >= 0) for (int i = 0; i < PAD_CROSS + 6; i++) v[12 + i] = a->live[i] * 5; int32_t n[12] = {a->selected, a->xray, a->colour, a->config, a->power, a->disc, a->mode == MODE_LOOK, a->blink > 0, a->mode == MODE_TREE ? a->node : -1}; memcpy(l.v, v, sizeof v); memcpy(l.n, n, sizeof n); return l; }
/* How far the picture has moved, in pixels, about: a few points near the middle of the view, and whatever moves by itself */
static f32 moved(const Look *p, const Look *q, V3 at) {
	f32 most = 0; for (int i = 0; i < 32; i++) most = fmaxf(most, fabsf(p->v[i] - q->v[i]));
	for (int k = 0; k < 5; k++) { static const f32 o[5][3] = {{0, 0, 0}, {90, 0, 0}, {-90, 0, 0}, {0, 70, 60}, {0, -50, -60}}; V3 w = v3(at.x + o[k][0], at.y + o[k][1], at.z + o[k][2]), c = m34_point((f32 (*)[4])p->view, w), d = m34_point((f32 (*)[4])q->view, w); f32 cz = fmaxf(-c.z, 4), dz = fmaxf(-d.z, 4);
		most = fmaxf(most, fmaxf(fabsf(p->lens[0][0] * c.x / cz - q->lens[0][0] * d.x / dz) * 320, fabsf(p->lens[1][1] * c.y / cz - p->lens[1][2] - q->lens[1][1] * d.y / dz + q->lens[1][2]) * 240)); }
	return most;
}
static void show_last(u8 share) {
	Mtx44 p; Mtx id; flat_state(); GX_SetZMode(GX_FALSE, GX_ALWAYS, GX_FALSE); guOrtho(p, 0, 480, 0, 640, 0, 1); GX_LoadProjectionMtx(p, GX_ORTHOGRAPHIC); guMtxIdentity(id); GX_LoadPosMtxImm(id, GX_PNMTX0); GX_SetCurrentMtx(GX_PNMTX0); GX_LoadTexObj(&last_tex, GX_TEXMAP0);
	stage(0, GX_TEXCOORD0, GX_TEXMAP0, GX_COLOR0A0, GX_CC_ZERO, GX_CC_ZERO, GX_CC_ZERO, GX_CC_TEXC, GX_CA_ZERO, GX_CA_ZERO, GX_CA_ZERO, GX_CA_RASA); if (share == 255) GX_SetBlendMode(GX_BM_NONE, GX_BL_ONE, GX_BL_ZERO, GX_LO_CLEAR);
	GXColor c = {255, 255, 255, share}; GX_Begin(GX_QUADS, GX_VTXFMT1, 4); corner(0, 0, 0, c, 0, 0); corner(640, 0, 0, c, 1, 0); corner(640, 480, 0, c, 1, 1); corner(0, 480, 0, c, 0, 1); GX_End();
}
static void keep(void) {
	int w = screen->fbWidth, h = screen->efbHeight; GX_SetTexCopySrc(0, 0, w, h); GX_SetTexCopyDst(w, h, GX_TF_RGBA8, GX_FALSE); GX_SetCopyFilter(GX_FALSE, NULL, GX_FALSE, NULL); GX_CopyTex(last, GX_FALSE); GX_PixModeSync(); GX_InvalidateTexAll(); GX_SetCopyFilter(screen->aa, screen->sample_pattern, GX_TRUE, screen->vfilter);
}
static f32 part_of(u32 i, int b) { f32 f = 1, r = 0; for (; i; i /= b) { f /= b; r += f * (i % b); } return r - .5f; }      /* 1/2, 1/4, 3/4, 1/8 …: evenly spread, wherever you stop */
void draw_scene(App *a) {
	bool rough = a->rough || !last;
	drawn = corners = 0; disc = a->disc_part; fill_palette(a); if (model_bend(a->m, a->apart)) for (int i = 0; i < model->meshes; i++) { const Mesh *s = &model->mesh[i]; if (s->keys) { DCFlushRange(s->own_pos, s->points[0] * 6); DCFlushRange(s->own_nrm, s->normals * 6); } }
	V3 r = a->right, u = a->up, b = a->back, e = v3(a->eye[0], a->eye[1], a->eye[2]); M34 v = {{r.x, r.y, r.z, -v3_dot(r, e)}, {u.x, u.y, u.z, -v3_dot(u, e)}, {b.x, b.y, b.z, -v3_dot(b, e)}}; for (int k = 0; k < 3; k++) for (int i = 0; i < 3; i++) v[k][i] *= i == 1 ? 1 - a->squash : 1 + a->squash;
	memcpy(view, v, sizeof v);
	guPerspective(lens, VIEW_ANGLE, app_aspect(a), 4, 3000); lens[1][2] -= app_lift(a); lens[0][2] -= app_shift(a);
	Look now = look_now(a); static bool any; f32 far = any ? moved(&now, &before, a->cam.at) : 1e9f; bool cut = !any || memcmp(now.n, before.n, sizeof now.n); any = !rough; int share = 0;
	if (rough) still = 0;
	else if (cut) { still = 0; before = now; }
	else if (far < .03f) { if (++still > ENOUGH && !draw_always) { static bool told; if (!told) { told = true; gc_mark("settled"); } show_last(255); gc_count("triangles", 0); gc_count("corners", 0); return; } int k = still < ENOUGH ? still : ENOUGH - 1; share = 255 * k / (k + 1); }     /* `before` stays where it was, so that a very slow movement is noticed in the end */
	else { still = 1; before = now; f32 s = .68f / (1 + .6f * far); share = s < .08f ? 0 : 255 * s; }
	if (!rough) { frame++; u32 k = (still ? (u32)still : frame) % ENOUGH + 1; lens[0][2] += part_of(k, 2) * 2 / screen->fbWidth; lens[1][2] += part_of(k, 3) * 2 / screen->efbHeight; }
	GX_LoadProjectionMtx(lens, GX_PERSPECTIVE);
	GX_InvVtxCache(); view_work_out(&seen, a); lights(); model_state(); GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_TRUE); GX_SetCurrentMtx(GX_PNMTX0);
	bool listed = a->mode == MODE_TREE; int sel = a->selected >= 0 ? a->selected : listed ? a->node : -1; f32 pulse = a->mode == MODE_LOOK || a->alone > 0 ? .3f * a->glow : .3f + .4f * a->glow; if (a->still) pulse = a->mode == MODE_LOOK ? 0 : .3f; GXColor none = {0, 0, 0, 0}, blue = {70, 160, 255, 255 * pulse};
	u8 rest = 255 * (1 - a->alone); bool fading = rest < 255, held = a->mode == MODE_LOOK; const bool *mine = seen.mine; const int *o = seen.order, n = seen.count;
	GX_SetBlendMode(GX_BM_NONE, GX_BL_ONE, GX_BL_ZERO, GX_LO_CLEAR);
	for (int k = 0; k < n; k++) { int i = o[k]; if (!mine[i] && fading) continue; draw_body(i, mine[i] ? blue : none, 255); colours(mine[i] ? blue : none, 255); if (!a->xray || (mine[i] && held)) draw_part(i, CASE); }
	backdrop(a); if (a->mode != MODE_INTRO && a->veil > 0) behind(a);
	bool ghost = sel >= 0 && a->alone < 1; if (!fading && !a->xray && !ghost) goto done;
	model_state(); GX_SetCurrentMtx(GX_PNMTX0); GX_SetBlendMode(GX_BM_BLEND, GX_BL_SRCALPHA, GX_BL_INVSRCALPHA, GX_LO_CLEAR); GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_TRUE); /* what you can see through goes last */
	if (fading) for (int k = 0; k < n; k++) { int i = o[k]; if (mine[i]) continue; draw_body(i, none, rest); colours(none, rest); if (!a->xray) draw_part(i, CASE); }
	GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_FALSE);
	if (a->xray) for (int i = 0; i < model->parts; i++) if (seen.on[i] && !(mine[i] && held)) { colours(mine[i] ? blue : none, mine[i] ? 120 : 46 * rest / 255); draw_part(i, CASE); }
	if (ghost) { /* where the chosen part is hidden behind something, show its shape through it */
		GX_SetZMode(GX_TRUE, GX_GREATER, GX_FALSE); blue.a = 235; if (listed) blue = (GXColor){110, 200, 255, 245}; for (int k = 0; k < n; k++) if (mine[o[k]]) { f32 r = model->mesh[model->part[o[k]].mesh].radius; /* while looking through the tree a small part must stand out, and a large one must not cover everything with its insides */
			colours(blue, (listed ? fminf(fmaxf(250 - r * 4, 30), 215) : 84) * (1 - a->alone)); draw_part(o[k], BODY); draw_part(o[k], CASE); }
	}
done:
	if (!rough) { if (share) show_last(share); keep(); }
	gc_count("triangles", drawn); gc_count("corners", corners);
}
