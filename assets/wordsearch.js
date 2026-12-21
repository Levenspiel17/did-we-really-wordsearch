
(function(){
  var raw = document.getElementById('ws-data');
  if(!raw) return;
  var DATA = JSON.parse(raw.textContent);
  var app = document.getElementById('ws-app');
  if(!app || !DATA.puzzles || !DATA.puzzles.length) return;
  var tabsEl = app.querySelector('.ws-tabs');
  var boardEl = app.querySelector('.ws-board');
  var wordsEl = app.querySelector('.ws-words');
  var titleEl = app.querySelector('.ws-title');
  var subEl = app.querySelector('.ws-sub');
  var progEl = app.querySelector('.ws-progress');
  var msgEl = app.querySelector('.ws-msg');
  var winEl = app.querySelector('.ws-win');
  var memEl = app.querySelector('.ws-memory-text');
  var talkEl = app.querySelector('.ws-talk-text');
  var hintBtn = app.querySelector('.ws-hint');
  var resetBtn = app.querySelector('.ws-reset');
  var cur = 0, found = {}, selecting = false, start = null, path = [];

  var DIRS = {E:[0,1],W:[0,-1],S:[1,0],N:[-1,0],SE:[1,1],NW:[-1,-1],NE:[-1,1],SW:[1,-1]};
  function cellsOf(a){
    var d = DIRS[a.dir], out = [];
    for(var k=0;k<a.word.length;k++){ out.push([a.start[0]+d[0]*k, a.start[1]+d[1]*k]); }
    return out;
  }
  function key(r,c){ return r+','+c; }

  function buildTabs(){
    tabsEl.innerHTML = '';
    if(DATA.puzzles.length < 2){ tabsEl.style.display = 'none'; return; }
    DATA.puzzles.forEach(function(p, i){
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ws-tab';
      b.setAttribute('role','tab');
      b.textContent = p.tab || ('Sample ' + (i+1) + ' · ' + p.title);
      b.addEventListener('click', function(){ render(i); });
      tabsEl.appendChild(b);
    });
  }

  function render(idx){
    cur = idx; found = {}; selecting = false; start = null; path = [];
    var p = DATA.puzzles[cur];
    var tabs = tabsEl.querySelectorAll('.ws-tab');
    for(var t=0;t<tabs.length;t++){ tabs[t].setAttribute('aria-selected', t===cur ? 'true':'false'); }
    titleEl.textContent = p.title;
    subEl.textContent = p.sub || '';
    // board
    boardEl.innerHTML = '';
    for(var r=0;r<15;r++){
      for(var c=0;c<15;c++){
        var d = document.createElement('div');
        d.className = 'cell'; d.dataset.r = r; d.dataset.c = c;
        d.textContent = p.grid[r][c];
        boardEl.appendChild(d);
      }
    }
    // words
    wordsEl.innerHTML = '';
    p.answers.forEach(function(a){
      var li = document.createElement('li');
      li.textContent = a.display || a.word;
      li.dataset.word = a.word;
      li.addEventListener('click', function(){ hintWord(a.word); });
      wordsEl.appendChild(li);
    });
    if(memEl) memEl.textContent = p.memory || '';
    if(talkEl) talkEl.textContent = p.talk || '';
    winEl.hidden = true;
    msgEl.textContent = '';
    updateProgress();
  }

  function cellAt(r,c){ return boardEl.querySelector('.cell[data-r="'+r+'"][data-c="'+c+'"]'); }
  function clearSel(){
    var s = boardEl.querySelectorAll('.cell.sel');
    for(var i=0;i<s.length;i++) s[i].classList.remove('sel');
  }
  function linePath(r0,c0,r1,c1){
    var dr = r1-r0, dc = c1-c0;
    if(dr===0 && dc===0) return [[r0,c0]];
    if(!(dr===0 || dc===0 || Math.abs(dr)===Math.abs(dc))) return null;
    var sr = Math.sign(dr), sc = Math.sign(dc);
    var n = Math.max(Math.abs(dr), Math.abs(dc));
    var out = [];
    for(var k=0;k<=n;k++) out.push([r0+sr*k, c0+sc*k]);
    return out;
  }
  function markPath(pth){
    clearSel();
    pth.forEach(function(rc){
      var el = cellAt(rc[0], rc[1]);
      if(el) el.classList.add('sel');
    });
  }
  function onDown(e){
    var el = e.target.closest ? e.target.closest('.cell') : null;
    if(!el) return;
    e.preventDefault();
    selecting = true; start = [ +el.dataset.r, +el.dataset.c ]; path = [start];
    markPath(path);
  }
  function onMove(e){
    if(!selecting) return;
    var x = e.clientX, y = e.clientY;
    if(e.touches && e.touches[0]){ x = e.touches[0].clientX; y = e.touches[0].clientY; }
    var el = document.elementFromPoint(x, y);
    if(!el || !el.closest) return;
    el = el.closest('.cell');
    if(!el) return;
    var pth = linePath(start[0], start[1], +el.dataset.r, +el.dataset.c);
    if(pth){ path = pth; markPath(path); }
  }
  function onUp(){
    if(!selecting) return;
    selecting = false;
    var p = DATA.puzzles[cur];
    var s = path.map(function(rc){ return p.grid[rc[0]][rc[1]]; }).join('');
    var rev = s.split('').reverse().join('');
    var hit = null;
    p.answers.forEach(function(a){
      if(!found[a.word] && (s === a.word || rev === a.word)) hit = a;
    });
    if(hit){
      found[hit.word] = true;
      cellsOf(hit).forEach(function(rc){
        var el = cellAt(rc[0], rc[1]);
        if(el){ el.classList.remove('sel'); el.classList.add('found'); }
      });
      var li = wordsEl.querySelector('li[data-word="'+hit.word+'"]');
      if(li) li.classList.add('done');
      msgEl.textContent = 'Found: ' + (hit.display || hit.word) + '!';
    } else {
      msgEl.textContent = s.length > 1 ? 'Not quite — try again.' : '';
    }
    clearSel();
    updateProgress();
  }
  function updateProgress(){
    var p = DATA.puzzles[cur];
    var n = Object.keys(found).length, total = p.answers.length;
    progEl.textContent = n + ' / ' + total + ' found';
    if(n === total){
      winEl.hidden = false;
      winEl.innerHTML = '<strong>You found all ' + total + ' words!</strong>' +
        'Now read the <em>Memory Worth Sharing</em> aloud and ask the <em>Table Talk</em> question.';
      msgEl.textContent = '';
    } else {
      winEl.hidden = true;
    }
  }
  function hintWord(word){
    var p = DATA.puzzles[cur];
    var a = p.answers.filter(function(x){ return x.word === word; })[0];
    if(!a) return;
    var el = cellAt(a.start[0], a.start[1]);
    if(el){
      el.classList.add('hint');
      setTimeout(function(){ el.classList.remove('hint'); }, 3200);
    }
    msgEl.textContent = 'Hint: ' + (a.display || a.word) + ' starts at row ' + (a.start[0]+1) + ', column ' + (a.start[1]+1) + '.';
  }

  boardEl.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, {passive:false});
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', function(){ selecting = false; clearSel(); });
  hintBtn.addEventListener('click', function(){
    var p = DATA.puzzles[cur];
    for(var i=0;i<p.answers.length;i++){
      if(!found[p.answers[i].word]){ hintWord(p.answers[i].word); return; }
    }
  });
  resetBtn.addEventListener('click', function(){ render(cur); });

  buildTabs();
  render(0);
})();
