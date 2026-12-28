ARGS = {'scene': 'board'}
def flow(gc): gc.step('board'); gc.wait_mark('ready'); gc.match('board')
