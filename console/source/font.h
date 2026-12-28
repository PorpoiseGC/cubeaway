/* Letters and button pictures, as written by tools/font.swift: u16 width, height, fonts, pictures; per font: ascent, line height; 224 letters per font from code 32: x, y, w, h, left, top, advance × 64; pictures: x, y, w, h; then an I4 texture. */
#ifndef FONT_H
#define FONT_H
#include <stdint.h>
enum { SMALL, LARGE };
enum { PIC_WHITE, PIC_DISC, PIC_RING, PIC_CROSS, PIC_STICK, PIC_TRIGGER };
typedef struct { int16_t x, y, w, h, left, top, advance; } Glyph;
typedef struct { const uint8_t *file, *pixels; int w, h, fonts, pics; } Font;
void  font_load(Font *f, const void *file);
Glyph font_glyph(const Font *f, int size, char c);
Glyph font_pic(const Font *f, int pic);
int   font_ascent(const Font *f, int size);
int   font_line(const Font *f, int size);
float font_width(const Font *f, int size, const char *s, int n);          /* n characters, or all of them if n is -1 */
/* Breaks text into lines no wider than `width`. Writes start and length of each; returns how many lines it took, up to `max`. If the text did not fit, *cut is set. */
int   font_wrap(const Font *f, int size, const char *s, float width, int max, const char **start, int *length, int *cut);
#endif
