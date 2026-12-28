ARGS = {'scene': 'board'}
def flow(gc): gc.step('board'); gc.wait_mark('settled'); gc.match('board')
