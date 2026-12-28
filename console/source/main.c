#include <gccore.h>
#include <malloc.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "draw.h"
#include "gcdev.h"

#define FIFO_SIZE (512 * 1024)
extern const u8 disc_bin[], model_bin[], font_bin[], sound_bin[];
GXRModeObj *screen; static void *frames[2]; static Font font; static Model model;
App app; /* global, so a flow can read it by name */

static void start_video(void) {
	VIDEO_Init(); PAD_Init(); screen = VIDEO_GetPreferredMode(NULL);
	for (int i = 0; i < 2; i++) { frames[i] = MEM_K0_TO_K1(SYS_AllocateFramebuffer(screen)); VIDEO_ClearFrameBuffer(screen, frames[i], COLOR_BLACK); }
	VIDEO_Configure(screen); VIDEO_SetNextFramebuffer(frames[0]); VIDEO_SetBlack(FALSE); VIDEO_Flush(); VIDEO_WaitVSync(); if (screen->viTVMode & VI_NON_INTERLACE) VIDEO_WaitVSync();

	void *fifo = memalign(32, FIFO_SIZE); memset(fifo, 0, FIFO_SIZE); GX_Init(fifo, FIFO_SIZE); GX_SetCopyClear((GXColor){0, 0, 0, 255}, GX_MAX_Z24);
	GX_SetViewport(0, 0, screen->fbWidth, screen->efbHeight, 0, 1); GX_SetScissor(0, 0, screen->fbWidth, screen->efbHeight); GX_SetDispCopySrc(0, 0, screen->fbWidth, screen->efbHeight);
	GX_SetDispCopyDst(screen->fbWidth, GX_SetDispCopyYScale(GX_GetYScaleFactor(screen->efbHeight, screen->xfbHeight))); GX_SetCopyFilter(screen->aa, screen->sample_pattern, GX_TRUE, screen->vfilter); GX_SetFieldMode(screen->field_rendering, screen->viHeight == 2 * screen->xfbHeight ? GX_ENABLE : GX_DISABLE);
}

/* The rubber of the stick never rests exactly in the middle, and few sticks reach 127 */
static float stick(s8 v) { float a = abs(v) < 14 ? 0 : (abs(v) - 14) / 62.0f; if (a > 1) a = 1; return v < 0 ? -a * a : a * a; }
static float trigger(u8 v) { float a = v < 40 ? 0 : (v - 40) / 160.0f; return a > 1 ? 1 : a; } /* a resting trigger can read 30 */
static Input read_pad(void) {
	static const struct { u16 pad; u16 app; } map[] = {{PAD_BUTTON_A, BTN_A}, {PAD_BUTTON_B, BTN_B}, {PAD_BUTTON_X, BTN_X}, {PAD_BUTTON_Y, BTN_Y}, {PAD_TRIGGER_Z, BTN_Z}, {PAD_BUTTON_START, BTN_START}, {PAD_BUTTON_UP, BTN_UP}, {PAD_BUTTON_DOWN, BTN_DOWN}, {PAD_BUTTON_LEFT, BTN_LEFT}, {PAD_BUTTON_RIGHT, BTN_RIGHT}};
	Input in = {stick(PAD_StickX(0)), stick(PAD_StickY(0)), stick(PAD_SubStickX(0)), stick(PAD_SubStickY(0)), trigger(PAD_TriggerL(0)), trigger(PAD_TriggerR(0)), 0, 0}; u16 h = PAD_ButtonsHeld(0), d = PAD_ButtonsDown(0);
	for (unsigned i = 0; i < sizeof map / sizeof *map; i++) { if (h & map[i].pad) in.held |= map[i].app; if (d & map[i].pad) in.pressed |= map[i].app; }
	return in;
}

/* `gcdev perf NAME`, and pictures that must be the same every time: go straight to a view, with nothing moving by itself */
static void set_scene(const char *s) {
	app.still = 1; app.turntable = 0;
	if (!strcmp(s, "open")) { app.lid = app.lid_on = 1; app.disc = 1; app.disc_in = 1; app.goal.pitch = .7f; }
	if (!strcmp(s, "apart")) app.apart = 1;
	if (!strcmp(s, "half")) app.apart = .5f;
	if (!strcmp(s, "xray")) app.xray = 1;
	if (!strcmp(s, "chosen")) { app_select(&app, model_find(&model, "front-board", app.config)); app.glow = 0; }
	if (!strcmp(s, "roll")) { app_intro(&app); app.intro = 4.7f * ROLL; }
	if (!strcmp(s, "reveal")) { app_intro(&app); app.intro = ROLLS * ROLL + .1f; app.ending = .5f; }
	if (!strcmp(s, "away") || !strcmp(s, "opened")) { app_intro(&app); app.intro = ROLLS * ROLL + .1f; app.ending = *s == 'a' ? REVEAL + .2f : OPENED + .1f; }
	if (!strcmp(s, "below")) { app_configure(&app, WITH_ADAPTERS | WITH_PICO); app.goal.pitch = -.7f; app.colour = 2; }
	if (!strcmp(s, "tree")) { app_step(&app, &(Input){.held = BTN_DOWN, .pressed = BTN_DOWN}, 0); app.node = model_find(&model, "laser", 0); app_select(&app, app.node); app.unfolded[NODE_GROUP + 3] = app.unfolded[model_find(&model, "drive", 0)] = app.unfolded[model_find(&model, "drive-mechanism", 0)] = true; }
	if (!strcmp(s, "treecase")) app_step(&app, &(Input){.held = BTN_DOWN, .pressed = BTN_DOWN}, 0);   /* a whole group lit up: the most the tree draws */
	if (!strcmp(s, "plugged") || !strcmp(s, "plugs")) app.extras = WITH_WIRED | WITH_WAVEBIRD | WITH_CARD_A | WITH_CARD_B;
	if (!strcmp(s, "plugs")) { app.goal.yaw = .25f; app.goal.pitch = .3f; app.zoom = .5f; }
	if (!strcmp(s, "close")) app.zoom = .3f;
	if (!strcmp(s, "sockets")) { app.zoom = .3f; app.goal.yaw = .12f; app.goal.pitch = .05f; app.pan = v3(10, -5, 40); }
	if (!strcmp(s, "closeray")) { app.zoom = .3f; app.xray = 1; }
	if (!strcmp(s, "nearboard")) { set_scene("board"); app.zoom = .3f; }
	if (!strcmp(s, "board")) { app_select(&app, model_find(&model, "motherboard", app.config)); app.mode = MODE_LOOK; app.alone = 1; app.before = app.goal; app.goal.pitch = .8f; app.glow = 0; }
}
static void self_test(void) {
	GC_CHECK(((u32)model_bin & 31) == 0, "the model is aligned for the graphics chip"); GC_CHECK(((u32)font.pixels & 31) == 0, "so is the font"); GC_CHECK(model.parts > 80, "%d parts", model.parts);
	GC_CHECK(SYS_GetArena1Hi() - SYS_GetArena1Lo() > 3 << 20, "%d KB of memory left", (int)((SYS_GetArena1Hi() - SYS_GetArena1Lo()) / 1024)); gc_done(); for (;;) VIDEO_WaitVSync();
}

/* Says on the TV why it cannot start, and waits for a button. A log is no use on a console. The letters go straight into the frame: that needs no memory, and libogc2's own text screen would hide crashes from gcdev */
static void print(void *frame, int x, int y, const char *s) {
	extern const u8 console_font_8x16[]; int left = x;
	for (; *s; s++, x += 8) {
		if (*s == '\n') { x = left - 8; y += 22; continue; }
		for (int v = 0; v < 16; v++) for (int u = 0; u < 8; u += 2) {
			int bits = console_font_8x16[(u8)*s * 16 + v] << u; ((vu32 *)frame)[((y + v) * screen->fbWidth + x + u) / 2] = (bits & 0x80 ? 0xEB000000 : 0x10000000) | (bits & 0x40 ? 0xEB00 : 0x1000) | 0x800080;
		}
	}
}
static void give_up(const char *why) {
	static char text[512]; u32 top = (u32)SYS_GetArena1Hi(), left = (top - (u32)SYS_GetArena1Lo()) / 1024;
	snprintf(text, sizeof text, "Cubeaway cannot start: %s.\n\nMemory ends at %08x, with %u KB never used.\nOn a GameCube it should end above 81000000. If it does not,\nthe loader took this for a console with 16 MB instead of 24 MB.", why, (unsigned)top, (unsigned)left);
	SYS_Report("%s\n", text); print(frames[0], 40, 80, text); print(frames[1], 40, 80, text); print(frames[1], 40, 234, "Press A to leave."); gc_mark("gave up");
	for (u32 n = 0;; n++) { VIDEO_SetNextFramebuffer(frames[n / 30 % 2 ^ 1]); VIDEO_Flush(); VIDEO_WaitVSync(); PAD_ScanPads(); if (PAD_ButtonsDown(0) & PAD_BUTTON_A) exit(1); }
}

int main(void) {
	gc_init();
	start_video(); font_load(&font, font_bin);
	if (gc_arg_int("starve", 0)) { /* a test of the message above. The pointer is volatile, or the compiler leaves the malloc out */
		void *volatile taken; for (u32 n = 1 << 20; n >= 1024;) { taken = malloc(n); if (!taken) n /= 2; }
	}
	if (*(const u32 *)model_bin != 0x47435833) give_up("the model is damaged");
	if (!model_load(&model, model_bin)) give_up("not enough memory for the model");
	if (gc_arg_int("selftest", 0)) self_test();
	if (!draw_start(&model, &font, disc_bin)) give_up("not enough memory for the pictures");
	draw_always = gc_arg_int("perf", 0); app_start(&app, &model); if (gc_arg("scene")) set_scene(gc_arg("scene")); else app_intro(&app);
	if (sound_load(sound_bin)) sound_start();
	bool music = false; int late = 0;
	float dt = (screen->viTVMode >> 2) == VI_PAL ? 1 / 50.0f : 1 / 59.94f; int rumbling = 0; u32 ticks = VIDEO_GetRetraceCount();
	for (int back = 1, first = 1; !app.quit; back ^= 1) {
		bool pad;
		{ GC_ZONE("logic"); pad = PAD_ScanPads() & 1; u32 now = VIDEO_GetRetraceCount(); float passed = (now - ticks) * dt; ticks = now; if (passed < dt) passed = dt; if (passed > .1f) passed = .1f; /* a slow frame must not slow the movement */
			Input in = read_pad(); app_step(&app, &in, passed);
			for (int i = 0; i < SOUNDS; i++) if (app.sounds >> i & 1) sound_play(i);
			sound_levels(app_levels(&app)); if (!music && app.mode != MODE_INTRO) { music = true; sound_music(); }
			gc_count("sound_late", sound_late - late); late = sound_late;
			int want = app.rumble_on && app.buzz > 0; if (want != rumbling) { rumbling = want; PAD_ControlMotor(0, want ? PAD_MOTOR_RUMBLE : PAD_MOTOR_STOP_HARD); } }
		{ GC_ZONE("scene"); if (app_shown(&app)) draw_scene(&app); gc_gpu("scene"); }
		{ GC_ZONE("words"); draw_ui(&app, &font, pad || app.still); gc_gpu("words"); }
		{ GC_ZONE("copy"); GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_TRUE); GX_SetColorUpdate(GX_TRUE); GX_CopyDisp(frames[back], GX_TRUE); gc_gpu("copy"); }
		{ GC_ZONE("wait for GPU"); GX_DrawDone(); }
		gc_frame(); VIDEO_SetNextFramebuffer(frames[back]); VIDEO_Flush(); VIDEO_WaitVSync(); if (first) { first = 0; gc_mark("ready"); }
	}
	PAD_ControlMotor(0, PAD_MOTOR_STOP_HARD); sound_stop(); exit(0);
}
