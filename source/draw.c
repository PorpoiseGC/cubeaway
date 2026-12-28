/* The 3D picture. Each part is one display list in the file, drawn with its own matrix. A corner's colour is an index into a palette, so recolouring the console means changing a few palette entries. */
#include <malloc.h>
#include <math.h>
#include <string.h>
#include "draw.h"
#include "gcdev.h"
#include "view.h"

static const Model *model; static GXTexObj font_tex, shine_tex, soft_tex; static u8 *palette; static int font_w, font_h, pal_key = -1;
static f32 white_s, white_t; static GXColor tint_now; static u8 solid_now; static f32 view[3][4]; static Mtx44 lens;

/* A small picture of a bright studio, looked up by the direction a surface faces. It is what makes metal look like metal. */
static void make_textures(void) {
	u8 *t = memalign(32, 64 * 64), *s = memalign(32, 64 * 64);
	for (int i = 0; i < 64 * 64; i++) { /* GX_TF_I8 is stored in blocks of 8 by 4 */
		int b = i / 32, x = (b % 8) * 8 + i % 8, y = b / 8 * 4 + i % 32 / 8; f32 u = (x - 31.5f) / 32, v = (31.5f - y) / 32, r = u * u + v * v;
		f32 sky = .1f + .42f * fmaxf(0, v), box = fmaxf(0, 1 - fabsf(u + .28f) * 2.6f) * fmaxf(0, 1 - fabsf(v - .5f) * 2.8f) * 2.6f, strip = fmaxf(0, 1 - fabsf(u - .62f) * 7) * fmaxf(0, 1 - fabsf(v) * 1.5f), floor = fmaxf(0, -v - .55f) * .35f, l = sky + fminf(box, 1) + strip * .6f + floor;
		t[i] = fminf(l * .62f, 1) * 255; f32 k = fmaxf(0, 1 - sqrtf(r)); s[i] = k * k * (3 - 2 * k) * 255;
	}
	DCFlushRange(t, 64 * 64); DCFlushRange(s, 64 * 64); GX_InitTexObj(&shine_tex, t, 64, 64, GX_TF_I8, GX_CLAMP, GX_CLAMP, GX_FALSE); GX_InitTexObj(&soft_tex, s, 64, 64, GX_TF_I8, GX_CLAMP, GX_CLAMP, GX_FALSE);
}

void draw_start(const Model *m, const Font *f) {
	model = m; palette = memalign(32, MAX_COLOURS * 4); make_textures(); font_w = f->w; font_h = f->h; { Glyph w = font_pic(f, PIC_WHITE); white_s = (w.x + 4.0f) / font_w; white_t = (w.y + 4.0f) / font_h; } GX_InitTexObj(&font_tex, (void *)f->pixels, f->w, f->h, GX_TF_I4, GX_CLAMP, GX_CLAMP, GX_FALSE);
	/* 0: the model. The size of a normal is set for stiff parts and cables in turn, because the lists name format 0. 1: flat things, sent directly */
	GX_SetVtxAttrFmt(GX_VTXFMT0, GX_VA_POS, GX_POS_XYZ, GX_S16, 0); GX_SetVtxAttrFmt(GX_VTXFMT0, GX_VA_CLR0, GX_CLR_RGBA, GX_RGBA8, 0);
	GX_SetVtxAttrFmt(GX_VTXFMT1, GX_VA_POS, GX_POS_XYZ, GX_F32, 0); GX_SetVtxAttrFmt(GX_VTXFMT1, GX_VA_CLR0, GX_CLR_RGBA, GX_RGBA8, 0); GX_SetVtxAttrFmt(GX_VTXFMT1, GX_VA_TEX0, GX_TEX_ST, GX_F32, 0);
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
void draw_flat(void) {
	Mtx44 p; Mtx id; flat_state(); GX_SetZMode(GX_FALSE, GX_ALWAYS, GX_FALSE); guOrtho(p, 0, 480, 0, 640, 0, 1); GX_LoadProjectionMtx(p, GX_ORTHOGRAPHIC); guMtxIdentity(id); GX_LoadPosMtxImm(id, GX_PNMTX0); GX_SetCurrentMtx(GX_PNMTX0); GX_LoadTexObj(&font_tex, GX_TEXMAP0);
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
	static const struct { V3 at; GXColor c; } L[3] = {{{160, 420, 260}, {176, 168, 152, 255}}, {{-300, 180, -260}, {64, 74, 100, 255}}, {{0, 0, 0}, {46, 46, 50, 255}}};
	for (int i = 0; i < 3; i++) { GXLightObj o; V3 p = i == 2 ? v3(0, 0, 1) : m34_unpoint(view, v3(0, 0, 0)); if (i < 2) { V3 q = L[i].at; p = v3(view[0][0] * q.x + view[0][1] * q.y + view[0][2] * q.z, view[1][0] * q.x + view[1][1] * q.y + view[1][2] * q.z, view[2][0] * q.x + view[2][1] * q.y + view[2][2] * q.z); } /* very far away, so that it shines the same way everywhere */
		p = v3_mul(v3_unit(p), 1e6f); GX_InitLightPos(&o, p.x, p.y, p.z); GX_InitLightColor(&o, L[i].c); GX_LoadLightObj(&o, GX_LIGHT0 << i); }
}
static bool cable; static int placed;
static void model_state(void) {
	GX_ClearVtxDesc(); GX_SetVtxDesc(GX_VA_POS, GX_INDEX16); GX_SetVtxDesc(GX_VA_NRM, GX_DIRECT); GX_SetVtxAttrFmt(GX_VTXFMT0, GX_VA_NRM, GX_NRM_XYZ, GX_S8, 0); cable = false; placed = -1; GX_SetVtxDesc(GX_VA_CLR0, GX_INDEX8); GX_SetArray(GX_VA_CLR0, palette, 4);
	GX_SetNumChans(1); GX_SetChanAmbColor(GX_COLOR0A0, (GXColor){62, 64, 78, 255});
	GX_SetChanCtrl(GX_COLOR0, GX_ENABLE, GX_SRC_REG, GX_SRC_VTX, GX_LIGHT0 | GX_LIGHT1 | GX_LIGHT2, GX_DF_CLAMP, GX_AF_NONE); GX_SetChanCtrl(GX_ALPHA0, GX_DISABLE, GX_SRC_REG, GX_SRC_VTX, 0, GX_DF_NONE, GX_AF_NONE);
	GX_SetNumTexGens(1); GX_SetTexCoordGen(GX_TEXCOORD0, GX_TG_MTX2x4, GX_TG_NRM, GX_TEXMTX0); GX_LoadTexObj(&shine_tex, GX_TEXMAP0);
	/* stage 0: light × colour + studio × how shiny it is. Stage 1, only while something is tinted: mix in the tint */
	GX_SetTevOrder(GX_TEVSTAGE0, GX_TEXCOORD0, GX_TEXMAP0, GX_COLOR0A0); GX_SetTevColorIn(GX_TEVSTAGE0, GX_CC_ZERO, GX_CC_TEXC, GX_CC_RASA, GX_CC_RASC); GX_SetTevColorOp(GX_TEVSTAGE0, GX_TEV_ADD, GX_TB_ZERO, GX_CS_SCALE_1, GX_TRUE, GX_TEVPREV);
	GX_SetTevAlphaIn(GX_TEVSTAGE0, GX_CA_ZERO, GX_CA_ZERO, GX_CA_ZERO, GX_CA_A1); GX_SetTevAlphaOp(GX_TEVSTAGE0, GX_TEV_ADD, GX_TB_ZERO, GX_CS_SCALE_1, GX_TRUE, GX_TEVPREV);
	GX_SetTevOrder(GX_TEVSTAGE1, GX_TEXCOORDNULL, GX_TEXMAP_NULL, GX_COLORNULL); GX_SetTevColorIn(GX_TEVSTAGE1, GX_CC_CPREV, GX_CC_C0, GX_CC_A0, GX_CC_ZERO); GX_SetTevColorOp(GX_TEVSTAGE1, GX_TEV_ADD, GX_TB_ZERO, GX_CS_SCALE_1, GX_TRUE, GX_TEVPREV);
	GX_SetTevAlphaIn(GX_TEVSTAGE1, GX_CA_ZERO, GX_CA_ZERO, GX_CA_ZERO, GX_CA_APREV); GX_SetTevAlphaOp(GX_TEVSTAGE1, GX_TEV_ADD, GX_TB_ZERO, GX_CS_SCALE_1, GX_TRUE, GX_TEVPREV);
	GX_SetCullMode(GX_CULL_FRONT); /* GX calls clockwise the front; this model, like most, is the other way round */
	tint_now = (GXColor){1, 1, 1, 1}; solid_now = 1;
}
static void colours(GXColor tint, u8 solid) {
	if (memcmp(&tint, &tint_now, 4)) { tint_now = tint; GX_SetNumTevStages(tint.a ? 2 : 1); if (tint.a) GX_SetTevColor(GX_TEVREG0, tint); }
	if (solid != solid_now) { solid_now = solid; GX_SetTevColor(GX_TEVREG1, (GXColor){0, 0, 0, solid}); }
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
/* The background goes behind what is already there: the parts of it that are covered are never shaded */
static void backdrop(const App *a) {
	static const GXColor top = {104, 110, 138, 255}, bottom = {38, 40, 56, 255};
	Mtx44 p; Mtx id; flat_state(); GX_SetBlendMode(GX_BM_NONE, GX_BL_ONE, GX_BL_ZERO, GX_LO_CLEAR); GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_FALSE); guOrtho(p, 0, 480, 0, 640, 0, 1); GX_LoadProjectionMtx(p, GX_ORTHOGRAPHIC); guMtxIdentity(id); id[2][3] = -.99999f; GX_LoadPosMtxImm(id, GX_PNMTX0); GX_LoadTexObj(&font_tex, GX_TEXMAP0);
	draw_fade(0, 0, 640, 480, top, bottom);
	/* a soft shadow on the table, gone once things are in the air */
	f32 dark = (1 - fminf(a->apart * 6, 1)) * (1 - a->alone) * fminf(fmaxf(a->cam.pitch * 6, 0), 1); GX_LoadProjectionMtx(lens, GX_PERSPECTIVE);
	if (dark > 0) { GXColor c = {8, 8, 14, 190 * dark}; GX_SetBlendMode(GX_BM_BLEND, GX_BL_SRCALPHA, GX_BL_INVSRCALPHA, GX_LO_CLEAR); GX_LoadTexObj(&soft_tex, GX_TEXMAP0); GX_LoadPosMtxImm(view, GX_PNMTX0); GX_Begin(GX_QUADS, GX_VTXFMT1, 4); corner(-150, 0, -160, c, 0, 0); corner(150, 0, -160, c, 1, 0); corner(150, 0, 160, c, 1, 1); corner(-150, 0, 160, c, 0, 1); GX_End(); }
}
void draw_scene(App *a) {
	drawn = corners = 0; fill_palette(a); if (model_bend(a->m, a->apart)) for (int i = 0; i < model->meshes; i++) { const Mesh *s = &model->mesh[i]; if (s->keys) { DCFlushRange(s->own_pos, s->points[0] * 6); DCFlushRange(s->own_nrm, s->normals * 6); } }
	V3 r = a->right, u = a->up, b = a->back, e = v3(a->eye[0], a->eye[1], a->eye[2]); M34 v = {{r.x, r.y, r.z, -v3_dot(r, e)}, {u.x, u.y, u.z, -v3_dot(u, e)}, {b.x, b.y, b.z, -v3_dot(b, e)}}; memcpy(view, v, sizeof v);
	guPerspective(lens, VIEW_ANGLE, app_aspect(a), 4, 3000); lens[1][2] -= app_lift(a); GX_LoadProjectionMtx(lens, GX_PERSPECTIVE);
	GX_InvVtxCache(); view_work_out(&seen, a); lights(); model_state(); GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_TRUE); GX_SetCurrentMtx(GX_PNMTX0);
	int sel = a->selected; f32 pulse = a->mode == MODE_LOOK || a->alone > 0 ? .3f * a->glow : .3f + .4f * a->glow; if (a->still) pulse = a->mode == MODE_LOOK ? 0 : .3f; GXColor none = {0, 0, 0, 0}, blue = {70, 160, 255, 255 * pulse};
	u8 rest = 255 * (1 - a->alone); bool fading = rest < 255, held = a->mode == MODE_LOOK; const bool *mine = seen.mine; const int *o = seen.order, n = seen.count;
	GX_SetBlendMode(GX_BM_NONE, GX_BL_ONE, GX_BL_ZERO, GX_LO_CLEAR);
	for (int k = 0; k < n; k++) { int i = o[k]; if (!mine[i] && fading) continue; colours(mine[i] ? blue : none, 255); draw_part(i, BODY); if (!a->xray || (mine[i] && held)) draw_part(i, CASE); }
	backdrop(a);
	bool ghost = sel >= 0 && a->alone < 1; if (!fading && !a->xray && !ghost) goto done;
	model_state(); GX_SetCurrentMtx(GX_PNMTX0); GX_SetBlendMode(GX_BM_BLEND, GX_BL_SRCALPHA, GX_BL_INVSRCALPHA, GX_LO_CLEAR); GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_TRUE); /* what you can see through goes last */
	if (fading) for (int k = 0; k < n; k++) { int i = o[k]; if (mine[i]) continue; colours(none, rest); draw_part(i, BODY); if (!a->xray) draw_part(i, CASE); }
	GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_FALSE);
	if (a->xray) for (int i = 0; i < model->parts; i++) if (seen.on[i] && !(mine[i] && held)) { colours(mine[i] ? blue : none, mine[i] ? 120 : 46 * rest / 255); draw_part(i, CASE); }
	if (ghost) { /* where the chosen part is hidden behind something, show its shape through it */
		GX_SetZMode(GX_TRUE, GX_GREATER, GX_FALSE); blue.a = 235; colours(blue, 84 * (1 - a->alone)); for (int k = 0; k < n; k++) if (mine[o[k]]) { draw_part(o[k], BODY); draw_part(o[k], CASE); }
	}
done:
	gc_count("triangles", drawn); gc_count("corners", corners);
}
