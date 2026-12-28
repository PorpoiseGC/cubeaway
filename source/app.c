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

/* A spring lifts the lid while grease slows it; a hand pushes it shut until the latch clicks. From console-model/src/lid.js */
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
	for (int g = 0; g < m->groups; g++) for (int i = 0; i < m->parts; i++) if (m->part[i].group == g && model_has(&m->part[i], config) && m->part[i].mesh >= 0) a->order[a->count++] = i;
	a->selected = kept ? FIND(kept) : -1;            /* a part can be another entry in the other console */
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
	bool sel = a->selected >= 0 && model_inside(a->m, i, a->selected);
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
static void place_camera(App *a) {
	const Camera *c = &a->cam; float cp = cosf(c->pitch); a->back = v3(sinf(c->yaw) * cp, sinf(c->pitch), cosf(c->yaw) * cp);
	a->right = v3(cosf(c->yaw), 0, -sinf(c->yaw)); a->up = v3_cross(a->back, a->right);
	V3 e = v3_add(c->at, v3_mul(a->back, c->dist)); a->eye[0] = e.x; a->eye[1] = e.y; a->eye[2] = e.z;
}
void app_ray(const App *a, float x, float y, V3 *from, V3 *way) {
	float t = tanf(VIEW_ANGLE / 2 * RAD); *from = v3(a->eye[0], a->eye[1], a->eye[2]);
	*way = v3_unit(v3_add(v3_add(v3_mul(a->right, x * t * app_aspect(a)), v3_mul(a->up, (y - app_lift(a)) * t)), v3_mul(a->back, -1)));
}
static bool can_point(const void *w, int i) { return app_shows(w, i); }

/* ---- doing things ---- */
static void swing_lid(App *a) { a->lid_from = a->lid > .5f; a->lid_on = !a->lid_from; if (a->lid_on) PLAY(S_LIDOPEN); a->lid_time = 0; a->press[0] = a->lid_on; }
static void flip_disc(App *a) { a->disc = !a->disc; if (!a->disc) PLAY(S_DISCOUT); if (!a->disc && a->selected == a->disc_part) app_select(a, a->spindle); if (a->disc && !a->lid_on && a->apart < .02f) swing_lid(a); }
static void look(App *a) { if (a->mode == MODE_LOOK) { a->mode = MODE_VIEW; a->goal = a->before; PLAY(S_DROP); } else if (a->selected >= 0) { a->before = a->goal; a->mode = MODE_LOOK; a->zoom = 1; PLAY(S_LIFT); a->goal.pitch = clampf(a->goal.pitch, .25f, 1.2f); } }
enum { DO_NOTHING, DO_LID, DO_POWER, DO_RESET, DO_DISC, DO_LOOK };
static int deed(const App *a) {
	int s = a->selected; if (s < 0) return DO_LID;
	if (a->mode == MODE_LOOK) return DO_NOTHING;                                 /* a part in the hand is not connected to anything */
	if (s == a->lid_part || s == a->open || s == a->jewel) return DO_LID;
	if (s == a->power_part) return DO_POWER;
	if (s == a->reset && a->power) return DO_RESET;
	if (s == a->disc_part || (s == a->spindle && !a->disc && (a->lid_on || a->apart > .02f))) return DO_DISC;
	return DO_LOOK;
}
const char *app_action(const App *a) {
	switch (deed(a)) {
		case DO_LID: return a->lid_on ? "Close the lid" : "Open the lid";
		case DO_POWER: return a->power ? "Turn off" : "Turn on";
		case DO_RESET: return "Press reset";
		case DO_DISC: return a->disc ? "Take the disc out" : "Put a disc in";
		case DO_LOOK: return "Pick it up";
		default: return NULL;
	}
}
static void switch_power(App *a) { a->power = !a->power; PLAY(a->power ? S_POWERON : S_POWEROFF); }
static void act(App *a) {
	switch (deed(a)) {
		case DO_LID: swing_lid(a); break;
		case DO_POWER: switch_power(a); a->press[1] = 1; a->buzz = 2; break;
		case DO_RESET: PLAY(S_RESET); a->blink = .3f; a->buzz = 2; break;
		case DO_DISC: flip_disc(a); break;
		case DO_LOOK: look(a); break;
	}
}
static void put_back(App *a) { a->apart = 0; a->xray = 0; a->disc = 0; a->power = 0; a->selected = -1; a->last = -1; a->mode = MODE_VIEW; if (a->lid_on) swing_lid(a); a->goal = (Camera){.5f, .52f, 0, {0, 0, 0}}; a->zoom = 1; }
static void menu(App *a, const Input *in, int way) {
	if (in->pressed & BTN_DOWN) a->row = (a->row + 1) % ROWS;
	if (in->pressed & BTN_UP) a->row = (a->row + ROWS - 1) % ROWS;
	if (in->pressed & (BTN_UP | BTN_DOWN)) PLAY(S_MOVE);
	if (in->pressed & (BTN_B | BTN_START)) { a->mode = a->old_mode; PLAY(S_BACK); return; }
	bool go = in->pressed & BTN_A; if (go && !way) way = 1;
	if (!way || (a->row >= ROW_HELP && !go)) return;
	if (a->row != ROW_POWER && a->row != ROW_HELP) PLAY(S_CHANGE);
	switch (a->row) {
		case ROW_COLOUR: a->colour = (a->colour + way + a->m->cases) % a->m->cases; break;
		case ROW_PICO: app_configure(a, a->config ^ WITH_PICO); break;
		case ROW_ADAPTERS: app_configure(a, a->config ^ WITH_ADAPTERS); break;
		case ROW_DISC: flip_disc(a); break;
		case ROW_POWER: switch_power(a); break;
		case ROW_TURN: a->turntable = !a->turntable; break;
		case ROW_MUSIC: a->music = (a->music + way + VOLUMES + 1) % (VOLUMES + 1); break;
		case ROW_EFFECTS: a->effects = (a->effects + way + VOLUMES + 1) % (VOLUMES + 1); break;
		case ROW_RUMBLE: a->rumble_on = !a->rumble_on; a->buzz = 6; break;
		case ROW_WIDE: a->wide = !a->wide; break;
		case ROW_HELP: a->mode = MODE_HELP; PLAY(S_OPEN); break;
		case ROW_RESET: put_back(a); break;
		case ROW_EXIT: a->quit = 1; break;
	}
}

/* Turns a held D-pad into repeated steps: one at once, a pause, then a steady run */
static int repeated(App *a, const Input *in, float dt) {
	int d = in->held & (BTN_LEFT | BTN_RIGHT), way = d == BTN_RIGHT ? 1 : d == BTN_LEFT ? -1 : 0;
	if (!way) { a->repeat_way = 0; return 0; }
	if (way != a->repeat_way) { a->repeat_way = way; a->repeat = .38f; return way; }
	if ((a->repeat -= dt) > 0) return 0;
	a->repeat = .11f; return way;
}

void app_start(App *a, Model *m) {
	memset(a, 0, sizeof *a); a->m = m; a->selected = a->last = -1; a->zoom = 1; a->rumble_on = a->turntable = 1; a->music = a->effects = 3; a->since = 27; app_configure(a, 0); put_back(a); model_pose(m, 0, 0);
	a->cam = a->goal; a->cam.yaw -= .9f; a->cam.dist = 900; a->cam.at = v3(0, 52, 0); place_camera(a);          /* swings in from the side */
}
void app_intro(App *a) { a->mode = MODE_INTRO; a->intro = a->ending = 0; a->veil = 1; }
/* A knock for every time the cube lands, then a chord while the big cube grows out of the square */
static void intro(App *a, const Input *in, float dt) {
	if (a->still) return;                                                    /* held for a picture */
	int rolls = a->intro / ROLL; a->intro += dt; int now = a->intro / ROLL; bool skip = in->pressed;
	if (a->ending == 0) { if (now > rolls && now <= ROLLS) PLAY(S_KNOCK1 + now - 1); if (skip || a->intro >= ROLLS * ROLL + .1f) { a->ending = 1e-6f; PLAY(S_CHORD); } }
	else if ((a->ending += dt) >= REVEAL) a->mode = MODE_VIEW;
}
Levels app_levels(const App *a) {
	float m = a->music / (float)VOLUMES, e = a->effects / (float)VOLUMES, k = smooth(clampf(a->apart * 1.6f, 0, 1)) * PI / 2; m *= m * .62f; e *= e;   /* squared, because that is how steps in loudness sound even */
	return (Levels){m * cosf(k), m * sinf(k), e, a->power && a->mode != MODE_INTRO ? e * .5f : 0};
}

void app_step(App *a, const Input *in, float dt) {
	Model *m = a->m; a->time += dt; a->sounds = 0; int chosen = a->selected; a->buzz = a->buzz > 0 ? a->buzz - 1 : 0; int way = repeated(a, in, dt); bool free = a->mode == MODE_VIEW || a->mode == MODE_LOOK;
	bool busy = in->held || in->x || in->y || in->cx || in->cy || in->l || in->r; a->since = busy ? 0 : a->since + dt;
	if (a->mode == MODE_INTRO) intro(a, in, dt);
	else if (!free) { if (a->mode == MODE_HELP) { if (in->pressed & (BTN_A | BTN_B | BTN_START)) { a->mode = MODE_MENU; PLAY(S_BACK); } } else menu(a, in, way); a->pointing = 0; }
	else if (in->pressed & BTN_START) { a->old_mode = a->mode; a->mode = MODE_MENU; a->pointing = 0; PLAY(S_OPEN); }
	else {
		/* holding Z turns the stick into a pointer; letting go keeps whatever it was on */
		int point = (in->held & BTN_Z) && a->mode == MODE_VIEW;
		if (point && !a->pointing) { a->cx = 0; a->cy = app_lift(a); }
		a->pointing = point;
		if (point) { a->cx = clampf(a->cx + in->x * dt * 1.1f, -.92f, .92f); a->cy = clampf(a->cy + in->y * dt * 1.1f * app_aspect(a), -.92f, .92f); }
		else { a->goal.yaw -= in->x * dt * 2.8f; a->goal.pitch = clampf(a->goal.pitch - in->y * dt * 2.2f, -1.45f, 1.45f); }   /* the console turns the way you push */
		a->zoom = clampf(a->zoom * expf(-in->cy * dt * 1.6f), .3f, 1.8f);

		float before = a->apart; a->apart = clampf(a->apart + (in->r * in->r - in->l * in->l) * dt * .75f, 0, 1);              /* squeeze harder, move faster */
		if (before != a->apart && (a->apart == 0 || a->apart == 1)) { a->buzz = 3; PLAY(S_END); }
		int notch = a->apart * 28; if (notch != a->notch && a->apart > 0 && a->apart < 1) PLAY(notch & 1 ? S_RATCHET1 : S_RATCHET2);   /* clicks as it moves, so a harder squeeze clicks faster */
		a->notch = notch;

		if (way) step_part(a, way);
		int part = a->selected; if (in->pressed & BTN_DOWN) step_group(a, 1);
		if (in->pressed & BTN_UP) step_group(a, -1);
		if (a->selected != part) PLAY(S_GROUP);
		if (in->pressed & BTN_X) { a->xray = !a->xray; PLAY(a->xray ? S_XRAY : S_SOLID); }
		if (in->pressed & BTN_A) act(a);
		if (in->pressed & BTN_Y) look(a);
		if (in->pressed & BTN_B) { if (a->mode == MODE_LOOK) look(a); else if (a->selected >= 0) { app_select(a, -1); PLAY(S_BACK); } else a->zoom = 1; }
	}
	if (a->mode == MODE_LOOK && a->selected < 0) look(a);

	/* everything that moves by itself */
	if (a->turntable && !a->still && a->since > 30 && free) a->goal.yaw += dt * .3f;
	bool swinging = a->lid != a->lid_on; if (swinging) { a->lid_time += dt / (a->lid_on ? 1.9f : 1.3f); a->lid = lid_curve(a->lid_from, a->lid_time); if (a->lid_time >= 1) { a->lid = a->lid_on; if (!a->lid_on) { a->buzz = 3; PLAY(S_LIDSHUT); } } }
	bool looking = a->mode == MODE_LOOK || (a->mode >= MODE_MENU && a->old_mode == MODE_LOOK);
	a->alone = toward(a->alone, looking, dt * 3.5f); a->panel = follow(a->panel, a->selected >= 0 && free, 9, dt); a->glow = toward(a->glow, 0, dt * 1.2f); a->blink = toward(a->blink, 0, dt); float was = a->disc_in; a->disc_in = toward(a->disc_in, a->disc, dt * 1.4f); if (was < 1 && a->disc_in == 1) PLAY(S_DISCIN);
	if (a->mode != MODE_INTRO) a->veil = toward(a->veil, 0, dt / .45f);
	for (int i = 0; i < 2; i++) a->press[i] = toward(a->press[i], 0, dt * 5);
	#define SET(p, what) if (p >= 0) m->part[p].what
	float turn = a->lid * LID_ANGLE * RAD; SET(a->lid_part, spin_x) = -turn; SET(a->damper, spin_x) = turn * 24 / 4.2f; SET(a->open, shift.y) = -1.3f * sinf(PI * a->press[0]); SET(a->power_part, shift.y) = -1.3f * sinf(PI * a->press[1]); SET(a->reset, shift.y) = a->blink > .1f ? -1.3f : 0;
	SET(a->disc_part, shift.y) = 130 * smooth(1 - a->disc_in);
	if (a->power && !a->still) { if (a->fan >= 0) m->part[a->fan].spin_x = fmodf(m->part[a->fan].spin_x + dt * 14, 2 * PI); if (a->disc_part >= 0 && a->disc_in == 1) m->part[a->disc_part].spin_y = fmodf(m->part[a->disc_part].spin_y - dt * 20, 2 * PI); }
	model_pose(m, a->config, a->apart);

	/* where the camera wants to be */
	Camera want = a->goal; if (looking && a->selected >= 0) { float r = app_part_size(a, a->selected, &want.at); want.dist = (r * 5 + 14) * a->zoom; } else { want.at = v3(0, 46 + a->apart * (50 + a->lid * 20), 0); if (a->pointing) want.at = a->cam.at; /* the picture holds still under the pointer */ else if (a->selected >= 0) want.at = v3_mix(want.at, m->part[a->selected].centre, .6f); want.dist = 490 * (1 + a->apart * (1.2f + a->lid * .2f)) * a->zoom; }
	if (a->still && a->alone == looking) { a->cam = want; a->panel = a->selected >= 0 && free; }
	else if (a->mode != MODE_INTRO) { float k = 1 - expf(-9 * dt); a->cam.yaw += (want.yaw - a->cam.yaw) * k; a->cam.pitch += (want.pitch - a->cam.pitch) * k; a->cam.dist += (want.dist - a->cam.dist) * k; a->cam.at = v3_mix(a->cam.at, want.at, k); }
	place_camera(a);
	if (a->pointing) { V3 o, d; app_ray(a, a->cx, a->cy, &o, &d); app_select(a, model_pick(m, o, d, a->xray, can_point, a, NULL)); }
	if (a->selected != chosen && a->selected >= 0 && !(a->sounds & (1u << S_GROUP | 1u << S_DISCOUT))) PLAY(S_MOVE);
}
