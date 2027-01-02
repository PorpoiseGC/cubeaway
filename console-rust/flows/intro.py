"""The whole intro, and how it hands over to the first view."""


def flow(gc):
    gc.wait_seconds(2.6)
    gc.shot('the big cube')
    for name in ['its sides come away', 'the console opens', 'it is open', 'it claps shut', 'it settles', 'the first view comes', 'and is there']:
        gc.wait_seconds(.3)
        gc.shot(name)
    gc.wait_seconds(1)
    gc.shot('the first view')
