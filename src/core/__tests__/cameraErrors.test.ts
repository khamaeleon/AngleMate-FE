import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isTransientCameraError } from '../cameraErrors';

test('zoom cancelled while the camera is not active is transient', () => {
  const e = new Error('androidx.camera.core.CameraControl$OperationCanceledException: Camera is not active.');
  assert.equal(isTransientCameraError(e), true);
});

test('real failures are not hidden', () => {
  assert.equal(isTransientCameraError(new Error('Camera permission denied')), false);
  assert.equal(isTransientCameraError('device/camera-not-found'), false);
});
