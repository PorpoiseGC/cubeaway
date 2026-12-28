ARGS = {'scene': 'chosen'}
def flow(gc): gc.step('chosen'); gc.wait_mark('settled'); gc.match('chosen')
