//! Makes the shapes, pictures and letters from the files of the C version in `../console/data`. They are only read here.
#[path = "build/baked.rs"]
mod baked;
#[path = "build/pictures.rs"]
mod pictures;
#[path = "build/sounds.rs"]
mod sounds;

use baked::{Baked, Batch, Detail, Mesh};
use porpoise_build::{Assets, Geometry, Triangle};
use std::{fmt::Write, fs, path::Path};

type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;

const FOLDER: &str = "../console/data";

fn main() {
    println!("cargo::rerun-if-changed=build");
    porpoise_build::assets_and(|assets| {
        let folder = Path::new(FOLDER);
        let read = |name: &str| {
            let file = folder.join(name);
            println!("cargo::rerun-if-changed={}", file.display());
            fs::read(file)
        };
        pictures::write_all(assets, &read("font.bin")?, &read("disc.bin")?)?;
        write_sounds(&read("sound.bin")?, assets)?;
        write_console(&Baked::read(read("model.bin")?)?, assets)
    });
}

/// Both pieces of music, then the effects in the order of `Effect`, and at last the fan.
fn write_sounds(file: &[u8], assets: &mut Assets) -> Result<()> {
    let sounds = sounds::read(file);
    let effects = sounds.len() - 3;
    let effect = |number: usize| format!("EFFECT_{number}");
    let names = ["CALM".into(), "BUSY".into()].into_iter().chain((0..effects).map(effect)).chain(["FAN".into()]);
    for (name, sound) in names.zip(sounds) {
        assets.sound(&name, sound)?;
    }
    let all: Vec<String> = (0..effects).map(|number| format!("&{}", effect(number))).collect();
    assets.code(&format!("pub static EFFECTS: &[&::porpoise::sound::Sound] = &[{}];\n", all.join(", ")));
    Ok(())
}

fn write_console(baked: &Baked, assets: &mut Assets) -> Result<()> {
    let mut schemes = String::new();
    for (i, name) in baked.schemes.iter().enumerate() {
        assets.colours(&format!("SCHEME_{i}"), &baked.colours[i])?;
        assets.colours(&format!("SCHEME_{i}_LIT"), &baked.with_lights_on(i))?;
        write!(schemes, "crate::parts::Scheme {{ name: {name:?}, dark: SCHEME_{i}, lit: SCHEME_{i}_LIT }}, ")?;
    }
    assets.code(&format!("pub static SCHEMES: &[crate::parts::Scheme] = &[{schemes}];\n"));
    assets.code(&format!("pub static GROUPS: &[&str] = &{:?};\n", baked.groups));
    assets.code(&format!("pub static BEND_AT: &[f32] = &{:?};\n", baked.steps));

    let shapes = baked.meshes.iter().enumerate().map(|(i, mesh)| write_mesh(baked, assets, i, mesh));
    let shapes = shapes.collect::<Result<Vec<_>>>()?;
    let mut parts = String::new();
    for part in &baked.parts {
        let shape = usize::try_from(part.mesh).map_err(|_| format!("{} has no shape", part.id))?;
        writeln!(parts, "crate::parts::Part {{ {} shape: {} }},", part.code(), shapes[shape])?;
    }
    assets.code(&format!("pub static PARTS: &[crate::parts::Part] = &[{parts}];\n"));
    Ok(())
}

/// A triangle that is only a point, so nobody sees it. With it, all models of a mesh round their corners the same way, and no gap opens where two of them meet.
fn size_of(mesh: &Mesh) -> Triangle {
    let corner = std::array::from_fn(|i| mesh.middle[i].abs() + mesh.half[i]);
    Triangle { places: [corner; 3], normals: [[0.0; 3]; 3], uvs: [[0.0; 2]; 3], colour: 0 }
}

/// Writes the models of one mesh, and returns the code that names them.
fn write_mesh(baked: &Baked, assets: &mut Assets, number: usize, mesh: &Mesh) -> Result<String> {
    let shape = |triangles| Geometry { triangles, colours: baked.colours[0].clone() };
    let mut code = String::from("crate::parts::Shape { ");
    for (field, batch) in [("body", Batch::Body), ("case", Batch::Case)] {
        write!(code, "{field}: crate::parts::Details([")?;
        for detail in Detail::ALL {
            let name = format!("MESH_{number}_{detail:?}_{batch:?}").to_uppercase();
            let mut triangles = if mesh.bends { vec![] } else { baked.rest(mesh, detail, batch)? };
            if triangles.is_empty() {
                code.push_str("None, ");
            } else {
                triangles.push(size_of(mesh));
                assets.model(&name, shape(triangles))?;
                write!(code, "Some(&{name}), ")?;
            }
        }
        code.push_str("]), ");
    }
    if mesh.bends {
        code.push_str("bends: Some([");
        for detail in [Detail::Near, Detail::Far] {
            let name = format!("MESH_{number}_{detail:?}_POSES").to_uppercase();
            let pose = |step| Ok(shape(baked.triangles(mesh, detail, Batch::Body, step)?));
            assets.poses(&name, &(0..baked.steps.len()).map(pose).collect::<Result<Vec<_>>>()?)?;
            write!(code, "&{name}, ")?;
        }
        code.push_str("]), ");
    } else {
        code.push_str("bends: None, ");
    }
    write!(code, "middle: {:?}, half: {:?} }}", mesh.middle, mesh.half)?;
    Ok(code)
}
