import { Album, Asset, AssetField, Query } from 'expo-media-library';

// 앱에서 찍은 사진을 모아 두는 폰 앨범 이름
const ALBUM = 'AngleMate';

/** 사진(file:// 주소)을 폰 앨범의 'AngleMate' 앨범에 저장한다. 앨범이 없으면 만든다 */
export async function savePhotoToAlbum(uri: string): Promise<void> {
  const album = await Album.get(ALBUM);
  if (album) {
    await Asset.create(uri, album);
  } else {
    const asset = await Asset.create(uri);
    await Album.create(ALBUM, [asset], true);
  }
}

/** 'AngleMate' 앨범의 사진 주소 (최신순). 앨범이 없거나 권한이 없으면 빈 목록 */
export async function listAlbumPhotos(limit = 120): Promise<string[]> {
  try {
    const album = await Album.get(ALBUM);
    if (!album) return [];
    const assets = await new Query()
      .album(album)
      .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
      .limit(limit)
      .exe();
    return await Promise.all(assets.map((a) => a.getUri()));
  } catch (e) {
    if (__DEV__) console.warn('[album]', e);
    return [];
  }
}
