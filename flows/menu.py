"""Every row of the menu."""
WATCH = ['app.' + n for n in ('mode', 'row', 'colour', 'config', 'disc', 'power', 'turntable', 'music', 'effects', 'rumble_on', 'wide', 'selected', 'lid_on', 'lid', 'apart')]
ARGS = {'scene': 'shut'}
VIEW, MENU, HELP = 0, 2, 3

def flow(gc):
    wait = lambda n, t, k='s32': gc.wait_value('app.' + n, t, k); down = lambda row: (gc.press('D_DOWN'), wait('row', row))
    gc.step('START opens the menu'); gc.wait_mark('ready'); gc.press('START'); wait('mode', MENU); wait('row', 0); gc.match('menu')
    gc.step('Another colour'); gc.press('D_RIGHT'); wait('colour', 1); gc.press('D_LEFT'); wait('colour', 0); gc.press('A'); wait('colour', 1)
    gc.step('Fit a PicoLoader, then the SD card and network'); down(1); gc.press('A'); wait('config', 1); down(2); gc.press('A'); wait('config', 3)
    gc.step('Put a disc in: the lid opens for it'); down(3); gc.press('A'); wait('disc', 1); wait('lid_on', 1); wait('lid', 1, 'f32')
    gc.step('Switches'); down(4); gc.press('A'); wait('power', 1); down(5); gc.press('A'); wait('turntable', 1); down(6); gc.press('A'); wait('music', 4); gc.press('A'); wait('music', 0); gc.press('D_LEFT'); wait('music', 4); down(7); gc.press('D_LEFT'); wait('effects', 2); down(8); gc.press('A'); wait('rumble_on', 0); down(9); gc.press('A'); wait('wide', 1); gc.wait(1); gc.match('everything on, wide screen')
    gc.step('The list of controls'); down(10); gc.press('A'); wait('mode', HELP); gc.match('controls'); gc.press('B'); wait('mode', MENU)
    gc.step('Put everything back'); down(11); gc.press('A'); wait('mode', VIEW); wait('power', 0); wait('disc', 0); wait('lid', 0, 'f32'); wait('colour', 1)
    gc.step('Up from the top row goes to the last'); gc.press('START'); wait('mode', MENU); wait('row', 11); gc.press('D_DOWN'); wait('row', 12); gc.press('D_DOWN'); wait('row', 0); gc.press('D_UP'); wait('row', 12); gc.press('B'); wait('mode', VIEW)
