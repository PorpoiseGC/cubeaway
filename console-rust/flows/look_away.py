ARGS = {'scene': 'away'}


def flow(gc):
    gc.wait_mark('settled')
    gc.match('away')
