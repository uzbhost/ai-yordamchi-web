import uz from '../public/js/i18n/uz.js';
import ru from '../public/js/i18n/ru.js';
import en from '../public/js/i18n/en.js';

function collectShape(obj, prefix = '') {
  const keys = new Set();
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (Array.isArray(v)) {
      keys.add(`${path}[len=${v.length}]`);
      v.forEach((item, i) => {
        if (item && typeof item === 'object') {
          for (const sub of collectShape(item, `${path}[${i}]`)) keys.add(sub);
        }
      });
    } else if (v && typeof v === 'object') {
      for (const sub of collectShape(v, path)) keys.add(sub);
    } else {
      keys.add(path);
    }
  }
  return keys;
}

const uzKeys = collectShape(uz);
const ruKeys = collectShape(ru);
const enKeys = collectShape(en);

let ok = true;
for (const [name, set] of [['ru', ruKeys], ['en', enKeys]]) {
  const missing = [...uzKeys].filter((k) => !set.has(k));
  const extra = [...set].filter((k) => !uzKeys.has(k));
  if (missing.length || extra.length) {
    ok = false;
    console.error(`Mismatch in ${name}:`);
    if (missing.length) console.error('  Missing:', missing);
    if (extra.length) console.error('  Extra:', extra);
  }
}

if (ok) {
  console.log(`i18n parity check passed! ${uzKeys.size} keys matched across uz, ru, and en.`);
} else {
  process.exit(1);
}
