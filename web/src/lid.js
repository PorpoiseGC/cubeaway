// How the disc lid moves. A spring pushes it up and a small gear wheel in thick grease slows it, so it rises in one smooth swing and settles without a bounce. Closing it is a hand pushing it down until the latch clicks.
export const LID = { angle: 50.2, pivot: [100.1, -71.2], open: 1.9, close: 1.3, arc: 17.3, wheel: 4.4, teeth: 12, mesh: -8 };
/** How far open the lid is, 0 to 1, at time t (0 to 1) of an opening. The first moment is the latch letting go. */
export const opening = (t) => { if (t >= 1) return 1; const u = Math.max(0, (t - 0.07) / 0.93), k = 6.2, f = (x) => 1 - (1 + k * x) * Math.exp(-k * x); return f(u) / f(1); };
/** The same for a closing: a steady push, a little resistance as the hook meets the latch, then the click. */
export const closing = (t) => { if (t >= 1) return 0; if (t < 0.84) { const u = t / 0.84; return 1 - 0.955 * u * u * (3 - 2 * u); } const u = (t - 0.84) / 0.16; return u < 0.55 ? 0.045 - 0.007 * u / 0.55 : 0.038 * (1 - ((u - 0.55) / 0.45) ** 2); };
/** Lid position on the way from a to b. */
export const swing = (a, b, t) => b > a ? a + (b - a) * opening(t) : b + (a - b) * closing(t);
/** How far down the Open button is while the lid opens, 0 to 1. */
export const pressed = (t) => t < 0.16 ? Math.sin(Math.PI * t / 0.16) : 0;
