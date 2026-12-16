import AVFoundation
import Foundation
import NitroModules
import Vision
import VisionCamera

/// iOS: Apple Vision 의 객체성 기반 주목 영역(saliency)으로 가장 눈에 띄는 사물을 찾는다.
/// (Android 는 ML Kit. 결과 형태는 같다)
class HybridSubjectDetector: HybridSubjectDetectorSpec {
  private var lastRunAt: TimeInterval = 0

  func detect(frame: any HybridFrameSpec, minIntervalMs: Double) throws -> DetectedSubject? {
    let now = ProcessInfo.processInfo.systemUptime
    if (now - lastRunAt) * 1000 < minIntervalMs { return nil }
    lastRunAt = now

    guard let nativeFrame = frame as? any NativeFrame,
          let sampleBuffer = nativeFrame.sampleBuffer,
          let pixelBuffer = CMSampleBufferGetImageBuffer(sampleBuffer) else { return nil }

    // 버퍼는 센서 방향 그대로 온다. 프레임이 알려주는 회전·반전을 Vision 에 넘기면
    // 결과 좌표가 출력(=프리뷰) 방향 기준이 된다. 전면 카메라의 좌우 반전도 여기서 처리된다.
    let orientation = Self.cgOrientation(frame.orientation, mirrored: frame.isMirrored)
    let request = VNGenerateObjectnessBasedSaliencyImageRequest()
    let handler = VNImageRequestHandler(cvPixelBuffer: pixelBuffer, orientation: orientation)
    let bufferWidth = Double(CVPixelBufferGetWidth(pixelBuffer))
    let bufferHeight = Double(CVPixelBufferGetHeight(pixelBuffer))
    let sideways = frame.orientation == .left || frame.orientation == .right
    let uprightWidth = sideways ? bufferHeight : bufferWidth
    let uprightHeight = sideways ? bufferWidth : bufferHeight

    do { try handler.perform([request]) } catch { return nil }

    guard let observation = request.results?.first,
          let salient = observation.salientObjects?.max(by: { $0.confidence < $1.confidence }) else {
      return DetectedSubject(found: false, x: 0, y: 0, width: 0, height: 0,
                             frameWidth: uprightWidth, frameHeight: uprightHeight)
    }

    // Vision 좌표는 원점이 왼쪽 아래 → 위쪽 기준으로 뒤집는다
    let b = salient.boundingBox
    return DetectedSubject(found: true,
                           x: Double(b.minX),
                           y: Double(1 - b.maxY),
                           width: Double(b.width),
                           height: Double(b.height),
                           frameWidth: uprightWidth,
                           frameHeight: uprightHeight)
  }

  /// VisionCamera 의 CameraOrientation(+반전) → EXIF 방향 (VisionCamera 내부 변환과 같은 규칙)
  private static func cgOrientation(_ o: CameraOrientation, mirrored: Bool) -> CGImagePropertyOrientation {
    switch o {
    case .up: return mirrored ? .upMirrored : .up
    case .down: return mirrored ? .downMirrored : .down
    case .left: return mirrored ? .leftMirrored : .left
    case .right: return mirrored ? .rightMirrored : .right
    }
  }
}
