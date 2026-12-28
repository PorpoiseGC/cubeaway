ARGS = {'scene': 'opened'}


def flow(gc):
    gc.wait_mark('settled')
    gc.match('opened')
