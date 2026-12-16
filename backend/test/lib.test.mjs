import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
process.env.DATA_KEY = randomBytes(32).toString('hex');
const { chiffrer, dechiffrer, indexEmail, signerJournal } = await import('../src/lib/chiffrement.mjs');
const { verifierPolitique } = await import('../src/lib/mdp.mjs');
const { codePourPas, verifierCodeTotp, pasCourant } = await import('../src/lib/totp.mjs');

test('AES-GCM : aller-retour, et refus d\'un texte déplacé dans une autre ligne', () => {
  const c = chiffrer('Alice', 'candidatures.nom.1'); assert.equal(dechiffrer(c, 'candidatures.nom.1'), 'Alice');
  assert.throws(() => dechiffrer(c, 'candidatures.nom.2')); assert.throws(() => dechiffrer(c.slice(0, -2) + 'AA', 'candidatures.nom.1'));
  assert.notEqual(chiffrer('Alice', 'x'), chiffrer('Alice', 'x'));   // IV aléatoire
});
test('index e-mail : stable, insensible à la casse, sans e-mail en clair', () => {
  assert.equal(indexEmail('A@B.co'), indexEmail(' a@b.CO ')); assert.match(indexEmail('a@b.co'), /^[0-9a-f]{64}$/);
});
test('signature du journal dépend de chaque champ', () => { assert.notEqual(signerJournal(['a', 1]), signerJournal(['a', 2])); });
test('politique de mot de passe', () => {
  assert.ok(verifierPolitique('court')); assert.ok(verifierPolitique('motdepasse123456')); assert.equal(verifierPolitique('Zx9!kLm#2pQv7wRt'), null);
});
test('TOTP : vecteur RFC 6238 et anti-rejeu', () => {
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';   // « 12345678901234567890 » en base32
  assert.equal(codePourPas(secret, 1), '287082');
  assert.equal(verifierCodeTotp(secret, codePourPas(secret, pasCourant())), pasCourant());
  assert.equal(verifierCodeTotp(secret, codePourPas(secret, pasCourant()), pasCourant()), null);
});
