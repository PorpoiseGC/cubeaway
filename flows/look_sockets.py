ARGS = {'scene': 'sockets'}
def flow(gc): gc.step('sockets'); gc.wait_mark('settled'); gc.match('sockets')
