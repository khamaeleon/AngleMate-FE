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
          let pixelBuffer = CMSampleBufferGetImageBuffer(nativeFrame.sampleBuffer) else { return nil }

    // 세로 촬영 기준 후면 카메라 버퍼는 오른쪽으로 누워 있다 → .right 로 돌려서 분석
    let request = VNGenerateObjectnessBasedSaliencyImageRequest()
    let handler = VNImageRequestHandler(cvPixelBuffer: pixelBuffer, orientation: .right)
    let uprightWidth = Double(CVPixelBufferGetHeight(pixelBuffer))
    let uprightHeight = Double(CVPixelBufferGetWidth(pixelBuffer))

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
}
