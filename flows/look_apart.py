ARGS = {'scene': 'apart'}
def flow(gc): gc.step('apart'); gc.wait_mark('settled'); gc.match('apart')
