ARGS = {'scene': 'open'}
def flow(gc): gc.step('open'); gc.wait_mark('ready'); gc.match('open')
