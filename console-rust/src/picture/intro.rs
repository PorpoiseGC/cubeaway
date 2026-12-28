//! The intro, seen from the same side as in the web version.
use super::words::*;
use crate::{
    behaviour::intro::{Intro, REVEAL, ROLL, ROLLS},
    explorer::*,
};
use porpoise::prelude::*;

const CUBE: f32 = 54.0;
const WAYS: [(f32, f32); ROLLS] =
    [(1.0, 0.0), (1.0, 0.0), (0.0, 1.0), (0.0, 1.0), (-1.0, 0.0), (-1.0, 0.0), (0.0, -1.0), (0.0, -1.0)];
const AWAY: f32 = 0.48; // how many seconds the sides take to come off
const NIGHT: Colour = rgb(15, 13, 28);
const EDGE: Colour = rgb(179, 171, 255);
const SIDE: Colour = rgb(106, 95, 208);
const TOP: Colour = rgb(143, 134, 238);

/// The dark ground and its tiles: in front of nothing, or behind the console.
pub fn ground(explorer: &Explorer) {
    let intro = &explorer.intro;
    let time = intro.time / ROLL;
    rectangle(0, 0, page_width(), 480, NIGHT.fade(intro.veil));
    let solid = intro.veil * tiles(intro);
    if solid <= 0.0 {
        return;
    }
    let mut tile = (-CUBE, -CUBE);
    for (i, way) in WAYS.into_iter().enumerate() {
        let lit = if i == 0 && time < 0.05 { 0.0 } else { ((time - i as f32) * 4.0).clamp(0.0, 1.0) };
        draw_tile(tile, solid * (0.08 + 0.92 * lit));
        tile = (tile.0 + way.0 * CUBE, tile.1 + way.1 * CUBE);
    }
}

/// How solid the tiles are. They go while the console is open.
pub fn tiles(intro: &Intro) -> f32 {
    if intro.is_brief { 1.0 } else { ((1.6 - intro.ending) / 0.6).clamp(0.0, 1.0) }
}

/// What stands in front: the cubes and the name.
pub fn front(explorer: &Explorer) {
    let intro = &explorer.intro;
    let off = if intro.is_brief { 0.0 } else { ((intro.ending - REVEAL) / AWAY).clamp(0.0, 1.0) };
    if off == 0.0 {
        rolling_cube(intro);
    }
    let solid = intro.veil * (1.0 - off * off);
    if intro.ending > 0.0 && solid > 0.0 {
        let grown = curve(intro.ending / 0.42, (0.2, 1.3), (0.4, 1.0));
        let middle = place(0, CUBE * (0.15 + 1.35 * grown), 0);
        let left = 1.0 - off;
        let away = CUBE * 2.4 * (1.0 - left * left * left);
        cube(middle, CUBE * 3.0 * (0.1 + 0.9 * grown), Roll::NONE, away, solid);
    }

    // Gone before the hints come.
    let fade = (2.0 * intro.veil - 1.0).max(0.0) * (intro.time * 2.0).min(1.0);
    let name = "Cubeaway";
    large(page_width() / 2.0 - width_of_name(name) / 2.0, 396.0, LIGHT.fade(fade), name);
}

fn rolling_cube(intro: &Intro) {
    let time = intro.time / ROLL;
    let done = (time as usize).min(ROLLS);
    let rolled = |(x, z), way: &(f32, f32)| (x + way.0 * CUBE, z + way.1 * CUBE);
    let (x, z) = WAYS[..done].iter().fold((-CUBE, -CUBE), rolled);
    let way = WAYS[done % ROLLS];
    let part = if done < ROLLS { time - done as f32 } else { 0.0 };
    let roll = Roll { way: place(way.0, 0, way.1), angle: curve(part, (0.5, 0.0), (0.8, 0.6)) * 90.0 };
    cube(place(x, CUBE / 2.0, z), CUBE, roll, 0.0, intro.veil);
}

/// Where a place is on the page, seen from above and from a corner.
fn spot(at: Place) -> Point {
    const DIAGONAL: f32 = core::f32::consts::FRAC_1_SQRT_2;
    let (side, near) = ((at.x - at.z) * DIAGONAL, (at.x + at.z) * DIAGONAL);
    point(page_width() / 2.0 + side, 258.0 - at.y * 0.84805 + near * 0.52992)
}

fn draw_tile((x, z): (f32, f32), solid: f32) {
    let half = CUBE / 2.0 - 2.0;
    let corners = [(-half, -half), (half, -half), (half, half), (-half, half)];
    face(corners.map(|(a, b)| place(x + a, 0, z + b)), 0.06, EDGE.fade(solid), SIDE.fade(solid));
}

/// Four corners, clockwise as seen. It is left out if it faces away.
fn face(corners: [Place; 4], inset: f32, edge: Colour, fill: Colour) {
    let outer = corners.map(spot);
    let (a, b) = (outer[1] - outer[0], outer[2] - outer[0]);
    if a.x * b.y - a.y * b.x <= 0.0 {
        return;
    }
    shape(outer, edge);
    let middle = (corners[0] + corners[2]) * 0.5;
    shape(corners.map(|corner| spot(corner.mix(middle, inset))), fill);
}

/// Which way a cube tips over, around the edge it stands on, and how far.
struct Roll {
    way: Place,
    angle: f32,
}

impl Roll {
    const NONE: Roll = Roll { way: Place { x: 1.0, y: 0.0, z: 0.0 }, angle: 0.0 };
}

/// `away` is how far its sides have come off.
fn cube(middle: Place, size: f32, roll: Roll, away: f32, solid: f32) {
    const FACES: [[(i8, i8, i8); 4]; 6] = [
        [(-1, 1, -1), (1, 1, -1), (1, 1, 1), (-1, 1, 1)],
        [(-1, 1, 1), (1, 1, 1), (1, -1, 1), (-1, -1, 1)],
        [(1, 1, 1), (1, 1, -1), (1, -1, -1), (1, -1, 1)],
        [(-1, -1, 1), (1, -1, 1), (1, -1, -1), (-1, -1, -1)],
        [(1, 1, -1), (-1, 1, -1), (-1, -1, -1), (1, -1, -1)],
        [(-1, 1, -1), (-1, 1, 1), (-1, -1, 1), (-1, -1, -1)],
    ];
    const OUTWARDS: [(i8, i8, i8); 6] = [(0, 1, 0), (0, 0, 1), (1, 0, 0), (0, -1, 0), (0, 0, -1), (-1, 0, 0)];
    let half = size / 2.0;
    let Roll { way: roll, angle } = roll;
    let (sine, cosine) = (angle.sine(), angle.cosine());
    let turned = |(x, y, z)| {
        let corner = place(x, y, z) * half;
        let (along, high) = (corner.dot(roll) - half, corner.y + half);
        let side = corner - roll * (along + half) - place(0, corner.y, 0);
        let turned = roll * (half + along * cosine + high * sine);
        middle + side + turned + place(0, high * cosine - along * sine - half, 0)
    };
    for (i, corners) in FACES.into_iter().enumerate() {
        let fill = if i == 0 { TOP } else { SIDE };
        let (x, y, z) = OUTWARDS[i];
        // The top flies a little further.
        let off = place(x, y, z) * (away * if i == 0 { 1.08 } else { 1.0 });
        face(corners.map(|corner| turned(corner) + off), 3.2 / size, EDGE.fade(solid), fill.fade(solid));
    }
}

/// The curves that web pages use for movement, through two points.
fn curve(time: f32, one: (f32, f32), two: (f32, f32)) -> f32 {
    if time <= 0.0 || time >= 1.0 {
        return time.clamp(0.0, 1.0);
    }
    let at = |u: f32, one: f32, two: f32| {
        let left = 1.0 - u;
        3.0 * u * left * left * one + 3.0 * u * u * left * two + u * u * u
    };
    let (mut low, mut high) = (0.0, 1.0);
    for _ in 0..14 {
        let middle = (low + high) / 2.0;
        if at(middle, one.0, two.0) < time { low = middle } else { high = middle }
    }
    at(low, one.1, two.1)
}
