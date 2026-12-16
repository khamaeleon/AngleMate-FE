import type { HybridObject } from 'react-native-nitro-modules'
import type { Frame } from 'react-native-vision-camera'

/**
 * 한 번의 검출 결과. 좌표는 출력 방향으로 돌린(upright) 프레임 기준 0~1.
 * 프레임의 orientation·isMirrored 를 반영하므로 프리뷰에 보이는 그대로다 (전면 카메라는 좌우 반전된 화면 기준).
 * found=false 면 이번에 사물을 찾지 못한 것 (x..height 는 0).
 */
export interface DetectedSubject {
  found: boolean
  x: number
  y: number
  width: number
  height: number
  /** upright 프레임 크기(px). 앱에서 사진 좌표로 바꿀 때 비율로 쓴다 */
  frameWidth: number
  frameHeight: number
}

export interface SubjectDetector
  extends HybridObject<{ ios: 'swift'; android: 'kotlin' }> {
  /**
   * 프레임에서 가장 눈에 띄는 사물 하나를 찾는다.
   * 최소 간격(minIntervalMs)보다 빨리 불리면 검출을 건너뛰고 undefined 를 돌려준다.
   */
  detect(frame: Frame, minIntervalMs: number): DetectedSubject | undefined
}
