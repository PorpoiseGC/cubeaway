ARGS = {'scene': 'reveal'}
def flow(gc): gc.step('reveal'); gc.wait_mark('ready'); gc.match('reveal')
