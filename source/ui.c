/* Words and buttons. Everything stays 32 pixels from the sides and 24 from the top and bottom, because a TV cuts off the edges. */
#include <stdio.h>
#include <string.h>
#include "draw.h"
#define LEFT 36
#define RIGHT 604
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
static float hint(float x, float y, const char *b, const char *what, float k) { return words(SMALL, button(x, y, b, k), y + 1, what, -1, fade(WHITE, k)) + 20; }

static void panel(const App *a) { /* the chosen part: name, what it is, what is in the way */
	float k = a->panel; int s = a->selected >= 0 ? a->selected : a->last; if (k < .02f || s < 0) return;
	const Part *p = &a->m->part[s]; const char *at[5]; int n[5], cut, line = font_line(font, SMALL) + 1; char first[200]; const char *more[2]; int mn[2];
	int lines = font_wrap(font, SMALL, p->text, RIGHT - LEFT, 3, at, n, NULL), extra = 0; if (*p->first) { snprintf(first, sizeof first, "Comes off first: %s.", p->first); extra = font_wrap(font, SMALL, first, RIGHT - LEFT, 2, more, mn, &cut); }
	float h = font_line(font, LARGE) + 4 + (lines + extra) * line + 40, y = 480 - 24 - h + (1 - k) * 24; draw_fade(0, y - 56, 640, 56, CLEAR, fade(PANEL, k)); draw_fade(0, y, 640, 480 - y, fade(PANEL, k), fade(PANEL, k));
	words(SMALL, LEFT, y - 22, a->m->group[p->group], -1, fade(AMBER, k)); words(LARGE, LEFT, y, p->name, -1, fade(WHITE, k)); y += font_line(font, LARGE) + 4;
	for (int i = 0; i < lines; i++, y += line) words(SMALL, LEFT, y, at[i], n[i], fade(GREY, k));
	for (int i = 0; i < extra; i++, y += line) { float x = words(SMALL, LEFT, y, more[i], mn[i], fade(WHITE, k * .85f)); if (cut && i == 1) words(SMALL, x, y, "...", -1, fade(WHITE, k * .85f)); }
}
static void hints(const App *a) {
	const char *act = app_action(a); float x = LEFT, y = 480 - 24 - 26;
	if (a->mode == MODE_LOOK) { if (act) x = hint(x, y, "A", act, 1); x = hint(x, y, "B", "Put it down", 1); hint(x, y, "pad", "Next part", 1); return; }
	if (a->pointing) { if (act && a->selected >= 0) x = hint(x, y, "A", act, 1); hint(x, y, "stick", "Point", 1); return; }
	if (act) x = hint(x, y, "A", act, 1);
	if (a->selected >= 0) { if (strcmp(act ? act : "", "Pick it up")) x = hint(x, y, "Y", "Pick it up", 1); hint(x, y, "B", "Let go", 1); return; }
	if (a->apart < 1) x = hint(x, y, "R", "Pull apart", 1); else x = hint(x, y, "L", "Put together", 1);
	x = hint(x, y, "pad", "Parts", 1); hint(x, y, "START", "Menu", 1);
}
static void menu(const App *a) {
	static const char *const row[ROWS] = {"Colour", "PicoLoader", "SD card and network", "Game disc", "Power", "Turn when idle", "Rumble", "Screen", "Controls", "Put everything back", "Exit"};
	const char *value[ROWS] = {a->m->case_name[a->colour], a->config & WITH_PICO ? "Fitted" : "None", a->config & WITH_ADAPTERS ? "Fitted" : "None", a->disc ? "In" : "Out", a->power ? "On" : "Off", a->turntable ? "On" : "Off", a->rumble_on ? "On" : "Off", a->wide ? "16:9" : "4:3"};
	float x = LEFT, w = 380, y = 40; draw_fade(0, 0, 640, 480, (GXColor){10, 10, 18, 90}, (GXColor){10, 10, 18, 90}); box(x - 6, y - 10, w + 12, 400, 14, PANEL); words(LARGE, x + 12, y, "GameCube Explorer", -1, WHITE); y += 48;
	for (int i = 0; i < ROWS; i++, y += 29) {
		bool on = i == a->row; if (on) box(x, y - 3, w, 29, 9, (GXColor){92, 82, 190, 255});
		words(SMALL, x + 12, y, row[i], -1, on ? WHITE : GREY); if (!value[i]) continue;
		float vw = font_width(font, SMALL, value[i], -1), vx = x + w - 26 - vw; words(SMALL, vx, y, value[i], -1, WHITE); if (on) { words(SMALL, vx - 15, y, "<", -1, WHITE); words(SMALL, vx + vw + 5, y, ">", -1, WHITE); }
	}
	float hx = hint(LEFT, 480 - 24 - 26, "A", a->row <= ROW_WIDE ? "Change" : "Choose", 1); hint(hx, 480 - 24 - 26, "B", "Back", 1);
}
static void help(void) {
	static const char *const row[][2] = {{"stick", "Turn the console"}, {"C", "Up and down: closer and further"}, {"R", "Pull it apart. Squeeze harder to go faster"}, {"L", "Put it back together"}, {"pad", "Left and right: parts. Up and down: groups"}, {"Z", "Hold it, and point with the stick"}, {"A", "Use the part: lid, power, disc, or pick it up"}, {"Y", "Pick a part up, or put it down"}, {"X", "See through the case"}, {"B", "Let go of the part, or back"}};
	float y = 34; draw_fade(0, 0, 640, 480, (GXColor){10, 10, 18, 90}, (GXColor){10, 10, 18, 90}); box(LEFT - 6, y - 8, 640 - 2 * LEFT + 12, 394, 14, PANEL); words(LARGE, LEFT + 12, y, "Controls", -1, WHITE); y += 48;
	for (int i = 0; i < 10; i++, y += 33) { button(LEFT + 14, y - 1, row[i][0], 1); words(SMALL, LEFT + 64, y, row[i][1], -1, WHITE); }
	hint(LEFT, 480 - 24 - 26, "B", "Back", 1);
}
void draw_ui(const App *a, const Font *f, bool pad) {
	font = f; draw_flat();
	if (!pad) { const char *s = "Plug a controller into socket 1"; float w = font_width(font, SMALL, s, -1); box(320 - w / 2 - 18, 40, w + 36, 40, 14, PANEL); words(SMALL, 320 - w / 2, 48, s, -1, WHITE); }
	if (a->mode == MODE_MENU) { menu(a); return; }
	if (a->mode == MODE_HELP) { help(); return; }
	panel(a); if (a->panel < .02f) draw_fade(0, 400, 640, 80, CLEAR, fade(PANEL, .8f));
	if (pad) hints(a);
	if (a->pointing) { Glyph g = font_pic(font, PIC_RING); float x = (a->cx + 1) * 320, y = (1 - a->cy) * 240; draw_image(x - 13, y - 13, 28, 28, g, (GXColor){0, 0, 0, 150}); draw_image(x - 14, y - 14, 28, 28, g, WHITE); draw_fade(x - 1, y - 1, 3, 3, WHITE, WHITE); }
}
