// 바뀐 점 안내창
// - done: 업데이트하고 처음 켰을 때 한 번 (확인)
// - pending: 받아 둔 새 버전의 바뀐 점 (나중에 / 지금 재시작)
const $ = (s) => document.querySelector(s);

init();

async function init() {
  const d = await window.api.getWhatsNew();
  if (!d) return window.api.closeWhatsNew();
  const pending = d.mode === 'pending';

  $('#kicker').textContent = pending ? '딩동메모 · 새 버전 준비 완료' : '딩동메모 업데이트';
  $('#title').textContent = pending
    ? `${d.version}에서 이렇게 바뀌어요`
    : `${d.version}으로 업데이트됐어요`;

  const list = $('#list');
  d.entries.forEach((e, i) => {
    const box = document.createElement('section');
    box.className = 'ver' + (i > 0 ? ' old' : '');
    const h = document.createElement('h2');
    const v = document.createElement('span');
    v.className = i === 0 ? 'now' : '';
    v.textContent = d.entries.length > 1 || pending ? `${e.version}` : `${e.version}에서 바뀐 점`;
    h.append(v);
    if (e.date) {
      const dt = document.createElement('span');
      dt.className = 'date';
      const [y, m, dd] = e.date.split('-').map(Number);
      dt.textContent = `${m}월 ${dd}일`;
      h.append(dt);
    }
    const ul = document.createElement('ul');
    for (const n of e.notes.length ? e.notes : ['자세한 내용은 전체 업데이트 내역에서 볼 수 있어요']) {
      const li = document.createElement('li');
      li.textContent = n;
      ul.append(li);
    }
    box.append(h, ul);
    list.append(box);
  });

  const close = () => window.api.closeWhatsNew();
  $('#btn-x').onclick = close;
  $('#btn-all').onclick = () => window.api.openUrl('https://osp-sticky-memo.github.io/#updates');
  if (pending) {
    $('#btn-later').hidden = false;
    $('#btn-later').onclick = close;
    $('#btn-ok').textContent = '지금 재시작';
    $('#btn-ok').onclick = () => window.api.installUpdate();
  } else {
    $('#btn-ok').onclick = close;
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' || (!pending && e.key === 'Enter')) close(); });

  // 내용 높이에 맞춰 창 크기 조절
  requestAnimationFrame(() => window.api.whatsNewHeight(document.body.scrollHeight));
  $('#btn-ok').focus();
}
