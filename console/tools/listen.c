/* Plays the program without a screen and writes what comes out of the speaker. Run: make listen */
#include <stdio.h>
#include <stdlib.h>
#include "app.h"
static Model m; static App a; static FILE *w; static double due; static bool music;
static void *load(const char *n) { FILE *f = fopen(n, "rb"); fseek(f, 0, SEEK_END); long s = ftell(f); rewind(f); void *p = aligned_alloc(32, (s + 63) & ~31); if (fread(p, 1, s, f) != (size_t)s) exit(1); fclose(f); return p; }
static void go(float seconds, Input in) {
	for (int i = 0; i < seconds * 60; i++) {
		app_step(&a, &in, 1 / 60.0f); in.pressed = 0; for (int s = 0; s < SOUNDS; s++) if (a.sounds >> s & 1) sound_play(s);
		sound_levels(app_levels(&a)); if (!music && a.mode != MODE_INTRO) { music = true; sound_music(); }
		for (due += 48000 / 60.0; due >= 512; due -= 512) { int16_t o[1024]; sound_mix(o, 512); fwrite(o, 2, 1024, w); }
	}
}
static void hit(int b, float then) { go(.05f, (Input){.held = b, .pressed = b}); go(then, (Input){0}); }
int main(int n, char **v) {
	model_load(&m, load("data/model.bin")); if (!sound_load(load("data/sound.bin")) || n < 2) return 1;
	w = fopen(v[1], "wb"); uint8_t head[44] = "RIFF\xff\xff\xff\x7fWAVEfmt \x10\0\0\0\1\0\2\0\x80\xbb\0\0\0\xee\2\0\4\0\x10\0data"; fwrite(head, 1, 44, w); app_start(&a, &m); app_intro(&a);
	go(16, (Input){0}); printf("%4.0f s: the intro, then the calm music\n", 0.0); hit(BTN_A, 3); hit(BTN_A, 2.5f); for (int i = 0; i < 5; i++) hit(BTN_RIGHT, .3f); hit(BTN_DOWN, .5f); hit(BTN_DOWN, .5f); hit(BTN_Y, 1.5f); hit(BTN_B, 1); hit(BTN_B, 1);
	app_select(&a, a.power_part); go(.5f, (Input){0}); hit(BTN_A, 4); hit(BTN_A, 1); hit(BTN_B, 1); hit(BTN_X, 2); hit(BTN_X, 1.5f); hit(BTN_START, .5f); hit(BTN_DOWN, .2f); hit(BTN_DOWN, .2f); hit(BTN_DOWN, .2f); hit(BTN_A, 4); hit(BTN_A, 1.5f); hit(BTN_B, 1.5f);
	go(2, (Input){.r = .6f}); go(2, (Input){.r = 1}); go(22, (Input){0}); go(2, (Input){.l = 1}); go(9, (Input){0});
	long size = ftell(w); uint32_t s = size - 8; fseek(w, 4, SEEK_SET); fwrite(&s, 4, 1, w); s = size - 44; fseek(w, 40, SEEK_SET); fwrite(&s, 4, 1, w); fclose(w); printf("%.0f s, loudest %d of 32767, %d clipped\n", (size - 44) / 192000.0, sound_stats.loudest, sound_stats.clipped); return 0;
}
