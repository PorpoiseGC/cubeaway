"""Picking a part up, pointing at one, and using the power button."""
WATCH = ['app.selected', 'app.node', 'app.lines', 'app.mode', 'app.power_part', 'app.lid_part', 'app.jewel', 'app.power', 'app.alone', 'app.pointing', 'app.cx', 'app.cy']
ARGS = {'scene': 'shut'}
VIEW, LOOK, TREE = 0, 1, 5

def flow(gc):
    f = lambda n: gc.value('app.' + n, 'f32'); wait = lambda n, t, k='s32': gc.wait_value('app.' + n, t, k)
    gc.step('Holding Z points with the stick'); gc.wait_mark('ready'); gc.hold('Z'); wait('pointing', 1); gc.expect(gc.value('app.selected', 's32') == -1, 'Z alone must not choose a part'); gc.match('pointer'); gc.stick(.3, 0); wait('selected', lambda v: v >= 0); gc.stick(0, 0); gc.shot('pointing')
    gc.step('Up to the lid'); gc.stick(0, .6); wait('selected', lambda v: v in (gc.value('app.jewel', 's32'), gc.value('app.lid_part', 's32'))); gc.stick(0, 0); gc.wait(.2); at = gc.value('app.selected', 's32')
    gc.step('Letting go of Z keeps the part'); gc.release('Z'); wait('pointing', 0); wait('selected', at)
    gc.step('Y picks it up'); gc.press('Y'); wait('mode', LOOK); wait('alone', 1, 'f32'); gc.shot('picked up')
    gc.step('Right picks up the next one instead'); gc.press('D_RIGHT'); wait('selected', lambda v: v != at); wait('mode', LOOK)
    gc.step('B puts it down, and B again lets go'); gc.press('B'); wait('mode', VIEW); wait('alone', 0, 'f32'); gc.press('B'); wait('selected', -1)
    gc.step('Find the power button in the tree and press it'); power = gc.value('app.power_part', 's32'); gc.press('D_DOWN'); wait('mode', TREE); gc.press('D_LEFT', .1); gc.wait(.2)
    gc.until('the power button', lambda: gc.value('app.node', 's32') == power or (gc.press('D_DOWN' if gc.value('app.node', 's32') < power or gc.value('app.node', 's32') >= 160 else 'D_UP', .1), gc.press('D_RIGHT', .1) if gc.value('app.node', 's32') in (160, 0) and gc.value('app.lines', 's32') < 18 else None, gc.wait(.12)) and False, 30)
    gc.press('A'); wait('mode', VIEW)
    wait('selected', power); gc.press('A'); wait('power', 1); gc.shot('power on'); gc.press('A'); wait('power', 0)
