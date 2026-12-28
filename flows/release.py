"""Played on the finished files as well, which have no gcdev parts, so it uses no marks and no settings: only variables, buttons and pictures. The first press also keeps the idle turntable still for 30 seconds."""
WATCH = ['app.selected', 'app.lid_on', 'app.lid', 'app.mode', 'app.apart']

def flow(gc):
    gc.step('It starts, and a button skips the rolling cube'); gc.wait_value('app.selected', -1, 's32'); gc.wait(.5); gc.press('A'); gc.wait_value('app.mode', 0); gc.wait(.6); gc.expect(gc.value('app.lid_on', 's32') == 0, 'the button that skips must not open the lid'); gc.press('D_RIGHT'); gc.wait_value('app.selected', lambda v: v >= 0, 's32'); gc.press('B'); gc.wait_value('app.selected', -1, 's32'); gc.match('start')
    gc.step('The lid opens'); gc.press('A'); gc.wait_value('app.lid', 1, 'f32'); gc.match('lid open')
    gc.step('It comes apart'); gc.trigger('R', 1); gc.wait_value('app.apart', 1, 'f32'); gc.trigger('R', 0); gc.match('apart')
    gc.step('The menu opens'); gc.press('START'); gc.wait_value('app.mode', 2); gc.match('menu')
