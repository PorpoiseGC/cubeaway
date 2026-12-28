ARGS = {'scene': 'shut'}
def flow(gc): gc.step('shut'); gc.wait_mark('ready'); gc.match('shut')
