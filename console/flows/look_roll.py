ARGS = {'scene': 'roll'}
def flow(gc): gc.step('roll'); gc.wait_mark('ready'); gc.match('roll')
