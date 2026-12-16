import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesContent = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('firestore.rules includes default-deny catch-all and rules_version 2', () => {
  assert.match(rulesContent, /rules_version\s*=\s*'2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write:\s*if false;\s*\}/);
});

test('firestore.rules defines validation helpers and enforces email_verified on writes', () => {
  assert.match(rulesContent, /function isValidWorkspace\(/);
  assert.match(rulesContent, /function isValidPrivateInfo\(/);
  assert.match(rulesContent, /function isValidSessionLog\(/);
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
});

test('firestore.rules matches every collection declared in firebase-blueprint.json', () => {
  assert.ok(blueprint.firestore['/users/{userId}']);
  assert.ok(blueprint.firestore['/users/{userId}/private/{docId}']);
  assert.ok(blueprint.firestore['/users/{userId}/logs/{logId}']);
  assert.match(rulesContent, /match \/users\/\{userId\}/);
  assert.match(rulesContent, /match \/private\/\{docId\}/);
  assert.match(rulesContent, /match \/logs\/\{logId\}/);
});

test('firestore.rules enforces list query owner check and bounded arrays', () => {
  assert.match(rulesContent, /allow list:[\s\S]*resource\.data\.uid == request\.auth\.uid/);
  assert.match(rulesContent, /memorizedSurahIds\.size\(\) <= 114/);
  assert.match(rulesContent, /memorizedJuzIds\.size\(\) <= 30/);
  assert.match(rulesContent, /notes\.size\(\) <= 300/);
});
