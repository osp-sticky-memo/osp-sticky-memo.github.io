// 빌드 전에 실행: src/changelog.js에서 이번 버전의 바뀐 점을 build/release-notes.md로 쓴다.
// electron-builder가 이 파일을 latest.yml의 releaseNotes로 넣고, 릴리스 본문에도 쓴다.
const fs = require('fs');
const path = require('path');
const { version } = require('../package.json');
const entry = require('../src/changelog').find((e) => e.version === version);
if (!entry || !entry.notes.length) {
  console.error(`src/changelog.js에 ${version}의 바뀐 점이 없어요. 맨 위에 추가해 주세요.`);
  process.exit(1);
}
const out = path.join(__dirname, '..', 'build', 'release-notes.md');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, entry.notes.map((n) => `- ${n}`).join('\n') + '\n', 'utf8');
console.log(`release notes ${version}:\n` + fs.readFileSync(out, 'utf8'));
