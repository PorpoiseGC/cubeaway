"""The demo film: the intro, the lid, the parts, what is behind the case, one part in the hand, everything that can be plugged in, and a wide screen."""
LIMIT = 150


def flow(gc):
    def turn(x, y, seconds):
        gc.stick(x, y, 'C')
        gc.wait_seconds(seconds)
        gc.stick(0, 0, 'C')

    def zoom(y, seconds):
        gc.stick(0, y)
        gc.wait_seconds(seconds)
        gc.stick(0, 0)

    def squeeze(which, seconds):
        gc.trigger(which, 1)
        gc.wait_seconds(seconds)
        gc.trigger(which, 0)

    def tap(button, times=1, pause=.3):
        for _ in range(times):
            gc.press(button)
            gc.wait_seconds(pause)

    gc.wait_seconds(7)
    turn(.6, 0, 1.2)
    tap('A', pause=1.8)
    tap('A', pause=1.2)
    squeeze('R', 1.7)
    turn(.6, 0, 2.2)
    squeeze('L', 1.7)
    tap('X')
    turn(-.6, .2, 2)
    tap('X')

    # The motherboard: find it in the list, go to it, take it out and look at both sides.
    tap('D_DOWN', pause=.6)
    tap('D_DOWN', 6, .2)
    tap('A', pause=.5)
    tap('D_DOWN', pause=.7)
    tap('A', pause=.8)
    tap('Y', pause=1.8)
    zoom(-1, .5)
    turn(.6, .3, 2)
    turn(0, -1, 2)
    gc.wait_seconds(1.2)
    turn(0, 1, 1.5)
    tap('D_RIGHT', 2, 1.3)
    tap('B', pause=1)
    tap('B', pause=.5)
    tap('B', pause=.8)

    # Everything that can be plugged in. Controllers, cards, a PicoLoader, the adapters.
    tap('START', pause=.6)
    tap('D_DOWN', pause=.2)
    tap('A')
    tap('D_DOWN', pause=.2)
    tap('A')
    for row in range(5):
        tap('D_DOWN', pause=.2)
        tap('D_LEFT' if row == 2 else 'A', pause=.5)
    tap('START', pause=2)
    # The controller on the screen moves with this one.
    for x, y in ((1, 0), (-1, 0)):
        gc.stick(x, y)
        gc.wait_seconds(.4)
    gc.stick(0, 0)
    tap('B', 2, .25)
    turn(.6, .1, 2.2)

    # A wide screen.
    tap('START', pause=.5)
    squeeze('R', .2)
    gc.wait_seconds(.3)
    tap('D_DOWN', 5, .2)
    tap('A', pause=1)
    tap('START', pause=1.2)
    turn(-.6, 0, 1.5)
    squeeze('R', 1.7)
    turn(-.6, 0, 3)
    squeeze('L', 1.7)
    gc.wait_seconds(1.5)
