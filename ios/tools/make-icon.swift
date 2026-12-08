// Draws the 1024 px app icon. Usage: swift tools/make-icon.swift App/Assets.xcassets/AppIcon.appiconset/AppIcon.png
import CoreGraphics
import CoreText
import Foundation
import ImageIO
import UniformTypeIdentifiers

let N = 1024
let cs = CGColorSpace(name: CGColorSpace.sRGB)!
let ctx = CGContext(data: nil, width: N, height: N, bitsPerComponent: 8, bytesPerRow: 0, space: cs, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
func c(_ hex: UInt32, _ a: CGFloat = 1) -> CGColor { CGColor(srgbRed: CGFloat((hex >> 16) & 255) / 255, green: CGFloat((hex >> 8) & 255) / 255, blue: CGFloat(hex & 255) / 255, alpha: a) }
// background: navy with a lighter glow behind the gauge
let grad = CGGradient(colorsSpace: cs, colors: [c(0x1e2a52), c(0x0a0e19)] as CFArray, locations: [0, 1])!
ctx.drawRadialGradient(grad, startCenter: CGPoint(x: 512, y: 470), startRadius: 0, endCenter: CGPoint(x: 512, y: 470), endRadius: 720, options: [.drawsAfterEndLocation])
// checkered band along the bottom
let sq: CGFloat = 64
for row in 0..<2 { for col in 0..<16 where (row + col) % 2 == 0 {
    ctx.setFillColor(c(0xf2f4f8)); ctx.fill(CGRect(x: CGFloat(col) * sq, y: CGFloat(row) * sq + 40, width: sq, height: sq))
} }
ctx.setFillColor(c(0x22252c)); for row in 0..<2 { for col in 0..<16 where (row + col) % 2 == 1 { ctx.fill(CGRect(x: CGFloat(col) * sq, y: CGFloat(row) * sq + 40, width: sq, height: sq)) } }
// gauge arc (yellow) with tick marks
let center = CGPoint(x: 512, y: 470), R: CGFloat = 330
ctx.setLineCap(.round)
ctx.setStrokeColor(c(0x2b3352)); ctx.setLineWidth(70)
ctx.addArc(center: center, radius: R, startAngle: .pi * 1.0 - 0.25, endAngle: 0.25, clockwise: true); ctx.strokePath()
ctx.setStrokeColor(c(0xffcf1a)); ctx.setLineWidth(70)
ctx.addArc(center: center, radius: R, startAngle: .pi * 1.0 - 0.25, endAngle: .pi * 0.28, clockwise: true); ctx.strokePath()
ctx.setStrokeColor(c(0xffffff, 0.9)); ctx.setLineWidth(14)
for k in 0...8 {
    let a = (.pi + 0.25) - CGFloat(k) / 8 * (.pi + 0.5)
    let p0 = CGPoint(x: center.x + cos(a) * (R - 80), y: center.y + sin(a) * (R - 80)), p1 = CGPoint(x: center.x + cos(a) * (R - 125), y: center.y + sin(a) * (R - 125))
    ctx.move(to: p0); ctx.addLine(to: p1); ctx.strokePath()
}
// needle
let na: CGFloat = .pi * 0.33
ctx.setStrokeColor(c(0xff4558)); ctx.setLineWidth(34)
ctx.move(to: center); ctx.addLine(to: CGPoint(x: center.x + cos(na) * (R - 40), y: center.y + sin(na) * (R - 40))); ctx.strokePath()
ctx.setFillColor(c(0xf2f4f8)); ctx.fillEllipse(in: CGRect(x: center.x - 52, y: center.y - 52, width: 104, height: 104))
// an "x²" badge: the maths in the racing
ctx.setFillColor(c(0x39c6ff)); ctx.fillEllipse(in: CGRect(x: 744, y: 196, width: 220, height: 220))
let font = CTFontCreateWithName("SFProRounded-Heavy" as CFString, 120, nil)
let attr = [kCTFontAttributeName as NSAttributedString.Key: font, kCTForegroundColorAttributeName as NSAttributedString.Key: c(0x0a0e19)] as [NSAttributedString.Key: Any]
let line = CTLineCreateWithAttributedString(NSAttributedString(string: "x²", attributes: attr))
let bounds = CTLineGetImageBounds(line, ctx)
ctx.textPosition = CGPoint(x: 854 - bounds.midX, y: 306 - bounds.midY)
CTLineDraw(line, ctx)
let img = ctx.makeImage()!
let out = URL(fileURLWithPath: CommandLine.arguments[1])
let d = CGImageDestinationCreateWithURL(out as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(d, img, nil); CGImageDestinationFinalize(d)
print("icon written")
