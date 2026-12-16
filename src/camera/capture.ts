import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { getPermissionsAsync, requestPermissionsAsync, type PermissionResponse } from 'expo-media-library';
import { ASPECTS, cropRectForImage, type AspectKey } from '../core/frame';
import { savePhotoToAlbum } from '../photos/album';

export class PhotoPermissionError extends Error {}

// '일부만 허용'이어도 앱이 만든 사진은 저장하고 다시 볼 수 있다. 이미 허용됐으면 다시 묻지 않는다.
const canSave = (p: PermissionResponse) => p.granted || p.accessPrivileges === 'limited';

/**
 * VisionCamera 가 저장한 임시 파일(3:4 원본)을 선택한 비율로 가운데 자르고 'AngleMate' 앨범에 저장한다.
 * 앱에서 찍은 사진을 다시 보여주려면 읽기 권한도 필요해서 쓰기 전용(writeOnly)이 아니라 전체 권한을 요청한다.
 * 프리뷰 가이드와 같은 fitAspect 계산을 쓰므로 가이드 위치와 결과물이 일치한다.
 */
export async function saveCapturedPhoto(filePath: string, aspect: AspectKey): Promise<string> {
  if (!canSave(await getPermissionsAsync(false, ['photo'])) && !canSave(await requestPermissionsAsync(false, ['photo']))) {
    throw new PhotoPermissionError('photo library permission denied');
  }

  let uri = filePath.startsWith('file://') ? filePath : `file://${filePath}`;

  if (aspect !== '3:4') {
    // EXIF 회전이 반영된 실제 가로·세로를 얻기 위해 한 번 렌더링한다.
    const probe = await ImageManipulator.manipulate(uri).renderAsync();
    const crop = cropRectForImage({ width: probe.width, height: probe.height }, ASPECTS[aspect]);
    probe.release();

    const image = await ImageManipulator.manipulate(uri)
      .crop({ originX: crop.x, originY: crop.y, width: crop.width, height: crop.height })
      .renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.95 });
    image.release();
    uri = saved.uri;
  }

  await savePhotoToAlbum(uri);
  return uri;
}
