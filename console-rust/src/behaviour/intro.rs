//! The intro: a cube rolls around a square and lights the tiles it lands on, then a big one grows out of the middle. Its sides come away and show the console, which opens for a moment and claps shut.
use crate::{
    STEP,
    explorer::*,
    sound::{BUMP, Effect},
};
use porpoise::{input::player, prelude::*};

/// How often the cube rolls over, once around the square, and how many seconds that takes each time.
pub const ROLLS: usize = 8;
pub const ROLL: f32 = 0.3;

// The end of the intro, in seconds from the chord.
/// The first moment that the console shows.
pub const REVEAL: f32 = 0.58;
const OPENS: f32 = 0.68;
pub const OPENED: f32 = 1.15;
const SHUTS: f32 = 1.38;
const CLAP: f32 = 1.68;
const ENDS: f32 = 1.98;

const LIFT: f32 = 0.45; // seconds until nothing of it is left
const WIDEST: f32 = 0.3; // how far the console comes apart
const GIVE: f32 = 0.06; // and how much it gives as it claps shut

#[derive(Default)]
pub struct Intro {
    /// Seconds since it began, and since its end began.
    pub time: f32,
    pub ending: f32,
    /// How much of it still covers the picture.
    pub veil: f32,
    /// A button was pressed before the console showed, so the cube only fades.
    pub is_brief: bool,
    /// How much wider and lower the console is than it should be.
    pub squash: f32,
}

impl Intro {
    /// How far the words of the program have come in.
    pub fn words(&self) -> f32 {
        (1.0 - 2.0 * self.veil).max(0.0)
    }

    fn apart(&self) -> f32 {
        let part = |from: f32, to: f32| ((self.ending - from) / (to - from)).clamp(0.0, 1.0);
        let shut = part(SHUTS, CLAP);
        WIDEST * if self.ending < SHUTS { smoothstep(part(OPENS, OPENED)) } else { 1.0 - shut * shut }
    }

    fn give(&self) -> f32 {
        let part = ((self.ending - CLAP) / (ENDS - CLAP)).clamp(0.0, 1.0);
        (part * 360.0).sin_degrees() * (1.0 - part) * GIVE
    }

    /// Whatever is going on ends soon, and nothing jumps.
    fn skip(&mut self) {
        if self.ending < REVEAL {
            self.is_brief = true;
        } else if self.ending < SHUTS {
            // It shuts from as far as it was open.
            self.ending = SHUTS + (CLAP - SHUTS) * (1.0 - self.apart() / WIDEST).max(0.0).sqrt();
        } else if self.ending >= CLAP {
            self.ending = ENDS;
        }
    }
}

impl Explorer {
    pub fn start_intro(&mut self) {
        self.mode = Mode::Intro;
        self.intro = Intro { veil: 1.0, ..Intro::default() };
    }

    /// Is the console in the picture yet?
    pub fn shows_console(&self) -> bool {
        self.mode != Mode::Intro || self.intro.ending >= REVEAL && !self.intro.is_brief
    }

    /// A knock for every time the cube lands, and a chord while the big cube grows. Any button skips it.
    pub fn step_intro(&mut self) {
        if !self.still {
            self.run_intro();
        }
        if self.mode == Mode::Intro && !self.intro.is_brief {
            self.machine.apart = self.intro.apart();
            self.intro.squash = self.intro.give();
        }
    }

    fn run_intro(&mut self) {
        let skips = player(1).held & !player(1).was != 0;
        let rolls = |time: f32| (time / ROLL) as usize;
        let intro = &mut self.intro;
        let before = rolls(intro.time);
        intro.time += STEP;
        let now = rolls(intro.time);
        if intro.ending == 0.0 {
            if now > before && now <= ROLLS {
                self.signals.knock(now - 1);
            }
            if skips || intro.time >= ROLLS as f32 * ROLL + 0.1 {
                intro.ending = 1e-6;
                intro.is_brief = skips;
                self.play(Effect::Chord);
            }
            return;
        }

        let was_open = intro.ending < CLAP;
        if skips {
            intro.skip();
        }
        intro.ending += STEP;
        let (claps, ends) = (was_open && intro.ending >= CLAP, if intro.is_brief { REVEAL } else { ENDS });
        let is_over = intro.ending >= ends;
        if claps {
            self.play(Effect::End);
            self.signals.shake = BUMP;
        }
        if is_over {
            self.mode = Mode::View;
            self.machine.apart = 0.0;
            self.intro.squash = 0.0;
        }
    }

    pub fn lift_veil(&mut self) {
        if self.mode != Mode::Intro {
            self.intro.veil = self.intro.veil.move_towards(0, STEP / LIFT);
        }
    }
}
