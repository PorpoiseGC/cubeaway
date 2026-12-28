ARGS = {'scene': 'away'}
def flow(gc): gc.step('away'); gc.wait_mark('settled'); gc.match('away')
