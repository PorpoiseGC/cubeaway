//! The background: a glow in the colour of the case, and a floor of tiles like those of the intro. It is drawn after the console, so what is covered costs nothing.
use super::intro::ground;
use crate::explorer::*;
use porpoise::prelude::*;

const FLOOR_DROP: f32 = 60.0;
const ACROSS: usize = 12;
const DOWN: usize = 8;

const HIGH: Color = rgb(78, 82, 108);
const LOW: Color = rgb(30, 31, 46);
/// For the indigo, black, platinum and spice case.
const GLOW: [Color; 4] = [rgb(104, 124, 172), rgb(92, 126, 158), rgb(154, 164, 192), rgb(214, 138, 84)];
const TILES: [Color; 4] = [rgb(176, 168, 255), rgb(140, 190, 230), rgb(214, 222, 246), rgb(255, 196, 140)];
const SHADOW: Color = rgb(8, 8, 14);

pub fn draw_backdrop(explorer: &Explorer) {
    if explorer.mode != Mode::Intro {
        draw_behind(|| glow(explorer));
        floor(explorer);
    }
    if explorer.intro.veil > 0.0 {
        draw_behind(|| ground(explorer));
    }
}

/// Only the corners of a net are worked out, so it costs no more than a plain picture.
fn glow(explorer: &Explorer) {
    let glow = GLOW[explorer.machine.scheme % GLOW.len()];
    let middle = vec2(320.0, 240.0 - explorer.lifted() * 240.0);
    let color = |x: usize, y: usize| {
        let (across, down) = (x as f32 / ACROSS as f32, y as f32 / DOWN as f32);
        let (u, v) = ((across * 640.0 - middle.x) / 430.0, (down * 480.0 - middle.y + 40.0) / 330.0);
        let near = (1.0 - u * u - v * v).max(0.0);
        between(between(HIGH, LOW, down), glow, near * near * 0.62)
    };
    let (wide, high) = (page_width() / ACROSS as f32, 480.0 / DOWN as f32);
    let mut above: [Color; ACROSS + 1] = core::array::from_fn(|x| color(x, 0));
    for y in 0..DOWN {
        let below: [Color; ACROSS + 1] = core::array::from_fn(|x| color(x, y + 1));
        for x in 0..ACROSS {
            let at = |right: usize, down: usize| vec2((x + right) as f32 * wide, (y + down) as f32 * high);
            // From the bottom left, so that the face is cut the same way everywhere.
            quad_gradient([at(0, 1), at(0, 0), at(1, 0), at(1, 1)], [below[x], above[x], above[x + 1], below[x + 1]]);
        }
        above = below;
    }
}

/// Rounds to the nearest colour, so that a slow change has no steps.
fn between(one: Color, other: Color, part: f32) -> Color {
    let (a, b) = (one.0.to_be_bytes(), other.0.to_be_bytes());
    Color(u32::from_be_bytes(core::array::from_fn(|i| (a[i] as f32 + (b[i] as f32 - a[i] as f32) * part + 0.5) as u8)))
}

/// The floor sinks as the console comes apart. It is gone from below, and while a part is in the hand.
fn floor(explorer: &Explorer) {
    let (apart, scenery) = (explorer.machine.apart, &explorer.scenery);
    let here = (1.0 - explorer.alone) * (explorer.eye.pitch * 0.10472).clamp(0.0, 1.0);
    if here <= 0.0 {
        return;
    }
    let tiles = TILES[explorer.machine.scheme % TILES.len()];
    draw(scenery.floor().tint(tiles.fade(here)), vec3(0, -FLOOR_DROP * apart, 0));

    let dark = here * (1.0 - (apart * 6.0).min(1.0));
    if dark <= 0.0 {
        return;
    }
    draw(scenery.shadow().tint(SHADOW.fade(dark * 190.0 / 255.0)), vec3(0, 0, 0));
    for (which, x) in [-165, 165].into_iter().enumerate() {
        if explorer.machine.known.controllers[which].is_some() {
            let plugged = explorer.machine.plugged[which];
            let shadow = scenery.hand_shadow().tint(SHADOW.fade(dark * plugged * 150.0 / 255.0));
            draw(shadow, vec3(x, 0, 215.0 + 190.0 * (1.0 - plugged)));
        }
    }
}
