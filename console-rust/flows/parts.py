"""The pointer, before it has chosen anything."""
ARGS = {'scene': 'shut'}


def flow(gc):
    gc.wait_mark('settled')
    gc.hold('Z')
    gc.wait_seconds(.5)
    gc.match('pointer')
