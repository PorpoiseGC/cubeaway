// Every material by name. Colours of the case are the only thing that changes between console colours.
import * as THREE from 'three';

export const CASES = {
  indigo: { name: 'Indigo', shell: '#4b4190', metal: 0, rough: 0.42, front: '#9a9aa4', door: '#a3a3ac', button: '#8f8f9b' },
  black: { name: 'Jet Black', shell: '#1d1e21', metal: 0, rough: 0.42, front: '#8f9096', door: '#aeb0b0', button: '#77797f' },
  platinum: { name: 'Platinum', shell: '#a9acb1', metal: 0.55, rough: 0.38, front: '#b6b8bb', door: '#c6c8c3', button: '#b9bbbf' },
  spice: { name: 'Spice Orange', shell: '#e0762b', metal: 0, rough: 0.42, front: '#a7a7a9', door: '#bdbdbc', button: '#98989c' },
};

/** Materials that carry lettering which has to stay readable in every colour they come in. Each has an ink of its own: shellInk and so on. */
export const INKED = ['shell', 'padShell', 'wavebird', 'player', 'cardA', 'cardB'];
/** How bright a colour looks, from 0 to 1. */
const bright = (hex) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
/** The real lettering is moulded in the case's own colour, which hardly shows on a screen. This is a light tint of the case on a dark one, and a dark shade of it on a light one. */
export const inkOn = (hex) => '#' + new THREE.Color(hex).lerp(new THREE.Color(bright(hex) > 0.17 ? '#000000' : '#ffffff'), bright(hex) > 0.17 ? 0.985 : 0.76).getHexString();

export function materials(caseColour = 'indigo') {
  const M = {}, std = (k, color, roughness = 0.6, metalness = 0, more) => { M[k] = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more }); }, flat = (k, color, roughness = 0.7, metalness = 0, more) => { std(k, color, roughness, metalness, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4, side: THREE.DoubleSide, ...more }); M[k].userData.flat = true; };
  std('shell', '#37325f', 0.42); std('front', '#9a9aa4', 0.5); std('door', '#b9b9bd', 0.5); std('button', '#8f8f9b', 0.45); std('button2', '#8f8f9b', 0.45); std('lamp', '#8d8b92', 0.35, 0, { emissive: '#ff8a10', emissiveIntensity: 0 });
  std('shellInner', '#1c1a30', 0.7);
  std('plastic', '#17181a', 0.62); std('plasticSoft', '#101113', 0.85); std('plasticShiny', '#0c0d0f', 0.18); std('rubber', '#0e0e0f', 0.95); std('white', '#e8e6dc', 0.6); std('handle', '#1b1c1f', 0.45); std('rearPlastic', '#1d1e21', 0.5); std('white2', '#d8d2c0', 0.6); std('coilBlue', '#2f74c4', 0.5); std('coilGreen', '#5d8d5a', 0.6);
  std('player', '#1f2023', 0.5); std('gamepak', '#47484e', 0.6); std('grip', '#c8372d', 0.55); std('caseLid', '#17181a', 0.42);
  std('padShell', '#4b4190', 0.42); std('wavebird', '#9296a0', 0.5); std('padGrey', '#9a9da5', 0.42); std('padA', '#0f9c8a', 0.3); std('padB', '#c4122a', 0.3); std('padC', '#e59500', 0.42); std('padZ', '#2c3cc4', 0.3); std('padRubber', '#a5a2a6', 0.85); std('padBoard', '#8fb3a2', 0.45, 0.05); std('padLight', '#17181a', 0.25, 0, { emissive: '#ff7a10', emissiveIntensity: 0 }); std('padBoardBrown', '#c79a6b', 0.5, 0.05); std('padCream', '#d9d3c0', 0.45); std('screwBlack', '#2b2c2f', 0.45, 0.6); std('wireGreen', '#2f8a4e', 0.5); std('brass', '#c9a24a', 0.3, 0.9); std('cardA', '#6f7893', 0.55); std('cardB', '#6f7893', 0.55);
  std('jewel', '#050506', 0.06, 0.2); std('lens', '#9fb6ff', 0.05, 0.2, { transparent: true, opacity: 0.8 });
  std('steel', '#b3b5b2', 0.36, 0.92); std('steelDull', '#b4b6b2', 0.48, 0.85); std('aluminium', '#d6d8da', 0.34, 0.9); std('screw', '#c8b678', 0.32, 0.9); std('screwShade', '#6f6238', 0.5, 0.75); std('screwDark', '#5a5b60', 0.4, 0.85); std('chrome', '#e8eaec', 0.12, 1); std('copper', '#b8703f', 0.35, 0.9); std('gold', '#d8b04a', 0.3, 0.9); std('spring', '#b9bcc0', 0.3, 0.9, { side: THREE.DoubleSide });
  std('pcb', '#07482a', 0.42, 0.05); std('pcbDark', '#063a22', 0.42, 0.05); std('pcbBrown', '#b0713a', 0.6); std('pcbBlack', '#15171a', 0.4); std('pico', '#074d33', 0.4, 0.05);
  std('chip', '#1b1c1f', 0.55); std('ceramic', '#cfcac0', 0.6); std('lid', '#bfc1c0', 0.35, 0.8); std('tin', '#d3d5d6', 0.3, 0.9); std('solder', '#cfd2d4', 0.28, 0.9); std('capBody', '#b89a72', 0.6); std('resistor', '#1a1a1c', 0.5); std('blueCoil', '#3f6ea8', 0.5); std('paste', '#8f9499', 0.8);
  std('ribbon', '#e4e3dc', 0.55, 0, { side: THREE.DoubleSide }); std('ribbonOrange', '#a8502a', 0.45, 0, { side: THREE.DoubleSide }); std('wireRed', '#c4202a', 0.5); std('wireBlack', '#18181a', 0.6); std('wireGrey', '#8d8f92', 0.6); std('wireBlue', '#2b5fae', 0.5);
  std('flex', '#b8661a', 0.36, 0.05, { side: THREE.DoubleSide }); std('printed', '#1b1c1e', 0.8); std('printSd2sp2', '#a7abb8', 0.5, 0.25); std('printEth2sp1', '#a7abb8', 0.5, 0.25); std('clear', '#e6edf2', 0.12, 0, { transparent: true, opacity: 0.42 }); std('ledLink', '#4f9a52', 0.35, 0, { emissive: '#35ff5a', emissiveIntensity: 0 }); std('ledData', '#c9b23c', 0.35, 0, { emissive: '#ffc21a', emissiveIntensity: 0 });
  std('flexBlack', '#101013', 0.62, 0, { envMapIntensity: 0.6, side: THREE.DoubleSide });
  std('led', '#e08a1e', 0.3, 0, { emissive: '#ff8a10', emissiveIntensity: 0 }); std('ledGreen', '#c8d8c8', 0.3, 0, { emissive: '#35ff5a', emissiveIntensity: 0 }); std('discFace', '#e9eaec', 0.2, 0.35); std('discRing', '#cfd4de', 0.08, 0.7);
  flat('silk', '#d9cf5c'); flat('silkWhite', '#f2f2ee'); flat('padInk', '#c9ccd2', 0.5); flat('inkOlive', '#8a8a2c', 0.6); flat('padGold', '#cfa94e', 0.35, 0.8); flat('padFlux', '#c9a24a', 0.4); flat('padCarbon', '#1a1b1d', 0.7); flat('mask', '#8f8128', 0.5); flat('trace', '#0f6a3a', 0.4); flat('traceDark', '#0a5630', 0.4); flat('pad', '#cdb25a', 0.32, 0.85); flat('padTin', '#d4d6d7', 0.3, 0.9); flat('flexBlackTrace', '#1f1f25', 0.6); flat('flexTrace', '#8f4a10', 0.4, 0.2); flat('flexPad', '#e6bd58', 0.28, 0.9); flat('flexMesh', '#994d14', 0.45, 0.1);
  flat('shade', '#000000', 1, 0, { transparent: true, opacity: 0.74, depthWrite: false, side: THREE.FrontSide }); // the darkness inside a deep opening
  flat('sticker', '#ecebe6', 0.7); flat('label', '#3a3c44', 0.6); flat('ink', '#e9eaec', 0.6); flat('inkGrey', '#8b8e96', 0.6); flat('inkDark', '#26272b', 0.7); flat('embossDark', '#08080a', 0.7, 0, { transparent: true, opacity: 0.62 }); flat('wireBlueFlat', '#3a55b8', 0.6); flat('emboss', '#1b1c21', 0.7); for (const k of INKED) flat(`${k}Ink`, '#000000', 0.7); flat('chipInk', '#b9bcbf', 0.7); flat('chipInkDark', '#4a4844', 0.8); flat('seam', '#000000', 0.95, 0, { transparent: true, opacity: 0.6 }); flat('blueInk', '#5db6d6', 0.6);
  for (const k in M) M[k].name = k;
  setCase(M, caseColour); for (const k in KITS) setKit(M, k, caseColour); return M;
}
/** The colours Laser Bear prints its two adapters in, each under the console colour it is sold to go with. The shop says purple and silver are close to Indigo and Platinum, not exact. Shades are judged from the product photos. */
export const PRINTS = {
  indigo: { name: 'Purple', shell: '#6a3fb0', metal: 0, rough: 0.55 },
  black: { name: 'Black', shell: '#222224', metal: 0, rough: 0.7 },
  platinum: { name: 'Silver', shell: '#a7abb8', metal: 0.25, rough: 0.5 },
  spice: { name: 'Orange', shell: '#cc6a0c', metal: 0, rough: 0.55 },
};
/** Colours the wired controller was sold in on its own, besides the four that came with a console. */
const PAD_COLOURS = { ...CASES, emerald: { name: 'Emerald Blue', shell: '#12a9b8', metal: 0, rough: 0.42 }, white: { name: 'White', shell: '#cfd0d2', metal: 0, rough: 0.42 } };
/** The three official memory card sizes, each in its own colour. */
const CARD_SIZES = { grey: { name: '59 blocks, grey', shell: '#6f7893', metal: 0, rough: 0.55 }, black: { name: '251 blocks, black', shell: '#1d1e21', metal: 0, rough: 0.55 }, white: { name: '1019 blocks, white', shell: '#cbccce', metal: 0, rough: 0.55 } };
/** Everything that plugs in: the material each is made of, and the colours it comes in. The Game Boy Player came in the console's own four. own: its colour has nothing to do with the console's. */
export const KITS = { controller: { material: 'padShell', colours: PAD_COLOURS }, wavebird: { material: 'wavebird', colours: { grey: { name: 'Light grey', shell: '#9296a0', metal: 0, rough: 0.5 }, platinum: { ...CASES.platinum } } }, 'memory-card-a': { material: 'cardA', colours: CARD_SIZES, own: true }, 'memory-card-b': { material: 'cardB', colours: CARD_SIZES, own: true }, sd2sp2: { material: 'printSd2sp2', colours: PRINTS }, eth2sp1: { material: 'printEth2sp1', colours: PRINTS }, gbplayer: { material: 'player', colours: Object.fromEntries(Object.entries(CASES).map(([k, c]) => [k, { ...c, rough: c.rough + 0.08 }])) } };
/** Recolour one of KITS. */
export function setKit(M, kit, name) { const { material, colours } = KITS[kit], c = colours[name] || Object.values(colours)[0], m = M[material]; m.color.set(c.shell); m.metalness = c.metal; m.roughness = c.rough; M[`${material}Ink`]?.color.set(inkOn(c.shell)); }
/** Recolour the case. Accepts a name from CASES. */
export function setCase(M, name) { const c = CASES[name] || CASES.indigo; M.shell.color.set(c.shell); M.shellInner.color.set(c.shell).multiplyScalar(0.3); M.shellInk.color.set(inkOn(c.shell)); M.shell.metalness = c.metal; M.shell.roughness = c.rough; M.rearPlastic.color.set(c.rear || c.shell); M.rearPlastic.metalness = c.metal; M.front.color.set(c.front); M.door.color.set(c.door); M.button.color.set(c.button); M.button2.color.set(c.shell); M.button2.metalness = c.metal; M.button2.roughness = c.rough; }
