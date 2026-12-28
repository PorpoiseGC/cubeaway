ARGS = {'scene': 'open'}
def flow(gc): gc.step('open'); gc.wait_mark('settled'); gc.match('open')
