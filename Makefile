# `make` builds the release, `make GCDEV=1` the instrumented build, `make unit` runs the tests that need no GameCube.
NAME := console-explorer
OGC  := /opt/devkitpro/libogc2/gamecube
LIBS :=
include lib/gcdev/gcdev.mk

OUT  := $(NAME)$(if $(GCDEV),-dev)
OBJ  := build$(if $(GCDEV),-dev)
DATA := $(wildcard data/*.bin)
SRC  := $(wildcard source/*.c) $(GCDEV_SOURCES)
OBJS := $(addprefix $(OBJ)/,$(notdir $(SRC:.c=.o) $(DATA:=.o)))
ARCH := -DGEKKO -mogc -mcpu=750 -meabi -mhard-float
CFLAGS := -g -O2 -Wall -Wextra -Wno-unused-parameter $(ARCH) -I$(OGC)/include -MMD -MP $(GCDEV_CFLAGS)
VPATH := source $(GCDEV_DIR)

$(OUT).elf: $(OBJS)
	powerpc-eabi-gcc $(ARCH) -g $^ $(GCDEV_LDFLAGS) -L$(OGC)/lib $(LIBS) $(GCDEV_LIBS) -logc -lm -o $@
	elf2dol $@ $(OUT).dol
$(OBJ)/%.o: %.c Makefile | $(OBJ)
	powerpc-eabi-gcc $(CFLAGS) -c $< -o $@
# data/model.bin becomes `model_bin` and `model_bin_end` in the program, aligned for the graphics chip
$(OBJ)/%.bin.o: data/%.bin | $(OBJ)
	printf '.section .rodata\n.balign 32\n.global $*_bin, $*_bin_end\n$*_bin: .incbin "$<"\n$*_bin_end:\n' | powerpc-eabi-as -o $@
$(OBJ):
	mkdir -p $@

# The compiler of this computer, with checks for bad memory use and undefined behaviour
unit:
	@mkdir -p build-unit
	cc -std=gnu11 -g -O1 -Wall -Wextra -fsanitize=address,undefined -fno-sanitize-recover=all -Isource tests/*.c $(filter-out source/main.c source/draw.c source/ui.c source/speaker.c,$(wildcard source/*.c)) -lm -o build-unit/tests
	./build-unit/tests

# What every view sends to the graphics chip, from all sides
count:
	@mkdir -p build-unit
	@cc -std=gnu11 -O2 -Wall -Wextra -Isource tools/count.c source/model.c source/app.c source/view.c -lm -o build-unit/count
	@./build-unit/count

# Is anything missing that should be seen? Compares what is drawn with the web model, pixel by pixel, from all sides
holes:
	@mkdir -p build-unit
	@cc -std=gnu11 -O2 -Wall -Wextra -Isource tools/holes.c source/model.c source/app.c source/view.c -lm -o build-unit/holes
	@test -f build-bake/reference.bin || node tools/bake.mjs --reference
	@./build-unit/holes data/model.bin build-bake/reference.bin

# build-unit/listen.wav: a visit of a minute and a half, as it sounds on the console
listen:
	@mkdir -p build-unit
	@cc -std=gnu11 -O2 -Wall -Wextra -Isource tools/listen.c source/model.c source/app.c source/sound.c -lm -o build-unit/listen
	@./build-unit/listen build-unit/listen.wav

clean:
	rm -rf build build-dev build-unit $(NAME).elf $(NAME).dol $(NAME)-dev.elf $(NAME)-dev.dol
.PHONY: unit count holes listen clean
-include $(OBJS:.o=.d)
