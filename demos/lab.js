'use strict';
const $ = selector => document.querySelector(selector);
const money = value => value.toLocaleString('en-US',{style:'currency',currency:'USD'});
const settings = $('#controls'), chart = $('#chart'), outcome = $('#outcome');
const categories=['Headphones','Shoes','Backpacks','Watches','Cameras','Jackets'];
const icons=[
  'M4 22V15a12 12 0 0 1 24 0v7 M4 17h6v10H7q-3 0-3-3z M28 17h-6v10h3q3 0 3-3z',
  'M3 13l5 2 4-6 8 8 8 2 1 6H3z M4 22h24 M14 12l-3 4m6-1-3 4',
  'M6 27V14a10 10 0 0 1 20 0v13q0 2-2 2H8q-2 0-2-2z M10 26v-8h12v8z M12 5V2h8v3 M13 11h6',
  'M11 9l1-7h8l1 7M11 23l1 7h8l1-7 M25 16a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M16 11v5l4 2',
  'M3 10h7l2-4h8l2 4h7v16H3z M22 18a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M25 13h1',
  'M10 6l3-3h6l3 3 5 3 3 15-5 1-3-11v15H10V14L7 25l-5-1L5 9z M11 5l5 6 5-6M16 11v18'
];
const pages={
  fraudgraph:['02 / Fraud detection','Which payments need a closer look?','Every review costs money. Try a review policy and compare its cost with approving every payment.','500 simulated payments',fraud],
  rankforge:['03 / Product recommendations','Can we predict the next click?','A bestseller list ignores individual taste. Pick a shopper and see which list includes the product they clicked.','300 simulated shoppers',ranking],
  causallift:['04 / A/B testing','Is the offer worth launching?','An offer can boost sales and still cost too much. Change its cost to see when the extra revenue covers it.','4,000 simulated customers',campaign]
};
function openDemo(){
  const key=Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'fraudgraph';
  const [topic,title,question,count,start]=pages[key];
  document.body.dataset.page=key;
  document.querySelectorAll('nav a').forEach(a=>{
    if(a.hash==='#'+key){a.setAttribute('aria-current','page');document.title=a.textContent+' | Suhas B M';}
    else a.removeAttribute('aria-current');
  });
  $('#topic').textContent=topic;
  $('h1').textContent=title;
  $('#question').textContent=question;
  $('#source').textContent=count;
  $('#repo').href='https://github.com/i-suhas/'+key;
  start();
  window.scrollTo(0,0);
}
function slider(id,label,min,max,value,step=1){
  return `<div class="slider"><label for="${id}">${label} <output id="${id}val" for="${id}"></output></label>
  <input id="${id}" type="range" min="${min}" max="${max}" value="${value}" step="${step}"></div>`;
}
function dollars(id){
  const n=+$('#'+id).value;
  $('#'+id+'val').value=money(n);
  return n;
}
function result(title,copy,stat,caption){
  outcome.innerHTML=`<div><h2>${title}</h2><p>${copy}</p></div><div class="stat">${caption}<b>${stat}</b></div>`;
}
function fraud(){
  settings.innerHTML='<div class="choices"><button aria-pressed="true">Risk score</button><button aria-pressed="false">Device mismatch</button></div>'+slider('fee','Cost per review',1,40,5);
  let device=false;
  const base=payments.amount.reduce((s,n)=>s+n,0)/100;
  function update(){
    const fee=dollars('fee'),cut=payments.threshold[fee-1];
    let reviews=0,caught=0,loss=0;
    payments.amount.forEach((n,i)=>{
      const flag=device?payments.device[i]:payments.scores[i]>=cut;
      if(flag) reviews++;
      if(n&&flag) caught++;
      if(!flag)loss+=n;
    });
    const count=payments.amount.filter(Boolean).length;
    const cost=loss/100+fee*reviews, saving=base-cost;
    const bar=(name,n)=>`<div class="pair"><span>${name}</span><b>${money(n)}</b></div><div class="bar"><i style="width:${100*n/Math.max(base,cost)}%"></i></div>`;
    chart.innerHTML=`<div><h3>Review ${reviews} of 500 payments</h3><div class="cards" aria-hidden="true">${Array.from({length:count},(_,i)=>'<i class="'+(i<caught?'caught':'')+'"></i>').join('')}</div>
      <p>${caught} of ${count} frauds caught · ${count-caught} missed</p></div>
      <div><h3>Total cost</h3>${bar('Approve all',base)}${bar(device?'Device mismatch':'Risk score',cost)}</div>`;
    result(money(Math.abs(saving))+(saving>=0?' less':' more')+' than approving all',money(loss/100)+' in missed fraud plus '+money(fee*reviews)+' in review fees.',reviews+' / 500','Payments reviewed');
  }
  const buttons=settings.querySelectorAll('button');
  buttons.forEach((b,i)=>b.onclick=()=>{device=!!i;buttons.forEach(el=>el.setAttribute('aria-pressed',el===b));update();});
  $('#fee').oninput=update;
  update();
}
function ranking(){
  settings.innerHTML='<div class="choices"><select id="shop" aria-label="Shopper">'+shoppers.map((_,i)=>'<option value="'+i+'">Shopper '+i+'</option>').join('')+'</select><button id="next">Next →</button></div><div id="history"></div>';
  const select=$('#shop');
  select.value='4';
  const hits=[2,3].map(k=>shoppers.filter(r=>r[k].includes(r[1])).length);
  function update(){
    const [counts,target,custom,popular]=shoppers[+select.value];
    $('#history').textContent='First 12 clicks · '+counts.map((n,i)=>n?n+' '+categories[i].toLowerCase():'').filter(Boolean).join(', ');
    function shelf(name,ids){
      const rank=ids.indexOf(target)+1;
      return `<div><div class="pair"><h3>${name}</h3><b class="match">${rank?'Match at #'+rank:'No match'}</b></div>
      <div class="shelf">${ids.map((id,i)=>`<div title="${catalog[id]}" aria-label="Rank ${i+1}, ${catalog[id]}" class="product ${target===id?'hit':''}">
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[id%6]}"/></svg>${catalog[id].split(' ')[2]}</div>`).join('')}</div></div>`;
    }
    chart.innerHTML=shelf('Bestsellers',popular)+shelf('Personalized',custom);
    result('Next click · '+catalog[target], 'Across 300 shoppers, the personalized top ten included '+hits[0]+' next clicks. Bestsellers included '+hits[1]+'.',hits[1]+' → '+hits[0],'Next clicks found');
  }
  $('#next').onclick=()=>{select.selectedIndex=(select.selectedIndex+1)%shoppers.length;update();};
  select.onchange=update;
  update();
}
function campaign(){
  settings.innerHTML=slider('lift','Simulated sales lift',-2,10,4)+slider('cost','Offer cost per customer',0,10,3,.5);
  function update(){
    const lift=dollars('lift'), cost=dollars('cost'), [mean,lo,hi,prob]=experiments[lift+2];
    const ok=lo>cost&&prob>.95;
    const scale=Math.max(Math.abs(mean-cost),Math.abs(lo-cost),1);
    function estimate(title,amount,pass){
      const net=amount-cost;
      return `<div><div class="pair"><h3>${title}</h3><b class="match">${pass?'Launch':'Hold'}</b></div>
      <div class="net">${net>0?'+':''}${money(net)}</div>
      <div class="gauge"><i style="width:${Math.abs(net)*49/scale}%;${net>=0?'left:50%':'right:50%;background:#b8522a'}"></i></div>
      <div class="pair mini"><span>Loss</span><span>Break-even</span><span>Gain</span></div></div>`;
    }
    chart.innerHTML=estimate('Average gain after cost',mean,mean>cost)+estimate('Cautious estimate',lo,ok);
    result(ok?'Launch the offer':'Hold the offer', 'The 95% range for extra revenue is '+money(lo)+' to '+money(hi)+' per customer. Its low end '+(lo>cost?'covers':'doesn’t cover')+' the '+money(cost)+' offer.',money(mean),'Avg. extra revenue');
  }
  $('#lift').oninput=$('#cost').oninput=update;
  update();
}
window.addEventListener('hashchange',openDemo);
openDemo();
