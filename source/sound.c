#include <math.h>
#include <string.h>
#include "sound.h"
#define VOICES 12
#define MUSIC 4                                                           /* the first voices: both pieces, left and right. They always run together, so they stay on one beat */
#define MOST 1024
typedef struct { const Track *t; int at, h1, h2, effect; int16_t now[14]; } Voice;
static Track track[SOUNDS + 2]; static Voice voice[VOICES]; static volatile uint8_t queue[32]; static volatile unsigned put, got; static volatile int want[4], begin; static int level[4]; static int32_t sum[MOST * 2]; struct SoundStats sound_stats;

static uint32_t u32be(const uint8_t *p) { return (uint32_t)p[0] << 24 | p[1] << 16 | p[2] << 8 | p[3]; }
static int16_t s16be(const uint8_t *p) { return (int16_t)(uint16_t)(p[0] << 8 | p[1]); }
bool sound_load(const uint8_t *f) {
	if (u32be(f) != 0x47435331 || u32be(f + 4) != SOUNDS + 2 || u32be(f + 8) != SOUNDS) return false;
	for (int i = 0; i < SOUNDS + 2; i++) { const uint8_t *h = f + 16 + i * 48; Track *t = &track[i]; t->data = f + u32be(h); t->samples = u32be(h + 4); t->loop = (int32_t)u32be(h + 8); for (int k = 0; k < 2; k++) t->before[k] = s16be(h + 12 + k * 2); for (int k = 0; k < 16; k++) t->guess[k] = s16be(h + 16 + k * 2); }
	memset(voice, 0, sizeof voice); memset(level, 0, sizeof level); memset(&sound_stats, 0, sizeof sound_stats); put = got = 0; begin = 0; for (int i = 0; i < 4; i++) want[i] = 0;
	return true;
}
void sound_play(int s) { if (put - got < sizeof queue) { queue[put % sizeof queue] = s; put++; } }
void sound_music(void) { begin = 1; }
static int fixed(float v) { return v <= 0 ? 0 : v >= 1 ? 32768 : (int)(v * 32768); }
void sound_levels(Levels l) { want[0] = fixed(l.calm); want[1] = fixed(l.busy); want[2] = fixed(l.effects); want[3] = fixed(l.fan); }

/* 14 samples from 8 bytes: how to guess and how big the steps are, then 14 corrections of 4 bits */
static void unpack(Voice *v) {
	const uint8_t *p = v->t->data + v->at / 14 * 8; int head = *p++, shift = (head & 15) + 11, a = v->t->guess[(head >> 4 & 7) * 2], b = v->t->guess[(head >> 4 & 7) * 2 + 1], h1 = v->h1, h2 = v->h2;
	for (int i = 0; i < 14; i++) { int n = i & 1 ? (int32_t)((uint32_t)p[i >> 1] << 28) >> 28 : (int8_t)p[i >> 1] >> 4, s = (n * (1 << shift) + 1024 + a * h1 + b * h2) >> 11; s = s < -32768 ? -32768 : s > 32767 ? 32767 : s; h2 = h1; h1 = s; v->now[i] = s; }
	v->h1 = h1; v->h2 = h2;
}
static void start(Voice *v, const Track *t, int effect) { v->at = v->h1 = v->h2 = 0; v->effect = effect; v->t = t; }
/* side: 1 left, 2 right, 3 both. The gain moves in a straight line from g to `to` over the block */
static void add(Voice *v, int frames, int side, int g, int to) {
	int32_t *o = sum; int64_t slope = (int64_t)(to - g) * 65536 / frames; int32_t fine = (int32_t)slope; int32_t gain = (int32_t)((uint32_t)g << 15), step = fine >> 1;   /* 15 bits below the point: 32768 << 15 just fits, as 1 << 30 */
	while (frames) {
		int k = v->at % 14, n = 14 - k; if (!k) unpack(v);
		if (n > frames) n = frames;
		const int16_t *s = v->now + k; frames -= n; v->at += n;
		if (g | to) for (int i = 0; i < n; i++, o += 2, gain += step) { int32_t x = s[i] * (gain >> 15) >> 15; if (side & 1) o[0] += x; if (side & 2) o[1] += x; }
		if (v->at < v->t->samples) continue;
		if (v->t->loop < 0) { v->t = NULL; return; }
		v->at = v->t->loop; v->h1 = v->t->before[0]; v->h2 = v->t->before[1];
	}
}
void sound_mix(int16_t *out, int frames) {
	if (frames > MOST) frames = MOST;
	int to[4]; for (int i = 0; i < 4; i++) to[i] = want[i];
	if (begin) { begin = 0; for (int i = 0; i < MUSIC; i++) start(&voice[i], &track[i], 0); sound_stats.music = 0; }
	for (; got != put; got++) { /* a free voice, or else the one that has played longest */
		int s = queue[got % sizeof queue]; if (s < S_KNOCK1 || s >= S_FAN) continue;
		Voice *b = &voice[MUSIC + 1]; for (Voice *v = b; v < voice + VOICES; v++) if (!v->t) { b = v; break; } else if (v->at > b->at) b = v;
		start(b, &track[s + 2], 1); sound_stats.started++;
	}
	if (!voice[MUSIC].t) start(&voice[MUSIC], &track[S_FAN + 2], 1);
	memset(sum, 0, frames * 2 * sizeof *sum); int busy = 0;
	for (int i = 0; i < VOICES; i++) { if (!voice[i].t) continue; int g = i < 2 ? 0 : i < MUSIC ? 1 : i == MUSIC ? 3 : 2; if (i == MUSIC && !(level[3] | to[3])) continue; busy++; add(&voice[i], frames, i < MUSIC ? 1 + (i & 1) : 3, level[g], to[g]); }
	for (int i = 0; i < frames * 2; i++) { int32_t v = sum[i]; if (v > 32767 || v < -32768) { v = v < 0 ? -32768 : 32767; sound_stats.clipped++; } if (v > sound_stats.loudest) sound_stats.loudest = v; out[i] = v; }
	memcpy(level, to, sizeof level); sound_stats.blocks++; sound_stats.playing = busy; sound_stats.music += frames;
}
