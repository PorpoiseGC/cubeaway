#ifndef DRAW_H
#define DRAW_H
#include <gccore.h>
#include "app.h"
#include "font.h"
extern GXRModeObj *screen;
bool draw_start(const Model *m, const Font *f, const u8 *label);   /* false: out of memory */
void draw_scene(App *a);              /* background, console, highlight, smooth edges */
extern bool draw_always;              /* draw the console even when the finished picture could be shown again: for measuring */
void draw_flat(float width);          /* from here on: `width` by 480, origin at the top left */
void draw_image(float x, float y, float w, float h, Glyph g, GXColor c);
void draw_shape(const float *xy, GXColor c);   /* four corners, x and y in turn */
void draw_fade(float x, float y, float w, float h, GXColor top, GXColor bottom);
void ui_ground(const App *a);         /* the dark ground of the intro and its tiles. After draw_flat(), or behind the console */
void draw_ui(const App *a, const Font *f, bool pad);
#endif
