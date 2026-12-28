ARGS = {'scene': 'half'}
def flow(gc): gc.step('half'); gc.wait_mark('ready'); gc.match('half')
