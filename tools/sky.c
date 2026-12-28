/* Which triangles can be seen from outside? Draws them all from many directions, about 3 pixels to the millimetre, and notes how many pixels each one wins in the direction that shows it best.
   It draws like the graphics chip does: a triangle seen from behind is not there, and hides nothing. Used by bake.mjs: sky TRIANGLES ANSWER DIRECTIONS. In: 9 floats a triangle. Out: a byte a triangle: 255 if half of it or more can be seen at once, otherwise the pixels, up to 254. */
#include <math.h>
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define SIDE 1024
#define THREADS 6
static float *t, k; static int n, views;
static void *work(void *arg) {
	unsigned char *out = calloc(n, 1); int *won = malloc(n * sizeof *won); float *whole = malloc(n * sizeof *whole), *z = malloc(SIDE * SIDE * sizeof *z); int *id = malloc(SIDE * SIDE * sizeof *id);
	for (int v = (long)arg; v < views; v += THREADS) {
		float y = 1 - (v + .5f) / views * 2, q = sqrtf(1 - y * y), w = v * 2.39996323f, b[3] = {q * cosf(w), y, q * sinf(w)}, turn = v * 1.7f, side[3] = {-sinf(w), 0, cosf(w)}, up[3] = {b[1] * side[2] - b[2] * side[1], b[2] * side[0] - b[0] * side[2], b[0] * side[1] - b[1] * side[0]}, X[3], Y[3];
		for (int a = 0; a < 3; a++) { X[a] = (side[a] * cosf(turn) + up[a] * sinf(turn)) * k; Y[a] = (up[a] * cosf(turn) - side[a] * sinf(turn)) * k; }   /* turned a different way each time, so that thin things do not always fall between the pixels */
		float hand = (X[1] * Y[2] - X[2] * Y[1]) * b[0] + (X[2] * Y[0] - X[0] * Y[2]) * b[1] + (X[0] * Y[1] - X[1] * Y[0]) * b[2]; for (int i = 0; i < SIDE * SIDE; i++) { z[i] = -1e9f; id[i] = -1; } memset(won, 0, n * sizeof *won);
		for (int i = 0; i < n; i++) {
			const float *p = t + i * 9; float x[3], h[3], d[3]; for (int c = 0; c < 3; c++, p += 3) { x[c] = p[0] * X[0] + p[1] * X[1] + p[2] * X[2] + SIDE / 2; h[c] = p[0] * Y[0] + p[1] * Y[1] + p[2] * Y[2] + SIDE / 2; d[c] = p[0] * b[0] + p[1] * b[1] + p[2] * b[2]; }
			whole[i] = 0; float area = (x[1] - x[0]) * (h[2] - h[0]) - (h[1] - h[0]) * (x[2] - x[0]); if (area * hand <= 1e-9f) continue;
			whole[i] = fabsf(area) / 2;
			int x0 = ceilf(fminf(x[0], fminf(x[1], x[2])) - .5f), x1 = floorf(fmaxf(x[0], fmaxf(x[1], x[2])) - .5f), y0 = ceilf(fminf(h[0], fminf(h[1], h[2])) - .5f), y1 = floorf(fmaxf(h[0], fmaxf(h[1], h[2])) - .5f); float inv = 1 / area;
			float ux = -(h[2] - h[1]) * inv, uy = (x[2] - x[1]) * inv, sx = -(h[0] - h[2]) * inv, sy = (x[0] - x[2]) * inv;
			for (int j = y0; j <= y1; j++) { float u = (j + .5f - h[1]) * uy + (x0 + .5f - x[1]) * ux, s = (j + .5f - h[2]) * sy + (x0 + .5f - x[2]) * sx; int *w1 = id + j * SIDE; float *z1 = z + j * SIDE;
				for (int c = x0; c <= x1; c++, u += ux, s += sx) { float e = 1 - u - s; if (u < 0 || s < 0 || e < 0) continue; float dd = u * d[0] + s * d[1] + e * d[2]; if (dd > z1[c]) { z1[c] = dd; w1[c] = i; } } }
		}
		for (int i = 0; i < SIDE * SIDE; i++) if (id[i] >= 0) won[id[i]]++;
		for (int i = 0; i < n; i++) if (won[i]) { int s = won[i] >= whole[i] / 2 ? 255 : won[i] > 254 ? 254 : won[i]; if (s > out[i]) out[i] = s; }
	}
	free(won); free(whole); free(z); free(id); return out;
}
int main(int argc, char **arg) {
	if (argc < 4) return 1;
	FILE *f = fopen(arg[1], "rb"); fseek(f, 0, SEEK_END); long size = ftell(f); rewind(f); t = malloc(size); if (fread(t, 1, size, f) != (size_t)size) return 1; fclose(f); n = size / 36; views = atoi(arg[3]);
	float lo[3] = {1e9f, 1e9f, 1e9f}, hi[3] = {-1e9f, -1e9f, -1e9f}, mid[3], r = 0; for (int i = 0; i < n * 9; i++) { int a = i % 3; lo[a] = fminf(lo[a], t[i]); hi[a] = fmaxf(hi[a], t[i]); } for (int a = 0; a < 3; a++) mid[a] = (lo[a] + hi[a]) / 2;
	for (int i = 0; i < n * 3; i++) { float d = 0; for (int a = 0; a < 3; a++) { t[i * 3 + a] -= mid[a]; d += t[i * 3 + a] * t[i * 3 + a]; } r = fmaxf(r, sqrtf(d)); }
	k = (SIDE - 2) / (2 * r);
	pthread_t th[THREADS]; for (long i = 0; i < THREADS; i++) pthread_create(&th[i], 0, work, (void *)i); unsigned char *out = calloc(n, 1); for (int i = 0; i < THREADS; i++) { void *part; pthread_join(th[i], &part); for (int q = 0; q < n; q++) if (((unsigned char *)part)[q] > out[q]) out[q] = ((unsigned char *)part)[q]; }
	f = fopen(arg[2], "wb"); fwrite(out, 1, n, f); return fclose(f);
}
