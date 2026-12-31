import { hashPassword } from '../server/auth.mjs';

const pwd = process.argv[2];
if (!pwd || pwd.length < 8) {
  console.error('Usage: npm run hash-password -- "<strong-password-min-8-chars>"');
  process.exit(1);
}

console.log(hashPassword(pwd));
