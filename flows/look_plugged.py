ARGS = {'scene': 'plugged'}
def flow(gc): gc.step('plugged'); gc.wait_mark('settled'); gc.match('plugged')
