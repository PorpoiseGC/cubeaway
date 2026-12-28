ARGS = {'scene': 'plugs'}
def flow(gc): gc.step('plugs'); gc.wait_mark('settled'); gc.match('plugs')
