/* What the program does, without knowing how it is drawn or which machine it is on. app_step() takes one frame of input and works out the next frame. */
#ifndef APP_H
#define APP_H
#include "model.h"
#include "sound.h"

enum { BTN_A = 1, BTN_B = 2, BTN_X = 4, BTN_Y = 8, BTN_Z = 16, BTN_START = 32, BTN_UP = 64, BTN_DOWN = 128, BTN_LEFT = 256, BTN_RIGHT = 512 };
typedef struct { float x, y, cx, cy, l, r; int held, pressed; } Input;     /* sticks -1 to 1, triggers 0 to 1 */
enum { MODE_VIEW, MODE_LOOK, MODE_MENU, MODE_HELP, MODE_INTRO };           /* LOOK: one part held up on its own. INTRO: the rolling cube */
enum { ROW_COLOUR, ROW_PICO, ROW_ADAPTERS, ROW_DISC, ROW_POWER, ROW_TURN, ROW_MUSIC, ROW_EFFECTS, ROW_RUMBLE, ROW_WIDE, ROW_HELP, ROW_RESET, ROW_EXIT, ROWS };
typedef struct { float yaw, pitch, dist; V3 at; } Camera;                   /* radians and mm; the camera looks at `at` */

typedef struct {
	Model *m;
	/* 32-bit and at the front, so a flow can watch them: app, app+4, … in this order. Keep flows/watch.py in step. */
	int32_t mode, selected, lid_on, power, disc, xray, colour, config, row, pointing, quit, rumble_on, turntable, wide, music, effects; float apart, lid, zoom, disc_in;
	Camera cam, goal, before; float cx, cy;                                  /* cx, cy: the pointer, -1 to 1 */
	float alone, panel, glow, blink, press[2], since, repeat, time, lid_time; int lid_from, repeat_way, old_mode, buzz, still, last;
	float eye[3]; V3 right, up, back;                                        /* the camera, worked out */
	int lid_part, damper, jewel, open, power_part, reset, disc_part, spindle, fan;
	float intro, ending, veil; uint32_t sounds; int notch;                    /* seconds into the intro and into its end; how much of it still covers the picture. sounds: one bit for each that begins in this frame */
	int order[MAX_PARTS], count;                                             /* the parts of this console in the order the D-pad visits them */
} App;

#define VIEW_ANGLE 30.0f                                                     /* up and down, in degrees */
void app_start(App *a, Model *m);
void app_intro(App *a);                                                      /* begin with the rolling cube. Any button skips it */
Levels app_levels(const App *a);                                             /* how loud everything is now */
#define ROLL .3f                                                             /* seconds for the cube to roll over once, */
#define ROLLS 8                                                              /* and how often it does, once around the square */
#define REVEAL .56f                                                          /* from the chord until the picture starts to show */
#define VOLUMES 4                                                            /* steps in the menu above "Off" */
void app_step(App *a, const Input *in, float dt);
void app_configure(App *a, int config);                                      /* which of the four consoles */
void app_select(App *a, int part);
bool app_shows(const App *a, int part);                                      /* is it drawn at all? Leaves out what cannot be seen */
float app_part_size(const App *a, int part, V3 *centre);                     /* the ball around a part and everything on it */
const char *app_action(const App *a);                                        /* what A does now, or NULL */
float app_aspect(const App *a);
void app_ray(const App *a, float x, float y, V3 *from, V3 *way);             /* from the camera through a place on the screen, -1 to 1 */
float app_lift(const App *a);                                                /* how far the picture is moved up to make room for the panel, as a share of half the screen */
float lid_curve(float from, float t);                                        /* how far open the lid is, t (0 to 1) into its swing */
#endif
