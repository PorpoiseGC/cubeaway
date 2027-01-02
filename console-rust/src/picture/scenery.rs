//! What is not in the model: the floor, soft shadows, and the picture on the disc.
use crate::{LABEL, SOFT, STUDIO_DULL, TILE};
use porpoise::{
    mesh::{Mesh, MeshBuilder},
    model::{EnvironmentMap, Model},
    prelude::*,
};

/// Only a dull shine lies over the picture on the disc.
static MATT: EnvironmentMap = EnvironmentMap { sharp: &STUDIO_DULL, dull: &STUDIO_DULL };

pub struct Scenery {
    floor: Mesh,
    shadow: Mesh,
    hand_shadow: Mesh,
    label: Mesh,
}

impl Scenery {
    pub fn new() -> Scenery {
        Scenery {
            floor: floor(),
            shadow: soft_square(150.0, -160.0, 160.0),
            hand_shadow: soft_square(118.0, -88.0, 98.0),
            label: label(),
        }
    }
    pub fn floor(&self) -> Model {
        self.floor.model().transparent()
    }
    pub fn shadow(&self) -> Model {
        self.shadow.model().transparent()
    }
    /// Under a controller.
    pub fn hand_shadow(&self) -> Model {
        self.hand_shadow.model().transparent()
    }
    pub fn label(&self) -> Model {
        self.label.model().environment(&MATT).reflection(70.0 / 255.0)
    }
}

/// Three rings of tiles, which fade away from the middle.
fn floor() -> Mesh {
    const RINGS: [(f32, u32); 4] = [(0.0, 96), (260.0, 82), (520.0, 34), (860.0, 0)];
    let white = |solid| Color(0xFFFFFF00 | solid);
    let spot = |at: Vec3| vec2(at.x / 78.0 + 0.5, at.z / 78.0 + 0.5);
    let mut mesh = MeshBuilder::with(TILE).unlit();
    for rings in RINGS.windows(2) {
        ring(&mut mesh, 24, 0.0, (rings[0].0, white(rings[0].1)), (rings[1].0, white(rings[1].1)), spot);
    }
    mesh.build()
}

/// A flat ring just above the disc.
fn label() -> Mesh {
    const OUT: f32 = 39.3;
    let plain = Color(!0);
    let spot = |at: Vec3| vec2(0.5 + at.x / (2.0 * OUT), 0.5 + at.z / (2.0 * OUT));
    let mut mesh = MeshBuilder::with(LABEL);
    ring(&mut mesh, 48, 1.26, (11.5, plain), (OUT, plain), spot);
    mesh.build()
}

/// `inner` and `outer` are how far from the middle, and in which colour.
fn ring(
    mesh: &mut MeshBuilder, sides: usize, height: f32, inner: (f32, Color), outer: (f32, Color),
    spot: impl Fn(Vec3) -> Vec2,
) {
    let corner = |(far, color): (f32, Color), side: usize| {
        let angle = side as f32 * 360.0 / sides as f32;
        let at = vec3(far * angle.cos_degrees(), height, far * angle.sin_degrees());
        (at, color, spot(at))
    };
    for side in 0..sides {
        mesh.face_with_uvs([
            corner(inner, side + 1),
            corner(outer, side + 1),
            corner(outer, side),
            corner(inner, side),
        ]);
    }
}

fn soft_square(half: f32, back: f32, front: f32) -> Mesh {
    let plain = Color(!0);
    let mut mesh = MeshBuilder::with(SOFT).unlit();
    mesh.face_with_uvs([
        (vec3(-half, 0, front), plain, vec2(0, 1)),
        (vec3(half, 0, front), plain, vec2(1, 1)),
        (vec3(half, 0, back), plain, vec2(1, 0)),
        (vec3(-half, 0, back), plain, vec2(0, 0)),
    ]);
    mesh.build()
}
