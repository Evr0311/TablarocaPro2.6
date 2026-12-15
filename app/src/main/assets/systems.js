// Complemento de cálculo por sistema y visualización estructural 3D.
function getCalc(){
 const p=projects.find(x=>x.id===activeId);if(!p)return null;
 const s=p.system||{},t=s.type||'',w=+s.width||0,h=+s.height||0,d=+s.depth||0;
 const sp=s.spacing==='custom'?(+s.customSpacing||.41):(+s.spacing||.41);
 const waste=Math.max(0,Math.min(30,+s.waste||10))/100,layers=Math.max(1,+s.layers||1),faces=Math.max(1,+s.faces||1);
 const wall=['muro_divisor','muro_doble_estructura','forro_muro','lambrin','muro_curvo','muro_inclinado','muro_acustico','muro_termico','muro_humedad','muro_fuego'];
 const ceil=['plafon','plafon_suspendido','plafon_directo','plafon_reticular','plafon_desmontable','plafon_inclinado','plafon_niveles','plafon_decorativo'];
 const deco=['cajillo','faldon','cenefa','garganta_led','arco','columna','nicho','moldura'];
 const furniture=['closet','cajonera','librero_repisas','centro_entretenimiento'];
 let area=0,postLm=0,channelLm=0,angleLm=0,notes=[];
 if(wall.includes(t)){
  const f=(t==='muro_divisor'||t==='muro_doble_estructura')?faces:1;
  area=w*h*f*layers;
  const double=t==='muro_doble_estructura'?2:1;
  postLm=(Math.ceil(w/sp)+1)*h*double;
  channelLm=2*w*double;
  notes.push('Muro: postes a '+(sp*100).toFixed(0)+' cm, canales superior e inferior. '+(double===2?'Doble estructura.':''));
 }else if(ceil.includes(t)){
  area=w*h*layers;
  const mainRows=Math.ceil(h/.61)+1,secondaryRows=Math.ceil(w/.61)+1;
  channelLm=mainRows*w+secondaryRows*h;
  angleLm=2*(w+h);
  notes.push('Plafón: retícula estimada a 61 cm y ángulo perimetral. Suspensiones, nivelación y cambios de nivel deben verificarse según el sistema elegido.');
 }else if(furniture.includes(t)){
  const depth=d||.55;
  area=(2*w*h+2*depth*h+2*w*depth)*layers;
  postLm=(Math.ceil(w/sp)+1)*h+2*h+2*depth;
  channelLm=2*w+2*depth+2*h;
  notes.push('Mueble: estimación de envolvente con profundidad '+depth.toFixed(2)+' m. No incluye despiece de entrepaños, cajones, puertas, herrajes ni refuerzos interiores.');
 }else if(deco.includes(t)){
  area=w*h*layers;
  postLm=(Math.ceil(w/sp)+1)*h;
  channelLm=2*(w+h);
  notes.push('Elemento decorativo: aproximación rectangular por ancho y alto; arcos, curvas, cajillos y niveles requieren despiece manual para precisión.');
 }else{
  notes.push('Selecciona y guarda un sistema constructivo para calcular.');
 }
 (p.rooms||[]).forEach(r=>(r.surfaces||[]).forEach(v=>{if(v.type==='muro'||v.type==='techo')area+=(+v.area||0)}));
 const manual=(p.elements2d||[]).reduce((a,v)=>a+(+v.width||0)*(+v.height||0),0);
 area+=manual;
 const sheets=Math.ceil(area*(1+waste)/2.9768);
 const posts=Math.ceil(postLm*(1+waste)/3.05),channels=Math.ceil((channelLm+angleLm)*(1+waste)/3.05);
 let rows=[];
 function add(id,q){if(q>0){const m=mat(id),price=+m.price||0;rows.push({name:m.name,unit:m.unit,q,price,total:q*price})}}
 add('placa',sheets);add('poste',posts);add('canal',channels);
 add('pija_yeso',Math.ceil(sheets*30/100));add('pija_metal',Math.ceil((posts+channels)*8/100));
 add('cinta',Math.ceil(area*(1+waste)/75));add('redimix',Math.ceil(area*(1+waste)*.35/7.5));
 return {area,sheets,posts,channels,waste:waste*100,rows,total:rows.reduce((a,x)=>a+x.total,0),name:document.getElementById('systemType').selectedOptions[0]?.textContent||t,notes};
}
function openCalculator(){
 const e=getCalc();if(!e)return;
 calcResults.innerHTML='<p>Área estimada: <b>'+e.area.toFixed(2)+' m²</b></p><p>Placas: '+e.sheets+'</p><p>Postes 3.05 m: '+e.posts+'</p><p>Canales 3.05 m: '+e.channels+'</p><p>Desperdicio: '+e.waste.toFixed(0)+'%</p><h3>Materiales y costos</h3>'+e.rows.map(x=>'<p>'+esc(x.name)+': '+x.q+' '+esc(x.unit)+' · $'+x.total.toFixed(2)+'</p>').join('')+'<h3>Total: $'+e.total.toFixed(2)+' MXN</h3><p class="muted">'+e.notes.map(esc).join('<br>')+'</p><p class="muted">Estimación preliminar. Confirma medidas, modulación, calibres, anclajes y especificaciones del fabricante antes de comprar.</p>';
 show('calculator');
}
function openBudget(){
 const e=getCalc(),p=projects.find(x=>x.id===activeId);if(!e||!p)return;
 const b=store(BK,{});let html='<h2>'+esc(b.name||'Presupuesto')+'</h2><p>'+esc(b.phone||'')+' '+esc(b.address||'')+'</p><hr><h3>'+esc(p.name)+'</h3><p>Cliente: '+esc(p.client||'')+'</p><p>Obra: '+esc(p.address||'')+'</p><p>Sistema: '+esc(e.name)+'</p><p>Área estimada: '+e.area.toFixed(2)+' m²</p><table style="width:100%"><tr><th>Material</th><th>Cant.</th><th>Precio</th><th>Importe</th></tr>';
 e.rows.forEach(x=>html+='<tr><td>'+esc(x.name)+'</td><td>'+x.q+' '+esc(x.unit)+'</td><td>$'+x.price.toFixed(2)+'</td><td>$'+x.total.toFixed(2)+'</td></tr>');
 html+='</table><h3>Total materiales: $'+e.total.toFixed(2)+' MXN</h3><p>'+esc(e.notes.join(' '))+'</p><p>'+esc(b.terms||'')+'</p>';
 budgetResults.innerHTML=html;show('budget');
}
function open3D(){
 const p=projects.find(x=>x.id===activeId);if(!p)return;
 const s=p.system||{},w=Math.max(.5,Math.min(6,+s.width||2.4)),h=Math.max(.5,Math.min(4,+s.height||2.4)),t=s.type||'muro_divisor';
 const isCeil=/^plafon/.test(t),isFurniture=['closet','cajonera','librero_repisas','centro_entretenimiento'].includes(t);
 let lines='',n=Math.max(2,Math.min(12,Math.ceil(w/.41)+1));
 if(isCeil){
  for(let i=0;i<n;i++){let x=45+i*220/(n-1);lines+='<line x1="'+x+'" y1="55" x2="'+x+'" y2="165" stroke="#176b87" stroke-width="2"/>'}
  for(let i=0;i<6;i++){let y=55+i*22;lines+='<line x1="45" y1="'+y+'" x2="265" y2="'+y+'" stroke="#d97706" stroke-width="2"/>'}
 }else{
  for(let i=0;i<n;i++){let x=45+i*220/(n-1);lines+='<line x1="'+x+'" y1="45" x2="'+x+'" y2="175" stroke="#176b87" stroke-width="3"/>'}
  lines+='<line x1="45" y1="45" x2="265" y2="45" stroke="#d97706" stroke-width="4"/><line x1="45" y1="175" x2="265" y2="175" stroke="#d97706" stroke-width="4"/>';
  if(isFurniture){for(let j=1;j<4;j++){let y=45+j*32.5;lines+='<line x1="45" y1="'+y+'" x2="265" y2="'+y+'" stroke="#8b5cf6" stroke-width="3"/>'}}
 }
 preview3dContent.innerHTML='<p>'+esc(document.getElementById('systemType').selectedOptions[0]?.textContent||t)+'</p><svg viewBox="0 0 320 230" style="width:100%;background:#f4f7f9;border-radius:10px"><polygon points="45,45 265,45 290,25 70,25" fill="#d9e3e8" stroke="#456"/><rect x="45" y="45" width="220" height="130" fill="#fff" fill-opacity=".35" stroke="#456"/>'+lines+'<text x="130" y="205" font-size="12">'+w.toFixed(2)+' m</text><text x="5" y="110" font-size="12">'+h.toFixed(2)+' m</text><text x="85" y="222" font-size="10" fill="#687581">Esquema estructural orientativo</text></svg><p class="muted">Vista esquemática de modulación; no es plano de fabricación ni sustituye el despiece de obra.</p>';
 show('preview3d');
}

(function(){
 const h=document.getElementById('systemHeight');
 if(h&&!document.getElementById('systemDepth')){
  const label=document.createElement('label');label.textContent='Profundidad (metros, muebles)';
  const input=document.createElement('input');input.id='systemDepth';input.type='number';input.min='0';input.step='.01';input.placeholder='Ej. 0.55';
  h.insertAdjacentElement('afterend',label);label.insertAdjacentElement('afterend',input);
 }
 const oldOpen=window.openSystems,oldSave=window.saveSystem;
 window.openSystems=function(){oldOpen();const p=projects.find(x=>x.id===activeId);document.getElementById('systemDepth').value=p?.system?.depth||''};
 window.saveSystem=function(){const depth=Number(document.getElementById('systemDepth').value)||0;oldSave();const p=projects.find(x=>x.id===activeId);if(p&&p.system){p.system.depth=depth;saveProjects()}};
})();
