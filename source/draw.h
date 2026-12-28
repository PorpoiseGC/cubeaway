#ifndef DRAW_H
#define DRAW_H
#include <gccore.h>
#include "app.h"
#include "font.h"
extern GXRModeObj *screen;
void draw_start(const Model *m, const Font *f);
void draw_scene(App *a);              /* background, console, highlight */
void draw_flat(void);                 /* from here on: 640 by 480, origin at the top left */
void draw_image(float x, float y, float w, float h, Glyph g, GXColor c);
void draw_shape(const float *xy, GXColor c);   /* four corners, x and y in turn */
void draw_fade(float x, float y, float w, float h, GXColor top, GXColor bottom);
void draw_ui(const App *a, const Font *f, bool pad);
#endif
