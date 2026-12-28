'use strict';
const $ = selector => document.querySelector(selector);
const money = value => value.toLocaleString('en-US',{style:'currency',currency:'USD'});
const settings = $('#controls'), chart = $('#chart'), outcome = $('#outcome');
const pages = {
  fraudgraph: ['FraudGraph','01 / Fraud detection','Which payments should we review?',fraud],
  rankforge: ['RankForge','02 / Personalization','Can we predict the next click?',ranking],
  causallift: ['CausalLift','03 / Experimentation','Should we launch the offer?',campaign]
};
function openDemo(){
  const key = Object.hasOwn(pages,location.hash.slice(1)) ? location.hash.slice(1) : 'fraudgraph';
  const [name,topic,title,start] = pages[key];
  document.body.dataset.page = key;
  document.title = name+' demo | Suhas B M';
  document.querySelectorAll('nav a').forEach(a=>{
    if(a.hash==='#'+key) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  $('#topic').textContent=topic;
  $('h1').textContent=title;
  $('details').open=false;
  $('#repo').href='https://github.com/i-suhas/'+key+'/blob/main/'+key+'/model.py';
  start();
  window.scrollTo(0,0);
}
function choices(label,options){
  return '<div class="label">'+label+'</div><div role="group" aria-label="'+label+'" class="choices">'+
    options.map((name,i)=>'<button type="button" aria-pressed="'+(i===0)+'">'+name+'</button>').join('')+'</div>';
}
function bindChoices(change){
  const buttons=settings.querySelectorAll('button');
  buttons.forEach((b,i)=>b.onclick=()=>{
    buttons.forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
    change(i);
  });
}
function slider(id,label,min,max,value,step=1){
  return `<div class="range"><div class="rangehead"><label for="${id}">${label}</label><output for="${id}" id="${id}val"></output></div>
  <input id="${id}" type="range" min="${min}" max="${max}" value="${value}" step="${step}">
  <div class="ends"><span>${min<0?"−$"+Math.abs(min):"$"+min}</span><span>$${max}</span></div></div>`;
}
function dollars(id){
  const value=Number($('#'+id).value);
  $('#'+id+'val').value = money(value);
  return value;
}
function result(headline,text){
  outcome.innerHTML='<strong>'+headline+'</strong><p>'+text+'</p>';
}
function fraud(){
  settings.innerHTML='<p>Each dot is a payment. A review costs money, but a missed fraud costs the full payment amount. Try all three policies.</p>'+
    choices('Review policy',['ML model','Device rule','No reviews'])+slider('fee','Fee per review',1,40,5)+'<div class="mini" id="policy"></div>';
  $('#method').textContent='GraphSAGE and Isolation Forest feed risk signals into XGBoost. For each fee, the model policy uses the cheapest of 101 score thresholds on 500 earlier validation payments. The dots show a separate set of 500 test payments. Every review is assumed to catch fraud. The generator gives all fraudulent payments a mismatched device ID, so the device rule has an artificial advantage. Real payments would require independent validation.';
  const base=payments.amount.reduce((sum,x)=>sum+x,0)/100;
  let mode=0;
  const update=()=>{
    const fee=dollars('fee'), threshold=payments.threshold[fee-1];
    $('#policy').textContent=[
      'Review scores at or above '+threshold.toFixed(2)+'. The threshold is selected on earlier payments.',
      'Review every device mismatch. In this simulation all frauds have one, giving this rule an advantage.',
      'Approve every payment. Changing the fee has no effect here.'
    ][mode];
    let caught=0,missed=0,other=0,loss=0;
    const dots=payments.amount.map((amount,i)=>{
      const review=mode===0?payments.scores[i]>=threshold:mode===1&&payments.device[i];
      let type='';
      if(amount && review){caught++;type='caught';}
      else if(amount){missed++;loss+=amount;type='missed';}
      else if(review){other++;type='false';}
      return '<i class="dot '+type+'"></i>';
    });
    const cost=(caught+other)*fee+loss/100;
    chart.innerHTML=`<div class="row"><span class="cap">500 test payments</span><span class="mini">${caught+other} reviewed</span></div>
      <div class="dots" aria-hidden="true">${dots.join('')}</div>
      <div class="legend"><span><i class="caught"></i>${caught} frauds caught</span><span><i class="missed"></i>${missed} missed</span><span><i class="false"></i>${other} legitimate reviewed</span><span><i></i>${500-caught-missed-other} legitimate approved</span></div>`;
    const delta=base-cost;
    result(money(cost)+' total cost',money(loss/100)+' in missed fraud plus '+money((caught+other)*fee)+' in fees. '+
      (mode===2?'This is the baseline for comparison.':money(Math.abs(delta))+(delta>=0?' less':' more')+' than approving every payment.'));
  };
  bindChoices(i=>{mode=i;update();});
  $('#fee').oninput=update;
  update();
}
const categories=['Headphones','Shoes','Backpacks','Watches','Cameras','Jackets'];
const icons=[
  'M4 22V15a12 12 0 0 1 24 0v7 M4 17h6v10H7q-3 0-3-3z M28 17h-6v10h3q3 0 3-3z',
  'M3 13l5 2 4-6 8 8 8 2 1 6H3z M4 22h24 M14 12l-3 4m6-1-3 4',
  'M6 27V14a10 10 0 0 1 20 0v13q0 2-2 2H8q-2 0-2-2z M10 26v-8h12v8z M12 5V2h8v3 M13 11h6',
  'M11 9l1-7h8l1 7M11 23l1 7h8l1-7 M25 16a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M16 11v5l4 2',
  'M3 10h7l2-4h8l2 4h7v16H3z M22 18a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M25 13h1',
  'M10 6l3-3h6l3 3 5 3 3 15-5 1-3-11v15H10V14L7 25l-5-1L5 9z M11 5l5 6 5-6M16 11v18'
];
function ranking(){
  settings.innerHTML='<p>Pick a shopper and compare two top tens. A highlighted product means the list included their actual next click.</p>'+
    choices('Sort by',['Personalized','Popularity'])+
    '<label for="shop">Shopper</label><select id="shop">'+shoppers.map((_,i)=>'<option value="'+i+'">Shopper '+i+'</option>').join('')+
    '</select><div class="label">First 12 clicks</div><div id="history"></div>';
  $('#method').textContent='The first 12 clicks build the shopper profile. SVD and a two-tower network with FAISS retrieve products. LambdaRank trains on click 13. Click 14 stays hidden for evaluation. Popularity ranks unseen items by total historical clicks. Each shopper has one target, so Recall@10 is the fraction of shoppers with a hit. This saved run scored 25.7% versus 5% for popularity. The portfolio cites the original published run of 24% versus 5%. Both are offline simulations.';
  $('#shop').value='4';
  const hits=[2,3].map(idx=>shoppers.filter(row=>row[idx].includes(row[1])).length);
  let mode=0;
  const update=()=>{
    const record=shoppers[Number($('#shop').value)];
    const [counts,target]=record, ids=record[mode+2], rank=ids.indexOf(target)+1;
    const history=counts.map((n,i)=>n?categories[i]+' '+n:'').filter(Boolean);
    $('#history').innerHTML='<div aria-hidden="true" class="history">'+counts.map(n=>n?'<span style="flex:'+n+'">'+n+'</span>':'').join('')+'</div><div class="mini">'+history.join(' · ')+'</div>';
    chart.innerHTML='<div class="cap">Top 10 recommendations</div><div class="products">'+ids.map((id,i)=>{
      const [brand,type,number]=catalog[id].split(' ');
      return `<div class="product ${id===target?'hit':''}" title="${catalog[id]}"><b>${i+1}${id===target?' ✓':''}</b>
      <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[id%6]}"/></svg>
      ${brand} ${number}<br>${type}</div>`;
    }).join('')+'</div><div class="mini">Actual next click · <b>'+catalog[target]+'</b></div>';
    result(rank?'Match at #'+rank:'Outside the top 10',
      'Across all 300 shoppers, '+(mode?'popularity':'personalization')+' found '+hits[mode]+' next clicks ('+(hits[mode]/3).toFixed(1)+'% Recall@10). The other list found '+hits[1-mode]+'.');
  };
  bindChoices(i=>{mode=i;update();});
  $('#shop').onchange=update;
  update();
}
function campaign(){
  settings.innerHTML='<p>Simulate an offer for 4,000 customers. Would the extra revenue cover the cost, even at the low end of the estimate?</p>'+
    slider('lift','Simulated revenue lift',-2,10,4)+slider('cost','Offer cost per person',0,10,1,0.5)+
    '<div class="mini">Try $0 lift to see a campaign with no underlying revenue benefit.</div>';
  $('#method').textContent='The experiment randomly assigns 2,031 customers to the offer and 1,969 to control. The dot is the difference in mean revenue. The band is a 95% Welch confidence interval. A separate Beta–Binomial analysis uses 30,000 posterior draws with a fixed simulated retention lift of four percentage points. The demo only suggests rollout if the entire revenue interval exceeds cost and the probability of better retention exceeds 95%. This is an illustrative decision rule.';
  const update=()=>{
    const lift=dollars('lift'), cost=dollars('cost'), [mean,lo,hi,prob]=experiments[lift+2];
    const x=value=>40+(value+4)*26;
    const ok=lo>cost && prob>.95;
    const ticks=Array.from({length:9},(_,i)=>i*2-4);
    chart.innerHTML=`<div class="cap">Extra revenue per customer</div>
    <svg class="chart" viewBox="0 0 496 176" role="img" aria-label="Estimated lift ${money(mean)}, 95% interval ${money(lo)} to ${money(hi)}, offer cost ${money(cost)}">
      ${ticks.map(t=>`<path d="M${x(t)} 39v95" stroke="${t===0?'#997c69':'#dfcdbd'}"/><text x="${x(t)}" y="158" fill="#61483c" font-size="16" text-anchor="middle">${money(t).replace('.00','')}</text>`).join('')}
      <path d="M${x(lo)} 86 H${x(hi)}" stroke="#ae5029" stroke-width="12" stroke-linecap="round"/>
      <circle cx="${x(mean)}" cy="86" r="10" fill="#793015" stroke="white" stroke-width="3"/>
      <path d="M${x(cost)} 33v101" stroke="#0e5147" stroke-dasharray="5 3" stroke-width="3"/>
      <text x="${x(cost)}" y="23" text-anchor="middle" font-size="17" fill="#104f43">Cost ${money(cost)}</text>
    </svg>
    <div class="stat"><span>Estimated lift<b>${money(mean)}</b></span><span>95% interval<b>${money(lo)} to ${money(hi)}</b></span></div>`;
    result(ok?'Consider rollout':'Hold the offer','The lower bound of '+money(lo)+(lo>cost?' exceeds ':' does not exceed ')+money(cost)+' in costs. The probability of better retention stays at '+(prob*100).toFixed(1)+'%, above the 95% requirement.');
  };
  $('#cost').oninput=$('#lift').oninput=update;
  update();
}
window.addEventListener('hashchange',openDemo);
openDemo();
