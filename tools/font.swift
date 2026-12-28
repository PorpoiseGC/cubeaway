// Draws the letters and button pictures the console uses into data/font.bin. Run on a Mac: swift tools/font.swift
// Inter is by The Inter Project Authors, under the SIL Open Font License 1.1 (see THIRD-PARTY.txt). The layout of the file is described in source/font.h.
import AppKit
let W = 512, H = 256, names = [(size: 19.0, weight: 560.0), (size: 29.0, weight: 680.0)]
let ctx = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: 0)!
ctx.setFillColor(gray: 0, alpha: 1); ctx.fill(CGRect(x: 0, y: 0, width: W, height: H)); ctx.setFillColor(gray: 1, alpha: 1); ctx.setStrokeColor(gray: 1, alpha: 1); ctx.setAllowsFontSmoothing(false)
var x = 1, y = 1, row = 0
func cell(_ w: Int, _ h: Int) -> (Int, Int) { if x + w + 1 > W { x = 1; y += row + 1; row = 0 }; let at = (x, y); x += w + 1; row = max(row, h); precondition(y + h < H, "the atlas is full"); return at }
var out = Data(); func u16(_ v: Int) { let b = UInt16(bitPattern: Int16(clamping: v)); out.append(UInt8(b >> 8)); out.append(UInt8(b & 255)) }
var table: [[Int]] = [], heads: [[Int]] = []
let codes = Array(32...126) + [176, 215, 233]
for n in names {
  let d = NSFontDescriptor(fontAttributes: [.family: "Inter", NSFontDescriptor.AttributeName(rawValue: kCTFontVariationAttribute as String): [0x77676874: n.weight, 0x6f70737a: min(32, n.size)]]); guard let font = NSFont(descriptor: d, size: n.size), font.familyName == "Inter" else { fatalError("Install the Inter font first") }
  let f = font as CTFont; heads.append([Int((CTFontGetAscent(f)).rounded()), Int((CTFontGetAscent(f) + CTFontGetDescent(f)).rounded())])
  for c in 32...255 {
    guard codes.contains(c) else { table.append([0, 0, 0, 0, 0, 0, 0]); continue }
    var ch = UniChar(c), g = CGGlyph(0); CTFontGetGlyphsForCharacters(f, &ch, &g, 1); var adv = CGSize.zero; CTFontGetAdvancesForGlyphs(f, .horizontal, &g, &adv, 1); let b = CTFontGetBoundingRectsForGlyphs(f, .horizontal, &g, nil, 1)
    if b.width < 0.1 { table.append([0, 0, 0, 0, 0, 0, Int((adv.width * 64).rounded())]); continue }
    let x0 = Int(floor(b.minX)) - 1, y0 = Int(floor(b.minY)) - 1, w = Int(ceil(b.maxX)) + 1 - x0, h = Int(ceil(b.maxY)) + 1 - y0, at = cell(w, h); var p = CGPoint(x: CGFloat(at.0 - x0), y: CGFloat(H - at.1 - h - y0)); CTFontDrawGlyphs(f, &g, &p, 1, ctx)
    table.append([at.0, at.1, w, h, x0, -(y0 + h), Int((adv.width * 64).rounded())])
  }
}
// pictures: white, disc, ring, cross (D-pad), stick, trigger
var pics: [[Int]] = []; func pic(_ w: Int, _ h: Int, _ draw: (CGRect) -> Void) { let at = cell(w, h), r = CGRect(x: at.0, y: H - at.1 - h, width: w, height: h); draw(r); pics.append([at.0, at.1, w, h]) }
func path(_ p: CGPath) { ctx.addPath(p); ctx.fillPath() }
pic(8, 8) { ctx.fill($0) }
pic(28, 28) { ctx.fillEllipse(in: $0.insetBy(dx: 1, dy: 1)) }
pic(28, 28) { ctx.setLineWidth(2.5); ctx.strokeEllipse(in: $0.insetBy(dx: 2.5, dy: 2.5)) }
pic(26, 26) { r in let a = r.insetBy(dx: 1, dy: 1), k = a.width * 0.32; path(CGPath(roundedRect: CGRect(x: a.midX - k / 2, y: a.minY, width: k, height: a.height), cornerWidth: 2, cornerHeight: 2, transform: nil)); path(CGPath(roundedRect: CGRect(x: a.minX, y: a.midY - k / 2, width: a.width, height: k), cornerWidth: 2, cornerHeight: 2, transform: nil)) }
pic(28, 28) { r in ctx.setLineWidth(2); ctx.strokeEllipse(in: r.insetBy(dx: 2, dy: 2)); ctx.fillEllipse(in: r.insetBy(dx: 7.5, dy: 7.5)) }
pic(34, 24) { r in let a = r.insetBy(dx: 1, dy: 1); let p = CGMutablePath(); p.move(to: CGPoint(x: a.minX, y: a.minY)); p.addLine(to: CGPoint(x: a.minX, y: a.midY)); p.addQuadCurve(to: CGPoint(x: a.midX, y: a.maxY), control: CGPoint(x: a.minX, y: a.maxY)); p.addQuadCurve(to: CGPoint(x: a.maxX, y: a.midY), control: CGPoint(x: a.maxX, y: a.maxY)); p.addLine(to: CGPoint(x: a.maxX, y: a.minY)); p.closeSubpath(); path(p) }
u16(W); u16(H); u16(heads.count); u16(pics.count); for h in heads { h.forEach(u16) }; for t in table { t.forEach(u16) }; for p in pics { p.forEach(u16) }
while out.count % 32 != 0 { out.append(0) }
// GX_TF_I4: 8 by 8 blocks of 4-bit pixels
let px = ctx.data!.assumingMemoryBound(to: UInt8.self); for by in stride(from: 0, to: H, by: 8) { for bx in stride(from: 0, to: W, by: 8) { for yy in 0..<8 { for xx in stride(from: 0, to: 8, by: 2) { let a = Int(px[(by + yy) * W + bx + xx]), b = Int(px[(by + yy) * W + bx + xx + 1]); out.append(UInt8(((a * 15 + 127) / 255) << 4 | ((b * 15 + 127) / 255))) } } } }
try! out.write(to: URL(fileURLWithPath: "data/font.bin")); if CommandLine.arguments.contains("--png") { let i = NSBitmapImageRep(cgImage: ctx.makeImage()!); try! i.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "build-bake/font.png")) }
print("data/font.bin: \(out.count) bytes, \(y + row) of \(H) rows used")
