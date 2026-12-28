/* Looks for holes. Draws what the program sends to the graphics chip, draws the same view from the web model as it is (build-bake/reference.bin, from bake.mjs --reference), and compares how far away every pixel is: where the first is further, something is missing. Run: make holes. Or: holes MODEL REFERENCE VIEWS NUMBER PICTURE to draw one view with the holes in red */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "view.h"
#define W 640
#define H 480
static Model m; static App a; static View v; static float steep[W * H]; /* how squarely the surface at a pixel faces the eye, 0 to 1 */
static float shown[W * H], full[W * H]; static short who[W * H], from[W * H];
static void *load(const char *n) { FILE *f = fopen(n, "rb"); fseek(f, 0, SEEK_END); long s = ftell(f); rewind(f); void *p = aligned_alloc(32, (s + 63) & ~31); if (fread(p, 1, s, f) != (size_t)s) exit(1); fclose(f); return p; }
static int s16(const uint8_t *p) { return (int16_t)(p[0] << 8 | p[1]); }
/* z holds 1/distance, so that it is straight across a triangle. Pixels count when their middle is inside, as on the console */
static void triangle(const V3 *w, float *z, short *id, int part) {
	float t = tanf(VIEW_ANGLE / 2 * 3.14159265f / 180), x[3], y[3], q[3]; for (int i = 0; i < 3; i++) { float d = -v3_dot(w[i], a.back); if (d < 4) return; q[i] = 1 / d; x[i] = (v3_dot(w[i], a.right) / d / t / app_aspect(&a) + 1) * W / 2; y[i] = (1 - v3_dot(w[i], a.up) / d / t - app_lift(&a)) * H / 2; }
	V3 e = v3_sub(w[1], w[0]), f = v3_sub(w[2], w[0]), n = v3_unit(v3(e.y * f.z - e.z * f.y, e.z * f.x - e.x * f.z, e.x * f.y - e.y * f.x)); float facing = fabsf(v3_dot(n, v3_unit(w[0])));
	#define SIDE(g, h) ((((double)x[h] - x[g]) * (py - y[g]) - ((double)y[h] - y[g]) * (px - x[g])) / area)
	float area = (x[1] - x[0]) * (y[2] - y[0]) - (y[1] - y[0]) * (x[2] - x[0]); if (area >= 0) return; /* faces away */
	int x0 = fmaxf(0, floorf(fminf(x[0], fminf(x[1], x[2])))), x1 = fminf(W - 1, ceilf(fmaxf(x[0], fmaxf(x[1], x[2])))), y0 = fmaxf(0, floorf(fminf(y[0], fminf(y[1], y[2])))), y1 = fminf(H - 1, ceilf(fmaxf(y[0], fmaxf(y[1], y[2]))));
	for (int j = y0; j <= y1; j++) for (int i = x0; i <= x1; i++) { double px = i + .5, py = j + .5, u = SIDE(1, 2), s = SIDE(2, 0), r = SIDE(0, 1); if (u < 0 || s < 0 || r < 0) continue; /* doubles, or a pixel on a shared edge can fall between two triangles here and not on the console */ float d = u * q[0] + s * q[1] + r * q[2]; int k = j * W + i; if (d > z[k]) { z[k] = d; id[k] = part; if (z == full) steep[k] = facing; } }
}
static void draw(const Model *o, int i, int l, int b, bool all, float *z, short *id) {
	const Mesh *s = &o->mesh[o->part[i].mesh]; const List *q = &s->list[l][b]; const uint8_t *p = q->data; int step = s->keys ? 5 : 6;
	for (int g = 0; g < q->groups; p += q->group[g++].size) { if (!all && !model_group_shows(&q->group[g], &v.eye[i])) continue;
		for (const uint8_t *c = p, *end = p + q->group[g].size; c < end && *c;) { int strip = *c == 0x98, n = c[1] << 8 | c[2]; c += 3;
			for (int f = 0; f + 2 < n; f += strip ? 1 : 3) { V3 w[3]; for (int j = 0; j < 3; j++) { const uint8_t *x = s->pos[l] + 6 * (c[(f + j) * step] << 8 | c[(f + j) * step + 1]); w[j] = v3_sub(m34_point((float (*)[4])o->part[i].world, v3_add(v3_mul(v3(s16(x), s16(x + 2), s16(x + 4)), s->scale), s->mid)), v.all.eye); } if (strip && f & 1) { V3 k = w[1]; w[1] = w[2]; w[2] = k; } triangle(w, z, id, i); }
			c += n * step; } }
}
static void pose(App *b, Model *q, int k, int views) {
	app_start(b, q); b->still = 1; b->extras = k / 20 % 2 ? 60 : 0; /* every other round with both controllers and both cards */ app_configure(b, (k & 3) | b->extras); b->lid = b->lid_on = k / 4 % 4 == 3; b->goal.pitch = fmaxf(-1.45f, fminf(1.45f, asinf(1.98f * (k + .5f) / views - .99f))); b->goal.yaw = k * 2.39996f; int kind = k / 4 % 5; b->zoom = (const float[]){1, .6f, .3f, 1, .5f}[kind]; b->apart = (const float[]){0, 0, 0, .5f, 1}[kind];
	if (kind == 2) b->pan = v3(60 * sinf(k * 1.7f), 50 * sinf(k * 2.9f), 60 * sinf(k * 4.1f)); /* close to every corner, not only the middle */
	app_step(b, &(Input){0}, 1 / 60.0f);
}
int main(int n, char **arg) {
	static Model raw; static App b; if (n < 3 || !model_load(&m, load(arg[1])) || !model_load(&raw, load(arg[2]))) return 1;
	int views = n > 3 ? atoi(arg[3]) : 200, only = n > 5 ? atoi(arg[4]) : -1, share = n == 5 ? atoi(arg[4]) : 0; long bad[5] = {0}, by[MAX_PARTS] = {0}, seen = 0; int worst = 0, at = 0; long dots = 0; static long dotty[MAX_PARTS]; static bool gap[W * H]; const char *name[5] = {"whole", "whole, closer", "whole, closest", "half apart", "apart, closer"};
	for (int k = only >= 0 ? only : share; k < (only >= 0 ? only + 1 : views); k += only >= 0 ? 1 : n == 5 ? 4 : 1) {
		pose(&a, &m, k, views); pose(&b, &raw, k, views); view_work_out(&v, &a); memset(shown, 0, sizeof shown); memset(full, 0, sizeof full); memset(who, -1, sizeof who); memset(from, -1, sizeof from);
		for (int i = 0; i < m.parts; i++) { const Part *p = &m.part[i]; if (p->mesh < 0 || !model_has(p, a.config) || i == a.disc_part || m.mesh[p->mesh].keys) continue; for (int c = 0; c < BATCHES; c++) { if (v.on[i]) draw(&m, i, c == CASE ? v.shell[i] : v.level[i], c, false, shown, from); draw(&raw, i, NEAR, c, true, full, who); } }
		for (int i = 0; i < W * H; i++) { gap[i] = full[i] && !(shown[i] && (1 / shown[i] - 1 / full[i]) * steep[i] < 1.3f); seen += full[i] > 0; }
		int here = 0; for (int y = 1; y < H - 1; y++) for (int x = 1; x < W - 1; x++) { int i = y * W + x, near = 0; for (int q = -1; q <= 1; q++) near += gap[i + q * W - 1] + gap[i + q * W] + gap[i + q * W + 1]; if (near == 9) { here++; by[who[i]]++; } }
		bad[k / 4 % 5] += here; if (here > worst) { worst = here; at = k; }
		/* a dot in the middle of a smooth face: rounding opened a joint between two triangles */
		for (int y = 1; y < H - 1; y++) for (int x = 1; x < W - 1; x++) { int i = y * W + x; if (!full[i] || (shown[i] && 1 / shown[i] - 1 / full[i] < 4)) continue; bool face = true; for (int q = -1; q <= 1 && face; q++) for (int o = -1; o <= 1; o++) { int j = i + q * W + o; if (who[j] != who[i] || fabsf(1 / full[j] - 1 / full[i]) > .8f) { face = false; break; } } if (face) dots++, dotty[who[i]]++; }
		if (only >= 0) { FILE *f = fopen(arg[5], "wb"); fprintf(f, "P6 %d %d 255\n", W, H); for (int i = 0; i < W * H; i++) { int c = full[i] ? (who[i] * 53 % 90) + 60 : 20; fputc(gap[i] ? 255 : c, f); fputc(gap[i] ? 0 : c, f); fputc(gap[i] ? 0 : c, f); } fclose(f); }
	}
	long all = 0; for (int i = 0; i < 5; i++) { all += bad[i]; printf("%-15s %7.1f\n", name[i], bad[i] / (views / (n == 5 ? 20.0 : 5.0))); } printf("missing pixels a picture, leaving out edges up to two pixels wide. Worst: view %d with %d\n", at, worst);
	printf("dots in smooth faces: %.1f a picture\n", dots / (views / (n == 5 ? 4.0 : 1.0)));
	for (int t = 0; t < 8; t++) { int q = 0; for (int i = 0; i < m.parts; i++) if (dotty[i] > dotty[q]) q = i; if (!dotty[q]) break; printf("  %6.2f dots a picture in %s\n", dotty[q] / (views / (n == 5 ? 4.0 : 1.0)), m.part[q].id); dotty[q] = 0; }
	for (int t = 0; t < 14; t++) { int q = 0; for (int i = 0; i < m.parts; i++) if (by[i] > by[q]) q = i; if (!by[q]) break; printf("  %6ld %s\n", by[q], m.part[q].id); by[q] = 0; }
	return all * 20000 > seen || dots > views * 10; /* 5 for the console alone; the controllers were drawn with seams that do not quite meet, and add a few */
}
