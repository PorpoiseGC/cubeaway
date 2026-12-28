"""The intro runs by itself, the music starts after it, and the sound never comes too late, even in the heaviest view. What it sounds like is tested on this computer: `make unit` and `make listen`."""
WATCH = ['app.mode', 'app.apart', 'app.xray', 'app.power', 'app.veil', 'sound_late', 'sound_stats.blocks', 'sound_stats.started', 'sound_stats.music', 'sound_stats.playing', 'sound_stats.clipped', 'sound_stats.loudest']

def flow(gc):
    n = lambda name: gc.value(name, 's32'); wait = lambda name, t, k='s32': gc.wait_value(name, t, k)
    gc.step('Eight knocks, a chord and a clap'); gc.wait_mark('ready'); wait('app.mode', 0); gc.expect(n('sound_stats.started') == 10, f"{n('sound_stats.started')} sounds instead of 10")
    gc.step('Then the music'); wait('app.veil', 0, 'f32'); one = n('sound_stats.music'); wait('sound_stats.music', lambda v: v > one + 48000); wait('sound_stats.loudest', lambda v: v > 3000)
    gc.step('The ratchet clicks while it comes apart'); had = n('sound_stats.started'); gc.trigger('R', 1); wait('app.apart', 1, 'f32'); gc.trigger('R', 0); wait('sound_stats.started', lambda v: v > had + 15)
    gc.step('See-through, which draws the most'); gc.press('X'); wait('app.xray', 1); gc.wait(2)
    gc.expect(n('sound_late') == 0, f"{n('sound_late')} blocks came too late"); gc.expect(n('sound_stats.clipped') == 0, 'too loud')
