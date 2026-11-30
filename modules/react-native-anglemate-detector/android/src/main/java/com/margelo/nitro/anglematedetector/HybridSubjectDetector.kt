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
 * ML Kit 객체 검출(스트림 모드, 가장 눈에 띄는 사물 1개)로 피사체 위치를 찾는다.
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

    val objects = try {
      Tasks.await(detector.process(InputImage.fromMediaImage(media, rotation)), 500, TimeUnit.MILLISECONDS)
    } catch (e: Exception) {
      return null
    }

    val box = objects.firstOrNull()?.boundingBox
      ?: return DetectedSubject(false, 0.0, 0.0, 0.0, 0.0, uprightWidth.toDouble(), uprightHeight.toDouble())

    val w = uprightWidth.toDouble()
    val h = uprightHeight.toDouble()
    return DetectedSubject(
      true,
      box.left / w,
      box.top / h,
      box.width() / w,
      box.height() / h,
      w,
      h,
    )
  }
}
