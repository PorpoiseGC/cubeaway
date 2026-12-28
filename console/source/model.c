#include <stdlib.h>
#include <string.h>
#include "model.h"

/* Read big-endian numbers a byte at a time: right on any machine, and the compiler turns it into one load on the GameCube */
static uint32_t u32_at(const uint8_t *p) { return (uint32_t)p[0] << 24 | p[1] << 16 | p[2] << 8 | p[3]; }
static int32_t s32_at(const uint8_t *p) { return (int32_t)u32_at(p); }
static float f32_at(const uint8_t *p) { union { uint32_t u; float f; } v = {u32_at(p)}; return v.f; }
static int u16_at(const uint8_t *p) { return p[0] << 8 | p[1]; }
static int s16_at(const uint8_t *p) { return (int16_t)u16_at(p); }
static void put_s16(uint8_t *p, float v) { int i = (int)(v < 0 ? v - .5f : v + .5f); p[0] = i >> 8; p[1] = i; }
static V3 v3_at(const uint8_t *p) { return v3(f32_at(p), f32_at(p + 4), f32_at(p + 8)); }

bool model_load(Model *m, const void *file) {
	const uint8_t *b = file, *h = b; memset(m, 0, sizeof *m); m->file = b;
	if (u32_at(h) != 0x47435833) return false;
	#define H(n) u32_at(h + 4 * (n))
	m->size = H(1); m->meshes = H(2); m->parts = H(4); m->cases = H(8); m->colours = H(10); m->groups = H(11); m->keys = H(13);
	if (m->meshes > MAX_MESHES || m->parts > MAX_PARTS || m->colours > MAX_COLOURS || m->cases > 8 || m->groups > 16 || m->keys > 16) return false;
	m->led = H(15); m->lamp = H(16); m->led_link = H(17); m->led_data = H(18); m->led_pico = H(19); m->bent = -1;
	for (int i = 0; i < m->cases; i++) { m->palette[i] = b + u32_at(b + H(9) + 4 * i); m->case_name[i] = (const char *)b + u32_at(b + H(9) + 4 * (m->cases + i)); }
	for (int i = 0; i < m->groups; i++) m->group[i] = (const char *)b + u32_at(b + H(12) + 4 * i);
	for (int i = 0; i < m->keys; i++) m->key[i] = f32_at(b + H(14) + 4 * i);
	const uint8_t *p = b + H(3); int total = 0, stride = (12 + LODS * (2 + BATCHES * 5)) * 4;
	for (int i = 0; i < m->meshes; i++) for (int l = 0; l < LODS; l++) for (int k = 0; k < BATCHES; k++) total += u32_at(p + i * stride + 48 + l * 48 + 8 + k * 20 + 16);
	Group *g = m->pieces = malloc(total * sizeof(Group)); if (!g) return false;
	for (int i = 0; i < m->meshes; i++, p += stride) {
		Mesh *s = &m->mesh[i]; s->scale = f32_at(p); s->mid = v3_at(p + 4); s->half = v3_at(p + 16); s->radius = sqrtf(v3_dot(s->half, s->half));
		s->normals = u32_at(p + 40); s->nrm = s->normals ? b + u32_at(p + 36) : NULL; s->keys = u32_at(p + 44) ? b + u32_at(p + 44) : NULL;
		for (int l = 0; l < LODS; l++) {
			const uint8_t *q = p + 48 + l * (2 + BATCHES * 5) * 4; s->pos[l] = b + u32_at(q); s->points[l] = u32_at(q + 4); q += 8;
			for (int k = 0; k < BATCHES; k++, q += 20) {
				List *t = &s->list[l][k]; *t = (List){b + u32_at(q), u32_at(q + 4), u32_at(q + 8), g, u32_at(q + 16)}; const uint8_t *w = b + u32_at(q + 12);
				for (int n = 0; n < t->groups; n++, g++, w += 52) *g = (Group){u32_at(w), u32_at(w + 4), u32_at(w + 8), v3_at(w + 12), f32_at(w + 24), f32_at(w + 28), f32_at(w + 32), v3_at(w + 36), f32_at(w + 48)};
			}
		}
		if (s->keys) { /* room for the shape in between, rounded up to whole cache lines */
			s->own_pos = aligned_alloc(32, (s->points[0] * 6 + 31) & ~31u); s->own_nrm = aligned_alloc(32, (s->normals * 6 + 31) & ~31u); if (!s->own_pos || !s->own_nrm) return false;
			for (int l = 0; l < LODS; l++) s->pos[l] = s->own_pos;
			s->nrm = s->own_nrm;
		}
	}
	p = b + H(5);
	for (int i = 0; i < m->parts; i++, p += 19 * 4) {
		Part *q = &m->part[i]; q->mesh = s32_at(p); q->parent = s32_at(p + 4); q->configs = u32_at(p + 8); q->group = u32_at(p + 12); q->seen = u32_at(p + 16);
		q->id = (const char *)b + u32_at(p + 20); q->name = (const char *)b + u32_at(p + 24); q->text = (const char *)b + u32_at(p + 28); q->first = (const char *)b + u32_at(p + 32);
		q->home = v3_at(p + 36); q->apart = v3_at(p + 48); for (int k = 0; k < 4; k++) q->turn[k] = f32_at(p + 60 + 4 * k);
		if (q->parent >= i) return false;          /* parents come first, so one pass places everything */
	}
	model_bend(m, 0); return true;
}

int model_find(const Model *m, const char *id, int config) {
	for (int i = 0; i < m->parts; i++) if (model_has(&m->part[i], config) && !strcmp(m->part[i].id, id)) return i;
	return -1;
}
bool model_inside(const Model *m, int part, int whole) { for (; part >= 0; part = m->part[part].parent) if (part == whole) return true; return false; }

void model_pose(Model *m, int config, float apart) {
	for (int i = 0; i < m->parts; i++) {
		Part *p = &m->part[i]; if (!model_has(p, config)) continue;
		M34 at, turn; m34_pose(at, p->turn, v3_add(v3_mix(p->home, p->apart, apart), p->shift));
		if (p->spin_x) { m34_turn(turn, 'x', p->spin_x); m34_mul(at, turn, at); }
		if (p->spin_y) { m34_turn(turn, 'y', p->spin_y); m34_mul(at, turn, at); }
		if (p->spin_z) { m34_turn(turn, 'z', p->spin_z); m34_mul(at, turn, at); }
		if (p->parent >= 0) m34_mul(m->part[p->parent].world, at, p->world); else memcpy(p->world, at, sizeof at);
		p->centre = p->mesh < 0 ? v3(p->world[0][3], p->world[1][3], p->world[2][3]) : m34_point(p->world, m->mesh[p->mesh].mid);
	}
}

bool model_bend(Model *m, float apart) {
	if (apart == m->bent) return false;
	m->bent = apart; int k = 0; while (k < m->keys - 2 && apart > m->key[k + 1]) k++;
	float t = (apart - m->key[k]) / (m->key[k + 1] - m->key[k]);
	for (int i = 0; i < m->meshes; i++) {
		Mesh *s = &m->mesh[i]; if (!s->keys) continue;
		const uint8_t *a = m->file + u32_at(s->keys + 4 * k), *b = m->file + u32_at(s->keys + 4 * (k + 1)), *c = m->file + u32_at(s->keys + 4 * (m->keys + k)), *d = m->file + u32_at(s->keys + 4 * (m->keys + k + 1));
		for (uint32_t n = 0; n < s->points[0] * 6; n += 2) { int x = s16_at(a + n); put_s16(s->own_pos + n, x + (s16_at(b + n) - x) * t); }
		for (uint32_t n = 0; n < s->normals * 6; n += 2) { int x = s16_at(c + n); put_s16(s->own_nrm + n, x + (s16_at(d + n) - x) * t); }
	}
	return true;
}

/* ---- what can be seen ---- */
Eye model_eye(const Part *p, const Eye *e) { Eye o; o.eye = m34_unpoint((float (*)[4])p->world, e->eye); for (int i = 0; i < 4; i++) o.side[i] = m34_unturn((float (*)[4])p->world, e->side[i]); return o; }
bool model_group_shows(const Group *g, const Eye *e) {
	float d = v3_dot(g->axis, e->eye) - g->near; V3 to = v3_sub(g->mid, e->eye);
	/* The eye is behind the deepest corner. If everything faces exactly along the axis that settles it. If some of it is tilted, the eye must be behind by a larger angle than the largest tilt, from wherever in the group you look */
	if (d < 0 && g->cos > 0) { float x = -d - g->sin * g->radius; if (x >= 0 && x * x >= g->sin * g->sin * v3_dot(to, to)) return false; }   /* the same as -d >= sin × (|to| + radius). The processor has no square root, and this runs a thousand times a frame */
	for (int i = 0; i < 4; i++) if (v3_dot(to, e->side[i]) > g->radius) return false;
	return true;
}
int model_runs(const List *l, const Eye *e, int *at, Run *out, int most) {
	int n = 0, i = at[0]; const uint8_t *p = l->data + at[1];
	for (; i < l->groups; p += l->group[i++].size) {
		const Group *g = &l->group[i]; if (!model_group_shows(g, e)) continue;
		if (n && out[n - 1].data + out[n - 1].size == p) { out[n - 1].size += g->size; out[n - 1].triangles += g->triangles; out[n - 1].corners += g->corners; continue; }
		if (n == most) break;
		out[n++] = (Run){p, g->size, g->triangles, g->corners};
	}
	at[0] = i; at[1] = p - l->data; return n;
}

/* ---- picking ---- */
int model_tried;
static bool hit_triangle(V3 o, V3 d, V3 a, V3 b, V3 c, float *best) {
	V3 e = v3_sub(b, a), f = v3_sub(c, a), p = v3_cross(d, f); float det = v3_dot(e, p); if (fabsf(det) < 1e-6f) return false;
	float inv = 1 / det; V3 s = v3_sub(o, a); float u = v3_dot(s, p) * inv; if (u < 0 || u > 1) return false;
	V3 q = v3_cross(s, e); float v = v3_dot(d, q) * inv; if (v < 0 || u + v > 1) return false;
	float t = v3_dot(f, q) * inv; if (t <= 0 || t >= *best) return false;
	*best = t; return true;
}
static bool hit_box(V3 o, V3 d, V3 h, float best, float *enter) {
	float lo = 0, hi = best; const float *O = &o.x, *D = &d.x, *H = &h.x;
	for (int i = 0; i < 3; i++) {
		if (fabsf(D[i]) < 1e-9f) { if (fabsf(O[i]) > H[i]) return false; continue; }
		float a = (-H[i] - O[i]) / D[i], b = (H[i] - O[i]) / D[i]; if (a > b) { float t = a; a = b; b = t; }
		if (a > lo) lo = a;
		if (b < hi) hi = b;
		if (lo > hi) return false;
	}
	*enter = lo; return true;
}
/* Walks the same display lists that the graphics chip draws, in the coarse version, which is never off by more than about a pixel */
static bool hit_list(const List *l, const uint8_t *pos, int step, V3 o, V3 d, V3 mm, V3 dir, float *best) {
	const uint8_t *p = l->data; bool any = false;
	#define CORNER(n) ({ const uint8_t *q_ = pos + 6 * u16_at(v + step * (n)); v3(s16_at(q_), s16_at(q_ + 2), s16_at(q_ + 4)); })
	for (int g = 0; g < l->groups; g++) {
		const Group *q = &l->group[g]; const uint8_t *end = p + q->size, *next = end; V3 to = v3_sub(q->mid, mm); float along = v3_dot(to, dir), r2 = q->radius * q->radius, c = v3_dot(q->axis, dir);
		/* the ray misses the ball around it, or that is further than what was already hit, or everything in it faces away */
		if (v3_dot(to, to) - along * along > r2 || along - q->radius > *best || (q->cos > 0 && c > 0 && c >= q->sin)) { p = next; continue; }
		model_tried += q->triangles;
		while (p < end && *p) {
			int kind = *p & 0xf8, n = u16_at(p + 1); const uint8_t *v = p + 3;
			if (kind == 0x98) { V3 a = CORNER(0), b = CORNER(1); for (int i = 2; i < n; i++) { V3 c = CORNER(i); any |= hit_triangle(o, d, a, b, c, best); a = b; b = c; } }
			else for (int i = 0; i + 2 < n; i += 3) any |= hit_triangle(o, d, CORNER(i), CORNER(i + 1), CORNER(i + 2), best);
			p = v + step * n;
		}
		p = next;
	}
	return any;
}
int model_pick(const Model *m, V3 from, V3 way, bool through_case, bool (*use)(const void *, int), const void *with, float *distance) {
	int found = -1, n = 0, order[MAX_PARTS]; float best = 1e9f, enter[MAX_PARTS];             /* in mm along the ray, whose direction has length 1 */
	for (int i = 0; i < m->parts; i++) { /* which boxes does it go through, nearest first */
		const Part *p = &m->part[i]; if (p->mesh < 0 || !use(with, i)) continue;
		const Mesh *s = &m->mesh[p->mesh]; float t; if (!hit_box(v3_sub(m34_unpoint((float (*)[4])p->world, from), s->mid), m34_unturn((float (*)[4])p->world, way), s->half, best, &t)) continue;
		int k = n++; while (k && enter[k - 1] > t) { enter[k] = enter[k - 1]; order[k] = order[k - 1]; k--; }
		enter[k] = t; order[k] = i;
	}
	for (int k = 0; k < n && enter[k] < best; k++) {
		const Part *p = &m->part[order[k]]; const Mesh *s = &m->mesh[p->mesh]; V3 mm = m34_unpoint((float (*)[4])p->world, from), dir = m34_unturn((float (*)[4])p->world, way); float u = 1 / s->scale;
		V3 o = v3_mul(v3_sub(mm, s->mid), u), d = v3_mul(dir, u); /* into the units of the file; t stays in mm */
		for (int b = 0; b < BATCHES; b++) if (!(b == CASE && through_case) && hit_list(&s->list[COARSE][b], s->pos[COARSE], s->keys ? 5 : 6, o, d, mm, dir, &best)) found = order[k];
	}
	if (distance) *distance = best;
	return found;
}
