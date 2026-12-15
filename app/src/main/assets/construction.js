// Modelo constructivo y despiece preliminar por elemento independiente.
(function(){
 const $=id=>document.getElementById(id);
 const state=()=>window.__tablarocaGetState?window.__tablarocaGetState():null;
 const getProject=()=>{const s=state();return s&&Array.isArray(s.projects)?s.projects.find(p=>p.id===s.activeId):null};
 const num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
 const cut=(v,faces,board)=>Math.max(0,v-Math.max(0,faces)*board);
 function ensureUI(){
  const section=$('systems');if(!section||$('constructionPanel'))return;
  const save=section.querySelector('button[onclick="saveSystem()"]');
  const panel=document.createElement('div');panel.id='constructionPanel';panel.className='panel';
  panel.innerHTML=`
   <h3>Elementos constructivos y despiece</h3>
   <p class="muted">Cada elemento conserva sus propias medidas. Registra únicamente lo que se construye o reviste; las superficies existentes sin trabajo no agregan materiales.</p>
   <label>Nombre del elemento</label><input id="ceName" placeholder="Ej. Costado izquierdo">
   <label>Tipo de elemento</label><select id="ceType">
    <option value="frente">Frente / panel</option><option value="lateral">Lateral / panel</option><option value="fondo">Fondo / panel</option><option value="division">División interior</option><option value="entrepaño">Entrepaño / repisa</option><option value="refuerzo">Refuerzo / soporte</option><option value="marco">Marco</option><option value="otro">Otro panel</option>
   </select>
   <label>Condición</label><select id="ceCondition"><option value="nueva">Nueva: estructura y placa</option><option value="existente">Existente: no agregar materiales</option><option value="revestir">Existente: solo revestir, sin bastidor nuevo</option></select>
   <label>Anclaje</label><select id="ceAnchor"><option value="muro_existente">Muro existente</option><option value="piso_existente">Piso existente</option><option value="techo_existente">Techo existente</option><option value="estructura_nueva">Estructura nueva</option><option value="independiente">Independiente</option><option value="sin_anclaje">Sin definir</option></select>
   <label>Configuración del bastidor</label><select id="ceFrame"><option value="panel">Panel: canales perimetrales y postes</option><option value="doble">Doble bastidor: dos líneas de estructura</option><option value="marco">Marco: 2 postes y 2 canales</option><option value="repisa">Repisa: soportes perimetrales</option><option value="refuerzo">Refuerzo: piezas lineales</option><option value="ninguno">Sin bastidor nuevo</option></select>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:9px">
    <div><label>Ancho terminado (m)</label><input id="ceWidth" type="number" min="0" step=".001" placeholder="1.760"></div>
    <div><label>Alto / largo terminado (m)</label><input id="ceHeight" type="number" min="0" step=".001" placeholder="2.300"></div>
    <div><label>Profundidad (m)</label><input id="ceDepth" type="number" min="0" step=".001" placeholder="0.550"></div>
    <div><label>Espesor de placa (m)</label><input id="ceBoard" type="number" min="0" step=".001" value="0.012"></div>
    <div><label>Separación postes (m)</label><select id="ceSpacing"><option value=".41">0.41</option><option value=".61">0.61</option></select></div>
    <div><label>Placas por cara (capas)</label><select id="ceLayers"><option value="1">1</option><option value="2">2</option><option value="3">3</option></select></div>
   </div>
   <label>Caras revestidas de este elemento</label><select id="ceBoardFaces"><option value="0">Sin placa</option><option value="1" selected>Una cara</option><option value="2">Dos caras</option></select>
   <p class="muted">Descuento de placa por dimensión: indica cuántas caras de placa afectan cada medida. No equivale al número de caras revestidas.</p>
   <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
    <div><label>Ancho</label><select id="ceWidthFaces"><option value="0">0</option><option value="1" selected>1</option><option value="2">2</option></select></div>
    <div><label>Alto</label><select id="ceHeightFaces"><option value="0" selected>0</option><option value="1">1</option><option value="2">2</option></select></div>
    <div><label>Profundidad</label><select id="ceDepthFaces"><option value="0">0</option><option value="1" selected>1</option><option value="2">2</option></select></div>
   </div>
   <button type="button" id="ceAdd">Agregar elemento</button>
   <h3>Elementos registrados</h3><div id="ceList"><p class="muted">Todavía no hay elementos.</p></div>
   <h3>Resumen de despiece</h3><div id="ceTakeoff"></div>
   <p class="muted">Cálculo preliminar: no sustituye el detalle de encuentros, calibre, traslapes, anclajes, refuerzos especiales ni las recomendaciones del fabricante.</p>`;
  if(save) section.insertBefore(panel,save);else section.appendChild(panel);
  $('ceAdd').addEventListener('click',addElement);
 }
 function takeoff(p){
  const elements=Array.isArray(p?.constructionElements)?p.constructionElements:[];
  const cuts=[],byElement=[],boardArea=0;let totalBoard=0,totalPosts=0,totalChannels=0;
  for(const e of elements){
   const w=num(e.width),h=num(e.height),b=Math.max(0,num(e.board,.012)),f=e.faces||{};
   const wf=num(f.widthFaces),hf=num(f.heightFaces),dw=cut(w,wf,b),dh=cut(h,hf,b);
   const condition=e.condition||'nueva',frame=condition==='nueva'?(e.frame||'panel'):'ninguno';
   const spacing=Math.max(.1,num(e.spacing,.41)),layers=Math.max(1,num(e.layers,1)),boardFaces=Math.max(0,num(e.boardFaces,1));
   const area=(w*h*boardFaces*layers);
   totalBoard+=condition==='existente'?0:area;
   const start=cuts.length;
   function add(profile,qty,length,reason){
    qty=Math.max(0,Math.ceil(qty));length=Math.max(0,length);
    if(qty&&length){cuts.push({element:e.name,profile,qty,length,linear:qty*length,reason});if(profile==='Poste')totalPosts+=qty*length;else totalChannels+=qty*length;}
   }
   if(frame==='panel'||frame==='doble'){
    const mult=frame==='doble'?2:1;
    const studs=Math.max(2,Math.ceil(dw/spacing)+1);
    add('Canal',2*mult,dw,'Superior e inferior');
    add('Poste',studs*mult,dh,'Postes a '+spacing.toFixed(2)+' m');
   }else if(frame==='marco'){
    add('Canal',2,dw,'Travesaños');add('Poste',2,dh,'Montantes');
   }else if(frame==='repisa'){
    add('Canal',2,dw,'Soporte frontal y posterior');add('Poste',2,Math.max(0,num(e.depth)-num(f.depthFaces)*b),'Soportes laterales');
   }else if(frame==='refuerzo'){
    add('Poste',1,dh,'Refuerzo vertical');add('Canal',1,dw,'Refuerzo horizontal');
   }
   byElement.push({name:e.name,condition,frame,width:w,height:h,depth:num(e.depth),boardArea:condition==='existente'?0:area,cutCount:cuts.length-start});
  }
  const sheets=Math.ceil(totalBoard/2.9768),postStock=Math.ceil(totalPosts/3.05),channelStock=Math.ceil(totalChannels/3.05);
  const rows=[];
  function priceRow(id,q){if(q>0){const m=typeof mat==='function'?mat(id):{name:id,unit:'pieza',price:0};rows.push({name:m.name,unit:m.unit,q,price:num(m.price),total:q*num(m.price)});}}
  priceRow('placa',sheets);priceRow('poste',postStock);priceRow('canal',channelStock);
  priceRow('pija_yeso',sheets?Math.ceil(sheets*30/100):0);
  priceRow('pija_metal',(postStock+channelStock)?Math.ceil((postStock+channelStock)*8/100):0);
  priceRow('cinta',totalBoard?Math.ceil(totalBoard/75):0);
  priceRow('redimix',totalBoard?Math.ceil(totalBoard*.35/7.5):0);
  const extraTotal=rows.reduce((sum,r)=>sum+r.total,0);
  return {cuts,byElement,boardArea:totalBoard,sheets,postLm:totalPosts,channelLm:totalChannels,postStock,channelStock,rows,extraTotal};
 }
 function render(){
  const p=getProject(),list=$('ceList');if(!p||!list)return;
  p.constructionElements=Array.isArray(p.constructionElements)?p.constructionElements:[];
  list.innerHTML='';
  if(!p.constructionElements.length)list.innerHTML='<p class="muted">Todavía no hay elementos.</p>';
  p.constructionElements.forEach((e,i)=>{
   const card=document.createElement('div');card.className='project';
   const title=document.createElement('b');title.textContent=(i+1)+'. '+e.name+' · '+e.type;
   const info=document.createElement('p');info.textContent='Condición: '+e.condition+' · Bastidor: '+(e.frame||'panel')+' · '+num(e.width).toFixed(3)+' × '+num(e.height).toFixed(3)+' × '+num(e.depth).toFixed(3)+' m';
   const remove=document.createElement('button');remove.type='button';remove.className='secondary';remove.textContent='Eliminar elemento';
   remove.addEventListener('click',()=>{p.constructionElements.splice(i,1);state().saveProjects();render()});
   card.append(title,info,remove);list.appendChild(card);
  });
  const t=takeoff(p),out=$('ceTakeoff');
  if(out)out.innerHTML='<p>Poste: <b>'+t.postLm.toFixed(2)+' m</b> · '+t.postStock+' piezas de 3.05 m</p><p>Canal: <b>'+t.channelLm.toFixed(2)+' m</b> · '+t.channelStock+' piezas de 3.05 m</p><p>Placa: <b>'+t.boardArea.toFixed(2)+' m²</b> · '+t.sheets+' placas estimadas</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m ('+x.reason+')</p>').join('');
 }
 function addElement(){
  const p=getProject();if(!p){alert('No hay proyecto activo.');return}
  const name=$('ceName').value.trim(),width=num($('ceWidth').value),height=num($('ceHeight').value),depth=num($('ceDepth').value),board=num($('ceBoard').value,.012);
  if(!name){alert('Escribe el nombre del elemento.');return}
  if(width<=0||height<=0||board<0){alert('Ingresa ancho y alto válidos y un espesor de placa no negativo.');return}
  const faces={widthFaces:num($('ceWidthFaces').value),heightFaces:num($('ceHeightFaces').value),depthFaces:num($('ceDepthFaces').value)};
  const el={id:Date.now().toString()+Math.random().toString(16).slice(2,6),name,type:$('ceType').value,condition:$('ceCondition').value,anchor:$('ceAnchor').value,frame:$('ceFrame').value,width,height,depth,board,spacing:num($('ceSpacing').value,.41),layers:num($('ceLayers').value,1),boardFaces:num($('ceBoardFaces').value,1),faces,createdAt:new Date().toISOString()};
  p.constructionElements=Array.isArray(p.constructionElements)?p.constructionElements:[];p.constructionElements.push(el);
  state().saveProjects();$('ceName').value='';render();
 }
 window.getConstructionTakeoff=()=>takeoff(getProject());
 const oldCalc=window.openCalculator;
 if(typeof oldCalc==='function')window.openCalculator=function(){oldCalc();const t=takeoff(getProject()),box=$('calcResults');if(!box)return;box.innerHTML+='<h3>Despiece de elementos independientes</h3><p>Postes adicionales: '+t.postStock+' piezas de 3.05 m ('+t.postLm.toFixed(2)+' m)</p><p>Canales adicionales: '+t.channelStock+' piezas de 3.05 m ('+t.channelLm.toFixed(2)+' m)</p><p>Placas adicionales: '+t.sheets+' ('+t.boardArea.toFixed(2)+' m²)</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m</p>').join('')+t.rows.map(x=>'<p>'+x.name+': '+x.q+' '+x.unit+' · };
 const oldBudget=window.openBudget;
 if(typeof oldBudget==='function')window.openBudget=function(){oldBudget();const t=takeoff(getProject()),box=$('budgetResults');if(!box)return;box.innerHTML+='<hr><h3>Despiece adicional de elementos</h3><p>Postes: '+t.postStock+' piezas de 3.05 m; canales: '+t.channelStock+' piezas de 3.05 m; placas: '+t.sheets+'.</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m</p>').join('')+t.rows.map(x=>'<p>'+x.name+': '+x.q+' '+x.unit+' · };
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+x.total.toFixed(2)+'</p>').join('')+'<p><b>Subtotal adicional: };
 const oldBudget=window.openBudget;
 if(typeof oldBudget==='function')window.openBudget=function(){oldBudget();const t=takeoff(getProject()),box=$('budgetResults');if(!box)return;box.innerHTML+='<hr><h3>Despiece adicional de elementos</h3><p>Postes: '+t.postStock+' piezas de 3.05 m; canales: '+t.channelStock+' piezas de 3.05 m; placas: '+t.sheets+'.</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m</p>').join('')+'<p>Área de placa calculada: '+t.boardArea.toFixed(2)+' m². Importes de este despiece aún no se agregan al total general.</p>'};
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+t.extraTotal.toFixed(2)+' MXN</b></p><p><b>Total combinado estimado: };
 const oldBudget=window.openBudget;
 if(typeof oldBudget==='function')window.openBudget=function(){oldBudget();const t=takeoff(getProject()),box=$('budgetResults');if(!box)return;box.innerHTML+='<hr><h3>Despiece adicional de elementos</h3><p>Postes: '+t.postStock+' piezas de 3.05 m; canales: '+t.channelStock+' piezas de 3.05 m; placas: '+t.sheets+'.</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m</p>').join('')+'<p>Área de placa calculada: '+t.boardArea.toFixed(2)+' m². Importes de este despiece aún no se agregan al total general.</p>'};
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+(num((typeof getCalc==='function'?getCalc()?.total:0))+t.extraTotal).toFixed(2)+' MXN</b></p><p class="muted">El despiece se suma como adicional; evita registrar dos veces el mismo elemento en el sistema general y en esta lista.</p>'};
 const oldBudget=window.openBudget;
 if(typeof oldBudget==='function')window.openBudget=function(){oldBudget();const t=takeoff(getProject()),box=$('budgetResults');if(!box)return;box.innerHTML+='<hr><h3>Despiece adicional de elementos</h3><p>Postes: '+t.postStock+' piezas de 3.05 m; canales: '+t.channelStock+' piezas de 3.05 m; placas: '+t.sheets+'.</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m</p>').join('')+'<p>Área de placa calculada: '+t.boardArea.toFixed(2)+' m². Importes de este despiece aún no se agregan al total general.</p>'};
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+x.total.toFixed(2)+'</p>').join('')+'<p>Área de placa calculada: '+t.boardArea.toFixed(2)+' m².</p><p><b>Subtotal adicional: };
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+x.total.toFixed(2)+'</p>').join('')+'<p><b>Subtotal adicional: };
 const oldBudget=window.openBudget;
 if(typeof oldBudget==='function')window.openBudget=function(){oldBudget();const t=takeoff(getProject()),box=$('budgetResults');if(!box)return;box.innerHTML+='<hr><h3>Despiece adicional de elementos</h3><p>Postes: '+t.postStock+' piezas de 3.05 m; canales: '+t.channelStock+' piezas de 3.05 m; placas: '+t.sheets+'.</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m</p>').join('')+'<p>Área de placa calculada: '+t.boardArea.toFixed(2)+' m². Importes de este despiece aún no se agregan al total general.</p>'};
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+t.extraTotal.toFixed(2)+' MXN</b></p><p><b>Total combinado estimado: };
 const oldBudget=window.openBudget;
 if(typeof oldBudget==='function')window.openBudget=function(){oldBudget();const t=takeoff(getProject()),box=$('budgetResults');if(!box)return;box.innerHTML+='<hr><h3>Despiece adicional de elementos</h3><p>Postes: '+t.postStock+' piezas de 3.05 m; canales: '+t.channelStock+' piezas de 3.05 m; placas: '+t.sheets+'.</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m</p>').join('')+'<p>Área de placa calculada: '+t.boardArea.toFixed(2)+' m². Importes de este despiece aún no se agregan al total general.</p>'};
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+(num((typeof getCalc==='function'?getCalc()?.total:0))+t.extraTotal).toFixed(2)+' MXN</b></p><p class="muted">El despiece se suma como adicional; evita registrar dos veces el mismo elemento en el sistema general y en esta lista.</p>'};
 const oldBudget=window.openBudget;
 if(typeof oldBudget==='function')window.openBudget=function(){oldBudget();const t=takeoff(getProject()),box=$('budgetResults');if(!box)return;box.innerHTML+='<hr><h3>Despiece adicional de elementos</h3><p>Postes: '+t.postStock+' piezas de 3.05 m; canales: '+t.channelStock+' piezas de 3.05 m; placas: '+t.sheets+'.</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m</p>').join('')+'<p>Área de placa calculada: '+t.boardArea.toFixed(2)+' m². Importes de este despiece aún no se agregan al total general.</p>'};
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+t.extraTotal.toFixed(2)+' MXN</b></p><p><b>Total combinado estimado: };
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+x.total.toFixed(2)+'</p>').join('')+'<p><b>Subtotal adicional: };
 const oldBudget=window.openBudget;
 if(typeof oldBudget==='function')window.openBudget=function(){oldBudget();const t=takeoff(getProject()),box=$('budgetResults');if(!box)return;box.innerHTML+='<hr><h3>Despiece adicional de elementos</h3><p>Postes: '+t.postStock+' piezas de 3.05 m; canales: '+t.channelStock+' piezas de 3.05 m; placas: '+t.sheets+'.</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m</p>').join('')+'<p>Área de placa calculada: '+t.boardArea.toFixed(2)+' m². Importes de este despiece aún no se agregan al total general.</p>'};
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+t.extraTotal.toFixed(2)+' MXN</b></p><p><b>Total combinado estimado: };
 const oldBudget=window.openBudget;
 if(typeof oldBudget==='function')window.openBudget=function(){oldBudget();const t=takeoff(getProject()),box=$('budgetResults');if(!box)return;box.innerHTML+='<hr><h3>Despiece adicional de elementos</h3><p>Postes: '+t.postStock+' piezas de 3.05 m; canales: '+t.channelStock+' piezas de 3.05 m; placas: '+t.sheets+'.</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m</p>').join('')+'<p>Área de placa calculada: '+t.boardArea.toFixed(2)+' m². Importes de este despiece aún no se agregan al total general.</p>'};
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+(num((typeof getCalc==='function'?getCalc()?.total:0))+t.extraTotal).toFixed(2)+' MXN</b></p><p class="muted">El despiece se suma como adicional; evita registrar dos veces el mismo elemento en el sistema general y en esta lista.</p>'};
 const oldBudget=window.openBudget;
 if(typeof oldBudget==='function')window.openBudget=function(){oldBudget();const t=takeoff(getProject()),box=$('budgetResults');if(!box)return;box.innerHTML+='<hr><h3>Despiece adicional de elementos</h3><p>Postes: '+t.postStock+' piezas de 3.05 m; canales: '+t.channelStock+' piezas de 3.05 m; placas: '+t.sheets+'.</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m</p>').join('')+'<p>Área de placa calculada: '+t.boardArea.toFixed(2)+' m². Importes de este despiece aún no se agregan al total general.</p>'};
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+(num((typeof getCalc==='function'?getCalc()?.total:0))+t.extraTotal).toFixed(2)+' MXN</b></p>'};
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+x.total.toFixed(2)+'</p>').join('')+'<p><b>Subtotal adicional: };
 const oldBudget=window.openBudget;
 if(typeof oldBudget==='function')window.openBudget=function(){oldBudget();const t=takeoff(getProject()),box=$('budgetResults');if(!box)return;box.innerHTML+='<hr><h3>Despiece adicional de elementos</h3><p>Postes: '+t.postStock+' piezas de 3.05 m; canales: '+t.channelStock+' piezas de 3.05 m; placas: '+t.sheets+'.</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m</p>').join('')+'<p>Área de placa calculada: '+t.boardArea.toFixed(2)+' m². Importes de este despiece aún no se agregan al total general.</p>'};
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+t.extraTotal.toFixed(2)+' MXN</b></p><p><b>Total combinado estimado: };
 const oldBudget=window.openBudget;
 if(typeof oldBudget==='function')window.openBudget=function(){oldBudget();const t=takeoff(getProject()),box=$('budgetResults');if(!box)return;box.innerHTML+='<hr><h3>Despiece adicional de elementos</h3><p>Postes: '+t.postStock+' piezas de 3.05 m; canales: '+t.channelStock+' piezas de 3.05 m; placas: '+t.sheets+'.</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m</p>').join('')+'<p>Área de placa calculada: '+t.boardArea.toFixed(2)+' m². Importes de este despiece aún no se agregan al total general.</p>'};
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
+(num((typeof getCalc==='function'?getCalc()?.total:0))+t.extraTotal).toFixed(2)+' MXN</b></p><p class="muted">El despiece se suma como adicional; evita registrar dos veces el mismo elemento en el sistema general y en esta lista.</p>'};
 const oldBudget=window.openBudget;
 if(typeof oldBudget==='function')window.openBudget=function(){oldBudget();const t=takeoff(getProject()),box=$('budgetResults');if(!box)return;box.innerHTML+='<hr><h3>Despiece adicional de elementos</h3><p>Postes: '+t.postStock+' piezas de 3.05 m; canales: '+t.channelStock+' piezas de 3.05 m; placas: '+t.sheets+'.</p>'+t.cuts.map(x=>'<p>'+x.element+' — '+x.profile+': '+x.qty+' × '+x.length.toFixed(3)+' m</p>').join('')+'<p>Área de placa calculada: '+t.boardArea.toFixed(2)+' m². Importes de este despiece aún no se agregan al total general.</p>'};
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>ensureUI());else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI();render()});
})();
