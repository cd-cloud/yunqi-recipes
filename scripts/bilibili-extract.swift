import Foundation
import AVFoundation
import Vision
import AppKit

// 用法:
//   swift scripts/bilibili-extract.swift <video.mp4> <output_dir> [关键帧秒数...]
// 功能:
//   1. 使用 macOS Vision OCR 识别视频底部硬字幕，输出去重后的 subtitles.txt
//   2. 按指定秒数截取原始帧 frame_<sec>.jpg，并自动裁去顶部水印与底部字幕条生成 clean_<sec>.jpg

let args = CommandLine.arguments
guard args.count >= 3 else {
    print("Usage: swift scripts/bilibili-extract.swift <video.mp4> <output_dir> [seconds...]")
    exit(1)
}

let videoPath = args[1]
let outputDir = args[2]
let frameTimes = args.dropFirst(3).compactMap(Double.init)

try FileManager.default.createDirectory(atPath: outputDir, withIntermediateDirectories: true)

let asset = AVURLAsset(url: URL(fileURLWithPath: videoPath))
let durationSec = CMTimeGetSeconds(asset.duration)
let generator = AVAssetImageGenerator(asset: asset)
generator.appliesPreferredTrackTransform = true
generator.requestedTimeToleranceBefore = CMTime(seconds: 0.2, preferredTimescale: 600)
generator.requestedTimeToleranceAfter = CMTime(seconds: 0.2, preferredTimescale: 600)

func recognizeText(in image: CGImage) -> [String] {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.recognitionLanguages = ["zh-Hans", "en-US"]
    request.usesLanguageCorrection = true
    do {
        try VNImageRequestHandler(cgImage: image, options: [:]).perform([request])
        return (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }
    } catch {
        return []
    }
}

func saveJPEG(_ image: CGImage, to path: String, quality: Double = 0.86) {
    let rep = NSBitmapImageRep(cgImage: image)
    if let data = rep.representation(using: .jpeg, properties: [.compressionFactor: quality]) {
        try? data.write(to: URL(fileURLWithPath: path))
    }
}

for t in frameTimes where t >= 0 && t <= durationSec {
    if let frame = try? generator.copyCGImage(at: CMTime(seconds: t, preferredTimescale: 600), actualTime: nil) {
        let w = frame.width
        let h = frame.height
        let tag = String(format: "%05.1f", t)
        saveJPEG(frame, to: "\(outputDir)/frame_\(tag).jpg")

        let cleanRect = CGRect(x: 0, y: Int(Double(h) * 0.12), width: w, height: Int(Double(h) * 0.66))
        if let clean = frame.cropping(to: cleanRect) {
            saveJPEG(clean, to: "\(outputDir)/clean_\(tag).jpg")
        }
        print("Saved frame at \(tag)s")
    }
}

var lastLine = ""
var lines: [String] = []
var t = 0.0
while t < durationSec {
    if let full = try? generator.copyCGImage(at: CMTime(seconds: t, preferredTimescale: 600), actualTime: nil) {
        let w = full.width
        let h = full.height
        let subRect = CGRect(x: 0, y: Int(Double(h) * 0.74), width: w, height: Int(Double(h) * 0.26))
        if let subImage = full.cropping(to: subRect) {
            let text = recognizeText(in: subImage).joined(separator: " ").trimmingCharacters(in: .whitespacesAndNewlines)
            if !text.isEmpty && text != lastLine {
                lines.append(String(format: "[%02d:%02d] %@", Int(t) / 60, Int(t) % 60, text))
                lastLine = text
            }
        }
    }
    t += 1.8
}

let subtitlePath = "\(outputDir)/subtitles.txt"
try lines.joined(separator: "\n").write(toFile: subtitlePath, atomically: true, encoding: .utf8)
print("Saved \(lines.count) subtitle lines to \(subtitlePath)")
