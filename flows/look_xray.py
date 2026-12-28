ARGS = {'scene': 'xray'}
def flow(gc): gc.step('xray'); gc.wait_mark('ready'); gc.match('xray')
