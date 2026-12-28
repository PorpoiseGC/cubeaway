"""The whole intro, and how it hands over to the first view. The film of it is the thing to look at."""
WATCH = ['app.mode', 'app.apart', 'app.veil', 'app.ending']

def flow(gc):
    gc.step('The cube rolls'); gc.wait_mark('ready'); gc.wait_value('app.ending', lambda v: v > 0, 'f32')
    gc.step('Its sides come away and the console opens'); gc.wait_value('app.apart', lambda v: v > .29, 'f32')
    gc.step('It claps shut'); gc.wait_value('app.mode', 0); gc.expect(gc.value('app.apart', 'f32') == 0, 'the console is not closed')
    gc.step('The first view'); gc.wait_value('app.veil', 0, 'f32'); gc.wait(1)
