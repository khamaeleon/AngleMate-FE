package com.margelo.nitro.anglematedetector

import android.os.SystemClock
import androidx.annotation.OptIn
import androidx.camera.core.ExperimentalGetImage
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.objects.ObjectDetection
import com.google.mlkit.vision.objects.defaults.ObjectDetectorOptions
import com.margelo.nitro.camera.HybridFrameSpec
import com.margelo.nitro.camera.public.NativeFrame
import java.util.concurrent.TimeUnit

/**
 * ML Kit 객체 검출로 피사체 위치를 찾는다.
 * STREAM_MODE 기본값은 enableMultipleObjects=false 라서 "가장 눈에 띄는 사물 1개"만 돌려준다 (결과는 0~1개).
 * Frame Processor 스레드에서 동기로 호출된다 (메인 스레드 아님).
 */
class HybridSubjectDetector : HybridSubjectDetectorSpec() {
  private val detector = ObjectDetection.getClient(
    ObjectDetectorOptions.Builder()
      .setDetectorMode(ObjectDetectorOptions.STREAM_MODE)
      .build()
  )

  private var lastRunAt = 0L

  @OptIn(ExperimentalGetImage::class)
  override fun detect(frame: HybridFrameSpec, minIntervalMs: Double): DetectedSubject? {
    val now = SystemClock.elapsedRealtime()
    if (now - lastRunAt < minIntervalMs.toLong()) return null
    lastRunAt = now

    val nativeFrame = frame as? NativeFrame ?: return null
    val proxy = nativeFrame.image
    val media = proxy.image ?: return null
    val rotation = proxy.imageInfo.rotationDegrees

    // ML Kit 은 rotation 을 반영한 (upright) 좌표로 박스를 돌려준다
    val uprightWidth = if (rotation == 90 || rotation == 270) media.height else media.width
    val uprightHeight = if (rotation == 90 || rotation == 270) media.width else media.height

    // 결과를 기다리는 동안 이 프레임 스레드가 멈춘다. 검출 간격(minIntervalMs)보다 오래 막지 않도록 제한한다.
    // 시간 안에 못 끝나면 이번 프레임은 건너뛴다(null). 프리뷰·촬영에는 영향 없다.
    val timeoutMs = minIntervalMs.toLong().coerceIn(50L, 300L)
    val objects = try {
      Tasks.await(detector.process(InputImage.fromMediaImage(media, rotation)), timeoutMs, TimeUnit.MILLISECONDS)
    } catch (e: Exception) {
      return null
    }

    val box = objects.firstOrNull()?.boundingBox
      ?: return DetectedSubject(false, 0.0, 0.0, 0.0, 0.0, uprightWidth.toDouble(), uprightHeight.toDouble())

    val w = uprightWidth.toDouble()
    val h = uprightHeight.toDouble()
    // ML Kit 좌표는 반전되지 않은 영상 기준. 출력(프리뷰)이 좌우 반전이면(전면 카메라) 같이 뒤집는다.
    val left = if (frame.isMirrored) w - box.right else box.left.toDouble()
    return DetectedSubject(
      true,
      left / w,
      box.top / h,
      box.width() / w,
      box.height() / h,
      w,
      h,
    )
  }
}
