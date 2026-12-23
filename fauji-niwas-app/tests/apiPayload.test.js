import test from 'node:test';
import assert from 'node:assert/strict';
import { pruneFirestorePayload } from '../src/services/api/apiClient.js';

test('pruneFirestorePayload strips null, undefined, empty strings, empty arrays, and omitted keys', () => {
  const input = {
    name: '2BHK Kirkee',
    price: 0,
    verified: false,
    emptyStr: '',
    missing: undefined,
    nullVal: null,
    emptyArr: [],
    mediaUrls: ['https://example.com/a.webp'],
    _collection: 'rentals',
  };

  const result = pruneFirestorePayload(input, ['_collection']);

  assert.deepEqual(result, {
    name: '2BHK Kirkee',
    price: 0,
    verified: false,
    mediaUrls: ['https://example.com/a.webp'],
  });
});

test('pruneFirestorePayload handles invalid/non-object inputs safely', () => {
  assert.deepEqual(pruneFirestorePayload(null), {});
  assert.deepEqual(pruneFirestorePayload(undefined), {});
});
