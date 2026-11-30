const data = JSON.parse(new URLSearchParams(location.search).get('data') || '{}');
const $ = (s) => document.querySelector(s);

const card = $('#card');
const progress = $('#progress');

document.body.dataset.color = data.color || 'yellow';
document.body.dataset.pos = data.position || 'bottom-right';
const manual = data.mode === 'manual';
document.body.classList.toggle('manual', manual);
// 확인 모드: X 대신 확인 버튼 (확인을 눌러야 닫힘)
$('#btn-x').hidden = manual;
$('#btn-ok').hidden = !manual;

const text = (data.content || '').trim();
const contentEl = $('#content');
if (data.title) {
  // 제목은 굵게 한 줄, 본문은 그 아래 한 줄
  const b = document.createElement('strong');
  b.className = 'ntitle';
  b.textContent = data.title;
  contentEl.append(b);
  if (text) contentEl.append('\n' + text);
} else {
  contentEl.textContent = text || '(빈 메모)';
  contentEl.classList.toggle('empty', !text);
}

const d = new Date(data.dueAt);
const hm = `${d.getHours() < 12 ? '오전' : '오후'} ${((d.getHours() + 11) % 12) + 1}:${String(d.getMinutes()).padStart(2, '0')}`;
const timeEl = $('#time');
timeEl.textContent = data.late ? `놓친 알림 ${hm}` : hm;
timeEl.classList.toggle('late', !!data.late);

const snoozeBtn = $('#btn-snooze');
snoozeBtn.textContent = `${data.snoozeMin}분 뒤`;
snoozeBtn.hidden = !data.memoId;

// ---------- 동작 ----------
let closing = false;
function leave(fn) {
  if (closing) return;
  closing = true;
  card.classList.add('leaving');
  setTimeout(fn, 200);
}

$('#open-area').onclick = () => leave(() => window.api.openFromNotify(data.memoId));
$('#btn-x').onclick = () => leave(() => window.api.closeNotify());
$('#btn-ok').onclick = () => leave(() => window.api.closeNotify());

snoozeBtn.onclick = () => leave(() => window.api.snooze(data.memoId));

// 업데이트 준비 알림: 바뀐 점(앞의 3줄) + [나중에] [지금 재시작]
if (data.update) {
  const notes = Array.isArray(data.notes) ? data.notes : [];
  document.body.classList.add('update');
  contentEl.textContent = '';
  contentEl.classList.remove('empty');
  timeEl.textContent = '업데이트';
  timeEl.classList.remove('late');
  const area = $('#open-area');
  area.onclick = null;
  area.style.cursor = 'default';
  const later = () => leave(() => window.api.closeNotify());

  if (notes.length) {
    // 카드가 내용만큼 커지는 모양: 제목 → 바뀐 점 → 아래쪽 버튼 줄
    document.body.classList.add('has-notes');
    const x = $('#btn-x');
    x.hidden = false;
    x.onclick = later;
    $('.head').append(x);
    const h = document.createElement('div');
    h.className = 'utitle';
    h.textContent = `새 버전 ${data.update} 준비 완료`;
    const ul = document.createElement('ul');
    ul.className = 'unotes';
    for (const n of notes.slice(0, 3)) {
      const li = document.createElement('li');
      li.textContent = n;
      li.title = n;
      ul.append(li);
    }
    const row = document.createElement('div');
    row.className = 'uactions';
    const more = document.createElement('button');
    more.className = 'ulink';
    more.textContent = notes.length > 3 ? `외 ${notes.length - 3}개 · 전체 보기` : '전체 보기';
    more.onclick = () => window.api.showUpdateNotes();
    const no = document.createElement('button');
    no.className = 'snooze';
    no.textContent = '나중에';
    no.onclick = later;
    const go = document.createElement('button');
    go.className = 'ok';
    go.textContent = '지금 재시작';
    go.onclick = () => window.api.installUpdate();
    row.append(more, no, go);
    contentEl.replaceWith(h, ul, row);
    $('.side').hidden = true;
  } else {
    const b = document.createElement('strong');
    b.className = 'ntitle';
    b.textContent = `새 버전 ${data.update} 준비 완료`;
    contentEl.append(b, '\n지금 재시작하면 바로 적용돼요. 나중에 하면 프로그램을 끌 때 설치돼요.');
    const ok = $('#btn-ok');
    ok.textContent = '지금 재시작';
    ok.onclick = () => window.api.installUpdate();
    snoozeBtn.hidden = false;
    snoozeBtn.textContent = '나중에';
    snoozeBtn.onclick = later;
  }
}

// 내용 높이를 알려서 창 크기를 맞춤 (업데이트 알림은 바뀐 점만큼 커짐)
// (잠깐 카드 높이를 내용에 맡겨서 잼 — scrollHeight는 아래 여백을 빼먹음)
card.style.bottom = 'auto';
const naturalH = card.offsetHeight;
card.style.bottom = '';
window.api.notifyHeight?.(naturalH);


// ---------- 자동 닫힘 (마우스 올리면 멈춤) ----------
// 확인 모드이거나 놓친 알림이면 자동으로 사라지지 않음
let remaining = data.duration;
let last = performance.now();
let hovering = false;
card.addEventListener('mouseenter', () => { hovering = true; });
card.addEventListener('mouseleave', () => { hovering = false; last = performance.now(); });

if (data.late || manual) {
  progress.hidden = true;
} else {
  requestAnimationFrame(function tick(now) {
    if (!hovering) remaining -= now - last;
    last = now;
    progress.style.transform = `scaleX(${Math.max(0, remaining / data.duration)})`;
    if (remaining <= 0) return leave(() => window.api.closeNotify());
    requestAnimationFrame(tick);
  });
}

// ---------- 알림음 (띵-동) ----------
try {
  const ctx = new AudioContext();
  [[880, 0], [660, 0.16]].forEach(([freq, t]) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
    g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.35);
    o.connect(g).connect(ctx.destination);
    o.start(ctx.currentTime + t);
    o.stop(ctx.currentTime + t + 0.4);
  });
} catch {}
