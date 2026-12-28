#include <string.h>
#include "font.h"
static int s16_at(const uint8_t *p) { return (int16_t)(p[0] << 8 | p[1]); }
void font_load(Font *f, const void *file) {
	const uint8_t *b = file; *f = (Font){b, NULL, s16_at(b), s16_at(b + 2), s16_at(b + 4), s16_at(b + 6)};
	int n = 8 + f->fonts * 4 + f->fonts * 224 * 14 + f->pics * 8; f->pixels = b + ((n + 31) & ~31);
}
int font_ascent(const Font *f, int size) { return s16_at(f->file + 8 + size * 4); }
int font_line(const Font *f, int size) { return s16_at(f->file + 10 + size * 4); }
Glyph font_glyph(const Font *f, int size, char c) {
	int code = (uint8_t)c; if (code < 32) code = '?';
	const uint8_t *p = f->file + 8 + f->fonts * 4 + (size * 224 + code - 32) * 14; Glyph g; int16_t *o = &g.x; for (int i = 0; i < 7; i++) o[i] = s16_at(p + 2 * i); return g;
}
Glyph font_pic(const Font *f, int pic) { const uint8_t *p = f->file + 8 + f->fonts * 4 + f->fonts * 224 * 14 + pic * 8; return (Glyph){s16_at(p), s16_at(p + 2), s16_at(p + 4), s16_at(p + 6), 0, 0, 0}; }
float font_width(const Font *f, int size, const char *s, int n) { float w = 0; for (int i = 0; s[i] && (n < 0 || i < n); i++) w += font_glyph(f, size, s[i]).advance / 64.0f; return w; }
int font_wrap(const Font *f, int size, const char *s, float width, int max, const char **start, int *length, int *cut) {
	int lines = 0; if (cut) *cut = 0;
	while (*s == ' ') s++;
	while (*s) {
		if (lines == max) { if (cut) *cut = 1; break; }
		int fit = 0, i = 0; float w = 0;
		for (;; i++) { if (!s[i] || s[i] == ' ') fit = i; if (!s[i]) break; w += font_glyph(f, size, s[i]).advance / 64.0f; if (w > width && s[i] != ' ') break; }
		if (!fit) fit = i ? i : 1;                 /* one word wider than the line: cut it */
		start[lines] = s; length[lines++] = fit; s += fit; while (*s == ' ') s++;
	}
	return lines;
}
