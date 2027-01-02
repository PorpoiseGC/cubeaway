ARGS = {'scene': 'roll'}


def flow(gc):
    gc.wait_seconds(.2)
    gc.match('roll')
