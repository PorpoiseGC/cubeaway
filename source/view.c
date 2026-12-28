#include "view.h"

void view_work_out(View *v, const App *a) {
	const Model *m = a->m; float ty = tanf(VIEW_ANGLE / 2 * 3.14159265f / 180), tx = ty * app_aspect(a), lift = app_lift(a) * ty, shift = app_shift(a) * tx, far[MAX_PARTS];
	/* the picture is moved up by `lift` and to the right by `shift`, so its edges are not all the same distance from the middle */
	V3 ahead = v3_mul(a->back, -1), edge[4] = {v3_sub(a->right, v3_mul(ahead, tx - shift)), v3_sub(v3_mul(a->right, -1), v3_mul(ahead, tx + shift)), v3_sub(a->up, v3_mul(ahead, ty - lift)), v3_sub(v3_mul(a->up, -1), v3_mul(ahead, ty + lift))};
	v->all.eye = v3(a->eye[0], a->eye[1], a->eye[2]); for (int i = 0; i < 4; i++) v->all.side[i] = v3_unit(edge[i]);
	v->count = 0; bool whole = a->apart == 0 && a->alone == 0 && !a->xray;
	for (int i = 0; i < m->parts; i++) {
		v->on[i] = v->mine[i] = false; if (!app_shows(a, i)) continue;
		const Part *p = &m->part[i]; const Mesh *s = &m->mesh[p->mesh]; V3 to = v3_sub(p->centre, v->all.eye); float r = s->radius, z = v3_dot(to, ahead); bool off = z + r < 4;
		for (int k = 0; k < 4 && !off; k++) off = v3_dot(to, v->all.side[k]) > r;
		if (off) continue;
		v->on[i] = true; v->mine[i] = app_chosen(a, i); v->eye[i] = model_eye(p, &v->all);
		/* always the coarsest shape whose mistakes stay under about half a pixel, or a pixel for what is only seen through something else */
		float d = z - r; bool close = d < 190, plain = whole && !v->mine[i], ghost = a->xray && !v->mine[i];
		v->level[i] = close ? (plain ? CLOSE : ghost ? FAR : NEAR) : d > 560 || (a->xray && !p->seen) ? COARSE : plain ? OUTSIDE : FAR;
		v->shell[i] = ghost ? (close ? FAR : COARSE) : v->level[i];
		int n = v->count++; while (n && far[n - 1] > d) { far[n] = far[n - 1]; v->order[n] = v->order[n - 1]; n--; }   /* what is in front goes first, so that what it hides costs only a depth test */
		far[n] = d; v->order[n] = i;
	}
}
