(function () {
  'use strict';
  const storageKey = 'decision_wheels_v1';
  const get = id => document.getElementById(id);
  const colours = ['#b5d9c5','#f3d2ac','#b8cce1','#d3c4e2','#e7bcbe','#d9dfa7'];
  const canvas = get('wheel'), context = canvas.getContext('2d');
  let groups, selected = 0, rotation = 0, spinning = false;
  let excluded = new Set();
  const makeGroup = name => ({name, exclude:false, options:[{text:'选项一',weight:1},{text:'选项二',weight:1}]});
  try {
    groups = JSON.parse(localStorage.getItem(storageKey));
    if (!Array.isArray(groups) || !groups.length) throw Error();
    groups = groups.slice(0,30).map(group => ({
      name:String(group.name || '未命名转盘').slice(0,40),
      exclude:!!group.exclude, weighted:!!group.weighted,
      options:Array.isArray(group.options) ? group.options.slice(0,24).map(option => ({
        text:String(option.text || '').slice(0,50),
        weight:Math.max(1,Math.min(100,Math.round(Number(option.weight)||1)))
      })) : []
    }));
  } catch {
    groups = [{name:'今天吃什么',exclude:false,options:['面食','米饭','火锅','沙拉','饺子','自己做'].map(text=>({text,weight:1}))}];
  }
  function save() {
    try {localStorage.setItem(storageKey,JSON.stringify(groups));get('save-state').textContent='已自动保存';}
    catch {get('save-state').textContent='保存失败，请检查浏览器存储空间';}
  }
  function entries() {
    return groups[selected].options.map((option,index)=>({...option,weight:groups[selected].weighted?option.weight:1,index}))
      .filter(option=>option.text.trim() && !excluded.has(option.index));
  }
  function draw() {
    const list=entries(),total=list.reduce((sum,item)=>sum+item.weight,0);
    get('probability').textContent = groups[selected].weighted
      ? '加权模式：概率按有效选项的权重占比分配'
      : '等概率模式：'+list.length+' 个有效选项，每项 '+(list.length?(100/list.length).toFixed(2):'0')+'%';
    document.querySelectorAll('.option-row').forEach((row,index)=>{
      const entry=list.find(item=>item.index===index);
      const chance=entry ? (entry.weight/total*100).toFixed(2)+'%' : '0%';
      row.querySelector('.option-chance').textContent=chance;
    });
    context.clearRect(0,0,800,800);
    let angle=-Math.PI/2;
    if(!total){context.fillStyle='#e1e7e1';context.beginPath();context.arc(400,400,400,0,Math.PI*2);context.fill();}
    for(const item of list) {
      const arc=item.weight/total*Math.PI*2;
      context.beginPath();context.moveTo(400,400);context.arc(400,400,395,angle,angle+arc);context.closePath();
      context.fillStyle=colours[item.index%colours.length];context.fill();
      context.strokeStyle='#ffffffa0';context.lineWidth=2;context.stroke();
      context.save();context.translate(400,400);context.rotate(angle+arc/2);
      context.textAlign='right';context.fillStyle='#263e35';context.font='600 26px system-ui';
      const label=Array.from(item.text);context.fillText(label.slice(0,9).join('')+(label.length>9?'…':''),350,8);
      context.restore();angle+=arc;
    }
  }
  function render() {
    get('groups').replaceChildren();
    groups.forEach((group,index)=>{const option=new Option(group.name,String(index));get('groups').add(option);});
    get('groups').value=selected;
    get('group-name').value=groups[selected].name;
    get('exclude').checked=groups[selected].exclude;
    get('weighted').checked=!!groups[selected].weighted;
    get('options').replaceChildren();
    groups[selected].options.forEach((item,index)=>{
      const row=document.createElement('div');row.className='option-row';
      const name=document.createElement('input');name.value=item.text;name.maxLength=50;name.placeholder='输入选项';name.setAttribute('aria-label','选项 '+(index+1));
      const weight=document.createElement('input');weight.type='number';weight.min=1;weight.max=100;weight.value=item.weight;weight.setAttribute('aria-label','选项 '+(index+1)+' 的权重');
      name.disabled=excluded.has(index);weight.disabled=excluded.has(index)||!groups[selected].weighted;
      name.oninput=()=>{item.text=name.value;save();draw();};
      weight.onchange=()=>{item.weight=Math.max(1,Math.min(100,Math.round(Number(weight.value)||1)));weight.value=item.weight;save();draw();};
      const remove=document.createElement('button');remove.className='remove-option';remove.textContent='×';remove.setAttribute('aria-label','删除选项 '+(index+1));
      remove.onclick=()=>{groups[selected].options.splice(index,1);excluded.clear();rotation=0;canvas.style.transform='rotate(0deg)';save();render();};
      const chance=document.createElement('small');chance.className='option-chance';
      const label=document.createElement('div');label.className='option-label';label.append(name,chance);
      row.append(label,weight,remove);get('options').append(row);
    });
    get('add-option').disabled=groups[selected].options.length>=24;
    get('delete-group').disabled=groups.length===1;
    get('new-group').disabled=groups.length>=30;
    draw();
  }
  function resetView() {
    excluded.clear();rotation=0;canvas.style.transform='rotate(0deg)';
    get('result').textContent='准备好了就转一下';render();
  }
  get('groups').onchange=()=>{selected=Number(get('groups').value);resetView();};
  get('group-name').oninput=()=>{groups[selected].name=get('group-name').value;get('groups').selectedOptions[0].textContent=groups[selected].name||'未命名转盘';save();};
  get('new-group').onclick=()=>{groups.push(makeGroup('新转盘'));selected=groups.length-1;resetView();save();};
  get('delete-group').onclick=()=>{if(!confirm('删除当前转盘？'))return;groups.splice(selected,1);selected=0;resetView();save();};
  get('add-option').onclick=()=>{groups[selected].options.push({text:'',weight:1});save();render();get('options').lastChild.querySelector('input').focus();};
  get('exclude').onchange=()=>{groups[selected].exclude=get('exclude').checked;if(!groups[selected].exclude){excluded.clear();render();}save();};
  get('weighted').onchange=()=>{groups[selected].weighted=get('weighted').checked;resetView();save();};
  get('reset-exclusions').onclick=resetView;
  get('spin').onclick=async()=>{
    if(spinning)return;
    const list=entries(),total=list.reduce((sum,item)=>sum+item.weight,0);
    if(list.length<2){get('result').textContent=list.length===1?'只剩「'+list[0].text+'」，可恢复全部选项':'请添加至少两个有效选项';return;}
    spinning=true;
    const controls=Array.from(document.querySelectorAll('.wheel-settings input,.wheel-settings button,.wheel-settings select'));
    const disabled=controls.map(control=>control.disabled);controls.forEach(control=>control.disabled=true);get('spin').disabled=true;
    const random=new Uint32Array(1);crypto.getRandomValues(random);
    const limit=Math.floor(4294967296/total)*total;
    while(random[0]>=limit) crypto.getRandomValues(random);
    const target=random[0]%total+0.5;
    let cumulative=0,winner=list[list.length-1];
    for(const item of list){cumulative+=item.weight;if(target<cumulative){winner=item;break;}}
    const targetDegrees=360-target/total*360;
    const next=rotation+360*5+((targetDegrees-rotation%360+360)%360);
    get('result').textContent='转动中…';
    const animation=canvas.animate([{transform:'rotate('+rotation+'deg)'},{transform:'rotate('+next+'deg)'}],{
      duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:4200,easing:'cubic-bezier(.12,.72,.12,1)'
    });
    try {await animation.finished;} catch {}
    rotation=next%360;canvas.style.transform='rotate('+rotation+'deg)';
    get('result').textContent='这次选：'+winner.text;
    controls.forEach((control,index)=>control.disabled=disabled[index]);get('spin').disabled=false;spinning=false;
    if(groups[selected].exclude){excluded.add(winner.index);}
    // Keep the winning wheel visible until the next interaction.
  };
  const spin=get('spin').onclick;
  get('spin').onclick=()=>{
    if(!spinning && groups[selected].exclude && excluded.size){rotation=0;canvas.style.transform='rotate(0deg)';render();}
    spin();
  };
  render();
})();
