// Usage: swift pdf-pages.swift file.pdf prefix
// Writes prefix-1.png, prefix-2.png, … and prints the page count. Used by capture.cjs.
import Foundation
import ImageIO
import PDFKit

let arguments = CommandLine.arguments
guard let document = PDFDocument(url: URL(fileURLWithPath: arguments[1])) else { exit(1) }
let scale: CGFloat = 1.5
for index in 0..<document.pageCount {
  let page = document.page(at: index)!
  let box = page.bounds(for: .mediaBox)
  let context = CGContext(data: nil, width: Int(box.width * scale), height: Int(box.height * scale), bitsPerComponent: 8,
    bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  context.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
  context.fill(CGRect(x: 0, y: 0, width: box.width * scale, height: box.height * scale))
  context.scaleBy(x: scale, y: scale)
  page.draw(with: .mediaBox, to: context)
  let url = URL(fileURLWithPath: "\(arguments[2])-\(index + 1).png") as CFURL
  let destination = CGImageDestinationCreateWithURL(url, "public.png" as CFString, 1, nil)!
  CGImageDestinationAddImage(destination, context.makeImage()!, nil)
  CGImageDestinationFinalize(destination)
}
print(document.pageCount)
