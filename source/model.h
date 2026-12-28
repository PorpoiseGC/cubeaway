/*
 * The console model, as written by tools/bake.mjs. Everything in the file is big-endian, which is what the GameCube uses, so the
 * graphics chip can read positions, normals and display lists straight from it. Offsets count from the start of the file.
 */
#ifndef MODEL_H
#define MODEL_H
#include <stdbool.h>
#include <stdint.h>
#include "m34.h"

#define MAX_PARTS 160
#define MAX_MESHES 128
#define MAX_COLOURS 128
enum { NEAR, FAR, OUTSIDE, COARSE, CLOSE, LODS };   /* how much detail; OUTSIDE is the part of FAR that can be seen with the console whole, and CLOSE the same of NEAR */
enum { BODY, CASE, BATCHES };                    /* the case is separate, so that it can be drawn see-through */
enum { WITH_PICO = 1, WITH_ADAPTERS = 2, WITH_WIRED = 4, WITH_WAVEBIRD = 8, WITH_CARD_A = 16, WITH_CARD_B = 32, PLUGS = 4 };   /* the first two pick one of four consoles; the rest is what plugs in at the front of any of them */
enum { SEEN_SHUT = 1, SEEN_OPEN = 2 };           /* visible from outside with the lid shut, and with it open */

/* Triangles that face about the same way and lie together. Each group is a display list of its own, so the ones that face away or are off the screen need not be sent at all.
   Every triangle's own direction is within an angle (cos, sin) of the axis, and every corner is `near` or further along the axis. In mm, in the part's own space */
typedef struct { uint32_t size, triangles, corners; V3 axis; float near, cos, sin; V3 mid; float radius; } Group;
/* The groups lie one after another in `data`. Corners are: position u16, normal 3 × s8, colour u8. In a cable: position u16, normal u16, colour u8 */
typedef struct { const uint8_t *data; uint32_t size, triangles; const Group *group; int groups; } List;
typedef struct {
	float scale; V3 mid, half; float radius;      /* a position is s16 × scale + mid, in mm */
	const uint8_t *pos[LODS], *nrm; uint32_t points[LODS], normals;   /* nrm is only for cables; the others carry their normals in the lists */
	const uint8_t *keys; uint8_t *own_pos, *own_nrm;      /* only for cables, which change shape */
	List list[LODS][BATCHES];
} Mesh;
typedef struct {
	int mesh, parent, configs, group, seen; const char *id, *name, *text, *first;
	V3 home, apart; float turn[4];                /* where it belongs, and where it is with everything pulled apart */
	V3 shift; float spin_x, spin_y, spin_z;       /* set by the app each frame: lids, buttons, fans */
	M34 world; V3 centre;                         /* worked out by model_pose() */
} Part;
typedef struct {
	const uint8_t *file; uint32_t size; int parts, meshes, groups, cases, colours, keys;
	Part part[MAX_PARTS]; Mesh mesh[MAX_MESHES]; const char *group[16], *case_name[8]; const uint8_t *palette[8];   /* RGB and shine, per colour */
	Group *pieces; float key[16]; int led, lamp, led_link, led_data, led_pico; float bent;
} Model;

bool model_load(Model *m, const void *file);     /* false if the file is not one of ours */
int  model_find(const Model *m, const char *id, int config);
static inline bool model_has(const Part *p, int config) { return p->configs >> (config & 3) & 1 && !(p->configs >> 8 & ~(config >> 2)); }   /* configs: a bit for each of the four consoles, and from bit 8 what must be plugged in */
bool model_inside(const Model *m, int part, int whole);   /* is this part the other one, or attached to it? */
void model_pose(Model *m, int config, float apart);       /* works out where everything is. apart: 0 to 1 */
bool model_bend(Model *m, float apart);                   /* reshapes the cables; true if anything changed */
/* What one viewer can see: the place of the eye and the four sides of the picture, as directions that point outwards */
typedef struct { V3 eye, side[4]; } Eye;
Eye  model_eye(const Part *p, const Eye *e);              /* the same, in the part's own space */
bool model_group_shows(const Group *g, const Eye *e);     /* false only if nothing in it can be seen */
typedef struct { const uint8_t *data; uint32_t size, triangles, corners; } Run;
/* The pieces of a list worth sending, joined where they touch. Goes on from at[2] until `most` are found, and returns how many. Start with {0, 0} */
int  model_runs(const List *l, const Eye *e, int *at, Run *out, int most);
extern int model_tried;                                   /* triangles that picking has tested, for measuring */
/* The part a ray meets first, or -1. use(part) says which parts count */
int  model_pick(const Model *m, V3 from, V3 way, bool through_case, bool (*use)(const void *, int), const void *with, float *distance);
#endif
