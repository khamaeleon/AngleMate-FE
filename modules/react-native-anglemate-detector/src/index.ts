import { NitroModules } from 'react-native-nitro-modules'
import type { SubjectDetector } from './specs/SubjectDetector.nitro'

export type { DetectedSubject, SubjectDetector } from './specs/SubjectDetector.nitro'

/** 네이티브 모듈이 빌드에 없으면(재빌드 전 등) null */
export function createSubjectDetector(): SubjectDetector | null {
  try {
    return NitroModules.createHybridObject<SubjectDetector>('SubjectDetector')
  } catch {
    return null
  }
}
