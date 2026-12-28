/* Decides what is worth sending to the graphics chip. Knows nothing about the GameCube, so the tests can check it. */
#ifndef VIEW_H
#define VIEW_H
#include "app.h"
typedef struct { bool on[MAX_PARTS], mine[MAX_PARTS]; uint8_t level[MAX_PARTS], shell[MAX_PARTS]; Eye all, eye[MAX_PARTS]; int order[MAX_PARTS], count; } View;   /* mine: chosen, or on the chosen part. level: detail of the body; shell: of the case. order: nearest first */
void view_work_out(View *v, const App *a);
#endif
