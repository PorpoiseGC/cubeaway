/* Everything that needs no GameCube, on the real model file. Run by `make unit`. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../source/app.h"
#include "../source/font.h"
#include "../source/view.h"
static int failed, ran;
#define CHECK(ok, ...) do { ran++; if (!(ok)) { failed++; printf("FAIL %s:%d ", __FILE__, __LINE__); printf(__VA_ARGS__); printf("\n"); } } while (0)
static void *load(const char *name) { FILE *f = fopen(name, "rb"); if (!f) { perror(name); exit(1); } fseek(f, 0, SEEK_END); long n = ftell(f); rewind(f); void *b = aligned_alloc(32, (n + 31) & ~31L); if (fread(b, 1, n, f) != (size_t)n) exit(1); fclose(f); return b; }
static Model m; static App a; static Font font;
static void run(float seconds, Input in) { for (int i = 0; i < seconds * 60; i++) { app_step(&a, &in, 1 / 60.0f); in.pressed = 0; } }
static void press(int b) { run(.05f, (Input){.held = b, .pressed = b}); run(.05f, (Input){0}); }
static const char *sel(void) { return a.selected < 0 ? "" : m.part[a.selected].id; }
static bool everything(const void *w, int i) { (void)w; return model_has(&m.part[i], a.config); }

static bool visible(const void *w, int i) { return app_shows(w, i); }

static void test_model(void) {
	CHECK(m.parts > 80 && m.cases == 4, "%d parts, %d colours", m.parts, m.cases);
	for (int l = 0; l < LODS; l++) for (int i = 0; i < m.meshes; i++) for (int b = 0; b < BATCHES; b++) { /* a wrong number in a display list hangs a real console, so check every one */
		const Mesh *s = &m.mesh[i]; const List *q = &s->list[l][b]; const uint8_t *p = q->data, *end = p; uint32_t tris = 0, size = 0; bool ok = q->size % 32 == 0 && (q->data - m.file) % 32 == 0;
		for (int g = 0; ok && g < q->groups; g++) { p = end; end = p + q->group[g].size; size += q->group[g].size; ok = q->group[g].size % 32 == 0;
		while (ok && p < end && *p) { int k = *p, n = p[1] << 8 | p[2]; p += 3; ok = (k == 0x98 && n > 2) || (k == 0x90 && n % 3 == 0); tris += k == 0x98 ? n - 2 : n / 3; for (; ok && n--; p += s->keys ? 5 : 6) ok = (uint32_t)(p[0] << 8 | p[1]) < s->points[l] && (s->keys ? (uint32_t)(p[2] << 8 | p[3]) < s->normals && p[4] < m.colours : p[5] < m.colours); }
		}
		CHECK(ok && p <= end && size == q->size && tris == q->triangles, "display list %d %d of shape %d is broken", l, b, i);
	}
	for (int c = 0; c < 4; c++) { CHECK((model_find(&m, "board-laserbear", c) >= 0) == !!(c & WITH_PICO), "PicoLoader in console %d", c); CHECK((model_find(&m, "sd2sp2", c) >= 0) == !!(c & WITH_ADAPTERS), "adapter in console %d", c); CHECK((model_find(&m, "cover-serial-2", c) >= 0) == !(c & WITH_ADAPTERS), "cover in console %d", c); }
	model_bend(&m, .5f); bool sane = true; for (int i = 0; i < m.meshes; i++) if (m.mesh[i].keys) for (uint32_t n = 0; n < m.mesh[i].points[0] * 3; n++) sane &= abs((int16_t)(m.mesh[i].pos[0][n * 2] << 8 | m.mesh[i].pos[0][n * 2 + 1])) <= 32001; CHECK(sane, "a bent cable leaves its box"); model_bend(&m, 0);
}
static void test_pick(void) {
	float d; app_start(&a, &m); int i = model_pick(&m, v3(0, 400, 20), v3(0, -1, 0), false, everything, NULL, &d);
	CHECK(i >= 0 && (!strcmp(m.part[i].id, "jewel") || !strcmp(m.part[i].id, "disc-lid")), "straight down hits %s", i < 0 ? "nothing" : m.part[i].id); CHECK(d > 280 && d < 310, "the top is %.1f mm away, not about 290", d);
	i = model_pick(&m, v3(0, 400, 20), v3(0, -1, 0), true, everything, NULL, &d); CHECK(i >= 0 && strcmp(m.part[i].id, "jewel") && strcmp(m.part[i].id, "disc-lid"), "through the case it still hits the lid");
	CHECK(model_pick(&m, v3(0, 400, 20), v3(0, 1, 0), false, everything, NULL, NULL) < 0, "looking away hits something");
	/* the pointer agrees with the camera: the middle of a part, put on the screen, picks that part. From above, so nothing is in front of it */
	a.goal.pitch = 1.3f; run(3, (Input){0}); Part *p = &m.part[a.power_part]; V3 e = v3_sub(p->centre, v3(a.eye[0], a.eye[1], a.eye[2])); float z = -v3_dot(e, a.back), t = tanf(VIEW_ANGLE / 2 * 3.14159265f / 180); V3 o, w; app_ray(&a, v3_dot(e, a.right) / z / t / app_aspect(&a), v3_dot(e, a.up) / z / t + app_lift(&a), &o, &w); i = model_pick(&m, o, w, false, visible, &a, NULL); CHECK(i == a.power_part, "aiming at the power button hits %s", i < 0 ? "nothing" : m.part[i].id);
}
static void test_controls(void) {
	app_start(&a, &m); run(1, (Input){0}); CHECK(!strcmp(app_action(&a), "Open the lid"), "A does %s", app_action(&a)); press(BTN_A); run(2.2f, (Input){0}); CHECK(a.lid == 1, "the lid is at %f", a.lid); press(BTN_A); run(1.5f, (Input){0}); CHECK(a.lid == 0, "the lid did not close");
	float yaw = a.cam.yaw; run(1, (Input){.x = 1}); CHECK(a.cam.yaw < yaw - 1, "the stick does not turn it");
	run(.5f, (Input){.r = .5f}); float slow = a.apart; app_start(&a, &m); run(.5f, (Input){.r = 1}); CHECK(a.apart > slow * 3, "squeezing harder is not faster: %f, %f", slow, a.apart); run(2, (Input){.r = 1}); CHECK(a.apart == 1, "it stops at %f", a.apart); run(3, (Input){.l = 1}); CHECK(a.apart == 0, "it closes to %f", a.apart);
	press(BTN_RIGHT); CHECK(!strcmp(sel(), "shell-top"), "the first part is %s", sel()); press(BTN_RIGHT); CHECK(!strcmp(sel(), "disc-lid"), "then %s", sel()); press(BTN_LEFT); CHECK(!strcmp(sel(), "shell-top"), "back to %s", sel()); press(BTN_DOWN); CHECK(m.part[a.selected].group == 1, "down gives group %d", m.part[a.selected].group); press(BTN_UP); CHECK(!strcmp(sel(), "shell-top"), "up gives %s", sel());
	int from = a.selected, seen = 0; do { press(BTN_RIGHT); seen++; CHECK(a.selected >= 0 && strcmp(sel(), "disc"), "%s is not there", sel()); } while (a.selected != from && seen < 200); CHECK(seen == a.count - 1, "the D-pad visits %d of %d parts", seen, a.count);
	press(BTN_Y); run(1, (Input){0}); CHECK(a.mode == MODE_LOOK && a.alone == 1, "Y does not pick it up"); press(BTN_B); run(1, (Input){0}); CHECK(a.mode == MODE_VIEW && a.alone == 0 && a.selected == from, "B does not put it down"); press(BTN_B); CHECK(a.selected < 0, "B does not let go");
	run(.1f, (Input){.held = BTN_Z}); CHECK(a.pointing && a.selected >= 0, "Z in the middle points at nothing"); int was = a.selected; run(1.2f, (Input){.held = BTN_Z, .x = 1}); CHECK(a.selected != was, "the pointer does not move"); 
	press(BTN_START); CHECK(a.mode == MODE_MENU, "no menu"); press(BTN_RIGHT); CHECK(a.colour == 1, "colour %d", a.colour); press(BTN_DOWN); press(BTN_A); CHECK(a.config == WITH_PICO, "console %d", a.config); press(BTN_START); CHECK(a.mode == MODE_VIEW, "the menu stays");
	a.selected = -1; press(BTN_A); run(2, (Input){0}); a.selected = a.spindle; press(BTN_A); run(1.5f, (Input){0}); CHECK(a.disc && a.disc_in == 1, "no disc");
	press(BTN_START); a.row = 0; press(BTN_UP); press(BTN_A); CHECK(a.quit, "Exit does not");
}
/* Leaving things out must never leave out something you can see. Goes over every triangle of every group that was left out, and checks that it faces away or lies outside the picture */
static void test_left_out(void) {
	int out = 0, all = 0, wrong = 0; static View v;
	for (int k = 0; k < 60; k++) {
		app_start(&a, &m); a.still = 1; app_configure(&a, k & 3); a.apart = k % 3 == 1 ? .5f : k % 3 == 2; a.lid = a.lid_on = k % 5 == 0; a.xray = k % 7 == 0; a.wide = k % 4 == 0; a.zoom = k % 2 ? 1 : .3f; a.goal.yaw = k * .77f; a.goal.pitch = sinf(k * 1.3f) * 1.4f; if (k % 6 == 5) app_select(&a, a.order[k % a.count]);
		run(.1f, (Input){0}); view_work_out(&v, &a); float t = tanf(VIEW_ANGLE / 2 * 3.14159265f / 180);
		for (int i = 0; i < m.parts; i++) { if (!v.on[i]) continue; const Mesh *s = &m.mesh[m.part[i].mesh]; if (s->keys) continue;
			for (int b = 0; b < BATCHES; b++) { int l = b == CASE ? v.shell[i] : v.level[i]; const List *q = &s->list[l][b]; const uint8_t *p = q->data;
				for (int g = 0; g < q->groups; p += q->group[g++].size) { all += q->group[g].triangles; if (model_group_shows(&q->group[g], &v.eye[i])) continue; out += q->group[g].triangles;
					for (const uint8_t *c = p, *end = p + q->group[g].size; c < end && *c;) { int strip = *c == 0x98, n = c[1] << 8 | c[2]; c += 3;
						for (int f = 0; f + 2 < n; f += strip ? 1 : 3) { V3 w[3]; int off[4] = {0}; for (int j = 0; j < 3; j++) { const uint8_t *x = s->pos[l] + 6 * (c[(f + j) * 6] << 8 | c[(f + j) * 6 + 1]); V3 h = v3((int16_t)(x[0] << 8 | x[1]), (int16_t)(x[2] << 8 | x[3]), (int16_t)(x[4] << 8 | x[5])); w[j] = v3_sub(m34_point(m.part[i].world, v3_add(v3_mul(h, s->scale), s->mid)), v.all.eye); float z = -v3_dot(w[j], a.back), sx = v3_dot(w[j], a.right) / t / app_aspect(&a), sy = v3_dot(w[j], a.up) / t + app_lift(&a) * z; off[0] += sx > z; off[1] += sx < -z; off[2] += sy > z; off[3] += sy < -z; }
							V3 nn = v3_cross(v3_sub(w[1], w[0]), v3_sub(w[2], w[0])); if (strip && f & 1) nn = v3_mul(nn, -1); float len = sqrtf(v3_dot(nn, nn)); bool faces = len > 1e-3f /* smaller than that is no pixel at any distance */ && -v3_dot(nn, w[0]) / len > .01f; if (faces && off[0] < 3 && off[1] < 3 && off[2] < 3 && off[3] < 3) wrong++; }
						c += n * 6; } } } } }
	CHECK(wrong == 0, "%d triangles that can be seen were left out", wrong); CHECK(out > all / 3, "only %d of %d triangles are left out", out, all); printf("left out %d%% of the triangles over 60 views\n", (int)(100.0f * out / all));
}
/* Choosing a part brings up the panel, which covers the lower part of the picture. The part must not end up behind it or outside the picture */
static void test_in_view(void) {
	for (int k = 0; k < 4; k++) for (int n = 0; n < m.parts; n++) {
		app_start(&a, &m); a.still = 1; app_configure(&a, 3); a.apart = k & 1; a.goal.pitch = k & 2 ? .52f : -.5f; app_select(&a, n); if (a.selected < 0 || !model_has(&m.part[n], 3) || m.part[n].mesh < 0) continue;
		run(.1f, (Input){0}); V3 e = v3_sub(m.part[n].centre, v3(a.eye[0], a.eye[1], a.eye[2])); float z = -v3_dot(e, a.back) * tanf(VIEW_ANGLE / 2 * 3.14159265f / 180), x = v3_dot(e, a.right) / z / app_aspect(&a), y = v3_dot(e, a.up) / z + app_lift(&a);
		CHECK(x > -.95f && x < .95f && y > -.3f && y < .97f, "%s, chosen in view %d, is at %.2f, %.2f", m.part[n].id, k, x, y);
	}
	app_start(&a, &m); app_select(&a, a.lid_part); press(BTN_Y); CHECK(!app_action(&a), "A does \"%s\" to a lid in the hand", app_action(&a)); bool lid = a.lid_on; press(BTN_A); CHECK(a.lid_on == lid, "A moves a lid in the hand");
}
/* The same second of input must end in the same place at 50 and at 60 pictures a second */
static void test_speed(void) { float end[2][3]; for (int k = 0; k < 2; k++) { int hz = k ? 60 : 50; app_start(&a, &m); a.turntable = 0; for (int i = 0; i < hz * 2; i++) { Input in = {.x = .5f, .r = .6f}; app_step(&a, &in, 1.0f / hz); } end[k][0] = a.apart; end[k][1] = a.goal.yaw; end[k][2] = a.cam.dist; } CHECK(fabsf(end[0][0] - end[1][0]) < .01f && fabsf(end[0][1] - end[1][1]) < .02f && fabsf(end[0][2] - end[1][2]) < 6, "50 Hz and 60 Hz differ: %f %f, %f %f, %f %f", end[0][0], end[1][0], end[0][1], end[1][1], end[0][2], end[1][2]); }
/* ---- sound ---- */
static uint32_t heard; static void go(float seconds, Input in) { for (int i = 0; i < seconds * 60; i++) { app_step(&a, &in, 1 / 60.0f); heard |= a.sounds; in.pressed = 0; } }
static void hit(int b) { go(.02f, (Input){.held = b, .pressed = b}); }
#define HEARD(s) (heard >> (s) & 1)
static void test_intro(void) {
	app_start(&a, &m); app_intro(&a); int next = S_KNOCK1, frames = 0; bool order = true; while (a.mode == MODE_INTRO && frames < 600) { app_step(&a, &(Input){0}, 1 / 60.0f); frames++; for (int s = 0; s < SOUNDS; s++) if (a.sounds >> s & 1) { order &= s == next; next++; } }
	CHECK(order && next == S_CHORD + 1, "the knocks and the chord are out of order, stopped at %d", next); CHECK(frames > 170 && frames < 200, "the intro takes %d frames", frames); CHECK(a.selected == -1 && !a.lid_on, "the intro did something to the console"); CHECK(a.veil > .9f, "the picture shows too soon"); go(.5f, (Input){0}); CHECK(a.veil == 0, "the intro is still there");
	app_start(&a, &m); app_intro(&a); go(.4f, (Input){0}); heard = 0; hit(BTN_A); CHECK(HEARD(S_CHORD) && !a.lid_on, "a button does not skip the intro"); go(.7f, (Input){0}); CHECK(a.mode == MODE_VIEW && !HEARD(S_KNOCK3), "the intro goes on after skipping");
}
static void test_triggers(void) {
	app_start(&a, &m); heard = 0; hit(BTN_A); CHECK(HEARD(S_LIDOPEN), "lid open"); go(2, (Input){0}); CHECK(!HEARD(S_LIDSHUT), "the lid shut by itself"); hit(BTN_A); CHECK(!HEARD(S_LIDSHUT), "the thud comes before the lid is down"); go(1.5f, (Input){0}); CHECK(HEARD(S_LIDSHUT), "lid shut");
	heard = 0; go(.1f, (Input){.r = .01f}); CHECK(!heard, "a resting trigger makes a sound: %x", heard); int n[2] = {0}; for (int k = 0; k < 2; k++) { a.apart = 0; a.notch = 0; for (int i = 0; i < 30; i++) { app_step(&a, &(Input){.r = k ? 1 : .6f}, 1 / 60.0f); n[k] += !!(a.sounds & (1u << S_RATCHET1 | 1u << S_RATCHET2)); } } CHECK(n[1] > n[0] * 2 && n[0] > 1, "a harder squeeze must click faster: %d and %d", n[0], n[1]);
	go(2, (Input){.r = 1}); CHECK(HEARD(S_END), "no thud at the end"); heard = 0; go(1, (Input){.r = 1}); CHECK(!heard, "sounds while nothing moves: %x", heard); go(3, (Input){.l = 1});
	heard = 0; hit(BTN_X); CHECK(HEARD(S_XRAY), "x-ray"); hit(BTN_X); CHECK(HEARD(S_SOLID), "solid"); hit(BTN_RIGHT); CHECK(HEARD(S_MOVE), "next part"); hit(BTN_DOWN); CHECK(HEARD(S_GROUP), "next group"); hit(BTN_Y); CHECK(HEARD(S_LIFT), "lift"); hit(BTN_B); CHECK(HEARD(S_DROP), "drop"); hit(BTN_B); CHECK(HEARD(S_BACK), "let go");
	heard = 0; app_select(&a, a.power_part); hit(BTN_A); CHECK(HEARD(S_POWERON) && app_levels(&a).fan > 0, "power on"); app_select(&a, a.reset); hit(BTN_A); CHECK(HEARD(S_RESET), "reset"); app_select(&a, a.power_part); hit(BTN_A); CHECK(HEARD(S_POWEROFF) && app_levels(&a).fan == 0, "power off");
	heard = 0; hit(BTN_START); CHECK(HEARD(S_OPEN), "menu"); a.row = ROW_DISC; hit(BTN_A); CHECK(!HEARD(S_DISCIN), "the disc lands too soon"); go(2, (Input){0}); CHECK(HEARD(S_DISCIN), "disc in"); hit(BTN_A); CHECK(HEARD(S_DISCOUT) && HEARD(S_CHANGE), "disc out");
	a.row = ROW_RESET; heard = 0; hit(BTN_RIGHT); CHECK(a.mode == MODE_MENU && !HEARD(S_CHANGE), "right on a row that only A can choose"); a.row = ROW_MUSIC; a.music = VOLUMES; hit(BTN_A); CHECK(a.music == 0, "after 100%% comes off"); Levels l = app_levels(&a); CHECK(l.calm == 0 && l.busy == 0 && l.effects > 0, "music off"); hit(BTN_LEFT); CHECK(a.music == VOLUMES, "and back");
	a.apart = 0; CHECK(app_levels(&a).busy == 0 && app_levels(&a).calm > .3f, "whole: only the calm piece"); a.apart = 1; CHECK(app_levels(&a).calm < .001f && app_levels(&a).busy > .3f, "apart: only the busy one");
}
static void test_mixer(void) {
	static int16_t o[1024]; CHECK(sound_load(load("data/sound.bin")), "the sounds do not load"); sound_mix(o, 512); int loud = 0; for (int i = 0; i < 1024; i++) loud |= o[i]; CHECK(!loud, "it is not silent at the start");
	sound_levels((Levels){.62f, .62f, 1, .5f}); sound_music(); /* louder than the program can make it */ for (int i = 0; i < 94 * 190; i++) { if (i % 9 == 0) sound_play(S_KNOCK1 + i / 9 % (S_FAN - S_KNOCK1)); sound_mix(o, 512); CHECK(sound_stats.playing >= 5, "the music stopped"); }
	CHECK(sound_stats.clipped < 2000, "%d samples too loud", sound_stats.clipped); CHECK(sound_stats.started == (94 * 190 + 8) / 9, "%d effects began", sound_stats.started);
	sound_levels((Levels){0}); sound_mix(o, 512); sound_mix(o, 512); loud = 0; for (int i = 0; i < 1024; i++) loud |= o[i]; CHECK(!loud, "it is not silent when turned off"); for (int i = 0; i < 100; i++) sound_play(S_MOVE); sound_mix(o, 512); CHECK(sound_stats.playing <= 12, "too many at once");
}
static void test_text(void) {
	const char *s[8]; int n[8], cut, most = 0; const char *longest = "";
	for (int i = 0; i < m.parts; i++) { const Part *p = &m.part[i]; CHECK(font_width(&font, LARGE, p->name, -1) < 540, "the name %s is too wide", p->name); int k = font_wrap(&font, SMALL, p->text, 544, 8, s, n, &cut); if (k > most) { most = k; longest = p->id; } for (int j = 0; j < k; j++) CHECK(font_width(&font, SMALL, s[j], n[j]) <= 544, "a line of %s is too wide", p->id); for (const char *c = p->text; *c; c++) CHECK(*c == ' ' || font_glyph(&font, SMALL, *c).w, "no letter for '%c' (%d) in %s", *c, (uint8_t)*c, p->id); }
	CHECK(most <= 3, "%s takes %d lines", longest, most); font_wrap(&font, SMALL, "one two three four five six", 60, 2, s, n, &cut); CHECK(cut, "too much text is not noticed");
}
int main(void) { CHECK(model_load(&m, load("data/model.bin")), "the model does not load"); font_load(&font, load("data/font.bin")); test_model(); test_pick(); test_controls(); test_in_view(); test_left_out(); test_speed(); test_text(); test_intro(); test_triggers(); test_mixer(); printf("%d checks, %d failed\n", ran, failed); return failed != 0; }
