"""Picking a part up, pointing at one, and using the power button."""
WATCH = ['app.selected', 'app.mode', 'app.power_part', 'app.lid_part', 'app.jewel', 'app.power', 'app.alone', 'app.pointing', 'app.cx', 'app.cy']
ARGS = {'scene': 'shut'}
VIEW, LOOK = 0, 1

def flow(gc):
    f = lambda n: gc.value('app.' + n, 'f32'); wait = lambda n, t, k='s32': gc.wait_value('app.' + n, t, k)
    gc.step('Holding Z points with the stick'); gc.wait_mark('ready'); gc.hold('Z'); wait('pointing', 1); wait('selected', lambda v: v >= 0); gc.match('pointer')
    gc.step('Up to the lid'); gc.stick(0, .6); wait('selected', lambda v: v in (gc.value('app.jewel', 's32'), gc.value('app.lid_part', 's32'))); gc.stick(0, 0); gc.wait(.2); at = gc.value('app.selected', 's32')
    gc.step('Letting go of Z keeps the part'); gc.release('Z'); wait('pointing', 0); wait('selected', at)
    gc.step('Y picks it up'); gc.press('Y'); wait('mode', LOOK); wait('alone', 1, 'f32'); gc.shot('picked up')
    gc.step('Right picks up the next one instead'); gc.press('D_RIGHT'); wait('selected', lambda v: v != at); wait('mode', LOOK)
    gc.step('B puts it down, and B again lets go'); gc.press('B'); wait('mode', VIEW); wait('alone', 0, 'f32'); gc.press('B'); wait('selected', -1)
    gc.step('Find the power button and press it'); gc.hold('D_RIGHT'); power = gc.value('app.power_part', 's32'); gc.until('the power button', lambda: gc.value('app.selected', 's32') == power, 25); gc.release('D_RIGHT'); gc.wait(.2)
    for _ in range(6):
        if gc.value('app.selected', 's32') == power: break
        gc.press('D_LEFT')
    wait('selected', power); gc.press('A'); wait('power', 1); gc.shot('power on'); gc.press('A'); wait('power', 0)
