// Modelo de elementos constructivos independientes para geometrías asimétricas.
(function(){
 const $=id=>document.getElementById(id);
 const state=()=>window.__tablarocaGetState?window.__tablarocaGetState():null;
 const getProject=()=>{const s=state();return s?.projects.find(p=>p.id===s.activeId)};
 const escText=v=>String(v??'');
 function ensureUI(){
  const section=$('systems');
  if(!section||$('constructionPanel')) return;
  const save=$('systems').querySelector('button[onclick="saveSystem()"]');
  const panel=document.createElement('div');
  panel.id='constructionPanel';panel.className='panel';
  panel.innerHTML=`
   <h3>Elementos constructivos del proyecto</h3>
   <p class="muted">Registra cada frente, lateral, división o soporte por separado. Las medidas no se copian de otros lados.</p>
   <label>Nombre del elemento</label><input id="ceName" placeholder="Ej. Costado izquierdo">
   <label>Tipo de elemento</label><select id="ceType">
    <option value="frente">Frente</option><option value="lateral">Lateral</option><option value="fondo">Fondo</option><option value="division">División interior</option><option value="entrepaño">Entrepaño / repisa</option><option value="refuerzo">Refuerzo / soporte</option><option value="marco">Marco</option><option value="otro">Otro</option>
   </select>
   <label>Condición de la superficie</label><select id="ceCondition">
    <option value="nueva">Se construye nueva</option><option value="existente">Ya existe; no lleva material nuevo</option><option value="revestir">Existe y solo se va a revestir</option>
   </select>
   <label>¿Dónde se ancla?</label><select id="ceAnchor">
    <option value="muro_existente">Muro existente</option><option value="piso_existente">Piso existente</option><option value="techo_existente">Techo existente</option><option value="estructura_nueva">Otra estructura nueva</option><option value="independiente">Estructura independiente</option><option value="sin_anclaje">Sin anclaje definido</option>
   </select>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:9px">
    <div><label>Ancho terminado (m)</label><input id="ceWidth" type="number" min="0" step=".001" placeholder="1.760"></div>
    <div><label>Alto / largo terminado (m)</label><input id="ceHeight" type="number" min="0" step=".001" placeholder="2.300"></div>
    <div><label>Profundidad terminada (m)</label><input id="ceDepth" type="number" min="0" step=".001" placeholder="0.500"></div>
    <div><label>Espesor de placa (m)</label><input id="ceBoard" type="number" min="0" step=".001" value="0.012"></div>
   </div>
   <p><b>Caras con placa por dimensión</b></p>
   <p class="muted">Indica cuántas capas de placa afectan el ancho, alto y profundidad. Usa 0 si esa dimensión no tiene placa que descontar.</p>
   <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
    <div><label>Ancho</label><select id="ceWidthFaces"><option value="0">0 caras</option><option value="1" selected>1 cara</option><option value="2">2 caras</option></select></div>
    <div><label>Alto</label><select id="ceHeightFaces"><option value="0" selected>0 caras</option><option value="1">1 cara</option><option value="2">2 caras</option></select></div>
    <div><label>Profundidad</label><select id="ceDepthFaces"><option value="0">0 caras</option><option value="1" selected>1 cara</option><option value="2">2 caras</option></select></div>
   </div>
   <button type="button" id="ceAdd">Agregar elemento</button>
   <h3>Elementos registrados</h3><div id="ceList"><p class="muted">Todavía no hay elementos.</p></div>
  `;
  if(save) section.insertBefore(panel,save); else section.appendChild(panel);
  $('ceAdd').addEventListener('click',addElement);
 }
 function cut(value,faces,board){return Math.max(0,value-faces*board)}
 function render(){
  const p=getProject(),list=$('ceList');if(!p||!list)return;
  p.constructionElements=Array.isArray(p.constructionElements)?p.constructionElements:[];
  list.innerHTML='';
  if(!p.constructionElements.length){list.innerHTML='<p class="muted">Todavía no hay elementos.</p>';return}
  p.constructionElements.forEach((e,i)=>{
   const card=document.createElement('div');card.className='project';
   const title=document.createElement('b');title.textContent=(i+1)+'. '+e.name+' · '+e.type;
   const details=document.createElement('p');
   const f=e.faces||{},b=Number(e.board)||.012;
   const dims=[
    ['Ancho',e.width,f.widthFaces],
    ['Alto/largo',e.height,f.heightFaces],
    ['Profundidad',e.depth,f.depthFaces]
   ].filter(x=>Number(x[1])>0).map(x=>x[0]+': '+Number(x[1]).toFixed(3)+' m → corte '+cut(Number(x[1]),Number(x[2])||0,b).toFixed(3)+' m');
   details.textContent='Condición: '+e.condition+' · Anclaje: '+e.anchor+'. '+dims.join(' | ');
   const remove=document.createElement('button');remove.type='button';remove.className='secondary';remove.textContent='Eliminar elemento';
   remove.addEventListener('click',()=>{p.constructionElements.splice(i,1);state().saveProjects();render()});
   card.append(title,details,remove);list.appendChild(card);
  });
 }
 function addElement(){
  const p=getProject();if(!p){alert('No hay proyecto activo.');return}
  const name=$('ceName').value.trim(),width=Number($('ceWidth').value),height=Number($('ceHeight').value),depth=Number($('ceDepth').value)||0,board=Number($('ceBoard').value);
  if(!name){alert('Escribe el nombre del elemento.');return}
  if(width<=0||height<=0||board<0){alert('Ingresa ancho y alto válidos y un espesor de placa no negativo.');return}
  const faces={widthFaces:Number($('ceWidthFaces').value),heightFaces:Number($('ceHeightFaces').value),depthFaces:Number($('ceDepthFaces').value)};
  const el={id:Date.now().toString()+Math.random().toString(16).slice(2,6),name,type:$('ceType').value,condition:$('ceCondition').value,anchor:$('ceAnchor').value,width,height,depth,board,faces,createdAt:new Date().toISOString()};
  p.constructionElements=Array.isArray(p.constructionElements)?p.constructionElements:[];
  p.constructionElements.push(el);state().saveProjects();$('ceName').value='';render();
 }
 const previousOpen=window.openSystems;
 if(typeof previousOpen==='function')window.openSystems=function(){previousOpen();ensureUI();render()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{ensureUI()});else ensureUI();
 window.addEventListener('pageshow',()=>{ensureUI()});
})();

// Validación de sintaxis: versión corregida.
