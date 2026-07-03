// Renders the app icon: dark editorial base, lime ascending bars (progress + plates).
// Run: swift ios/scripts/make_icon.swift <output.png> <size>
import AppKit

let args = CommandLine.arguments
let outPath = args.count > 1 ? args[1] : "AppIcon.png"
let size = args.count > 2 ? Double(args[2]) ?? 1024 : 1024

let s = CGFloat(size)
let image = NSImage(size: NSSize(width: s, height: s))
image.lockFocus()
guard let ctx = NSGraphicsContext.current?.cgContext else { fatalError() }

// Background: near-black with a very subtle radial lift top-left
ctx.setFillColor(CGColor(red: 0.047, green: 0.047, blue: 0.043, alpha: 1))
ctx.fill(CGRect(x: 0, y: 0, width: s, height: s))

let gradient = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(),
    colors: [CGColor(red: 0.11, green: 0.11, blue: 0.10, alpha: 1),
             CGColor(red: 0.047, green: 0.047, blue: 0.043, alpha: 0)] as CFArray,
    locations: [0, 1])!
ctx.drawRadialGradient(gradient,
    startCenter: CGPoint(x: s * 0.30, y: s * 0.75), startRadius: 0,
    endCenter: CGPoint(x: s * 0.30, y: s * 0.75), endRadius: s * 0.9, options: [])

// Three ascending bars, rounded, lime — with the tallest "breaking through"
let lime = CGColor(red: 200/255, green: 241/255, blue: 53/255, alpha: 1)
let dim  = CGColor(red: 200/255, green: 241/255, blue: 53/255, alpha: 0.28)

let barW = s * 0.148
let gap  = s * 0.075
let baseY = s * 0.235
let startX = (s - (barW * 3 + gap * 2)) / 2

func bar(_ i: Int, height: CGFloat, color: CGColor) {
    let r = CGRect(x: startX + CGFloat(i) * (barW + gap), y: baseY, width: barW, height: height)
    let path = CGPath(roundedRect: r, cornerWidth: barW / 2, cornerHeight: barW / 2, transform: nil)
    ctx.addPath(path)
    ctx.setFillColor(color)
    ctx.fillPath()
}

bar(0, height: s * 0.205, color: dim)
bar(1, height: s * 0.335, color: dim)

// Tallest bar gets a soft lime glow
ctx.setShadow(offset: .zero, blur: s * 0.06, color: CGColor(red: 200/255, green: 241/255, blue: 53/255, alpha: 0.55))
bar(2, height: s * 0.52, color: lime)
ctx.setShadow(offset: .zero, blur: 0, color: nil)

image.unlockFocus()

guard let tiff = image.tiffRepresentation,
      let rep = NSBitmapImageRep(data: tiff),
      let png = rep.representation(using: .png, properties: [:]) else { fatalError("encode failed") }
try! png.write(to: URL(fileURLWithPath: outPath))
print("Wrote \(outPath) @ \(Int(size))px")
