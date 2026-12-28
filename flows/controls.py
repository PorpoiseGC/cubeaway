"""Everything the controller does while looking at the whole console."""
WATCH = ['app.selected', 'app.lid_part', 'app.power_part', 'app.lid_on', 'app.power', 'app.xray', 'app.apart', 'app.lid', 'app.zoom', 'app.goal.yaw', 'app.goal.pitch', 'app.mode', 'app.cam.dist']
ARGS = {'scene': 'shut'}

def flow(gc):
    f = lambda n: gc.value('app.' + n, 'f32'); wait = lambda n, t, k='s32': gc.wait_value('app.' + n, t, k)
    gc.step('It starts whole, with nothing chosen'); gc.wait_mark('ready'); wait('selected', -1); wait('apart', 0, 'f32')
    gc.step('The stick turns it'); yaw, pitch = f('goal.yaw'), f('goal.pitch'); gc.pad_wait()
    gc.stick(1, 0); wait('goal.yaw', lambda v: abs(v - yaw) > .4, 'f32'); gc.stick(0, 0); gc.expect(abs(f('goal.pitch') - pitch) < .05, 'pushing sideways must not tip it')
    gc.stick(0, 1); wait('goal.pitch', lambda v: abs(v - pitch) > .2, 'f32'); gc.stick(0, 0)
    gc.step('The C-stick zooms'); gc.stick(0, 1, 'C'); wait('zoom', lambda v: v < .7, 'f32'); gc.stick(0, 0, 'C'); gc.press('B'); wait('zoom', 1, 'f32')
    gc.step('A light squeeze of R pulls it apart slowly'); gc.trigger('R', .45); wait('apart', lambda v: .02 < v < .5, 'f32')
    gc.step('A full squeeze does it quickly'); gc.trigger('R', 1); wait('apart', 1, 'f32'); gc.trigger('R', 0); gc.shot('apart')
    gc.step('L puts it back together'); gc.trigger('L', 1); wait('apart', 0, 'f32'); gc.trigger('L', 0)
    gc.step('A opens the lid, and shuts it'); gc.press('A'); wait('lid_on', 1); wait('lid', 1, 'f32'); gc.shot('lid open'); gc.press('A'); wait('lid', 0, 'f32')
    gc.step('X shows the inside'); gc.press('X'); wait('xray', 1); gc.shot('see through'); gc.press('X'); wait('xray', 0)
    gc.step('The D-pad steps through the parts'); gc.press('D_RIGHT'); one = wait('selected', lambda v: v >= 0); gc.press('D_RIGHT'); two = wait('selected', lambda v: v not in (-1, one)); gc.press('D_LEFT'); wait('selected', one)
    gc.step('Down goes to the next group'); gc.press('D_DOWN'); wait('selected', lambda v: v not in (-1, one, two)); gc.press('D_UP'); wait('selected', one)
    gc.step('Holding right keeps going'); gc.hold('D_RIGHT'); seen = set()
    gc.until('six different parts', lambda: seen.add(gc.value('app.selected', 's32')) or len(seen) >= 6, 10); gc.release('D_RIGHT'); gc.shot('a part chosen')
    gc.step('B lets go'); gc.press('B'); wait('selected', -1)
