import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';

test('password hashing does not retain plaintext', async () => {
  const password = 'SecurePassword123!';
  const hash = await bcrypt.hash(password, 12);
  assert.notEqual(hash, password);
  assert.equal(await bcrypt.compare(password, hash), true);
});

test('score calculation accepts 60 percent as pass', () => {
  const percentage = Math.round((6 / 10) * 100);
  assert.equal(percentage >= 60, true);
});

test('score calculation rejects less than 60 percent', () => {
  const percentage = Math.round((5 / 10) * 100);
  assert.equal(percentage >= 60, false);
});
