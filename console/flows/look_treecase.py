ARGS = {'scene': 'treecase'}
def flow(gc): gc.step('treecase'); gc.wait_mark('settled'); gc.match('treecase')
