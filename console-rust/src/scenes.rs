//! Still pictures that must be the same every time: goes straight to a view, with nothing moving by itself. A script asks for one by name.
use crate::{
    behaviour::{
        intro::{OPENED, REVEAL, ROLL, ROLLS},
        tree::Node,
    },
    explorer::*,
    parts::*,
};
use porpoise::prelude::*;

pub fn set(explorer: &mut Explorer, name: &str) {
    let e = explorer;
    e.still = true;
    e.settings.turns_when_idle = false;
    let all_plugs = FIRST_PLUG * ((1 << PLUGS) - 1);
    let part = |id: &str| find(id, 0);
    match name {
        "open" => {
            e.machine.lid.open = true;
            e.machine.lid.at = 1.0;
            e.machine.disc = true;
            e.machine.disc_in = 1.0;
            e.goal.pitch = 40.107;
        }
        "apart" => e.machine.apart = 1.0,
        "half" => e.machine.apart = 0.5,
        "xray" => e.see_through = true,
        "chosen" => {
            e.choose(part("front-board"));
            e.glow = 0.0;
        }
        "roll" => {
            e.start_intro();
            e.intro.time = 4.7 * ROLL;
        }
        "reveal" | "away" | "opened" => {
            e.start_intro();
            e.intro.time = ROLLS as f32 * ROLL + 0.1;
            e.intro.ending = match name {
                "reveal" => 0.5,
                "away" => REVEAL + 0.2,
                _ => OPENED + 0.1,
            };
        }
        "below" => {
            e.machine.configure(ADAPTERS | PICOLOADER);
            e.goal.pitch = -40.107;
            e.machine.scheme = 2;
        }
        "tree" => {
            e.open_tree();
            e.choose(part("laser"));
            e.tree.node = part("laser").map(Node::Part);
            let parts = ["drive", "drive-mechanism"].into_iter().filter_map(|id| part(id).map(Node::Part));
            for node in parts.chain([Node::Group(3)]) {
                e.tree.set_open(node, true);
            }
        }
        // A whole group lit up: the most that the list draws.
        "treecase" => e.open_tree(),
        "plugged" => e.machine.wanted = all_plugs,
        "plugs" => {
            e.machine.wanted = all_plugs;
            e.goal.yaw = 14.324;
            e.goal.pitch = 17.189;
            e.zoom = 0.5;
        }
        "sockets" => {
            e.zoom = 0.3;
            e.goal.yaw = 6.875;
            e.goal.pitch = 2.865;
            e.pan = place(10, -5, 40);
        }
        "close" => e.zoom = 0.3,
        "closeray" => {
            e.zoom = 0.3;
            e.see_through = true;
        }
        "board" | "nearboard" => {
            e.choose(part("motherboard"));
            e.mode = Mode::InHand;
            e.alone = 1.0;
            e.goal_before = e.goal;
            e.goal.pitch = 45.837;
            e.glow = 0.0;
            if name == "nearboard" {
                e.zoom = 0.3;
            }
        }
        _ => {}
    }
}
