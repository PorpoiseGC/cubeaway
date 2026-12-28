/* A little matrix maths that also builds on the Mac. An M34 has the same layout as the GameCube's Mtx: three rows, with the position in the last column. */
#ifndef M34_H
#define M34_H
#include <math.h>
typedef float M34[3][4];
typedef struct { float x, y, z; } V3;
static inline V3 v3(float x, float y, float z) { return (V3){x, y, z}; }
static inline V3 v3_add(V3 a, V3 b) { return v3(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V3 v3_sub(V3 a, V3 b) { return v3(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V3 v3_mul(V3 a, float k) { return v3(a.x * k, a.y * k, a.z * k); }
static inline float v3_dot(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V3 v3_cross(V3 a, V3 b) { return v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline V3 v3_unit(V3 a) { float l = sqrtf(v3_dot(a, a)); return l > 1e-9f ? v3_mul(a, 1 / l) : v3(0, 1, 0); }
static inline V3 v3_mix(V3 a, V3 b, float k) { return v3_add(a, v3_mul(v3_sub(b, a), k)); }
static inline void m34_mul(M34 a, M34 b, M34 out) {
	M34 r;
	for (int i = 0; i < 3; i++) for (int j = 0; j < 4; j++) r[i][j] = a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j] + (j == 3 ? a[i][3] : 0);
	for (int i = 0; i < 3; i++) for (int j = 0; j < 4; j++) out[i][j] = r[i][j];
}
static inline V3 m34_point(M34 m, V3 p) { return v3(m[0][0] * p.x + m[0][1] * p.y + m[0][2] * p.z + m[0][3], m[1][0] * p.x + m[1][1] * p.y + m[1][2] * p.z + m[1][3], m[2][0] * p.x + m[2][1] * p.y + m[2][2] * p.z + m[2][3]); }
/* Undo a turn without the move: the matrix must have no stretch */
static inline V3 m34_unturn(M34 m, V3 p) { return v3(m[0][0] * p.x + m[1][0] * p.y + m[2][0] * p.z, m[0][1] * p.x + m[1][1] * p.y + m[2][1] * p.z, m[0][2] * p.x + m[1][2] * p.y + m[2][2] * p.z); }
static inline V3 m34_unpoint(M34 m, V3 p) { return m34_unturn(m, v3(p.x - m[0][3], p.y - m[1][3], p.z - m[2][3])); }
static inline void m34_pose(M34 m, const float q[4], V3 p) {
	float x = q[0], y = q[1], z = q[2], w = q[3];
	m[0][0] = 1 - 2 * (y * y + z * z); m[0][1] = 2 * (x * y - z * w); m[0][2] = 2 * (x * z + y * w); m[0][3] = p.x;
	m[1][0] = 2 * (x * y + z * w); m[1][1] = 1 - 2 * (x * x + z * z); m[1][2] = 2 * (y * z - x * w); m[1][3] = p.y;
	m[2][0] = 2 * (x * z - y * w); m[2][1] = 2 * (y * z + x * w); m[2][2] = 1 - 2 * (x * x + y * y); m[2][3] = p.z;
}
/* A turn about the x or y axis */
static inline void m34_turn(M34 m, char axis, float a) {
	float s = sinf(a), c = cosf(a), i[3][4] = {{1, 0, 0, 0}, {0, 1, 0, 0}, {0, 0, 1, 0}};
	if (axis == 'x') { i[1][1] = c; i[1][2] = -s; i[2][1] = s; i[2][2] = c; } else if (axis == 'z') { i[0][0] = c; i[0][1] = -s; i[1][0] = s; i[1][1] = c; } else { i[0][0] = c; i[0][2] = s; i[2][0] = -s; i[2][2] = c; }
	for (int r = 0; r < 3; r++) for (int k = 0; k < 4; k++) m[r][k] = i[r][k];
}
#endif
