"""Everything the controller does while looking at the whole console."""
WATCH = ['app.selected', 'app.lid_part', 'app.power_part', 'app.lid_on', 'app.power', 'app.xray', 'app.apart', 'app.lid', 'app.zoom', 'app.goal.yaw', 'app.goal.pitch', 'app.mode', 'app.cam.dist', 'app.pan.x', 'app.node', 'app.line', 'app.lines', 'app.side']
ARGS = {'scene': 'shut'}

def flow(gc):
    f = lambda n: gc.value('app.' + n, 'f32'); wait = lambda n, t, k='s32': gc.wait_value('app.' + n, t, k)
    gc.step('It starts whole, with nothing chosen'); gc.wait_mark('ready'); wait('selected', -1); wait('apart', 0, 'f32')
    gc.step('The stick turns it'); yaw, pitch = f('goal.yaw'), f('goal.pitch'); gc.pad_wait()
    gc.stick(1, 0, 'C'); wait('goal.yaw', lambda v: abs(v - yaw) > .4, 'f32'); gc.stick(0, 0, 'C'); gc.expect(abs(f('goal.pitch') - pitch) < .05, 'pushing sideways must not tip it')
    gc.stick(0, 1, 'C'); wait('goal.pitch', lambda v: abs(v - pitch) > .2, 'f32'); gc.stick(0, 0, 'C')
    gc.step('The stick zooms'); gc.stick(0, -1); wait('zoom', lambda v: v < .7, 'f32'); gc.stick(0, 0); gc.wait(.2); gc.press('B', .3); wait('zoom', 1, 'f32')
    gc.step('Z and the C-stick move the view, and B puts it back'); gc.hold('Z'); gc.stick(1, 0, 'C'); wait('pan.x', lambda v: abs(v) > 20, 'f32'); gc.stick(0, 0, 'C'); gc.wait(.2); gc.release('Z'); gc.expect(gc.value('app.selected', 's32') == -1, 'moving the view must not choose a part'); gc.shot('moved'); gc.press('B', .3); wait('pan.x', 0, 'f32')
    gc.step('A light squeeze of R pulls it apart slowly'); gc.trigger('R', .45); wait('apart', lambda v: .02 < v < .5, 'f32')
    gc.step('A full squeeze does it quickly'); gc.trigger('R', 1); wait('apart', 1, 'f32'); gc.trigger('R', 0); gc.shot('apart')
    gc.step('L puts it back together'); gc.trigger('L', 1); wait('apart', 0, 'f32'); gc.trigger('L', 0)
    gc.step('A opens the lid, and shuts it'); gc.press('A'); wait('lid_on', 1); wait('lid', 1, 'f32'); gc.shot('lid open'); gc.press('A'); wait('lid', 0, 'f32')
    gc.step('X shows the inside'); gc.press('X'); wait('xray', 1); gc.shot('see through'); gc.press('X'); wait('xray', 0)
    gc.step('The D-pad opens the tree of parts, and B closes it'); gc.press('D_RIGHT'); wait('mode', 5); wait('side', lambda v: v > .99, 'f32'); wait('node', 160); gc.press('D_RIGHT'); wait('lines', lambda v: v > 7)
    gc.step('The cursor chooses parts'); gc.press('D_DOWN'); one = wait('selected', lambda v: v >= 0); gc.press('D_DOWN'); wait('selected', lambda v: v not in (-1, one)); gc.press('D_UP'); wait('selected', one)
    gc.step('Holding down keeps going'); gc.hold('D_DOWN'); gc.until('six lines on', lambda: gc.value('app.line', 's32') >= 7, 10); gc.release('D_DOWN'); gc.shot('further down')
    gc.step('The console still turns'); yaw = f('goal.yaw'); gc.stick(1, 0, 'C'); wait('goal.yaw', lambda v: abs(v - yaw) > .3, 'f32'); gc.stick(0, 0, 'C'); gc.press('B'); wait('mode', 0); wait('selected', -1)
