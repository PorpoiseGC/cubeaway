ARGS = {'scene': 'tree'}
def flow(gc): gc.step('tree'); gc.wait_mark('settled'); gc.match('tree')
