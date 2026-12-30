/* What the program does, without knowing how it is drawn or which machine it is on. app_step() takes one frame of input and works out the next frame. */
#ifndef APP_H
#define APP_H
#include "model.h"
#include "sound.h"

enum { BTN_A = 1, BTN_B = 2, BTN_X = 4, BTN_Y = 8, BTN_Z = 16, BTN_START = 32, BTN_UP = 64, BTN_DOWN = 128, BTN_LEFT = 256, BTN_RIGHT = 512 };
typedef struct { float x, y, cx, cy, l, r; int held, pressed; } Input;     /* sticks -1 to 1, triggers 0 to 1 */
enum { MODE_VIEW, MODE_LOOK, MODE_MENU, MODE_HELP, MODE_INTRO, MODE_TREE };/* TREE: the list of parts beside the console. LOOK: one part held up on its own. INTRO: the rolling cube */
/* How long the controller shakes, in updates. Under 12, a hand hardly feels it. */
enum { TAP = 12, BUMP = 20, TRY_RUMBLE = 40 };
enum { ROW_COLOUR, ROW_POWER, ROW_DISC, ROW_WIRED, ROW_WAVEBIRD, ROW_CARDS, ROW_PICO, ROW_ADAPTERS, ROW_RESET, /* the second page */ ROW_TURN, ROW_MUSIC, ROW_EFFECTS, ROW_RUMBLE, ROW_SMOOTH, ROW_WIDE, ROW_HELP, ROW_EXIT, ROWS };
#define PAGE_2 ROW_TURN
enum { PAD_A, PAD_B, PAD_X, PAD_Y, PAD_START, PAD_Z, PAD_L, PAD_R, PAD_CROSS, PAD_STICK, PAD_C, PAD_PARTS };   /* what moves on a controller */
typedef struct { float yaw, pitch, dist; V3 at; } Camera;                   /* radians and mm; the camera looks at `at` */

/* A line of the tree of parts. `node` is a part, or a group, or one of the sets that the screws are sorted into */
enum { NODE_GROUP = MAX_PARTS, SCREW_SETS = 5, NODE_SET = NODE_GROUP + 16, NODES = NODE_SET + SCREW_SETS };
typedef struct { short node, up, count; bool more, open; char depth; } Line;    /* up: the line it belongs under, or -1. count: how many parts are in a group or set. more: there is something to open */
typedef struct {
	Model *m;
	/* 32-bit and at the front, so a flow can watch them: app, app+4, … in this order. Keep flows/watch.py in step. */
	int32_t mode, selected, lid_on, power, disc, xray, colour, config, row, pointing, quit, rumble_on, turntable, wide, rough, music, effects, extras, node, line, lines; float apart, lid, zoom, disc_in;
	Line tree[NODES]; bool unfolded[NODES]; int top, first; float side;           /* node: where the tree's cursor is, and `line` the number of its line. top: the first line in the panel. first: what was chosen before. side: how far the console has moved over for it, 0 to 1 */
	V3 pan; int aimed;                                                        /* how far the view has been moved, in mm. aimed: the pointer has been moved since Z went down */
	Camera cam, goal, before; float cx, cy;                                  /* cx, cy: the pointer, -1 to 1 */
	float alone, panel, glow, blink, press[2], since, repeat, time, lid_time; int lid_from, repeat_way, old_mode, buzz, still, last;
	float eye[3]; V3 right, up, back;                                        /* the camera, worked out */
	float in[PLUGS], live[PAD_CROSS + 6]; int pad[2][PAD_PARTS], plug[PLUGS], body[2], cable, door[2], triggers;   /* extras: what should be plugged in, in the bits of `config`. in: how far in each is. live: your own controller, which the ones in the picture copy; the last six are the control pad, stick and C-stick, x and y */
	int lid_part, damper, jewel, open, power_part, reset, disc_part, spindle, fan;
	float intro, ending, veil, squash; bool brief; uint32_t sounds; int notch;                    /* seconds into the intro and into its end; how much of it still covers the picture; how much the console gives as it claps shut. brief: a button was pressed, so the cube only fades. sounds: one bit for each that begins in this frame */
	int order[MAX_PARTS], count;                                             /* the parts of this console in the order the D-pad visits them */
} App;

#define VIEW_ANGLE 30.0f                                                     /* up and down, in degrees */
void app_start(App *a, Model *m);
void app_intro(App *a);                                                      /* begin with the rolling cube. Any button skips it */
Levels app_levels(const App *a);                                             /* how loud everything is now */
#define ROLL .3f                                                             /* seconds for the cube to roll over once, */
#define ROLLS 8                                                              /* and how often it does, once around the square */
/* The end of the intro, in seconds from the chord: the sides of the big cube come away, the console inside opens and claps shut */
#define REVEAL .58f                                                          /* the first moment that the console shows */
#define AWAY .48f                                                            /* how long the sides take */
#define OPENS .68f
#define OPENED 1.15f
#define SHUTS 1.38f
#define CLAP 1.68f
#define ENDS 1.98f
#define VOLUMES 4                                                            /* steps in the menu above "Off" */
bool app_shown(const App *a);                                                 /* is the console in the picture yet? */
void app_step(App *a, const Input *in, float dt);
void app_configure(App *a, int config);                                      /* which of the four consoles */
void app_select(App *a, int part);
bool app_shows(const App *a, int part);                                      /* is it drawn at all? Leaves out what cannot be seen */
float app_part_size(const App *a, int part, V3 *centre);                     /* the ball around a part and everything on it */
const char *app_action(const App *a);                                        /* what A does now, or NULL */
float app_aspect(const App *a);
void app_ray(const App *a, float x, float y, V3 *from, V3 *way);             /* from the camera through a place on the screen, -1 to 1 */
#define TREE_ROWS 10                                                         /* lines that fit in the panel */
const char *app_node_name(const App *a, int node);
bool app_chosen(const App *a, int part);                                     /* is it lit up? The chosen part and what is on it, or everything in the group or set under the cursor */
float app_shift(const App *a);                                               /* how far the picture is moved to the right to make room for the tree, as a share of half the screen */
float app_lift(const App *a);                                                /* how far the picture is moved up to make room for the panel, as a share of half the screen */
float lid_curve(float from, float t);                                        /* how far open the lid is, t (0 to 1) into its swing */
#endif
