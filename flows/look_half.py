ARGS = {'scene': 'half'}
def flow(gc): gc.step('half'); gc.wait_mark('settled'); gc.match('half')
