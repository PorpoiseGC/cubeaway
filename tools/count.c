/* What each view would send to the graphics chip, worked out on this computer: `make count`. Goes round the console, so it finds the worst angle, not only the one in the pictures. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../source/view.h"
static Model m; static App a; static View v;
static void *load(const char *n) { FILE *f = fopen(n, "rb"); if (!f) { perror(n); exit(1); } fseek(f, 0, SEEK_END); long s = ftell(f); rewind(f); void *b = aligned_alloc(32, (s + 31) & ~31L); if (fread(b, 1, s, f) != (size_t)s) exit(1); fclose(f); return b; }
/* The vertex cache: 8 KB in lines of 32 bytes, 8 places for each line. A miss is a trip to memory */
static const uint8_t *line[32][8]; static long misses; static void touch(const uint8_t *p, int n) { for (uintptr_t l = (uintptr_t)p >> 5; l <= ((uintptr_t)p + n - 1) >> 5; l++) { const uint8_t **s = line[l & 31], *k = (const uint8_t *)l; int i = 0; while (i < 7 && s[i] != k) i++; if (s[i] != k) misses++; memmove(s + 1, s, i * sizeof *s); s[0] = k; } }
static long tris, corners, bytes, could, calls; static double lost[12];
static void send(int i, int b) {
	const Mesh *s = &m.mesh[m.part[i].mesh]; int l = b == CASE ? v.shell[i] : v.level[i], at[2] = {0}, n; const List *q = &s->list[l][b]; Run r[16]; int step = s->keys ? 5 : 6; Eye *e = &v.eye[i];
	while ((n = model_runs(q, e, at, r, 16))) for (int k = 0; k < n; k++) { tris += r[k].triangles; corners += r[k].corners; bytes += r[k].size; calls++;
		for (const uint8_t *c = r[k].data, *end = c + r[k].size; c < end;) { if (!*c) { c++; continue; } int w = c[1] << 8 | c[2]; c += 3; for (; w--; c += step) { touch(s->pos[l] + 6 * (c[0] << 8 | c[1]), 6); if (s->keys) touch(s->nrm + 6 * (c[2] << 8 | c[3]), 6); } } }
	const uint8_t *p = q->data; for (int g = 0; g < q->groups; p += q->group[g++].size) { const Group *G = &q->group[g]; if (!model_group_shows(G, e)) continue; long good = 0;
		for (const uint8_t *c = p, *end = p + G->size; c < end && *c;) { int strip = *c == 0x98, w = c[1] << 8 | c[2]; c += 3; for (int f = 0; f + 2 < w; f += strip ? 1 : 3) { V3 x[3]; for (int j = 0; j < 3; j++) { const uint8_t *z = s->pos[l] + 6 * (c[(f + j) * step] << 8 | c[(f + j) * step + 1]); x[j] = v3_add(v3_mul(v3((int16_t)(z[0] << 8 | z[1]), (int16_t)(z[2] << 8 | z[3]), (int16_t)(z[4] << 8 | z[5])), s->scale), s->mid); } V3 nn = v3_cross(v3_sub(x[1], x[0]), v3_sub(x[2], x[0])); if (strip && f & 1) nn = v3_mul(nn, -1); good += v3_dot(nn, v3_sub(e->eye, x[0])) > 0; } c += w * step; }
		could += good; lost[G->cos == 0 ? 0 : 1 + (int)(acosf(fminf(G->cos, 1)) * 180 / 3.1416f / 10)] += G->triangles - good; }
}
int main(int n, char **arg) {
	if (!model_load(&m, load(n > 1 ? arg[1] : "data/model.bin"))) return 1;
	static const struct { const char *name; float apart, zoom; int xray, look; } S[] = {{"whole", 0, 1, 0, 0}, {"whole, close", 0, .3f, 0, 0}, {"half apart", .5f, 1, 0, 0}, {"apart", 1, 1, 0, 0}, {"apart, close", 1, .3f, 0, 0}, {"see-through", 0, 1, 1, 0}, {"see-through, close", 0, .3f, 1, 0}, {"motherboard", 0, 1, 0, 1}, {"motherboard, close", 0, .3f, 0, 1}};
	printf("%-20s %9s %9s %9s %7s %6s %9s %9s\n", "", "triangles", "worst", "corners", "bytes", "lists", "misses", "facing");
	for (unsigned k = 0; k < sizeof S / sizeof *S; k++) { long all[7] = {0}, worst = 0; int views = 0;
		for (int y = 0; y < 8; y++) for (int p = -1; p < 3; p++) { app_start(&a, &m); a.still = 1; app_configure(&a, 3); a.goal.yaw = y * .785f + .5f; a.goal.pitch = p * .52f; a.apart = S[k].apart; a.zoom = S[k].zoom; a.xray = S[k].xray; if (S[k].look) { a.selected = model_find(&m, "motherboard", 3); a.mode = MODE_LOOK; a.alone = 1; } Input in = {0}; for (int i = 0; i < 3; i++) app_step(&a, &in, 1 / 60.0f);
			tris = corners = bytes = could = calls = misses = 0; memset(line, 0, sizeof line); view_work_out(&v, &a); for (int o = 0; o < v.count; o++) { send(v.order[o], BODY); send(v.order[o], CASE); } views++; long now[7] = {tris, corners, bytes, calls, misses, could}; for (int i = 0; i < 6; i++) all[i] += now[i]; if (tris > worst) worst = tris; }
		printf("%-20s %9ld %9ld %9ld %7ld %6ld %9ld %9ld\n", S[k].name, all[0] / views, worst, all[1] / views, all[2] / views, all[3] / views, all[4] / views, all[5] / views); }
	/* what the processor does by itself: finding the part under the pointer, and bending the cables */
	long most = 0, sum = 0; int asked = 0; for (int k = 0; k < 3; k++) for (int y = 0; y < 21; y++) for (int x = 0; x < 21; x++) { if (!x && !y) { app_start(&a, &m); a.still = 1; app_configure(&a, 3); a.apart = k * .5f; Input in = {.held = BTN_Z, .x = .001f}; app_step(&a, &in, 1 / 60.0f); app_step(&a, &in, 1 / 60.0f); } a.cx = x * .09f - .9f; a.cy = y * .09f - .9f; model_tried = 0; Input in = {.held = BTN_Z}; app_step(&a, &in, 1 / 60.0f); asked++; sum += model_tried; if (model_tried > most) most = model_tried; }
	int bend = 0; for (int i = 0; i < m.meshes; i++) if (m.mesh[i].keys) bend += m.mesh[i].points[0] + m.mesh[i].normals; printf("\nPointing tests %ld triangles a frame, %ld at most. Bending moves %d points and normals\n", sum / asked, most, bend);
	if (n > 2) { printf("sent though facing away, by how far a group's directions are spread:\n"); for (int i = 0; i < 10; i++) printf("  %s%d: %.0f\n", i ? "" : "any way ", i * 10, lost[i]); } (void)arg; return 0;
}
