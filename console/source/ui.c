/* Words and buttons. Everything stays 32 pixels from the sides and 24 from the top and bottom, because a TV cuts off the edges. */
#include <stdio.h>
#include <string.h>
#include "draw.h"
/* A wide TV stretches the same 640 pixels, so there the page is 853 wide and is squeezed before the TV stretches it back */
static float WIDTH = 640, LEFT = 36;
#define RIGHT (WIDTH - LEFT)
#define MIDDLE (WIDTH / 2)
static const Font *font;
static const GXColor WHITE = {244, 245, 250, 255}, GREY = {182, 187, 206, 255}, AMBER = {255, 196, 92, 255}, INK = {24, 25, 34, 255}, PANEL = {18, 19, 30, 214}, CLEAR = {18, 19, 30, 0};
static GXColor fade(GXColor c, float k) { c.a *= k; return c; }

static float words(int size, float x, float y, const char *s, int n, GXColor c) { /* y is the top of the line */
	int base = y + font_ascent(font, size);
	for (int i = 0; s[i] && (n < 0 || i < n); i++) { Glyph g = font_glyph(font, size, s[i]); if (g.w) draw_image((int)(x + .5f) + g.left, base + g.top, g.w, g.h, g, c); x += g.advance / 64.0f; }
	return x;
}
static void box(float x, float y, float w, float h, float r, GXColor c) { /* rounded corners, from the picture of a disc */
	Glyph d = font_pic(font, PIC_DISC), q = d; q.w = d.w / 2; q.h = d.h / 2;
	for (int i = 0; i < 4; i++) { Glyph k = q; k.x += i & 1 ? q.w : 0; k.y += i & 2 ? q.h : 0; draw_image(i & 1 ? x + w - r : x, i & 2 ? y + h - r : y, r, r, k, c); }
	draw_fade(x + r, y, w - 2 * r, h, c, c); draw_fade(x, y + r, r, h - 2 * r, c, c); draw_fade(x + w - r, y + r, r, h - 2 * r, c, c);
}
/* A button as it looks on the controller, in its own colour. Returns the x after it. */
static float button(float x, float y, const char *b, float k) {
	static const struct { const char *name; GXColor back, front; int pic; } B[] = {{"A", {46, 178, 140, 255}, {255, 255, 255, 255}, PIC_DISC}, {"B", {214, 62, 66, 255}, {255, 255, 255, 255}, PIC_DISC}, {"X", {186, 190, 200, 255}, {40, 42, 52, 255}, PIC_DISC}, {"Y", {186, 190, 200, 255}, {40, 42, 52, 255}, PIC_DISC}, {"L", {168, 172, 184, 255}, {40, 42, 52, 255}, PIC_TRIGGER}, {"R", {168, 172, 184, 255}, {40, 42, 52, 255}, PIC_TRIGGER}, {"Z", {104, 92, 200, 255}, {255, 255, 255, 255}, PIC_TRIGGER}, {"C", {240, 192, 60, 255}, {60, 44, 8, 255}, PIC_DISC}, {"stick", {196, 200, 210, 255}, {0}, PIC_STICK}, {"pad", {196, 200, 210, 255}, {0}, PIC_CROSS}};
	for (unsigned i = 0; i < sizeof B / sizeof *B; i++) if (!strcmp(b, B[i].name)) {
		Glyph g = font_pic(font, B[i].pic); float w = B[i].pic == PIC_TRIGGER ? 31 : 25, h = B[i].pic == PIC_TRIGGER ? 22 : 25; draw_image(x, y + (25 - h) / 2, w, h, g, fade(B[i].back, k));
		if (B[i].front.a) words(SMALL, x + (w - font_width(font, SMALL, b, -1)) / 2, y + 1, b, -1, fade(B[i].front, k));
		return x + w + 7;
	}
	float w = font_width(font, SMALL, b, -1) + 18; box(x, y + 1, w, 23, 11, fade((GXColor){168, 172, 184, 255}, k)); words(SMALL, x + 9, y + 1, b, -1, fade(INK, k)); return x + w + 7;   /* START */
}
static float dim = 1;                                                        /* the hints come in as the intro goes */
static float hint(float x, float y, const char *b, const char *what, float k) { k *= dim; return words(SMALL, button(x, y, b, k), y + 1, what, -1, fade(WHITE, k)) + 20; }

static void panel(const App *a) { /* the chosen part: name, what it is, what is in the way */
	float k = a->panel; int s = a->selected >= 0 ? a->selected : a->last; if (k < .02f || s < 0) return;
	const Part *p = &a->m->part[s]; const char *at[5]; int n[5], cut, line = font_line(font, SMALL) + 1; char first[200]; const char *more[2]; int mn[2];
	int lines = font_wrap(font, SMALL, p->text, RIGHT - LEFT, 3, at, n, NULL), extra = 0; if (*p->first) { snprintf(first, sizeof first, "Comes off first: %s.", p->first); extra = font_wrap(font, SMALL, first, RIGHT - LEFT, 2, more, mn, &cut); }
	float h = font_line(font, LARGE) + 4 + (lines + extra) * line + 40, y = 480 - 24 - h + (1 - k) * 24; draw_fade(0, y - 56, WIDTH, 56, CLEAR, fade(PANEL, k)); draw_fade(0, y, WIDTH, 480 - y, fade(PANEL, k), fade(PANEL, k));
	words(SMALL, LEFT, y - 22, a->m->group[p->group], -1, fade(AMBER, k)); words(LARGE, LEFT, y, p->name, -1, fade(WHITE, k)); y += font_line(font, LARGE) + 4;
	for (int i = 0; i < lines; i++, y += line) words(SMALL, LEFT, y, at[i], n[i], fade(GREY, k));
	for (int i = 0; i < extra; i++, y += line) { float x = words(SMALL, LEFT, y, more[i], mn[i], fade(WHITE, k * .85f)); if (cut && i == 1) words(SMALL, x, y, "...", -1, fade(WHITE, k * .85f)); }
}
static void tree(const App *a) { /* the list of parts, on the left. The console moves over to the right of it */
	float k = a->side, w = a->wide ? 322 : 300, x = LEFT - (1 - k) * (w + LEFT), y = 34, h = TREE_ROWS * 35 + 14, step = 35; if (k < .02f || !a->lines) return;
	box(x - 6, y - 8, w + 12, h, 14, fade(PANEL, k));
	for (int i = a->top; i < a->lines && i < a->top + TREE_ROWS; i++, y += step) {
		const Line *l = &a->tree[i]; bool on = i == a->line; if (on) box(x, y - 3, w - 6, 31, 10, fade((GXColor){92, 82, 190, 255}, k));
		float in = x + 8 + l->depth * 15, end = x + w - 14; GXColor c = fade(on || l->depth == 0 ? WHITE : GREY, k);
		if (l->more) { float cx = in + 6, cy = y + 12; float shut[8] = {cx - 3, cy - 6, cx + 5, cy, cx + 5, cy, cx - 3, cy + 6}, open[8] = {cx - 6, cy - 3, cx + 6, cy - 3, cx, cy + 5, cx, cy + 5}; draw_shape(l->open ? open : shut, c); }
		if (l->count) { char n[8]; snprintf(n, sizeof n, "%d", l->count); end -= font_width(font, SMALL, n, -1); words(SMALL, end, y, n, -1, fade(on ? WHITE : GREY, k)); end -= 8; }
		const char *s = app_node_name(a, l->node); int n = strlen(s), all = n; float tx = in + 20, room = end - tx; if (font_width(font, SMALL, s, n) > room) { room -= font_width(font, SMALL, "...", -1); while (n > 1 && (font_width(font, SMALL, s, n) > room || s[n - 1] == ' ')) n--; }
		tx = words(SMALL, tx, y, s, n, c); if (n < all) words(SMALL, tx, y, "...", -1, c);
	}
	if (a->lines > TREE_ROWS) { float run = TREE_ROWS * step - 8, bar = run * TREE_ROWS / a->lines, at = 32 + run * a->top / a->lines; draw_fade(x + w - 1, 32, 3, run, fade(WHITE, .12f * k), fade(WHITE, .12f * k)); draw_fade(x + w - 1, at, 3, bar, fade(WHITE, .6f * k), fade(WHITE, .6f * k)); }
}
static void hints(const App *a) {
	const char *act = app_action(a); float x = LEFT, y = 480 - 24 - 26;
	if (a->mode == MODE_TREE) { const Line *l = &a->tree[a->line]; x = hint(x, y, "A", l->node < NODE_GROUP ? "Go to it" : l->open ? "Close" : "Open", 1); x = hint(x, y, "pad", "Move and open", 1); hint(x, y, "B", "Back", 1); return; }
	if (a->mode == MODE_LOOK) { if (act) x = hint(x, y, "A", act, 1); x = hint(x, y, "B", "Put it down", 1); hint(x, y, "pad", "Next part", 1); return; }
	if (a->pointing) { if (act && a->selected >= 0) x = hint(x, y, "A", act, 1); x = hint(x, y, "stick", "Point", 1); hint(x, y, "C", "Slide the view", 1); return; }
	if (act) x = hint(x, y, "A", act, 1);
	if (a->selected >= 0) { bool more = strcmp(act ? act : "", "Pick it up"); if (more) x = hint(x, y, "Y", "Pick it up", 1); x = hint(x, y, "B", "Let go", 1); if (!more) hint(x, y, "pad", "Parts", 1); return; }
	if (a->apart < 1) x = hint(x, y, "R", "Pull apart", 1); else x = hint(x, y, "L", "Put together", 1);
	x = hint(x, y, "pad", "Parts", 1); hint(x, y, "START", "Menu", 1);
}
static void menu(const App *a) { /* two pages: what is on the table, and how the program behaves */
	static const char *const row[] = {"Colour", "Power", "Game disc", "Controller", "WaveBird", "Memory cards", "PicoLoader", "SD card and network", "Put everything back", "Turn when idle", "Music", "Sound effects", "Rumble", "Smooth edges", "Screen", "Controls", "Exit"}; _Static_assert(sizeof row / sizeof *row == ROWS, "every row needs a name");
	static const char *const loud[VOLUMES + 1] = {"Off", "25%", "50%", "75%", "100%"}, *const card[4] = {"None", "Slot A", "Slot B", "Both"}, *const page[2] = {"Console", "Settings"};
	const char *value[ROWS] = {[ROW_COLOUR] = a->m->case_name[a->colour], [ROW_POWER] = a->power ? "On" : "Off", [ROW_DISC] = a->disc ? "In" : "Out", [ROW_WIRED] = a->extras & WITH_WIRED ? "Plugged in" : "None", [ROW_WAVEBIRD] = a->extras & WITH_WAVEBIRD ? "Plugged in" : "None", [ROW_CARDS] = card[a->extras >> 4 & 3], [ROW_PICO] = a->config & WITH_PICO ? "Fitted" : "None", [ROW_ADAPTERS] = a->config & WITH_ADAPTERS ? "Fitted" : "None",
		[ROW_TURN] = a->turntable ? "On" : "Off", [ROW_MUSIC] = loud[a->music], [ROW_EFFECTS] = loud[a->effects], [ROW_RUMBLE] = a->rumble_on ? "On" : "Off", [ROW_SMOOTH] = a->rough ? "Off" : "On", [ROW_WIDE] = a->wide ? "16:9" : "4:3"};
	float x = LEFT, w = 380, y = 40; int now = a->row >= PAGE_2, from = now ? PAGE_2 : 0, to = now ? ROWS : PAGE_2; draw_fade(0, 0, WIDTH, 480, (GXColor){10, 10, 18, 90}, (GXColor){10, 10, 18, 90}); box(x - 6, y - 10, w + 12, 380, 14, PANEL);
	for (int i = 0; i < 2; i++) { /* the names of the pages, with the triggers that turn to them at the ends */
		float half = (w - 88) / 2, tx = x + 44 + i * half; if (i == now) box(tx, y, half, 32, 11, (GXColor){60, 56, 108, 255});
		words(SMALL, tx + (half - font_width(font, SMALL, page[i], -1)) / 2, y + 5, page[i], -1, i == now ? WHITE : GREY); button(i ? x + w - 38 : x + 6, y + 4, i ? "R" : "L", i == now ? .4f : 1);
	}
	y += 46;
	for (int i = from; i < to; i++, y += 35) {
		bool on = i == a->row; if (on) box(x, y - 3, w, 31, 10, (GXColor){92, 82, 190, 255});
		words(SMALL, x + 12, y, row[i], -1, on ? WHITE : GREY); if (!value[i]) continue;
		float vw = font_width(font, SMALL, value[i], -1), vx = x + w - 26 - vw; words(SMALL, vx, y, value[i], -1, WHITE); if (on) { words(SMALL, vx - 15, y, "<", -1, WHITE); words(SMALL, vx + vw + 5, y, ">", -1, WHITE); }
	}
	float hx = hint(LEFT, 480 - 24 - 26, "A", value[a->row] ? "Change" : "Choose", 1); hint(hx, 480 - 24 - 26, "B", "Back", 1);
}
/* ---- the intro: a cube rolls around a square and lights the tiles it lands on, then a big one grows out of the middle. The same as in the web version, seen from the same side ---- */
#define CUBE 54.0f
static float ease(float t, float x1, float y1, float x2, float y2) { /* the curves that CSS uses */
	float lo = 0, hi = 1; if (t <= 0) return 0; if (t >= 1) return 1;
	for (int i = 0; i < 14; i++) { float u = (lo + hi) / 2, x = 3 * u * (1 - u) * (1 - u) * x1 + 3 * u * u * (1 - u) * x2 + u * u * u; if (x < t) lo = u; else hi = u; }
	return 3 * lo * (1 - lo) * (1 - lo) * y1 + 3 * lo * lo * (1 - lo) * y2 + lo * lo * lo;
}
typedef struct { float x, y; } Spot;
static Spot spot(V3 p) { float side = (p.x - p.z) * .70711f, near = (p.x + p.z) * .70711f; return (Spot){MIDDLE + side, 258 - p.y * .84805f + near * .52992f}; }
static void face(const V3 *c, float inset, GXColor edge, GXColor fill) { /* four corners, clockwise as seen; left out if it faces away */
	Spot s[4]; for (int i = 0; i < 4; i++) s[i] = spot(c[i]);
	if ((s[1].x - s[0].x) * (s[2].y - s[0].y) - (s[1].y - s[0].y) * (s[2].x - s[0].x) <= 0) return;
	draw_shape(&s[0].x, edge); V3 m = v3_mul(v3_add(c[0], c[2]), .5f); for (int i = 0; i < 4; i++) s[i] = spot(v3_mix(c[i], m, inset)); draw_shape(&s[0].x, fill);
}
static void cube(V3 mid, float size, V3 roll, float angle, float k, float away) { /* roll: which way it tips over, angle: how far. away: how far its sides have come off */
	static const signed char OUT[6][3] = {{0, 1, 0}, {0, 0, 1}, {1, 0, 0}, {0, -1, 0}, {0, 0, -1}, {-1, 0, 0}};
	static const signed char F[6][4][3] = {{{-1, 1, -1}, {1, 1, -1}, {1, 1, 1}, {-1, 1, 1}}, {{-1, 1, 1}, {1, 1, 1}, {1, -1, 1}, {-1, -1, 1}}, {{1, 1, 1}, {1, 1, -1}, {1, -1, -1}, {1, -1, 1}}, {{-1, -1, 1}, {1, -1, 1}, {1, -1, -1}, {-1, -1, -1}}, {{1, 1, -1}, {-1, 1, -1}, {-1, -1, -1}, {1, -1, -1}}, {{-1, 1, -1}, {-1, 1, 1}, {-1, -1, 1}, {-1, -1, -1}}};
	float h = size / 2, s = sinf(angle), c = cosf(angle);
	for (int f = 0; f < 6; f++) {
		V3 p[4]; for (int i = 0; i < 4; i++) { V3 q = v3(F[f][i][0] * h, F[f][i][1] * h, F[f][i][2] * h); float u = v3_dot(q, roll) - h, y = q.y + h; V3 side = v3_sub(q, v3_add(v3_mul(roll, u + h), v3(0, q.y, 0))); /* it turns around the edge it stands on */
			p[i] = v3_add(mid, v3_add(side, v3_add(v3_mul(roll, h + u * c + y * s), v3(0, y * c - u * s - h, 0)))); }
		for (int i = 0; i < 4 && away > 0; i++) p[i] = v3_add(p[i], v3_mul(v3(OUT[f][0], OUT[f][1], OUT[f][2]), away * (f ? 1 : 1.08f)));
		face(p, 3.2f / size, fade((GXColor){179, 171, 255, 255}, k), fade(f == 0 ? (GXColor){143, 134, 238, 255} : (GXColor){106, 95, 208, 255}, k));
	}
}
static const signed char way[ROLLS][2] = {{1, 0}, {1, 0}, {0, 1}, {0, 1}, {-1, 0}, {-1, 0}, {0, -1}, {0, -1}};
void ui_ground(const App *a) {
	float k = a->veil, w = a->wide ? 640 * 4 / 3.0f : 640, t = a->intro / ROLL, x = -CUBE, z = -CUBE; WIDTH = w; draw_fade(0, 0, w, 480, fade((GXColor){15, 13, 28, 255}, k), fade((GXColor){15, 13, 28, 255}, k));
	k *= a->brief ? 1 : fminf(fmaxf((1.6f - a->ending) / .6f, 0), 1); if (k <= 0) return;
	for (int i = 0; i < ROLLS; i++) { float lit = i == 0 && t < .05f ? 0 : fminf(fmaxf((t - i) * 4, 0), 1), h = CUBE / 2 - 2; V3 c[4] = {{x - h, 0, z - h}, {x + h, 0, z - h}, {x + h, 0, z + h}, {x - h, 0, z + h}}; face(c, .06f, fade((GXColor){179, 171, 255, 255}, k * (.08f + .92f * lit)), fade((GXColor){106, 95, 208, 255}, k * (.08f + .92f * lit))); x += way[i][0] * CUBE; z += way[i][1] * CUBE; }
}
/* What stands in front: the cubes and the name */
static void intro(const App *a) {
	float k = a->veil, t = a->intro / ROLL; int n = t; if (n > ROLLS) n = ROLLS; float u = n < ROLLS ? t - n : 0, x = -CUBE, z = -CUBE, off = a->brief ? 0 : fminf(fmaxf((a->ending - REVEAL) / AWAY, 0), 1), left = 1 - powf(off, 2.2f);
	for (int i = 0; i < n; i++) { x += way[i][0] * CUBE; z += way[i][1] * CUBE; }
	int w = n < ROLLS ? n : 0; if (off == 0) cube(v3(x, CUBE / 2, z), CUBE, v3(way[w][0], 0, way[w][1]), ease(u, .5f, 0, .8f, .6f) * 1.570796f, k, 0);
	if (a->ending > 0 && left > 0) { float g = ease(a->ending / .42f, .2f, 1.3f, .4f, 1), size = CUBE * 3 * (.1f + .9f * g), o = 1 - off; cube(v3(0, CUBE * (.15f + 1.35f * g), 0), size, v3(1, 0, 0), 0, k * left, CUBE * 2.4f * (1 - o * o * o)); }
	const char *s = "Cubeaway"; words(LARGE, MIDDLE - font_width(font, LARGE, s, -1) / 2, 396, s, -1, fade(WHITE, fmaxf(2 * k - 1, 0) * fminf(a->intro * 2, 1)));   /* gone before the hints come */
}
static void help(void) {
	static const char *const row[][2] = {{"C", "Turn the console"}, {"stick", "Down: closer. Up: further away"}, {"R", "Pull it apart. Squeeze harder to go faster"}, {"L", "Put it back together"}, {"pad", "List of all parts. Right opens, left closes"}, {"Z", "Hold it: C slides the view, stick points"}, {"A", "Use the part: lid, power, disc, or pick it up"}, {"Y", "Pick a part up, or put it down"}, {"X", "See through the case"}, {"B", "Let go of the part, or reset the view"}};
	float y = 34; draw_fade(0, 0, WIDTH, 480, (GXColor){10, 10, 18, 90}, (GXColor){10, 10, 18, 90}); box(LEFT - 6, y - 8, WIDTH - 2 * LEFT + 12, 394, 14, PANEL); words(LARGE, LEFT + 12, y, "Controls", -1, WHITE); y += 48;
	for (int i = 0; i < 10; i++, y += 33) { button(LEFT + 14, y - 1, row[i][0], 1); words(SMALL, LEFT + 64, y, row[i][1], -1, WHITE); }
	hint(LEFT, 480 - 24 - 26, "B", "Back", 1);
}
void draw_ui(const App *a, const Font *f, bool pad) {
	font = f; WIDTH = a->wide ? 640 * 4 / 3.0f : 640; LEFT = a->wide ? 48 : 36; draw_flat(WIDTH); if (a->mode == MODE_INTRO) { if (!app_shown(a)) ui_ground(a); intro(a); return; }
	dim = fmaxf(1 - 2 * a->veil, 0);
	if (!pad) { const char *s = "Plug a controller into socket 1"; float w = font_width(font, SMALL, s, -1); box(MIDDLE - w / 2 - 18, 40, w + 36, 40, 14, PANEL); words(SMALL, MIDDLE - w / 2, 48, s, -1, WHITE); }
	if (a->mode == MODE_MENU) { menu(a); return; }
	if (a->mode == MODE_HELP) { help(); return; }
	tree(a); panel(a); if (a->panel < .02f) draw_fade(0, 400, WIDTH, 80, CLEAR, fade(PANEL, .8f * dim));
	if (pad) hints(a);
	if (a->veil > 0) { intro(a); return; }
	if (a->pointing) { Glyph g = font_pic(font, PIC_RING); float x = (a->cx + 1) * MIDDLE, y = (1 - a->cy) * 240; draw_image(x - 13, y - 13, 28, 28, g, (GXColor){0, 0, 0, 150}); draw_image(x - 14, y - 14, 28, 28, g, WHITE); draw_fade(x - 1, y - 1, 3, 3, WHITE, WHITE); }
}
