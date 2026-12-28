"""Without enough memory it says so on the TV, not only in a log. Dolphin saves no pictures of this screen until it closes, so look at `01-final-picture.png` after a change."""
ARGS = {'starve': 1}
def flow(gc): gc.step('It says what is wrong'); gc.wait_log('cannot start: not enough memory for the model'); gc.wait_mark('gave up'); gc.wait(1)
