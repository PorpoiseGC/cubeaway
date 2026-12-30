#include <string.h>
#include "app.h"
#define PI 3.14159265f
#define RAD (PI / 180)
#define LID_ANGLE 50.2f

static float clampf(float v, float lo, float hi) { return v < lo ? lo : v > hi ? hi : v; }
static float toward(float v, float to, float step) { return v < to ? fminf(v + step, to) : fmaxf(v - step, to); }
static float smooth(float t) { return t * t * (3 - 2 * t); }
/* The same feel at 50 and 60 pictures a second */
static float follow(float v, float to, float rate, float dt) { return to + (v - to) * expf(-rate * dt); }

/* A spring lifts the lid while grease slows it; a hand pushes it shut until the latch clicks. From web/src/lid.js */
float lid_curve(float from, float t) {
	if (from < .5f) { if (t >= 1) return 1; float u = fmaxf(0, (t - .07f) / .93f), k = 6.2f; return (1 - (1 + k * u) * expf(-k * u)) / (1 - (1 + k) * expf(-k)); }
	if (t >= 1) return 0;
	if (t < .84f) { float u = t / .84f; return 1 - .955f * u * u * (3 - 2 * u); }
	float u = (t - .84f) / .16f; if (u < .55f) return .045f - .007f * u / .55f;
	u = (u - .55f) / .45f; return .038f * (1 - u * u);
}

#define PLAY(s) (a->sounds |= 1u << (s))

/* ---- which parts there are ---- */
static bool present(const App *a, int i) { const Part *p = &a->m->part[i]; return model_has(p, a->config) && p->mesh >= 0 && (i != a->disc_part || a->disc || a->disc_in > 0); }
void app_configure(App *a, int config) {
	const Model *m = a->m; const char *kept = a->selected >= 0 ? m->part[a->selected].id : NULL; a->config = config; a->count = 0;
	#define FIND(id) model_find(m, id, config)
	a->lid_part = FIND("disc-lid"); a->damper = FIND("lid-damper"); a->jewel = FIND("jewel"); a->open = FIND("button-open"); a->power_part = FIND("button-power"); a->reset = FIND("button-reset"); a->disc_part = FIND("disc"); a->spindle = FIND("spindle"); a->fan = FIND("fan-rotor");
	static const char *const what[PAD_PARTS] = {"a", "b", "x", "y", "start", "z", "trigger-l", "trigger-r", "dpad", "stick", "c-stick"}; char id[40];
	for (int k = 0; k < 2; k++) for (int i = 0; i < PAD_PARTS; i++) { strcpy(id, k ? "wavebird-" : "controller-"); strcat(id, what[i]); a->pad[k][i] = FIND(id); }
	a->plug[0] = FIND("controller-plug"); a->plug[1] = FIND("wavebird-receiver"); a->plug[2] = FIND("memory-card-a"); a->plug[3] = FIND("memory-card-b"); a->body[0] = FIND("controller"); a->body[1] = FIND("wavebird"); a->cable = FIND("controller-cable"); a->door[0] = FIND("door-slot-a"); a->door[1] = FIND("door-slot-b");
	for (int g = 0; g < m->groups; g++) for (int i = 0; i < m->parts; i++) if (m->part[i].group == g && model_has(&m->part[i], config) && m->part[i].mesh >= 0) a->order[a->count++] = i;
	int was = a->node; if (was >= 0 && was < MAX_PARTS) a->node = FIND(m->part[was].id);
	a->selected = kept ? FIND(kept) : -1;            /* a part can be another entry in the other console */
}
/* ---- the tree of parts ---- */
static const struct { const char *id, *name; } SETS[SCREW_SETS] = {{"screw-case-", "Case screws"}, {"screw-drive-", "Drive screws"}, {"screw-hidden-", "Hidden drive screws"}, {"screw-slot-", "Ground strip screws"}, {"screw-heatsink-", "Heatsink screws"}};
static int set_of(const Model *m, int i) { for (int s = 0; s < SCREW_SETS; s++) if (!strncmp(m->part[i].id, SETS[s].id, strlen(SETS[s].id))) return NODE_SET + s; return -1; }
/* What a node is under. The top of a group's parts can have a parent in another group; there the group wins */
static int above(const Model *m, int node) {
	if (node >= NODE_SET) { for (int i = 0; i < m->parts; i++) if (set_of(m, i) == node) return NODE_GROUP + m->part[i].group; return -1; }
	if (node >= NODE_GROUP || node < 0) return -1;
	const Part *p = &m->part[node]; if (p->parent >= 0 && m->part[p->parent].group == p->group) return p->parent;
	int s = set_of(m, node); return s >= 0 ? s : NODE_GROUP + p->group;
}
static bool under(const Model *m, int node, int top) { for (; node >= 0; node = above(m, node)) if (node == top) return true; return false; }
const char *app_node_name(const App *a, int node) { return node >= NODE_SET ? SETS[node - NODE_SET].name : node == NODE_GROUP + 9 ? "Controllers and cards" /* the full name is too wide for the panel */ : node >= NODE_GROUP ? a->m->group[node - NODE_GROUP] : a->m->part[node].name; }
bool app_chosen(const App *a, int i) {
	if (a->selected >= 0) return model_inside(a->m, i, a->selected);
	return a->mode == MODE_TREE && a->node >= NODE_GROUP && under(a->m, i, a->node);
}
static void add_lines(App *a, const short *up, int node, int from, int depth) {
	Line *l = &a->tree[a->lines]; int me = a->lines++, last = node; *l = (Line){.node = node, .up = from, .open = a->unfolded[node], .depth = depth};
	if (node < NODE_GROUP) { for (int i = 0; i < a->m->parts && !l->more; i++) l->more = up[i] == node; }
	else for (int i = 0; i < a->m->parts; i++) if (up[i] >= 0) { int n = i; while (n >= 0 && n != last) n = up[n]; if (n == last) { l->count++; l->more = true; } }
	if (!l->more || !l->open) { l->open = false; return; }
	for (int s = NODE_SET; s < NODES; s++) if (up[s] == node) add_lines(a, up, s, me, depth + 1);
	for (int i = 0; i < a->m->parts; i++) if (up[i] == node) add_lines(a, up, i, me, depth + 1);
}
/* Lists the lines that are open now, and finds the cursor among them. Parts that are not there are left out, and so are groups with nothing in them */
static void grow(App *a) {
	const Model *m = a->m; short up[NODES]; for (int i = 0; i < NODES; i++) up[i] = -1;
	for (int i = 0; i < m->parts; i++) if (present(a, i)) { int n = i, u; while ((u = above(m, n)) >= 0) { up[n] = u; n = u; } }
	bool any[16] = {0}; for (int i = 0; i < m->parts; i++) if (up[i] >= 0) any[m->part[i].group] = true;
	a->lines = 0; for (int g = 0; g < m->groups && g < 16; g++) if (any[g]) add_lines(a, up, NODE_GROUP + g, -1, 0);
	for (a->line = -1; a->line < 0; a->node = above(m, a->node)) { /* if the cursor's part has gone, what it was under takes over */
		if (a->node < 0) a->node = a->tree[0].node;
		for (int i = 0; i < a->lines; i++) if (a->tree[i].node == a->node) a->line = i;
	}
	a->node = a->tree[a->line].node;
	int low = a->line - TREE_ROWS + 2, high = a->line - 1; if (a->top < low) a->top = low; if (a->top > high) a->top = high;   /* always shows one more on either side */
	if (a->top > a->lines - TREE_ROWS) a->top = a->lines - TREE_ROWS;
	if (a->top < 0) a->top = 0;
}
void app_select(App *a, int part) { if (part != a->selected) { a->selected = part; a->glow = 1; if (part >= 0) a->last = part; } }
static int slot(const App *a) { for (int i = 0; i < a->count; i++) if (a->order[i] == a->selected) return i; return -1; }
static void step_part(App *a, int way) {
	int i = slot(a); if (i < 0) { for (i = 0; i < a->count && a->order[i] != a->last; i++) {} if (i < a->count && a->last >= 0) { app_select(a, a->last); return; } i = way > 0 ? -1 : 0; }
	do i = (i + way + a->count) % a->count; while (!present(a, a->order[i]));
	app_select(a, a->order[i]);
}
static void step_group(App *a, int way) {
	int i = slot(a); if (i < 0) { step_part(a, way); return; }
	const Part *p = a->m->part; int g = p[a->order[i]].group, n = a->count;
	do i = (i + way + n) % n; while (p[a->order[i]].group == g);
	g = p[a->order[i]].group; while (i > 0 && p[a->order[i - 1]].group == g) i--;      /* always the first of its group */
	while (!present(a, a->order[i])) i = (i + 1) % n;
	app_select(a, a->order[i]);
}
bool app_shows(const App *a, int i) {
	const Part *p = &a->m->part[i]; if (!present(a, i)) return false;
	bool sel = app_chosen(a, i);
	if (a->alone >= 1) return sel;
	if (sel || a->apart > 0 || a->xray || a->alone > 0) return true;
	if (i == a->disc_part) return a->lid > 0 || a->disc_in < 1;
	return p->seen & (a->lid > 0 ? SEEN_OPEN | SEEN_SHUT : SEEN_SHUT);
}
float app_part_size(const App *a, int part, V3 *centre) {
	const Model *m = a->m; V3 lo = v3(1e9f, 1e9f, 1e9f), hi = v3(-1e9f, -1e9f, -1e9f);
	for (int i = 0; i < m->parts; i++) {
		if (!present(a, i) || !model_inside(m, i, part)) continue;
		const Part *p = &m->part[i]; V3 h = m->mesh[p->mesh].half; float e[3];
		for (int r = 0; r < 3; r++) e[r] = fabsf(p->world[r][0]) * h.x + fabsf(p->world[r][1]) * h.y + fabsf(p->world[r][2]) * h.z;
		lo = v3(fminf(lo.x, p->centre.x - e[0]), fminf(lo.y, p->centre.y - e[1]), fminf(lo.z, p->centre.z - e[2])); hi = v3(fmaxf(hi.x, p->centre.x + e[0]), fmaxf(hi.y, p->centre.y + e[1]), fmaxf(hi.z, p->centre.z + e[2]));
	}
	*centre = v3_mul(v3_add(lo, hi), .5f); V3 d = v3_sub(hi, lo); return sqrtf(v3_dot(d, d)) / 2;
}

/* ---- the camera ---- */
float app_aspect(const App *a) { return a->wide ? 16 / 9.0f : 4 / 3.0f; }
float app_lift(const App *a) { return a->panel * .34f; }
float app_shift(const App *a) { return a->side * (a->wide ? .42f : .53f); }
static void place_camera(App *a) {
	const Camera *c = &a->cam; float cp = cosf(c->pitch); a->back = v3(sinf(c->yaw) * cp, sinf(c->pitch), cosf(c->yaw) * cp);
	a->right = v3(cosf(c->yaw), 0, -sinf(c->yaw)); a->up = v3_cross(a->back, a->right);
	V3 e = v3_add(c->at, v3_mul(a->back, c->dist)); a->eye[0] = e.x; a->eye[1] = e.y; a->eye[2] = e.z;
}
void app_ray(const App *a, float x, float y, V3 *from, V3 *way) {
	float t = tanf(VIEW_ANGLE / 2 * RAD); *from = v3(a->eye[0], a->eye[1], a->eye[2]);
	*way = v3_unit(v3_add(v3_add(v3_mul(a->right, (x - app_shift(a)) * t * app_aspect(a)), v3_mul(a->up, (y - app_lift(a)) * t)), v3_mul(a->back, -1)));
}
/* Moves the eye out of a ball, if it is in there */
static float clear_of(V3 middle, float R, V3 at, V3 b, float dist) { V3 w = v3_sub(at, middle); float along = v3_dot(w, b), root = along * along - v3_dot(w, w) + R * R; return root > 0 && dist < sqrtf(root) - along && dist > -sqrtf(root) - along ? sqrtf(root) - along : dist; }
/* After moving the view and then turning, the eye could end up inside the console. Keeps it out of a ball around the middle, moved upwards when things are in the air, and out of one around the lid when that is open */
static float outside(const App *a, V3 at, const Camera *c, float dist) {
	float cp = cosf(c->pitch); V3 b = v3(sinf(c->yaw) * cp, sinf(c->pitch), cosf(c->yaw) * cp); const Part *lid = &a->m->part[a->lid_part];
	for (int i = 0; i < 2; i++) { dist = clear_of(v3(0, clampf(at.y, 46 - 120 * a->apart, 46 + 240 * a->apart), 0), 138, at, b, dist); if (a->lid > 0) dist = clear_of(lid->centre, (a->m->mesh[lid->mesh].radius + 6) * fminf(1, a->lid * 2), at, b, dist); }   /* twice: leaving one can lead into the other */
	return dist;
}
static bool can_point(const void *w, int i) { return app_shows(w, i); }

/* ---- doing things ---- */
static void swing_lid(App *a) { a->lid_from = a->lid > .5f; a->lid_on = !a->lid_from; if (a->lid_on) PLAY(S_LIDOPEN); a->lid_time = 0; a->press[0] = a->lid_on; }
static void flip_disc(App *a) { a->disc = !a->disc; if (!a->disc) PLAY(S_DISCOUT); if (!a->disc && a->selected == a->disc_part) app_select(a, a->spindle); if (a->disc && !a->lid_on && a->apart < .02f) swing_lid(a); }
static void look(App *a) { a->pan = v3(0, 0, 0); if (a->mode == MODE_LOOK) { a->mode = MODE_VIEW; a->goal = a->before; PLAY(S_DROP); } else if (a->selected >= 0) { a->before = a->goal; a->mode = MODE_LOOK; a->zoom = 1; PLAY(S_LIFT); a->goal.pitch = clampf(a->goal.pitch, .25f, 1.2f); } }
enum { DO_NOTHING, DO_LID, DO_POWER, DO_RESET, DO_DISC, DO_PLUG, DO_LOOK };
static int plug_of(const App *a) { int s = a->selected; for (int i = 0; i < PLUGS; i++) if (s >= 0 && (s == a->plug[i] || (i > 1 && s == a->door[i - 2]))) return i; return -1; }   /* which plug the chosen part belongs to; a slot's door stands for its card */
static void plug(App *a, int i) { a->extras ^= WITH_WIRED << i; PLAY(a->extras & WITH_WIRED << i ? S_LIFT : S_DISCOUT); }
static int deed(const App *a) {
	int s = a->selected; if (s < 0) return DO_LID;
	if (a->mode == MODE_LOOK) return DO_NOTHING;                                 /* a part in the hand is not connected to anything */
	if (s == a->lid_part || s == a->open || s == a->jewel) return DO_LID;
	if (s == a->power_part) return DO_POWER;
	if (s == a->reset && a->power) return DO_RESET;
	if (s == a->disc_part || (s == a->spindle && !a->disc && (a->lid_on || a->apart > .02f))) return DO_DISC;
	if (plug_of(a) >= 0) return DO_PLUG;
	return DO_LOOK;
}
const char *app_action(const App *a) {
	switch (deed(a)) {
		case DO_LID: return a->lid_on ? "Close the lid" : "Open the lid";
		case DO_POWER: return a->power ? "Turn off" : "Turn on";
		case DO_RESET: return "Press reset";
		case DO_DISC: return a->disc ? "Take the disc out" : "Put a disc in";
		case DO_PLUG: { int i = plug_of(a); return a->extras & WITH_WIRED << i ? i < 2 ? "Unplug it" : "Take the card out" : "Put a card in"; }
		case DO_LOOK: return "Pick it up";
		default: return NULL;
	}
}
static void switch_power(App *a) { a->power = !a->power; PLAY(a->power ? S_POWERON : S_POWEROFF); }
static void act(App *a) {
	switch (deed(a)) {
		case DO_LID: swing_lid(a); break;
		case DO_POWER: switch_power(a); a->press[1] = 1; a->buzz = TAP; break;
		case DO_RESET: PLAY(S_RESET); a->blink = .3f; a->buzz = TAP; break;
		case DO_DISC: flip_disc(a); break;
		case DO_PLUG: plug(a, plug_of(a)); break;
		case DO_LOOK: look(a); break;
	}
}
static void go_to(App *a, int node) { /* moves the tree's cursor. A part is chosen at once, a group or set only lights up */
	if (node == a->node) return;
	a->node = node; if (node < NODE_GROUP) app_select(a, node); else { app_select(a, -1); a->glow = 1; } PLAY(S_MOVE);
}
static void open_tree(App *a) {
	a->first = a->selected; int at = a->selected >= 0 ? a->selected : a->last >= 0 && present(a, a->last) ? a->last : NODE_GROUP;
	for (int n = above(a->m, at); n >= 0; n = above(a->m, n)) a->unfolded[n] = true;
	a->node = at; a->mode = MODE_TREE; a->pan = v3(0, 0, 0); if (at < NODE_GROUP) app_select(a, at); a->glow = 1; PLAY(S_OPEN); grow(a);
}
static void tree(App *a, const Input *in, int step) { /* step: -1 or 1 while up or down is held */
	grow(a); const Line *l = &a->tree[a->line]; int to = a->line + step;
	if (in->pressed & BTN_B) { a->mode = MODE_VIEW; app_select(a, a->first >= 0 && present(a, a->first) ? a->first : -1); PLAY(S_BACK); return; }
	if (in->pressed & BTN_A && l->node < NODE_GROUP) { a->mode = MODE_VIEW; a->zoom = 1; PLAY(S_CHANGE); return; }
	if (step) { if (to >= 0 && to < a->lines) go_to(a, a->tree[to].node); }
	else if (in->pressed & BTN_RIGHT || (in->pressed & BTN_A && !l->open)) { if (l->more && !l->open) { a->unfolded[l->node] = true; PLAY(S_GROUP); } else if (l->more) go_to(a, a->tree[a->line + 1].node); }
	else if (in->pressed & (BTN_LEFT | BTN_A)) { if (l->open) { a->unfolded[l->node] = false; PLAY(S_GROUP); } else if (l->up >= 0) go_to(a, a->tree[l->up].node); }
	grow(a);
}
static void put_back(App *a) { memset(a->unfolded, 0, sizeof a->unfolded); a->node = -1; a->top = 0; a->apart = 0; a->xray = 0; a->disc = 0; a->power = 0; a->selected = -1; a->last = -1; a->mode = MODE_VIEW; a->pan = v3(0, 0, 0); if (a->lid_on) swing_lid(a); a->goal = (Camera){.5f, .52f, 0, {0, 0, 0}}; a->zoom = 1; }
static void menu(App *a, const Input *in, int way) {
	int first = a->row < PAGE_2 ? 0 : PAGE_2, rows = first ? ROWS - PAGE_2 : PAGE_2, t = (in->l > .4f) | (in->r > .4f) << 1, turn = t & ~a->triggers; a->triggers = t;   /* L and R turn the page */
	if ((turn == 1 && first) || (turn == 2 && !first)) { a->row = first ? 0 : PAGE_2; PLAY(S_GROUP); return; }
	if (in->pressed & BTN_DOWN) a->row = first + (a->row - first + 1) % rows;
	if (in->pressed & BTN_UP) a->row = first + (a->row - first + rows - 1) % rows;
	if (in->pressed & (BTN_UP | BTN_DOWN)) PLAY(S_MOVE);
	if (in->pressed & (BTN_B | BTN_START)) { a->mode = a->old_mode; PLAY(S_BACK); return; }
	bool go = in->pressed & BTN_A; if (go && !way) way = 1;
	if (!way || ((a->row >= ROW_HELP || a->row == ROW_RESET) && !go)) return;
	if (a->row != ROW_POWER && a->row != ROW_HELP && a->row != ROW_WIRED && a->row != ROW_WAVEBIRD) PLAY(S_CHANGE);
	switch (a->row) {
		case ROW_COLOUR: a->colour = (a->colour + way + a->m->cases) % a->m->cases; break;
		case ROW_PICO: app_configure(a, a->config ^ WITH_PICO); break;
		case ROW_ADAPTERS: app_configure(a, a->config ^ WITH_ADAPTERS); break;
		case ROW_DISC: flip_disc(a); break;
		case ROW_POWER: switch_power(a); break;
		case ROW_WIRED: plug(a, 0); break;
		case ROW_WAVEBIRD: plug(a, 1); break;
		case ROW_CARDS: { int k = ((a->extras >> 4) + way + 4) & 3; a->extras = (a->extras & 15) | k << 4; break; }
		case ROW_TURN: a->turntable = !a->turntable; break;
		case ROW_MUSIC: a->music = (a->music + way + VOLUMES + 1) % (VOLUMES + 1); break;
		case ROW_EFFECTS: a->effects = (a->effects + way + VOLUMES + 1) % (VOLUMES + 1); break;
		case ROW_RUMBLE: a->rumble_on = !a->rumble_on; a->buzz = TRY_RUMBLE; break;
		case ROW_SMOOTH: a->rough = !a->rough; break;
		case ROW_WIDE: a->wide = !a->wide; break;
		case ROW_HELP: a->mode = MODE_HELP; PLAY(S_OPEN); break;
		case ROW_RESET: put_back(a); break;
		case ROW_EXIT: a->quit = 1; break;
	}
}

/* Turns a held D-pad into repeated steps: one at once, a pause, then a steady run */
static int repeated(App *a, const Input *in, float dt) {
	int d = in->held & (a->mode == MODE_TREE ? BTN_UP | BTN_DOWN : BTN_LEFT | BTN_RIGHT), way = d == BTN_RIGHT || d == BTN_DOWN ? 1 : d == BTN_LEFT || d == BTN_UP ? -1 : 0;
	if (!way) { a->repeat_way = 0; return 0; }
	if (way != a->repeat_way) { a->repeat_way = way; a->repeat = .38f; return way; }
	if ((a->repeat -= dt) > 0) return 0;
	a->repeat = .11f; return way;
}

void app_start(App *a, Model *m) {
	memset(a, 0, sizeof *a); a->m = m; a->selected = a->last = -1; a->zoom = 1; a->rumble_on = a->turntable = 1; a->music = a->effects = 3; a->since = 27; app_configure(a, 0); put_back(a); model_pose(m, 0, 0);
	a->cam = a->goal; a->cam.yaw -= .9f; a->cam.dist = 900; a->cam.at = v3(0, 52, 0); place_camera(a);          /* swings in from the side */
}
void app_intro(App *a) { a->mode = MODE_INTRO; a->intro = a->ending = a->squash = 0; a->brief = 0; a->veil = 1; }
bool app_shown(const App *a) { return a->mode != MODE_INTRO || (a->ending >= REVEAL && !a->brief); }
/* A knock for every time the cube lands, then a chord while the big cube grows out of the square. Its sides come away and show the console, which opens for a moment and claps shut */
static void intro(App *a, const Input *in, float dt) {
	float t = a->ending; if (!a->brief) { a->apart = .3f * (t < SHUTS ? smooth(clampf((t - OPENS) / (OPENED - OPENS), 0, 1)) : 1 - powf(clampf((t - SHUTS) / (CLAP - SHUTS), 0, 1), 2.2f)); float u = clampf((t - CLAP) / (ENDS - CLAP), 0, 1); a->squash = sinf(u * 2 * PI) * (1 - u) * .06f; }
	if (a->still) return;                                                    /* held for a picture */
	int rolls = a->intro / ROLL; a->intro += dt; int now = a->intro / ROLL; bool skip = in->pressed;
	if (a->ending == 0) { if (now > rolls && now <= ROLLS) PLAY(S_KNOCK1 + now - 1); if (skip || a->intro >= ROLLS * ROLL + .1f) { a->ending = 1e-6f; a->brief = skip; PLAY(S_CHORD); } return; }
	if (skip && t < REVEAL) a->brief = 1;
	else if (skip && t < SHUTS) { a->ending = SHUTS + (CLAP - SHUTS) * powf(1 - a->apart / .3f, 1 / 2.2f); if (a->ending > CLAP) a->ending = CLAP; }   /* shuts from as far as it was open */
	else if (skip && t >= CLAP) a->ending = ENDS;
	a->ending += dt; if (!a->brief && t < CLAP && a->ending >= CLAP) { PLAY(S_END); a->buzz = BUMP; }
	if (a->ending >= (a->brief ? REVEAL : ENDS)) { a->mode = MODE_VIEW; a->apart = a->squash = 0; a->notch = 0; }
}
Levels app_levels(const App *a) {
	float m = a->music / (float)VOLUMES, e = a->effects / (float)VOLUMES, k = smooth(clampf(a->apart * 1.6f, 0, 1)) * PI / 2; m *= m * .62f; e *= e;   /* squared, because that is how steps in loudness sound even */
	return (Levels){m * cosf(k), m * sinf(k), e, a->power && a->mode != MODE_INTRO ? e * .5f : 0};
}

void app_step(App *a, const Input *in, float dt) {
	Model *m = a->m; a->time += dt; a->sounds = 0; int chosen = a->selected; a->buzz = a->buzz > 0 ? a->buzz - 1 : 0; int way = repeated(a, in, dt); bool free = a->mode == MODE_VIEW || a->mode == MODE_LOOK, listed = a->mode == MODE_TREE;
	bool busy = in->held || in->x || in->y || in->cx || in->cy || in->l || in->r; a->since = busy ? 0 : a->since + dt;
	if (a->mode == MODE_INTRO) intro(a, in, dt);
	else if (!free && !listed) { if (a->mode == MODE_HELP) { if (in->pressed & (BTN_A | BTN_B | BTN_START)) { a->mode = MODE_MENU; PLAY(S_BACK); } } else menu(a, in, way); a->pointing = 0; }
	else if (in->pressed & BTN_START) { a->old_mode = a->mode; a->mode = MODE_MENU; a->pointing = 0; a->triggers = 3; PLAY(S_OPEN); }
	else {
		/* holding Z, the stick is a pointer and the C-stick moves the view instead of turning it, so letting go of Z goes straight back to turning. Nothing is chosen until the pointer moves, so moving the view leaves the choice alone; letting go keeps whatever it was on */
		bool shift = in->held & BTN_Z;
		int point = shift && a->mode == MODE_VIEW;
		if (point && !a->pointing) { a->cx = 0; a->cy = app_lift(a); a->aimed = 0; }
		if (in->x || in->y) a->aimed = 1;
		a->pointing = point;
		if (point) { a->cx = clampf(a->cx + in->x * dt * 1.1f, -.92f, .92f); a->cy = clampf(a->cy + in->y * dt * 1.1f * app_aspect(a), -.92f, .92f); }
		else a->zoom = clampf(a->zoom * expf(in->y * dt * 1.6f), .3f, 1.8f); /* pulling the stick down brings it closer: Luke's choice */
		if (shift) { /* always the same share of the picture, near or far. The view goes the way you push */
			float far = a->cam.dist * dt * .55f, most = a->mode == MODE_LOOK ? a->cam.dist * .3f : 120 + 190 * a->apart + 160 * fmaxf(a->in[0], a->in[1]); a->pan = v3_add(a->pan, v3_add(v3_mul(a->right, in->cx * far), v3_mul(a->up, in->cy * far))); /* the eye follows the stick, so the console goes the other way */
			float l = sqrtf(v3_dot(a->pan, a->pan)); if (l > most) a->pan = v3_mul(a->pan, most / l);
		} else { a->goal.yaw += in->cx * dt * 2.8f; a->goal.pitch = clampf(a->goal.pitch + in->cy * dt * 2.2f, -1.45f, 1.45f); }   /* the eye goes round the way you push. Luke chose these directions in Dolphin, where SDL read the C-stick backwards on an old Mayflash adapter: try them on a console before turning them round */

		float before = a->apart; a->apart = clampf(a->apart + (in->r * in->r - in->l * in->l) * dt * .75f, 0, 1);              /* squeeze harder, move faster */
		if (before != a->apart && (a->apart == 0 || a->apart == 1)) { a->buzz = BUMP; PLAY(S_END); }
		int notch = a->apart * 28; if (notch != a->notch && a->apart > 0 && a->apart < 1) PLAY(notch & 1 ? S_RATCHET1 : S_RATCHET2);   /* clicks as it moves, so a harder squeeze clicks faster */
		a->notch = notch;

		if (in->pressed & BTN_X) { a->xray = !a->xray; PLAY(a->xray ? S_XRAY : S_SOLID); }
		if (listed) tree(a, in, way);
		else if (a->mode == MODE_VIEW && in->pressed & (BTN_UP | BTN_DOWN | BTN_LEFT | BTN_RIGHT)) { open_tree(a); a->repeat_way = in->held & BTN_DOWN ? 1 : in->held & BTN_UP ? -1 : 0; a->repeat = .38f; }   /* the press that opens it does not move the cursor too */
		else {
		if (way && a->mode == MODE_LOOK) { step_part(a, way); a->pan = v3(0, 0, 0); }
		int part = a->selected; if (in->pressed & BTN_DOWN) step_group(a, 1);
		if (in->pressed & BTN_UP) step_group(a, -1);
		if (a->selected != part) { PLAY(S_GROUP); a->pan = v3(0, 0, 0); }
		if (in->pressed & BTN_A) act(a);
		if (in->pressed & BTN_Y) look(a);
		if (in->pressed & BTN_B) { if (a->mode == MODE_LOOK) look(a); else if (a->selected >= 0) { app_select(a, -1); PLAY(S_BACK); } else { a->zoom = 1; a->pan = v3(0, 0, 0); } }
		}
	}
	if (a->mode == MODE_LOOK && a->selected < 0) look(a);

	free = a->mode == MODE_VIEW || a->mode == MODE_LOOK; if (a->mode == MODE_TREE) grow(a);

	/* everything that moves by itself */
	if (a->turntable && !a->still && a->since > 30 && free) a->goal.yaw += dt * .3f;
	bool swinging = a->lid != a->lid_on; if (swinging) { a->lid_time += dt / (a->lid_on ? 1.9f : 1.3f); a->lid = lid_curve(a->lid_from, a->lid_time); if (a->lid_time >= 1) { a->lid = a->lid_on; if (!a->lid_on) { a->buzz = BUMP; PLAY(S_LIDSHUT); } } }
	bool looking = a->mode == MODE_LOOK || ((a->mode == MODE_MENU || a->mode == MODE_HELP) && a->old_mode == MODE_LOOK), beside = a->mode == MODE_TREE || ((a->mode == MODE_MENU || a->mode == MODE_HELP) && a->old_mode == MODE_TREE);
	a->alone = toward(a->alone, looking, dt * 3.5f); a->panel = follow(a->panel, a->selected >= 0 && free, 9, dt); a->side = follow(a->side, beside, 9, dt); a->glow = toward(a->glow, 0, dt * 1.2f); a->blink = toward(a->blink, 0, dt); float was = a->disc_in; a->disc_in = toward(a->disc_in, a->disc, dt * 1.4f); if (was < 1 && a->disc_in == 1) PLAY(S_DISCIN);
	if (a->mode != MODE_INTRO) a->veil = toward(a->veil, 0, dt / .45f);
	for (int i = 0; i < 2; i++) a->press[i] = toward(a->press[i], 0, dt * 5);
	#define SET(p, what) if (p >= 0) m->part[p].what
	float turn = a->lid * LID_ANGLE * RAD; SET(a->lid_part, spin_x) = -turn; SET(a->damper, spin_x) = turn * 24 / 4.2f; SET(a->open, shift.y) = -1.3f * sinf(PI * a->press[0]); SET(a->power_part, shift.y) = -1.3f * sinf(PI * a->press[1]); SET(a->reset, shift.y) = a->blink > .1f ? -1.3f : 0;
	SET(a->disc_part, shift.y) = 130 * smooth(1 - a->disc_in);
	if (a->power && !a->still) { if (a->fan >= 0) m->part[a->fan].spin_x = fmodf(m->part[a->fan].spin_x + dt * 14, 2 * PI); if (a->disc_part >= 0 && a->disc_in == 1) m->part[a->disc_part].spin_y = fmodf(m->part[a->disc_part].spin_y - dt * 20, 2 * PI); }
	/* what plugs in slides in and out; it stays part of the console until it is all the way out */
	for (int i = 0; i < PLUGS; i++) {
		int bit = WITH_WIRED << i; bool on = a->extras & bit; if (on && !(a->config & bit)) app_configure(a, a->config | bit);
		float k = a->in[i]; a->in[i] = a->still ? on : toward(k, on, dt * 1.5f); if (k < 1 && a->in[i] == 1 && !a->still) { PLAY(S_DISCIN); a->buzz = TAP; } if (!on && a->in[i] == 0 && a->config & bit) app_configure(a, a->config & ~bit);
		float away = 1 - smooth(a->in[i]); SET(a->plug[i], shift.z) = (i == 0 ? 190 : 60) * away; if (i < 2) SET(a->body[i], shift.z) = 190 * away; if (i == 0) SET(a->cable, shift.z) = 190 * away;
		if (i > 1) { float far = 60 * away + 44 * a->apart, open = a->config & bit ? clampf((26 - far) / 9, 0, 1) : 0; SET(a->door[i - 2], spin_x) = open * PI / 2; }   /* a card holds its door open until it is nearly out */
	}
	/* the controllers in the picture do what yours does */
	const float now[PAD_CROSS + 6] = {!!(in->held & BTN_A), !!(in->held & BTN_B), !!(in->held & BTN_X), !!(in->held & BTN_Y), !!(in->held & BTN_START), !!(in->held & BTN_Z), in->l, in->r, !!(in->held & BTN_RIGHT) - !!(in->held & BTN_LEFT), !!(in->held & BTN_UP) - !!(in->held & BTN_DOWN), in->x, in->y, in->cx, in->cy};
	for (int i = 0; i < PAD_CROSS + 6; i++) { a->live[i] = follow(a->live[i], now[i], 28, dt); if (fabsf(a->live[i] - now[i]) < .01f) a->live[i] = now[i]; }
	for (int k = 0; k < 2; k++) if (a->body[k] >= 0) {
		for (int i = 0; i < PAD_L; i++) SET(a->pad[k][i], shift.y) = -1.6f * a->live[i];
		for (int i = PAD_L; i <= PAD_R; i++) SET(a->pad[k][i], shift.z) = 4.5f * a->live[i];
		for (int i = PAD_CROSS; i < PAD_PARTS; i++) { float tilt = i == PAD_CROSS ? .09f : i == PAD_STICK ? .3f : .22f; SET(a->pad[k][i], spin_x) = -tilt * a->live[PAD_CROSS + (i - PAD_CROSS) * 2 + 1]; SET(a->pad[k][i], spin_z) = -tilt * a->live[PAD_CROSS + (i - PAD_CROSS) * 2]; }
	}
	model_pose(m, a->config, a->apart);

	/* where the camera wants to be */
	Camera want = a->goal; if (looking && a->selected >= 0) { float r = app_part_size(a, a->selected, &want.at); want.dist = (r * 5 + 14) * a->zoom; } else { want.at = v3(0, 46 + a->apart * (50 + a->lid * 20), 0); if (a->selected >= 0) want.at = v3_mix(want.at, m->part[a->selected].centre, beside ? .25f : .6f); want.dist = 490 * (1 + a->apart * (1.2f + a->lid * .2f)) * a->zoom; }
	if (!looking && (a->body[0] >= 0 || a->body[1] >= 0)) { /* make room for the controllers, or go to the one that is chosen. Next to the tree there is little space, so there the cursor decides */
		float l = smooth(a->in[0]), r = smooth(a->in[1]), most = fmaxf(l, r), least = fminf(l, r); int s = a->selected; bool of_pad = (beside && s >= 0 && s == a->cable) || (s >= 0 && (model_inside(m, s, a->body[0]) || model_inside(m, s, a->body[1])));
		if (of_pad) { want.at = m->part[s].centre; want.dist = 430 * a->zoom; } else if (beside ? app_chosen(a, a->body[0]) || app_chosen(a, a->body[1]) : s < 0) { want.at = v3_add(want.at, v3((r - l) * 74, -24 * most, 92 * most)); want.dist *= 1 + (.42f * most + .3f * least) * (1 - .75f * a->apart); }
	}
	if (beside) want.dist *= a->wide ? 1.15f : 1.42f;   /* the console has half the screen */
	want.at = v3_add(want.at, a->pan); if (a->pointing && !(in->cx || in->cy)) want.at = a->cam.at;   /* the picture holds still under the pointer */
	if (!looking) want.dist = outside(a, want.at, &a->goal, want.dist);
	if (a->mode == MODE_INTRO) a->cam = (Camera){PI / 4, 32 * RAD, 850, {0, 20, 0}};   /* seen from the corner like the cube, from so far that it stands where the cube stood and is as big */
	else if (a->still && a->alone == looking) { a->cam = want; a->panel = a->selected >= 0 && free; a->side = beside; }
	else { float k = 1 - expf(-9 * dt); a->cam.yaw += (want.yaw - a->cam.yaw) * k; a->cam.pitch += (want.pitch - a->cam.pitch) * k; a->cam.dist += (want.dist - a->cam.dist) * k; a->cam.at = v3_mix(a->cam.at, want.at, k); if (!looking && a->alone < .01f) a->cam.dist = outside(a, a->cam.at, &a->cam, a->cam.dist); }
	place_camera(a);
	if (a->pointing && a->aimed) { V3 o, d; app_ray(a, a->cx, a->cy, &o, &d); app_select(a, model_pick(m, o, d, a->xray, can_point, a, NULL)); }
	if (a->selected != chosen && a->selected >= 0 && !(a->sounds & (1u << S_GROUP | 1u << S_DISCOUT))) PLAY(S_MOVE);
}
