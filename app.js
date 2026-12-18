const STORAGE_KEY = 'wrong-note-app-v1';

const seedNotes = [
  { id:'seed-1', subject:'정보처리기사', question:'테스트 커버리지의 종류와 목적을 설명하시오.', myAnswer:'기능 중심 커버리지', correctAnswer:'구문, 분기, 조건 커버리지', memo:'분기 커버리지는 모든 의사결정의 참/거짓 경로를 측정한다.', difficulty:'보통', createdAt:'2026-12-17', reviews:3, lastReviewed:'2026-12-17', status:'learning', nextReview:'2026-12-18' },
  { id:'seed-2', subject:'전기기기', question:'변압기의 전압비와 권선비의 관계는?', myAnswer:'권선비와 반비례', correctAnswer:'전압비는 권선비와 비례', memo:'V1/V2 = N1/N2 관계를 기억한다.', difficulty:'어려움', createdAt:'2026-12-16', reviews:1, lastReviewed:'', status:'new', nextReview:'2026-12-18' },
  { id:'seed-3', subject:'소방설비기사', question:'스프링클러 헤드의 색상별 작동온도 구분', myAnswer:'암기 불완전', correctAnswer:'헤드 색상과 공칭작동온도 대응표 확인', memo:'표준 적용 온도와 살균성능 보다는 제조사 제품표를 확인한다.', difficulty:'보통', createdAt:'2026-12-15', reviews:5, lastReviewed:'2026-12-18', status:'mastered', nextReview:'2026-12-25' },
  { id:'seed-4', subject:'정보처리기사', question:'관계형 데이터베이스의 정규화 목적은?', myAnswer:'검색 속도 향상', correctAnswer:'중복 최소화와 이상 현상 방지', memo:'검색 속도뿐 아니라 삽입·삭제·갱신 이상을 방지하는 것이 목적.', difficulty:'쉬움', createdAt:'2026-12-14', reviews:2, lastReviewed:'2026-12-16', status:'learning', nextReview:'2026-12-19' }
];

let notes = loadNotes();
let currentReview = [];
let reviewIndex = 0;
let answerShown = false;

function loadNotes() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved)) return saved;
  } catch {}
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seedNotes));
  return structuredClone(seedNotes);
}

function saveNotes() { localStorage.setItem(STORAGE_KEY, JSON.stringify(notes)); }
function todayISO() { return new Date().toISOString().slice(0,10); }
function escapeHTML(value='') { const div=document.createElement('div'); div.textContent=value; return div.innerHTML; }
function dueNotes() { const today=todayISO(); return notes.filter(n => n.status !== 'mastered' && (!n.nextReview || n.nextReview <= today)); }

function render() {
  renderDashboard(); renderNotesList(); renderReview(); renderStats(); renderFilters();
  document.getElementById('dueBadge').textContent = dueNotes().length;
  document.getElementById('sidebarStreak').textContent = '3일 연속';
  document.getElementById('streakCount').textContent = '3일';
}

function renderDashboard() {
  document.getElementById('totalNotes').textContent = notes.length;
  document.getElementById('dueCount').textContent = dueNotes().length;
  document.getElementById('masteryRate').textContent = notes.length ? Math.round(notes.filter(n=>n.status==='mastered').length/notes.length*100)+'%' : '0%';
  document.getElementById('weekAdded').textContent = `이번 주 +${notes.length}건`;
  document.getElementById('reviewCalloutText').textContent = dueNotes().length ? `오늘 복습할 문제 ${dueNotes().length}건이 기다리고 있어요.` : '오늘 복습할 문제가 없습니다.';
  document.getElementById('todayChip').textContent = new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric',weekday:'short'}).format(new Date());

  const subjects = subjectCounts();
  document.getElementById('subjectList').innerHTML = Object.entries(subjects).slice(0,4).map(([name,count])=>{
    const mastered=notes.filter(n=>n.subject===name&&n.status==='mastered').length;
    const pct=count?Math.round(mastered/count*100):0;
    return `<div class="subject-row"><span>${escapeHTML(name)}</span><strong>${count}문제 · ${pct}%</strong><div class="progress-track"><i style="width:${pct}%"></i></div></div>`;
  }).join('') || '<p class="muted">아직 과목이 없습니다.</p>';

  const recent=[...notes].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,5);
  document.getElementById('recentNotes').innerHTML = `<div class="note-row header"><b>문제</b><b>과목</b><b>난이도</b><b>상태</b></div>` +
    (recent.map(n=>`<div class="note-row"><span class="note-title">${escapeHTML(n.question)}</span><span class="tag">${escapeHTML(n.subject)}</span><span>${escapeHTML(n.difficulty)}</span><span>${statusLabel(n.status)}</span></div>`).join('') || '<p class="muted">등록된 오답이 없습니다.</p>');
}

function subjectCounts() { return notes.reduce((acc,n)=>{acc[n.subject]=(acc[n.subject]||0)+1;return acc;},{}); }
function statusLabel(status) { return ({new:'새 오답',learning:'복습 중',mastered:'완료'}[status]||status); }

function renderFilters() {
  const subjects=[...new Set(notes.map(n=>n.subject).filter(Boolean))].sort();
  const subjectFilter=document.getElementById('subjectFilter');
  const selected=subjectFilter.value;
  subjectFilter.innerHTML='<option value="">모든 과목</option>'+subjects.map(s=>`<option ${s===selected?'selected':''}>${escapeHTML(s)}</option>`).join('');
  document.getElementById('subjectOptions').innerHTML=subjects.map(s=>`<option value="${escapeHTML(s)}">`).join('');
}

function renderNotesList() {
  const query=(document.getElementById('searchInput')?.value||'').trim();
  const subject=document.getElementById('subjectFilter')?.value||'';
  const status=document.getElementById('statusFilter')?.value||'';
  let filtered=notes.filter(n=>(!query||`${n.question} ${n.memo} ${n.subject}`.includes(query))&&(!subject||n.subject===subject)&&(!status||n.status===status));
  filtered=[...filtered].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  document.getElementById('notesList').innerHTML=filtered.map(n=>`
    <article class="note-card">
      <div><div class="note-meta"><span class="tag">${escapeHTML(n.subject)}</span><span>${escapeHTML(n.difficulty)}</span><span>${statusLabel(n.status)}</span></div><h3>${escapeHTML(n.question)}</h3><p>${escapeHTML(n.memo||'메모 없음')}</p></div>
      <div class="card-actions"><button class="small-button" onclick="editNote('${n.id}')">편집</button><button class="small-button danger" onclick="deleteNote('${n.id}')">삭제</button></div>
    </article>`).join('') || '<div class="review-empty"><p>조건에 맞는 오답이 없습니다.</p></div>';
}

function renderReview() {
  const area=document.getElementById('reviewArea');
  if (!currentReview.length) currentReview=dueNotes();
  if (reviewIndex>=currentReview.length) { currentReview=[];reviewIndex=0; }
  if (!currentReview.length) {
    area.innerHTML='<div class="review-empty"><div class="empty-icon">✓</div><h2>복습 완료!</h2><p>오늘 복습할 문제가 없습니다. 새로운 오답을 추가하거나 내일 다시 확인하세요.</p></div>';
    return;
  }
  const n=currentReview[reviewIndex];
  area.innerHTML=`<div class="review-card">
    <div class="review-card-top"><span class="tag">${escapeHTML(n.subject)}</span><span>${reviewIndex+1} / ${currentReview.length}</span></div>
    <div class="review-question">${escapeHTML(n.question)}</div>
    <div class="answer-area ${answerShown?'show':''}" id="answerArea"><strong>정답: ${escapeHTML(n.correctAnswer||'기록 없음')}</strong><p>${escapeHTML(n.memo||'해설 메모가 없습니다.')}</p></div>
    <div class="review-actions">${answerShown?'<button class="again" onclick="gradeReview(false)">다시 어려움</button><button class="good" onclick="gradeReview(true)">잘 기억함</button>':'<button class="good" onclick="showAnswer()">정답 확인</button>'}</div>
  </div>`;
}

function showAnswer(){answerShown=true;renderReview();}
function gradeReview(success){
  const n=currentReview[reviewIndex];
  const target=notes.find(x=>x.id===n.id);
  if(target){
    target.reviews=(target.reviews||0)+1;
    target.lastReviewed=todayISO();
    const intervals=success?[3,7,14,30]:[1,2,3,7];
    const days=intervals[Math.min(target.reviews-1,intervals.length-1)];
    const d=new Date(); d.setDate(d.getDate()+days); target.nextReview=d.toISOString().slice(0,10);
    target.status=success?(target.reviews>=4?'mastered':'learning'):'learning';
  }
  saveNotes(); reviewIndex++; answerShown=false; render(); showToast(success?'잘 기억했습니다! 다음 복습일을 잡았어요.':'다시 복습할 수 있도록 일정에 반영했어요.');
}

function renderStats(){
  document.getElementById('statsTotal').textContent=notes.length;
  document.getElementById('statsMastered').textContent=notes.filter(n=>n.status==='mastered').length;
  document.getElementById('statsReviews').textContent=notes.reduce((sum,n)=>sum+(n.reviews||0),0)+'회';
  const counts=notes.reduce((acc,n)=>{acc[n.subject]=(acc[n.subject]||0)+1;return acc;},{});
  document.getElementById('statsSubjects').innerHTML=Object.entries(counts).map(([name,count])=>{
    const mastered=notes.filter(n=>n.subject===name&&n.status==='mastered').length,pct=count?Math.round(mastered/count*100):0;
    return `<div class="subject-row"><span>${escapeHTML(name)}</span><strong>${count}문제 · ${pct}%</strong><div class="progress-track"><i style="width:${pct}%"></i></div></div>`;
  }).join('')||'<p>기록이 없습니다.</p>';
  const chart=[3,5,2,7,4,6,notes.length%8];
  const labels=['금','토','일','월','화','수','오늘'];
  document.getElementById('weekChart').innerHTML=chart.map((v,i)=>`<div class="chart-col"><b>${v}</b><div class="chart-bar ${i===6?'active':''}" style="height:${Math.max(8,v/8*100)}%"></div><span>${labels[i]}</span></div>`).join('');
}

function openModal(note){
  document.getElementById('modalTitle').textContent=note?'오답 편집':'새 오답 추가';
  document.getElementById('noteId').value=note?.id||'';
  document.getElementById('subjectInput').value=note?.subject||'';
  document.getElementById('difficultyInput').value=note?.difficulty||'보통';
  document.getElementById('questionInput').value=note?.question||'';
  document.getElementById('myAnswerInput').value=note?.myAnswer||'';
  document.getElementById('correctAnswerInput').value=note?.correctAnswer||'';
  document.getElementById('memoInput').value=note?.memo||'';
  document.getElementById('noteModal').classList.add('open');document.getElementById('noteModal').setAttribute('aria-hidden','false');
}
function closeModal(){document.getElementById('noteModal').classList.remove('open');document.getElementById('noteModal').setAttribute('aria-hidden','true');}
function editNote(id){openModal(notes.find(n=>n.id===id));}
function deleteNote(id){if(confirm('이 오답 기록을 삭제할까요?')){notes=notes.filter(n=>n.id!==id);saveNotes();currentReview=[];render();showToast('오답 기록을 삭제했습니다.');}}

function showToast(message){const toast=document.getElementById('toast');toast.textContent=message;toast.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.remove('show'),2600);}

function switchView(view){
  document.querySelectorAll('.view').forEach(el=>el.classList.remove('active'));
  document.getElementById(view+'View').classList.add('active');
  document.querySelectorAll('.nav-item[data-view]').forEach(el=>el.classList.toggle('active',el.dataset.view===view));
  if(view==='review'){currentReview=[];reviewIndex=0;answerShown=false;renderReview();}
  document.querySelector('.sidebar').classList.remove('open');
}

document.getElementById('openAddModal').addEventListener('click',()=>openModal());
document.getElementById('closeModal').addEventListener('click',closeModal);
document.getElementById('cancelModal').addEventListener('click',closeModal);
document.getElementById('noteModal').addEventListener('click',e=>{if(e.target.id==='noteModal')closeModal();});
document.getElementById('noteForm').addEventListener('submit',e=>{
  e.preventDefault();
  const id=document.getElementById('noteId').value;
  const data={subject:document.getElementById('subjectInput').value.trim(),difficulty:document.getElementById('difficultyInput').value,question:document.getElementById('questionInput').value.trim(),myAnswer:document.getElementById('myAnswerInput').value.trim(),correctAnswer:document.getElementById('correctAnswerInput').value.trim(),memo:document.getElementById('memoInput').value.trim()};
  if(id){Object.assign(notes.find(n=>n.id===id),data);}
  else{notes.push({id:crypto.randomUUID(),...data,createdAt:todayISO(),reviews:0,lastReviewed:'',status:'new',nextReview:todayISO()});}
  saveNotes();currentReview=[];closeModal();render();showToast(id?'오답 기록을 수정했습니다.':'새 오답을 추가했습니다.');
});
document.querySelectorAll('[data-view]').forEach(el=>el.addEventListener('click',e=>{e.preventDefault();switchView(el.dataset.view);}));
['searchInput','subjectFilter','statusFilter'].forEach(id=>document.getElementById(id)?.addEventListener(id==='searchInput'?'input':'change',renderNotesList));
document.getElementById('menuButton').addEventListener('click',()=>document.querySelector('.sidebar').classList.toggle('open'));
document.getElementById('themeButton').addEventListener('click',()=>document.body.classList.toggle('dark'));
document.getElementById('settingsButton').addEventListener('click',()=>showToast('설정은 준비 중입니다.'));

render();
