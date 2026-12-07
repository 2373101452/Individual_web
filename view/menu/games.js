var board,turn,ended,goMode='ai',goTimer;
var goMoves=[],goDifficulty='normal',goReplaying=false;
function initGomoku(mode){
 clearTimeout(goTimer);goMoves=[];goMode=mode||goMode;board=Array(225).fill(0);turn=1;ended=false;
 document.getElementById('game-container').innerHTML='<section class="play-panel"><h2>五子棋</h2><div class="go-modes" aria-label="对弈模式"><button id="mode-ai" onclick="initGomoku(\'ai\')">人机对战</button><button id="mode-local" onclick="initGomoku(\'local\')">本地双人</button></div><p>'+(goMode==='ai'?'你执黑先手，AI执白。':'双人轮流落子，黑棋先行。')+'连成五子获胜。</p><label class="go-difficulty">AI 难度 <select id="go-difficulty" onchange="goDifficulty=this.value;initGomoku()"><option value="easy">简单</option><option value="normal">普通</option><option value="hard">困难</option></select></label><p id="go-status" role="status">'+(goMode==='ai'?'轮到你落子（黑棋）':'黑棋落子')+'</p><div class="go-board" id="board"></div><button id="go-undo" onclick="goUndo()" disabled>悔棋</button> <button onclick="initGomoku()">重新开始</button></section>';
 document.getElementById('go-difficulty').value=goDifficulty;
 document.querySelector('.go-difficulty').hidden=goMode!=='ai';
 ['ai','local'].forEach(function(m){document.getElementById('mode-'+m).setAttribute('aria-pressed',String(m===goMode));});
 board.forEach(function(_,i){var b=document.createElement('button');b.className='go-cell';b.setAttribute('aria-label','第'+(Math.floor(i/15)+1)+'行第'+(i%15+1)+'列');b.onclick=function(){if(goMode==='ai'&&turn===2)return;goPlace(i);};document.getElementById('board').appendChild(b);});
}
function goLine(i,player,dx,dy,cells){var count=1,open=0;[-1,1].forEach(function(s){var x=i%15+dx*s,y=Math.floor(i/15)+dy*s;while(x>=0&&x<15&&y>=0&&y<15&&board[y*15+x]===player){if(cells) cells.push(y*15+x);count++;x+=dx*s;y+=dy*s;}if(x>=0&&x<15&&y>=0&&y<15&&!board[y*15+x])open++;});return {count:count,open:open};}
function goWins(i,player){return [[1,0],[0,1],[1,1],[1,-1]].some(function(d){return goLine(i,player,d[0],d[1]).count>=5;});}
function goScore(i,player){var score=0;[[1,0],[0,1],[1,1],[1,-1]].forEach(function(d){var line=goLine(i,player,d[0],d[1]);if(line.count>=5)score+=1000000;else if(line.open)score+=[0,2,30,500,15000][line.count]*(line.open===2?5:1);});return score;}
function goChoose(){var empty=[];board.forEach(function(v,i){if(!v)empty.push(i);});if(!empty.length)return -1;for(var p=2;p>=1;p--){for(var k=0;k<empty.length;k++){if(goWins(empty[k],p))return empty[k];}}var best=empty[0],value=-Infinity;empty.forEach(function(i){var s=goScore(i,2)+goScore(i,1)*1.15-0.01*(Math.abs(i%15-7)+Math.abs(Math.floor(i/15)-7));if(s>value){value=s;best=i;}});return best;}
function goPlace(i){if(ended||i<0||board[i])return;if(!goReplaying){goMoves.push(i);document.getElementById('go-undo').disabled=false;}var player=turn;board[i]=player;var b=document.getElementById('board').children[i];b.classList.add(player===1?'black':'white');b.disabled=true;b.setAttribute('aria-label',b.getAttribute('aria-label')+(player===1?' 黑棋':' 白棋'));const grid = b.parentElement;
 const previous = grid.querySelector('[aria-current="step"]');
 if (previous) previous.removeAttribute('aria-current');
 b.setAttribute('aria-current','step');
 let win = false;
 for (const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]) {
   const cells = [i];
   if (goLine(i,player,dx,dy,cells).count >= 5) {
     win = true;
     for (const index of cells) grid.children[index].classList.add('winning');
   }
 }
 ended=win||board.every(Boolean);var status=document.getElementById('go-status');if(ended){status.textContent=win?(goMode==='ai'?(player===1?'你获胜了！':'AI获胜！'):(player===1?'黑棋':'白棋')+'获胜！'):'平局';document.getElementById('board').classList.add('finished');return;}turn=3-turn;status.textContent=goMode==='ai'?(turn===2?'AI思考中…':'轮到你落子（黑棋）'):(turn===1?'黑棋':'白棋')+'落子';document.getElementById('board').classList.toggle('thinking',goMode==='ai'&&turn===2);if(!goReplaying&&goMode==='ai'&&turn===2){goTimer=setTimeout(function(){goPlace(goChoose());},300);}}

var goNormalChoose = goChoose;
goChoose = function() {
  if(goDifficulty==='normal') return goNormalChoose();
  const empty = board.map((value,index) => value ? -1 : index).filter(index=>index>=0);
  if(!empty.length) return -1;
  for(const player of [2,1]) {
    const win = empty.find(index=>goWins(index,player));
    if(win!==undefined) return win;
  }
  const ranked=empty.map(index=>({index,score:goScore(index,2)+goScore(index,1)*1.15}))
    .sort((a,b)=>b.score-a.score);
  if(goDifficulty==='easy') return ranked[Math.floor(Math.random()*Math.min(8,ranked.length))].index;
  // Evaluate each candidate against the opponent's strongest reply.
  let best=ranked[0].index,bestScore=-Infinity;
  for(const candidate of ranked.slice(0,12)) {
    board[candidate.index]=2;
    let threat=0;
    for(const reply of empty) {
      if(board[reply]) continue;
      threat=Math.max(threat,goScore(reply,1)+goScore(reply,2)*.7);
    }
    const score=candidate.score-threat*.85;
    board[candidate.index]=0;
    if(score>bestScore){bestScore=score;best=candidate.index;}
  }
  return best;
};
function goUndo() {
  if(!goMoves.length) return;
  clearTimeout(goTimer);
  const last=goMoves.length-1;
  const remove=goMode==='ai' && last%2===1 ? 2 : 1;
  const remaining=goMoves.slice(0,goMoves.length-remove),mode=goMode;
  initGomoku(mode);
  goReplaying=true;
  try { for(const move of remaining) goPlace(move); }
  finally { goReplaying=false; }
  goMoves=remaining;
  document.getElementById('go-undo').disabled=!remaining.length;
}
var round,points;
function rank(h){var v=h.map(function(c){return c%13+2;}).sort(function(a,b){return b-a;}),flush=h.every(function(c){return Math.floor(c/13)===Math.floor(h[0]/13);}),straight=v[0]-v[1]===1&&v[1]-v[2]===1;if(v.join(',')==='14,3,2'){straight=true;v=[3,2,1];}var pair=v[0]===v[1]||v[1]===v[2],type=v[0]===v[2]?5:flush&&straight?4:flush?3:straight?2:pair?1:0,t=type===1?[v[1],v[0]===v[1]?v[2]:v[0],0]:v;return {score:type*1000000+t[0]*10000+t[1]*100+t[2],name:['单张','对子','顺子','金花','顺金','豹子'][type]};}
function initPoker(){points=100;round=null;document.getElementById('game-container').innerHTML='<section class="play-panel"><h2>炸金花</h2><p>与电脑对局 · 仅娱乐积分</p><details><summary>游戏规则</summary><p>每局双方底注10分。可直接比牌，或看牌后加注10分比牌（电脑跟注），也可弃牌。豹子＞顺金＞金花＞顺子＞对子＞单张；A23为最小顺子。同牌型比较点数，同点数平局返还投入，不比较花色。</p></details><p id="poker-status" role="status"></p><div id="hands"></div><div class="play-actions"><button onclick="deal()" id="deal">下一局</button><button onclick="reveal()" id="reveal">看牌</button><button onclick="finish(false,false)" id="compare">比牌</button><button onclick="finish(false,true)" id="raise">加注比牌 +10</button><button onclick="finish(true,false)" id="fold">弃牌</button><button onclick="initPoker()">重置积分</button></div></section>';deal();}
function deal(){if(round&&!round.done)return;if(points<10){draw('积分不足，请重置积分。');return;}var d=Array.from({length:52},function(_,i){return i;});for(var i=51;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=d[i];d[i]=d[j];d[j]=t;}points-=10;round={you:d.slice(0,3),bot:d.slice(3,6),seen:false,done:false};draw('已下底注10分。');}
function reveal(){if(!round||round.done)return;round.seen=true;draw('已看牌。');}
function pokerCard(c,visible){
 if(!visible)return '<span class="card card-back" aria-label="未翻开的牌"><span class="card-back-pattern"></span></span>';
 var value=c%13+2,suit=['♠','♥','♣','♦'][Math.floor(c/13)],label={11:'J',12:'Q',13:'K',14:'A'}[value]||value;
 var corner='<span class="card-rank">'+label+'</span><span class="card-suit">'+suit+'</span>';
 var center=value>10&&value<14?'<span class="card-court">'+label+'<small>'+suit+'</small></span>':'<span class="card-pips pips-'+value+'">'+Array.from({length:value===14?1:value},function(_,i){return '<span class="pip pip-'+i+'">'+suit+'</span>';}).join('')+'</span>';
 return '<span class="card '+([1,3].includes(Math.floor(c/13))?'red':'')+'" aria-label="'+suit+label+'"><span class="card-corner top">'+corner+'</span>'+center+'<span class="card-corner bottom">'+corner+'</span></span>';
}
function draw(msg){document.getElementById('poker-status').textContent=msg+' 剩余积分：'+points;document.getElementById('hands').innerHTML=['bot','you'].map(function(key){return '<h3>'+(key==='you'?'你的手牌':'电脑')+'</h3><div class="cards">'+round[key].map(function(c){return pokerCard(c,round.done||key==='you'&&round.seen);}).join('')+'</div>';}).join('');['reveal','compare','raise','fold'].forEach(function(id){document.getElementById(id).disabled=round.done||(id==='raise'&&(!round.seen||points<10));});document.getElementById('deal').disabled=!round.done;}
function finish(fold,raise){if(!round||round.done||raise&&(!round.seen||points<10))return;var a=rank(round.you),b=rank(round.bot),msg='已弃牌。',stake=raise?20:10;if(!fold){if(raise)points-=10;if(a.score>b.score){points+=stake*2;msg='你赢了！';}else if(a.score===b.score){points+=stake;msg='平局。';}else msg='电脑获胜。';}round.done=true;draw(msg+' 你：'+a.name+'，电脑：'+b.name+'。');}
