"""Every row of the menu."""
WATCH = ['app.' + n for n in ('mode', 'row', 'colour', 'config', 'disc', 'power', 'turntable', 'music', 'effects', 'rumble_on', 'rough', 'wide', 'extras', 'selected', 'lid_on', 'lid', 'apart')]
ARGS = {'scene': 'shut'}
VIEW, MENU, HELP = 0, 2, 3

def flow(gc):
    wait = lambda n, t, k='s32': gc.wait_value('app.' + n, t, k); down = lambda row: (gc.press('D_DOWN'), wait('row', row)); page = lambda t, row: (gc.trigger(t, 1), wait('row', row), gc.trigger(t, 0), gc.wait(.2))
    gc.step('START opens the menu'); gc.wait_mark('ready'); gc.press('START'); wait('mode', MENU); wait('row', 0); gc.match('menu')
    gc.step('Another colour'); gc.press('D_RIGHT'); wait('colour', 1); gc.press('D_LEFT'); wait('colour', 0); gc.press('A'); wait('colour', 1)
    gc.step('Power, and a disc: the lid opens for it'); down(1); gc.press('A'); wait('power', 1); down(2); gc.press('A'); wait('disc', 1); wait('lid_on', 1); wait('lid', 1, 'f32')
    gc.step('Both controllers and both cards'); down(3); gc.press('A'); wait('extras', 4); down(4); gc.press('A'); wait('extras', 12); down(5); gc.press('D_LEFT'); wait('extras', 60); wait('config', 60)
    gc.step('Fit a PicoLoader, then the SD card and network'); down(6); gc.press('A'); wait('config', 61); down(7); gc.press('A'); wait('config', 63)
    gc.step('R turns to the second page'); page('R', 9); down(10); gc.press('A'); wait('music', 4); gc.press('A'); wait('music', 0); gc.press('D_LEFT'); wait('music', 4); down(11); gc.press('D_LEFT'); wait('effects', 2); down(12); gc.press('A'); wait('rumble_on', 0); down(13); gc.press('A'); wait('rough', 1); gc.press('A'); wait('rough', 0); down(14); gc.press('A'); wait('wide', 1); gc.match('everything on, wide screen')
    gc.step('The list of controls'); down(15); gc.press('A'); wait('mode', HELP); gc.match('controls'); gc.press('B'); wait('mode', MENU)
    gc.step('Down from the last row goes to the top of the page'); down(16); down(9); gc.press('D_UP'); wait('row', 16)
    gc.step('Put everything back'); page('L', 0); gc.press('D_UP'); wait('row', 8); gc.press('A'); wait('mode', VIEW); wait('power', 0); wait('disc', 0); wait('lid', 0, 'f32'); wait('colour', 1)
