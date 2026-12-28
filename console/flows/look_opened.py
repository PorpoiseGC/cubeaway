ARGS = {'scene': 'opened'}
def flow(gc): gc.step('opened'); gc.wait_mark('settled'); gc.match('opened')
