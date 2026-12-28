#include <gccore.h>
#include <malloc.h>
#include <stdlib.h>
#include <string.h>
#include "draw.h"
#include "gcdev.h"

#define FIFO_SIZE (512 * 1024)
extern const u8 model_bin[], font_bin[], sound_bin[];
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
	if (!strcmp(s, "roll")) { app_intro(&app); app.intro = 4.7f * ROLL; }
	if (!strcmp(s, "reveal")) { app_intro(&app); app.intro = ROLLS * ROLL + .1f; app.ending = .5f; }
	if (!strcmp(s, "below")) { app_configure(&app, WITH_ADAPTERS | WITH_PICO); app.goal.pitch = -.7f; app.colour = 2; }
	if (!strcmp(s, "close")) app.zoom = .3f;
	if (!strcmp(s, "closeray")) { app.zoom = .3f; app.xray = 1; }
	if (!strcmp(s, "nearboard")) { set_scene("board"); app.zoom = .3f; }
	if (!strcmp(s, "board")) { app_select(&app, model_find(&model, "motherboard", app.config)); app.mode = MODE_LOOK; app.alone = 1; app.before = app.goal; app.goal.pitch = .8f; app.glow = 0; }
}
static void self_test(void) {
	GC_CHECK(((u32)model_bin & 31) == 0, "the model is aligned for the graphics chip"); GC_CHECK(((u32)font.pixels & 31) == 0, "so is the font"); GC_CHECK(model.parts > 80, "%d parts", model.parts);
	GC_CHECK(SYS_GetArena1Hi() - SYS_GetArena1Lo() > 8 << 20, "%d KB of memory left", (int)((SYS_GetArena1Hi() - SYS_GetArena1Lo()) / 1024)); gc_done(); for (;;) VIDEO_WaitVSync();
}

int main(void) {
	gc_init(); start_video(); font_load(&font, font_bin); bool ok = model_load(&model, model_bin);
	if (!ok) SYS_Report("The model did not load\n");
	if (!ok) exit(1);
	if (gc_arg_int("selftest", 0)) self_test();
	draw_start(&model, &font); app_start(&app, &model); if (gc_arg("scene")) set_scene(gc_arg("scene")); else app_intro(&app);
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
		{ GC_ZONE("scene"); if (app.mode != MODE_INTRO) draw_scene(&app); gc_gpu("scene"); }
		{ GC_ZONE("words"); draw_ui(&app, &font, pad || app.still); gc_gpu("words"); }
		{ GC_ZONE("copy"); GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_TRUE); GX_SetColorUpdate(GX_TRUE); GX_CopyDisp(frames[back], GX_TRUE); gc_gpu("copy"); }
		{ GC_ZONE("wait for GPU"); GX_DrawDone(); }
		gc_frame(); VIDEO_SetNextFramebuffer(frames[back]); VIDEO_Flush(); VIDEO_WaitVSync(); if (first) { first = 0; gc_mark("ready"); }
	}
	PAD_ControlMotor(0, PAD_MOTOR_STOP_HARD); sound_stop(); exit(0);
}
