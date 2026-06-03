import AppKit
import CoreGraphics
import Foundation

struct RGB {
  let r: CGFloat
  let g: CGFloat
  let b: CGFloat
}

let projectRoot = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)

let navy = RGB(r: 0.043, g: 0.125, b: 0.220)
let navyDeep = RGB(r: 0.025, g: 0.070, b: 0.130)
let blue = RGB(r: 0.184, g: 0.471, b: 0.784)
let blueLight = RGB(r: 0.431, g: 0.651, b: 0.894)
let white = RGB(r: 0.965, g: 0.982, b: 0.996)

func cgColor(_ rgb: RGB, alpha: CGFloat = 1) -> CGColor {
  CGColor(red: rgb.r, green: rgb.g, blue: rgb.b, alpha: alpha)
}

func nsColor(_ rgb: RGB, alpha: CGFloat = 1) -> NSColor {
  NSColor(calibratedRed: rgb.r, green: rgb.g, blue: rgb.b, alpha: alpha)
}

func gradient(_ colors: [RGB], alphas: [CGFloat]? = nil) -> CGGradient {
  let cgColors = colors.enumerated().map { index, rgb in
    cgColor(rgb, alpha: alphas?[index] ?? 1)
  } as CFArray
  return CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: cgColors, locations: nil)!
}

func writePNG(
  path: String,
  size: Int,
  alpha: Bool,
  draw: (CGContext, CGFloat) -> Void
) throws {
  let colorSpace = CGColorSpaceCreateDeviceRGB()
  let bitmapInfo = alpha
    ? CGImageAlphaInfo.premultipliedLast.rawValue
    : CGImageAlphaInfo.noneSkipLast.rawValue

  guard let context = CGContext(
    data: nil,
    width: size,
    height: size,
    bitsPerComponent: 8,
    bytesPerRow: size * 4,
    space: colorSpace,
    bitmapInfo: bitmapInfo
  ) else {
    throw NSError(domain: "BrandAssets", code: 1, userInfo: [NSLocalizedDescriptionKey: "Could not create bitmap context"])
  }

  context.setAllowsAntialiasing(true)
  context.setShouldAntialias(true)

  if alpha {
    context.clear(CGRect(x: 0, y: 0, width: size, height: size))
  }

  context.saveGState()
  context.translateBy(x: 0, y: CGFloat(size))
  context.scaleBy(x: 1, y: -1)
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(cgContext: context, flipped: true)
  draw(context, CGFloat(size))
  NSGraphicsContext.restoreGraphicsState()
  context.restoreGState()

  guard let image = context.makeImage() else {
    throw NSError(domain: "BrandAssets", code: 2, userInfo: [NSLocalizedDescriptionKey: "Could not create CGImage"])
  }

  let rep = NSBitmapImageRep(cgImage: image)
  guard let data = rep.representation(using: .png, properties: [:]) else {
    throw NSError(domain: "BrandAssets", code: 3, userInfo: [NSLocalizedDescriptionKey: "Could not encode PNG"])
  }

  let url = projectRoot.appendingPathComponent(path)
  try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
  try data.write(to: url)
}

func fillGradient(_ context: CGContext, rect: CGRect, colors: [RGB]) {
  context.saveGState()
  context.clip(to: rect)
  context.drawLinearGradient(
    gradient(colors),
    start: CGPoint(x: rect.minX, y: rect.minY),
    end: CGPoint(x: rect.maxX, y: rect.maxY),
    options: []
  )
  context.restoreGState()
}

func drawRoundedGradient(_ context: CGContext, rect: CGRect, radius: CGFloat, colors: [RGB]) {
  context.saveGState()
  let path = CGPath(
    roundedRect: rect,
    cornerWidth: radius,
    cornerHeight: radius,
    transform: nil
  )
  context.addPath(path)
  context.clip()
  context.drawLinearGradient(
    gradient(colors),
    start: CGPoint(x: rect.minX, y: rect.minY),
    end: CGPoint(x: rect.maxX, y: rect.maxY),
    options: []
  )
  context.restoreGState()
}

func drawCenteredText(
  _ text: String,
  in rect: CGRect,
  fontName: String,
  fallbackSize: CGFloat,
  color: NSColor,
  kern: CGFloat = 0
) {
  let font = NSFont(name: fontName, size: fallbackSize) ?? NSFont.boldSystemFont(ofSize: fallbackSize)
  let paragraph = NSMutableParagraphStyle()
  paragraph.alignment = .center
  let attributes: [NSAttributedString.Key: Any] = [
    .font: font,
    .foregroundColor: color,
    .paragraphStyle: paragraph,
    .kern: kern
  ]
  let attributed = NSAttributedString(string: text, attributes: attributes)
  let size = attributed.size()
  let textRect = CGRect(
    x: rect.midX - size.width / 2,
    y: rect.midY - size.height / 2,
    width: size.width,
    height: size.height
  )
  attributed.draw(in: textRect)
}

func drawMark(_ context: CGContext, box: CGRect, rounded: Bool) {
  let radius = rounded ? box.width * 0.23 : box.width / 2
  drawRoundedGradient(context, rect: box, radius: radius, colors: [blue, blueLight])

  context.setStrokeColor(cgColor(white, alpha: 0.34))
  context.setLineWidth(box.width * 0.024)
  context.strokeEllipse(in: box.insetBy(dx: box.width * 0.10, dy: box.height * 0.10))

  context.setStrokeColor(cgColor(white, alpha: 0.42))
  context.setLineWidth(box.width * 0.020)
  context.move(to: CGPoint(x: box.minX + box.width * 0.18, y: box.midY))
  context.addLine(to: CGPoint(x: box.maxX - box.width * 0.18, y: box.midY))
  context.strokePath()

  context.move(to: CGPoint(x: box.midX, y: box.minY + box.height * 0.15))
  context.addLine(to: CGPoint(x: box.midX, y: box.maxY - box.height * 0.15))
  context.strokePath()

  let arcCenter = CGPoint(x: box.midX, y: box.midY + box.height * 0.05)
  context.setStrokeColor(cgColor(white, alpha: 0.58))
  context.setLineCap(.round)
  for radiusFactor in [0.33, 0.23, 0.13] {
    context.setLineWidth(box.width * 0.028)
    context.addArc(
      center: arcCenter,
      radius: box.width * CGFloat(radiusFactor),
      startAngle: CGFloat.pi * 1.12,
      endAngle: CGFloat.pi * 1.88,
      clockwise: false
    )
    context.strokePath()
  }

  context.setFillColor(cgColor(white))
  context.fillEllipse(in: CGRect(
    x: box.midX - box.width * 0.035,
    y: box.midY + box.height * 0.145,
    width: box.width * 0.07,
    height: box.width * 0.07
  ))

  drawCenteredText(
    "S",
    in: box.offsetBy(dx: 0, dy: box.height * 0.06),
    fontName: "AvenirNext-Heavy",
    fallbackSize: box.width * 0.55,
    color: nsColor(white),
    kern: 0
  )
}

func drawIcon(_ context: CGContext, size: CGFloat) {
  fillGradient(context, rect: CGRect(x: 0, y: 0, width: size, height: size), colors: [navyDeep, navy])

  context.setFillColor(cgColor(blueLight, alpha: 0.12))
  context.fillEllipse(in: CGRect(x: size * 0.58, y: -size * 0.08, width: size * 0.55, height: size * 0.55))
  context.setFillColor(cgColor(blue, alpha: 0.10))
  context.fillEllipse(in: CGRect(x: -size * 0.18, y: size * 0.60, width: size * 0.52, height: size * 0.52))

  let box = CGRect(x: size * 0.17, y: size * 0.17, width: size * 0.66, height: size * 0.66)
  drawMark(context, box: box, rounded: true)
}

func drawTransparentMark(_ context: CGContext, size: CGFloat) {
  let box = CGRect(x: size * 0.15, y: size * 0.15, width: size * 0.70, height: size * 0.70)
  drawMark(context, box: box, rounded: true)
}

func drawSplash(_ context: CGContext, size: CGFloat) {
  let markBox = CGRect(x: size * 0.31, y: size * 0.20, width: size * 0.38, height: size * 0.38)
  drawMark(context, box: markBox, rounded: true)

  drawCenteredText(
    "SATEVA",
    in: CGRect(x: 0, y: size * 0.61, width: size, height: size * 0.10),
    fontName: "AvenirNext-Heavy",
    fallbackSize: size * 0.078,
    color: nsColor(white),
    kern: size * 0.010
  )
  drawCenteredText(
    "Mobile",
    in: CGRect(x: 0, y: size * 0.70, width: size, height: size * 0.07),
    fontName: "AvenirNext-DemiBold",
    fallbackSize: size * 0.038,
    color: nsColor(blueLight),
    kern: size * 0.004
  )
}

let splashDensities: [(String, Int)] = [
  ("android/app/src/main/res/drawable-mdpi/splashscreen_logo.png", 288),
  ("android/app/src/main/res/drawable-hdpi/splashscreen_logo.png", 432),
  ("android/app/src/main/res/drawable-xhdpi/splashscreen_logo.png", 576),
  ("android/app/src/main/res/drawable-xxhdpi/splashscreen_logo.png", 864),
  ("android/app/src/main/res/drawable-xxxhdpi/splashscreen_logo.png", 1152)
]

let launcherDensities: [(String, Int)] = [
  ("android/app/src/main/res/mipmap-mdpi/ic_launcher_sateva.png", 48),
  ("android/app/src/main/res/mipmap-hdpi/ic_launcher_sateva.png", 72),
  ("android/app/src/main/res/mipmap-xhdpi/ic_launcher_sateva.png", 96),
  ("android/app/src/main/res/mipmap-xxhdpi/ic_launcher_sateva.png", 144),
  ("android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_sateva.png", 192),
  ("android/app/src/main/res/mipmap-mdpi/ic_launcher_sateva_round.png", 48),
  ("android/app/src/main/res/mipmap-hdpi/ic_launcher_sateva_round.png", 72),
  ("android/app/src/main/res/mipmap-xhdpi/ic_launcher_sateva_round.png", 96),
  ("android/app/src/main/res/mipmap-xxhdpi/ic_launcher_sateva_round.png", 144),
  ("android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_sateva_round.png", 192)
]

try writePNG(path: "assets/sateva-icon.png", size: 1024, alpha: false, draw: drawIcon)
try writePNG(path: "assets/sateva-mark.png", size: 1024, alpha: true, draw: drawTransparentMark)
try writePNG(path: "assets/sateva-splash.png", size: 1024, alpha: true, draw: drawSplash)
try writePNG(path: "assets/sateva-adaptive-icon.png", size: 1024, alpha: true, draw: drawTransparentMark)
try writePNG(path: "ios/SatevaMobile/Images.xcassets/AppIcon.appiconset/App-Icon-1024x1024@1x.png", size: 1024, alpha: false, draw: drawIcon)
try writePNG(path: "ios/SatevaMobile/Images.xcassets/SplashScreenLegacy.imageset/image.png", size: 1024, alpha: true, draw: drawSplash)
try writePNG(path: "ios/SatevaMobile/Images.xcassets/SplashScreenLegacy.imageset/image@2x.png", size: 1024, alpha: true, draw: drawSplash)
try writePNG(path: "ios/SatevaMobile/Images.xcassets/SplashScreenLegacy.imageset/image@3x.png", size: 1024, alpha: true, draw: drawSplash)

for (path, size) in splashDensities {
  try writePNG(path: path, size: size, alpha: true, draw: drawSplash)
}

for (path, size) in launcherDensities {
  try writePNG(path: path, size: size, alpha: false, draw: drawIcon)
}
