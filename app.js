// ===================== STORAGE =====================
const STORE_KEY = "setupbiker_v2";

function loadStore() {
  try { const r = localStorage.getItem(STORE_KEY); if(r) return JSON.parse(r); } catch(e){}
  return { customBikes: {}, bikeState: {} };
}
function saveStore() { localStorage.setItem(STORE_KEY, JSON.stringify(store)); }

const store = loadStore();
if(!store.customBikes) store.customBikes = {};
if(!store.bikeState) store.bikeState = {};

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2,6); }

function getBikeState(id) {
  if(!store.bikeState[id]) store.bikeState[id] = { overrides: {}, odo: 0, componentes: [], servicios: [], accesorios: [], rides: [] };
  const s = store.bikeState[id];
  if(!s.servicios) s.servicios = [];
  if(!s.rides) s.rides = [];
  if(!s.componentes) s.componentes = [];
  if(!s.accesorios) s.accesorios = [];
  if(!s.overrides) s.overrides = {};
  return s;
}

// Mapa completo de bicis (built-in + custom)
function allBikes() {
  return { ...BIKES_DATA, ...store.customBikes };
}

let currentBikeId = Object.keys(allBikes())[0];

// ===================== TOAST =====================
function toast(msg, type="") {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.className = "toast show" + (type ? " toast-"+type : "");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 2800);
}

// ===================== TABS =====================
document.getElementById("tabs").addEventListener("click", e => {
  const btn = e.target.closest("[data-view]");
  if(!btn) return;
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById("view-" + btn.dataset.view).classList.add("active");
});

// ===================== SELECTOR BICI =====================
function buildSelect() {
  const sel = document.getElementById("bikeSelect");
  sel.innerHTML = "";
  const bikes = allBikes();
  Object.values(bikes).forEach(b => {
    const opt = document.createElement("option");
    opt.value = b.id;
    opt.textContent = b.nombre + (b.anio ? " " + b.anio : "");
    if(b.id === currentBikeId) opt.selected = true;
    sel.appendChild(opt);
  });
}
document.getElementById("bikeSelect").addEventListener("change", e => {
  currentBikeId = e.target.value;
  renderAll();
});

// ===================== FICHA TÉCNICA =====================
function dotColor(grupo) {
  const map = { "cuadro":"dot-frame","cabina":"dot-contact","transmisión":"dot-drive","frenos":"dot-brakes","ruedas":"dot-wheels" };
  for(const k in map) if(grupo.toLowerCase().includes(k)) return map[k];
  return "dot-extra";
}

function renderFicha() {
  const bike = allBikes()[currentBikeId];
  if(!bike) return;
  const bs = getBikeState(currentBikeId);
  const ov = bs.overrides;

  document.getElementById("heroYear").textContent = "AÑO " + (bike.anio || "");
  const imgEl = document.getElementById("bikeImg");
  imgEl.src = ov.__imagen || bike.imagen || "";
  imgEl.alt = bike.nombre;
  document.getElementById("heroEyebrow").textContent = (bike.marca || "Giant") + " · Gravel · " + (bike.anio || "");
  document.getElementById("heroTitle").textContent = ov.__nombre || bike.nombre;
  document.getElementById("heroPrice").textContent = ov.__precio || bike.precio || "";
  document.getElementById("heroDesc").textContent = ov.__descripcion || bike.descripcion || "";

  // meta pills
  const pills = document.getElementById("heroPills");
  pills.innerHTML = "";
  if(bike.talles) pills.innerHTML += `<div class="meta-pill"><span>📐 Talles:</span><strong>${bike.talles}</strong></div>`;
  if(bike.colores) pills.innerHTML += `<div class="meta-pill"><span>🎨 Color:</span><strong>${bike.colores}</strong></div>`;
  if(bike.fuente) pills.innerHTML += `<div class="meta-pill"><a href="${bike.fuente}" target="_blank" rel="noopener">🔗 Ficha oficial ↗</a></div>`;
  if(!bike.builtin) pills.innerHTML += `<button class="btn btn-ghost btn-sm" onclick="openBikeModal('${bike.id}')" style="margin-left:auto">✎ Editar info</button>`;

  // specs grid
  const grid = document.getElementById("specsGrid");
  grid.innerHTML = "";
  const specs = ov.__specs ? JSON.parse(ov.__specs) : (bike.specs || []);

  specs.forEach((group, gi) => {
    const card = document.createElement("div");
    card.className = "spec-card";
    card.innerHTML = `
      <div class="spec-card-header">
        <span class="spec-card-dot ${dotColor(group.grupo)}"></span>
        <span>${group.grupo}</span>
      </div>`;
    (group.items || []).forEach((item, ii) => {
      const key = `${gi}::${ii}`;
      const val = ov[key] !== undefined ? ov[key] : item.valor;
      const row = document.createElement("div");
      row.className = "spec-row" + (ov[key] !== undefined ? " changed" : "");
      row.innerHTML = `
        <div class="spec-label">${escHtml(item.label)}</div>
        <div class="spec-value" contenteditable="true" spellcheck="false" data-key="${key}" data-orig="${escHtml(item.valor)}">${escHtml(val)}</div>
        <button class="spec-edit-btn" title="Editar">✎</button>`;
      const valEl = row.querySelector(".spec-value");
      const editBtn = row.querySelector(".spec-edit-btn");
      editBtn.addEventListener("click", () => { valEl.focus(); selectAll(valEl); });
      valEl.addEventListener("blur", () => {
        const newVal = valEl.textContent.trim();
        if(newVal === item.valor) delete ov[key];
        else ov[key] = newVal;
        saveStore();
        row.classList.toggle("changed", ov[key] !== undefined);
      });
      valEl.addEventListener("keydown", e => { if(e.key==="Enter"){ e.preventDefault(); valEl.blur(); } });
      card.appendChild(row);
    });
    // add field button
    const addRow = document.createElement("div");
    addRow.className = "add-field-row";
    addRow.innerHTML = `<button class="add-field-btn">＋ Agregar campo a este grupo</button>`;
    addRow.querySelector("button").addEventListener("click", () => addFieldToGroup(gi, specs, ov));
    card.appendChild(addRow);
    grid.appendChild(card);
  });
}

function addFieldToGroup(gi, specs, ov) {
  const label = prompt("Nombre del campo (ej: Portasilla):");
  if(!label) return;
  const valor = prompt("Valor inicial (podés dejarlo vacío):") || "";
  specs[gi].items.push({ label, valor });
  ov.__specs = JSON.stringify(specs);
  saveStore();
  renderFicha();
}

// Reset specs
document.getElementById("btnResetSpecs").addEventListener("click", () => {
  if(!confirm("¿Restaurar todas las especificaciones al estado original de esta bici?")) return;
  const bs = getBikeState(currentBikeId);
  const bike = allBikes()[currentBikeId];
  // Borrar todos los overrides menos imagen custom
  const imgOv = bs.overrides.__imagen;
  bs.overrides = {};
  if(imgOv) bs.overrides.__imagen = imgOv;
  saveStore(); renderFicha();
  toast("Specs restauradas ✓", "green");
});

// Campos editables del hero (nombre, precio, descripción)
document.querySelectorAll("[data-field]").forEach(el => {
  el.addEventListener("blur", () => {
    const field = el.dataset.field;
    const bs = getBikeState(currentBikeId);
    bs.overrides["__" + field] = el.textContent.trim();
    saveStore();
  });
  el.addEventListener("keydown", e => { if(e.key==="Enter"){ e.preventDefault(); el.blur(); } });
});

// Cambiar imagen desde hero
document.getElementById("bikeImgFile").addEventListener("change", e => {
  const file = e.target.files[0];
  if(!file) return;
  readFileBase64(file, b64 => {
    getBikeState(currentBikeId).overrides.__imagen = b64;
    saveStore();
    document.getElementById("bikeImg").src = b64;
    toast("Imagen actualizada ✓", "green");
  });
});

// ===================== MANTENIMIENTO: COMPONENTES =====================
function renderComponentes() {
  const bs = getBikeState(currentBikeId);
  document.getElementById("countComp").textContent = bs.componentes.length;
  const wrap = document.getElementById("compWrap");

  if(!bs.componentes.length) {
    wrap.innerHTML = `<div class="empty-state"><div class="icon">⚙️</div><strong>Sin componentes registrados</strong><p>Agregá la cadena, cubiertas, pastillas, cables y lo que uses para hacer seguimiento del desgaste.</p></div>`;
    return;
  }

  const rows = bs.componentes
    .slice().sort((a,b) => pctUsado(b,bs.odo) - pctUsado(a,bs.odo))
    .map(c => {
      const pct = pctUsado(c, bs.odo);
      const used = Math.max(0, (bs.odo||0) - (c.kmInicio||0));
      const barCls = pct>=100?"bar-danger":pct>=75?"bar-warn":"bar-ok";
      const pillCls = pct>=100?"pill-danger":pct>=75?"pill-warn":"pill-ok";
      const pillTxt = pct>=100?"⚠️ Reemplazar":pct>=75?"🔶 Revisar":"✅ OK";
      const estadoMap = {"nuevo":"🆕 Nuevo","en-uso":"🔄 En uso","revisar":"⚠️ Revisar","reemplazar":"❌ Reemplazar"};
      return `<tr>
        <td>
          <div class="comp-name">${escHtml(c.nombre)}</div>
          ${c.marca?`<div class="comp-notes">${escHtml(c.marca)}</div>`:""}
          ${c.notas?`<div class="comp-notes">${escHtml(c.notas)}</div>`:""}
        </td>
        <td>${c.tipo?`<span class="pill pill-info">${c.tipo}</span>`:""}</td>
        <td>${c.fecha||"—"}</td>
        <td style="font-variant-numeric:tabular-nums">${c.kmInicio||0} km</td>
        <td style="font-variant-numeric:tabular-nums">${c.vidaUtil?c.vidaUtil+" km":"—"}</td>
        <td style="font-variant-numeric:tabular-nums">${used} km</td>
        <td>
          ${c.vidaUtil?`<div style="display:flex;align-items:center;gap:8px">
            <div class="bar-wrap"><div class="bar-fill ${barCls}" style="width:${pct}%"></div></div>
            <span class="pct-label">${pct}%</span>
          </div>`:"—"}
        </td>
        <td><span class="pill ${pillCls}">${pillTxt}</span></td>
        <td class="row-actions">
          <button class="btn-icon" data-edit-comp="${c.id}" title="Editar">✎</button>
          <button class="btn-icon" data-del-comp="${c.id}" title="Eliminar">🗑</button>
        </td>
      </tr>`;
    }).join("");

  wrap.innerHTML = `<div class="table-card"><table class="data-table">
    <thead><tr>
      <th>Componente</th><th>Tipo</th><th>Instalado</th><th>Km inicio</th>
      <th>Vida útil</th><th>Uso actual</th><th>Desgaste</th><th>Estado</th><th></th>
    </tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;

  wrap.querySelectorAll("[data-edit-comp]").forEach(b => b.addEventListener("click", () => openCompModal(b.dataset.editComp)));
  wrap.querySelectorAll("[data-del-comp]").forEach(b => b.addEventListener("click", () => {
    if(!confirm("¿Eliminar este componente?")) return;
    const bs = getBikeState(currentBikeId);
    bs.componentes = bs.componentes.filter(c => c.id!==b.dataset.delComp);
    saveStore(); renderComponentes();
  }));
}

function pctUsado(comp, odo) {
  if(!comp.vidaUtil) return 0;
  const used = Math.max(0, (odo||0) - (comp.kmInicio||0));
  return Math.min(100, Math.round((used/comp.vidaUtil)*100));
}

document.getElementById("odoInput").addEventListener("input", e => {
  getBikeState(currentBikeId).odo = Number(e.target.value)||0;
  saveStore(); renderComponentes();
});

// Modal componente
const modalComp = document.getElementById("modalComp");
function openCompModal(id) {
  const bs = getBikeState(currentBikeId);
  const c = id ? bs.componentes.find(x=>x.id===id) : null;
  document.getElementById("modalCompTitle").textContent = c ? "Editar componente" : "Agregar componente";
  document.getElementById("compId").value = c?.id||"";
  document.getElementById("compNombre").value = c?.nombre||"";
  document.getElementById("compTipo").value = c?.tipo||"";
  document.getElementById("compEstado").value = c?.estado||"nuevo";
  document.getElementById("compFecha").value = c?.fecha||today();
  document.getElementById("compKmInicio").value = c?.kmInicio??bs.odo??0;
  document.getElementById("compVidaUtil").value = c?.vidaUtil||"";
  document.getElementById("compCosto").value = c?.costo||"";
  document.getElementById("compMarca").value = c?.marca||"";
  document.getElementById("compNotas").value = c?.notas||"";
  modalComp.classList.add("open");
}
document.getElementById("btnAddComp").addEventListener("click", () => openCompModal(null));
document.getElementById("btnCancelComp").addEventListener("click", () => modalComp.classList.remove("open"));
modalComp.addEventListener("click", e => { if(e.target===modalComp) modalComp.classList.remove("open"); });

document.getElementById("btnSaveComp").addEventListener("click", () => {
  const bs = getBikeState(currentBikeId);
  const id = document.getElementById("compId").value;
  const payload = {
    id: id||uid(),
    nombre: document.getElementById("compNombre").value.trim()||"Componente",
    tipo: document.getElementById("compTipo").value,
    estado: document.getElementById("compEstado").value,
    fecha: document.getElementById("compFecha").value,
    kmInicio: Number(document.getElementById("compKmInicio").value)||0,
    vidaUtil: Number(document.getElementById("compVidaUtil").value)||0,
    costo: Number(document.getElementById("compCosto").value)||0,
    marca: document.getElementById("compMarca").value.trim(),
    notas: document.getElementById("compNotas").value.trim(),
  };
  if(id) { const i=bs.componentes.findIndex(c=>c.id===id); if(i>-1) bs.componentes[i]=payload; }
  else bs.componentes.push(payload);
  saveStore(); modalComp.classList.remove("open"); renderComponentes();
  toast("Componente guardado ✓", "green");
});

// ===================== SERVICIOS =====================
function renderServicios() {
  const bs = getBikeState(currentBikeId);
  const wrap = document.getElementById("serviceWrap");
  if(!bs.servicios.length) {
    wrap.innerHTML = `<div class="empty-state"><div class="icon">🔩</div><strong>Sin servicios registrados</strong><p>Llevar un historial te ayuda a planificar mantenimientos futuros.</p></div>`;
    return;
  }
  const rows = bs.servicios.slice().sort((a,b)=>b.fecha>a.fecha?1:-1).map(s=>`<tr>
    <td>${s.fecha||"—"}</td>
    <td style="font-variant-numeric:tabular-nums">${s.km?s.km+" km":"—"}</td>
    <td><div class="comp-name">${escHtml(s.desc||"—")}</div>${s.notas?`<div class="comp-notes">${escHtml(s.notas)}</div>`:""}</td>
    <td>${escHtml(s.taller||"—")}</td>
    <td style="font-variant-numeric:tabular-nums">${s.costo?formatMoney(s.costo):"—"}</td>
    <td class="row-actions">
      <button class="btn-icon" data-del-srv="${s.id}">🗑</button>
    </td>
  </tr>`).join("");
  wrap.innerHTML = `<div class="table-card"><table class="data-table">
    <thead><tr><th>Fecha</th><th>Km</th><th>Descripción</th><th>Taller</th><th>Costo</th><th></th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
  wrap.querySelectorAll("[data-del-srv]").forEach(b=>b.addEventListener("click",()=>{
    if(!confirm("¿Eliminar este servicio?")) return;
    const bs=getBikeState(currentBikeId);
    bs.servicios=bs.servicios.filter(s=>s.id!==b.dataset.delSrv);
    saveStore();renderServicios();
  }));
}

const modalService = document.getElementById("modalService");
document.getElementById("btnAddService").addEventListener("click",()=>{
  document.getElementById("serviceId").value="";
  document.getElementById("serviceFecha").value=today();
  document.getElementById("serviceKm").value=getBikeState(currentBikeId).odo||0;
  document.getElementById("serviceDesc").value="";
  document.getElementById("serviceTaller").value="";
  document.getElementById("serviceCosto").value="";
  document.getElementById("serviceNotas").value="";
  modalService.classList.add("open");
});
document.getElementById("btnCancelService").addEventListener("click",()=>modalService.classList.remove("open"));
modalService.addEventListener("click",e=>{if(e.target===modalService)modalService.classList.remove("open");});
document.getElementById("btnSaveService").addEventListener("click",()=>{
  const bs=getBikeState(currentBikeId);
  const payload={
    id:uid(),
    fecha:document.getElementById("serviceFecha").value,
    km:Number(document.getElementById("serviceKm").value)||0,
    desc:document.getElementById("serviceDesc").value.trim(),
    taller:document.getElementById("serviceTaller").value.trim(),
    costo:Number(document.getElementById("serviceCosto").value)||0,
    notas:document.getElementById("serviceNotas").value.trim(),
  };
  bs.servicios.push(payload);
  saveStore();modalService.classList.remove("open");renderServicios();
  toast("Servicio registrado ✓","green");
});

// ===================== ACCESORIOS =====================
let accImgData = null;

function renderAccesorios() {
  const bs = getBikeState(currentBikeId);
  document.getElementById("countAcc").textContent = bs.accesorios.length;
  const grid = document.getElementById("accGrid");
  const totalBar = document.getElementById("accTotalBar");

  if(!bs.accesorios.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="icon">🎒</div><strong>Sin accesorios</strong><p>Alforjas, luces, computadora GPS, portaequipaje… ¡registrá todo!</p></div>`;
    totalBar.style.display="none"; return;
  }

  const catEmoji = {bolsa:"👜",iluminacion:"💡",computadora:"📱",portaequipaje:"📦",seguridad:"🔒",hidratacion:"💧",herramientas:"🔧",ropa:"🧥",otro:"📌"};

  grid.innerHTML = bs.accesorios.map(a => {
    const links = (a.links||[]).filter(l=>l.url).map(l=>`<a class="acc-link-tag" href="${escHtml(l.url)}" target="_blank" rel="noopener">${escHtml(l.label||l.url)}</a>`).join("");
    return `<div class="acc-card">
      <div class="acc-card-img">
        ${a.imagen?`<img src="${a.imagen}" alt="${escHtml(a.nombre)}">`:`<div class="acc-card-img-placeholder">${catEmoji[a.categoria]||"📦"}</div>`}
      </div>
      <div class="acc-card-body">
        <div class="acc-card-name">${escHtml(a.nombre)}</div>
        ${a.categoria?`<span class="pill pill-info">${catEmoji[a.categoria]||""} ${a.categoria}</span>`:""}
        ${a.fecha?`<div class="acc-card-date">📅 ${a.fecha}</div>`:""}
        ${a.marca?`<div class="acc-card-date">🏷️ ${escHtml(a.marca)}</div>`:""}
        ${a.costo?`<div class="acc-card-price">${formatMoney(a.costo)}</div>`:""}
        ${a.notas?`<div class="acc-card-notes">${escHtml(a.notas)}</div>`:""}
        ${links?`<div class="acc-links">${links}</div>`:""}
      </div>
      <div class="acc-card-footer">
        <button class="btn btn-ghost btn-sm" data-edit-acc="${a.id}">✎ Editar</button>
        <button class="btn btn-danger btn-sm" data-del-acc="${a.id}">🗑</button>
      </div>
    </div>`;
  }).join("");

  const total = bs.accesorios.reduce((s,a)=>s+(Number(a.costo)||0),0);
  totalBar.style.display = "flex";
  document.getElementById("accTotal").textContent = formatMoney(total);

  grid.querySelectorAll("[data-edit-acc]").forEach(b=>b.addEventListener("click",()=>openAccModal(b.dataset.editAcc)));
  grid.querySelectorAll("[data-del-acc]").forEach(b=>b.addEventListener("click",()=>{
    if(!confirm("¿Eliminar este accesorio?")) return;
    const bs=getBikeState(currentBikeId);
    bs.accesorios=bs.accesorios.filter(a=>a.id!==b.dataset.delAcc);
    saveStore();renderAccesorios();
  }));
}

const modalAcc = document.getElementById("modalAcc");
let pendingLinks = [];

function openAccModal(id) {
  const bs = getBikeState(currentBikeId);
  const a = id ? bs.accesorios.find(x=>x.id===id) : null;
  accImgData = a?.imagen||null;
  pendingLinks = a?.links ? JSON.parse(JSON.stringify(a.links)) : [];
  document.getElementById("modalAccTitle").textContent = a?"Editar accesorio":"Agregar accesorio";
  document.getElementById("accId").value = a?.id||"";
  document.getElementById("accNombre").value = a?.nombre||"";
  document.getElementById("accCategoria").value = a?.categoria||"";
  document.getElementById("accFecha").value = a?.fecha||today();
  document.getElementById("accCosto").value = a?.costo||"";
  document.getElementById("accMarca").value = a?.marca||"";
  document.getElementById("accNotas").value = a?.notas||"";
  renderImgPreview("accImgPreview", accImgData, d=>{ accImgData=d; });
  renderLinksList();
  modalAcc.classList.add("open");
}
document.getElementById("btnAddAcc").addEventListener("click",()=>openAccModal(null));
document.getElementById("btnCancelAcc").addEventListener("click",()=>modalAcc.classList.remove("open"));
modalAcc.addEventListener("click",e=>{if(e.target===modalAcc)modalAcc.classList.remove("open");});

// Links dinámicos
function renderLinksList() {
  const list = document.getElementById("linksList");
  list.innerHTML = pendingLinks.map((l,i)=>`
    <div class="link-item">
      <input type="url" value="${escHtml(l.url||"")}" placeholder="https://…" data-li="${i}" data-field="url">
      <input type="text" value="${escHtml(l.label||"")}" placeholder="Etiqueta (ej: Manual)" data-li="${i}" data-field="label">
      <button class="btn-icon" data-del-link="${i}">✕</button>
    </div>`).join("");
  list.querySelectorAll("input").forEach(inp=>{
    inp.addEventListener("input", e=>{ pendingLinks[e.target.dataset.li][e.target.dataset.field]=e.target.value; });
  });
  list.querySelectorAll("[data-del-link]").forEach(b=>b.addEventListener("click",()=>{
    pendingLinks.splice(Number(b.dataset.delLink),1); renderLinksList();
  }));
}
document.getElementById("btnAddLink").addEventListener("click",()=>{ pendingLinks.push({url:"",label:""}); renderLinksList(); });

// Upload imagen accesorio
setupDropZone("accImgDropZone","accImgUpload", b64=>{ accImgData=b64; renderImgPreview("accImgPreview",b64,d=>{accImgData=d;}); });

document.getElementById("btnSaveAcc").addEventListener("click",()=>{
  const bs=getBikeState(currentBikeId);
  const id=document.getElementById("accId").value;
  const payload={
    id:id||uid(),
    nombre:document.getElementById("accNombre").value.trim()||"Accesorio",
    categoria:document.getElementById("accCategoria").value,
    fecha:document.getElementById("accFecha").value,
    costo:Number(document.getElementById("accCosto").value)||0,
    marca:document.getElementById("accMarca").value.trim(),
    notas:document.getElementById("accNotas").value.trim(),
    imagen:accImgData||null,
    links:pendingLinks.filter(l=>l.url||l.label),
  };
  if(id){const i=bs.accesorios.findIndex(a=>a.id===id);if(i>-1)bs.accesorios[i]=payload;}
  else bs.accesorios.push(payload);
  saveStore();modalAcc.classList.remove("open");renderAccesorios();
  toast("Accesorio guardado ✓","green");
});

// ===================== BITÁCORA / RIDES =====================
function renderRides() {
  const bs = getBikeState(currentBikeId);
  const wrap = document.getElementById("ridesWrap");
  if(!bs.rides.length) {
    wrap.innerHTML = `<div class="empty-state"><div class="icon">🗺️</div><strong>Sin salidas registradas</strong><p>Llevá el registro de tus rutas, distancias y notas de cada salida.</p></div>`;
    return;
  }
  const rows = bs.rides.slice().sort((a,b)=>b.fecha>a.fecha?1:-1).map(r=>`<tr>
    <td>${r.fecha||"—"}</td>
    <td>${r.nombre?escHtml(r.nombre):"—"}</td>
    <td style="font-variant-numeric:tabular-nums">${r.km?r.km+" km":"—"}</td>
    <td>${r.desnivel?r.desnivel+" m":""}</td>
    <td>${r.clima||""}</td>
    <td>${r.link?`<a href="${escHtml(r.link)}" target="_blank" rel="noopener" class="acc-link-tag">Strava/GPS ↗</a>`:""}</td>
    <td>${r.notas?`<div class="comp-notes">${escHtml(r.notas)}</div>`:""}</td>
    <td class="row-actions"><button class="btn-icon" data-del-ride="${r.id}">🗑</button></td>
  </tr>`).join("");
  wrap.innerHTML = `<div class="table-card"><table class="data-table">
    <thead><tr><th>Fecha</th><th>Ruta</th><th>Distancia</th><th>Desnivel</th><th>Clima</th><th>Link</th><th>Notas</th><th></th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>
  <div style="margin-top:12px;padding:14px 18px;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius-l);display:flex;gap:24px;flex-wrap:wrap">
    <div><div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-tertiary)">Total salidas</div><div style="font-size:20px;font-weight:700">${bs.rides.length}</div></div>
    <div><div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-tertiary)">Km registrados</div><div style="font-size:20px;font-weight:700;color:var(--green)">${bs.rides.reduce((s,r)=>s+(Number(r.km)||0),0).toFixed(1)} km</div></div>
    <div><div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-tertiary)">Desnivel acumulado</div><div style="font-size:20px;font-weight:700;color:var(--accent)">${bs.rides.reduce((s,r)=>s+(Number(r.desnivel)||0),0).toLocaleString("es-AR")} m</div></div>
  </div>`;
  wrap.querySelectorAll("[data-del-ride]").forEach(b=>b.addEventListener("click",()=>{
    if(!confirm("¿Eliminar esta salida?")) return;
    const bs=getBikeState(currentBikeId);
    bs.rides=bs.rides.filter(r=>r.id!==b.dataset.delRide);
    saveStore();renderRides();
  }));
}

const modalRide = document.getElementById("modalRide");
document.getElementById("btnAddRide").addEventListener("click",()=>{
  document.getElementById("rideId").value="";
  document.getElementById("rideFecha").value=today();
  document.getElementById("rideKm").value="";
  document.getElementById("rideNombre").value="";
  document.getElementById("rideDesnivel").value="";
  document.getElementById("rideClima").value="";
  document.getElementById("rideLink").value="";
  document.getElementById("rideNotas").value="";
  modalRide.classList.add("open");
});
document.getElementById("btnCancelRide").addEventListener("click",()=>modalRide.classList.remove("open"));
modalRide.addEventListener("click",e=>{if(e.target===modalRide)modalRide.classList.remove("open");});
document.getElementById("btnSaveRide").addEventListener("click",()=>{
  const bs=getBikeState(currentBikeId);
  bs.rides.push({
    id:uid(),
    fecha:document.getElementById("rideFecha").value,
    km:Number(document.getElementById("rideKm").value)||0,
    nombre:document.getElementById("rideNombre").value.trim(),
    desnivel:Number(document.getElementById("rideDesnivel").value)||0,
    clima:document.getElementById("rideClima").value,
    link:document.getElementById("rideLink").value.trim(),
    notas:document.getElementById("rideNotas").value.trim(),
  });
  saveStore();modalRide.classList.remove("open");renderRides();
  toast("Salida registrada ✓","green");
});

// ===================== NUEVA / EDITAR BICI =====================
const modalBike = document.getElementById("modalBike");
let newBikeImgData = null;
let specBuilderGroups = [];

function openBikeModal(id) {
  const bike = id ? allBikes()[id] : null;
  newBikeImgData = bike?.imagen && !bike.builtin ? bike.imagen : null;
  document.getElementById("modalBikeTitle").textContent = bike ? "Editar bicicleta" : "Nueva bicicleta";
  document.getElementById("bikeEditId").value = id||"";
  document.getElementById("bikeEditNombre").value = bike?.nombre||"";
  document.getElementById("bikeEditAnio").value = bike?.anio||new Date().getFullYear();
  document.getElementById("bikeEditPrecio").value = bike?.precio||"";
  document.getElementById("bikeEditColor").value = bike?.colores||bike?.color||"";
  document.getElementById("bikeEditTalles").value = bike?.talles||"";
  document.getElementById("bikeEditDesc").value = bike?.descripcion||"";
  document.getElementById("bikeEditFuente").value = bike?.fuente||"";
  specBuilderGroups = bike?.specs ? JSON.parse(JSON.stringify(bike.specs)) : JSON.parse(JSON.stringify(SPEC_TEMPLATE));
  renderImgPreview("bikeImgPreview", newBikeImgData, d=>{ newBikeImgData=d; });
  renderSpecBuilder();
  modalBike.classList.add("open");
}
document.getElementById("btnNewBike").addEventListener("click",()=>openBikeModal(null));
document.getElementById("btnCancelBike").addEventListener("click",()=>modalBike.classList.remove("open"));
modalBike.addEventListener("click",e=>{if(e.target===modalBike)modalBike.classList.remove("open");});

setupDropZone("bikeImgDropZone","bikeImgUpload",b64=>{newBikeImgData=b64;renderImgPreview("bikeImgPreview",b64,d=>{newBikeImgData=d;});});

function renderSpecBuilder() {
  const container = document.getElementById("specBuilder");
  container.innerHTML = "";
  specBuilderGroups.forEach((grp,gi)=>{
    const div = document.createElement("div");
    div.className="spec-builder-group";
    div.innerHTML=`<div class="spec-builder-header">
      <input type="text" value="${escHtml(grp.grupo)}" placeholder="Nombre del grupo" data-grp="${gi}">
      <button class="btn-icon" data-del-grp="${gi}" title="Eliminar grupo">✕</button>
    </div>
    ${(grp.items||[]).map((item,ii)=>`
      <div class="spec-builder-row" data-grp="${gi}" data-item="${ii}">
        <input type="text" value="${escHtml(item.label||"")}" placeholder="Campo" data-grp="${gi}" data-item="${ii}" data-f="label">
        <input type="text" value="${escHtml(item.valor||"")}" placeholder="Valor" data-grp="${gi}" data-item="${ii}" data-f="valor">
        <button class="btn-icon" data-del-item="${gi}-${ii}">✕</button>
      </div>`).join("")}
    <div class="spec-builder-add-row"><button data-add-item="${gi}">＋ Campo</button></div>`;
    container.appendChild(div);
  });
  // Events
  container.querySelectorAll("input[data-grp]").forEach(inp=>{
    inp.addEventListener("input",e=>{
      const g=Number(e.target.dataset.grp);
      if(e.target.dataset.f){
        const i=Number(e.target.dataset.item);
        specBuilderGroups[g].items[i][e.target.dataset.f]=e.target.value;
      } else {
        specBuilderGroups[g].grupo=e.target.value;
      }
    });
  });
  container.querySelectorAll("[data-del-grp]").forEach(b=>b.addEventListener("click",()=>{
    specBuilderGroups.splice(Number(b.dataset.delGrp),1);renderSpecBuilder();
  }));
  container.querySelectorAll("[data-del-item]").forEach(b=>b.addEventListener("click",()=>{
    const [g,i]=b.dataset.delItem.split("-").map(Number);
    specBuilderGroups[g].items.splice(i,1);renderSpecBuilder();
  }));
  container.querySelectorAll("[data-add-item]").forEach(b=>b.addEventListener("click",()=>{
    specBuilderGroups[Number(b.dataset.addItem)].items.push({label:"",valor:""});renderSpecBuilder();
  }));
}
document.getElementById("btnAddSpecGroup").addEventListener("click",()=>{
  specBuilderGroups.push({grupo:"Nuevo grupo",items:[{label:"",valor:""}]});renderSpecBuilder();
});

document.getElementById("btnSaveBike").addEventListener("click",()=>{
  const id = document.getElementById("bikeEditId").value || "bike-"+uid();
  const nombre = document.getElementById("bikeEditNombre").value.trim()||"Mi bici";
  // Filtrar specs vacías
  const specs = specBuilderGroups
    .filter(g=>g.grupo)
    .map(g=>({...g, items:(g.items||[]).filter(i=>i.label||i.valor)}));
  const bike = {
    id,
    nombre,
    anio: document.getElementById("bikeEditAnio").value||"",
    precio: document.getElementById("bikeEditPrecio").value||"",
    colores: document.getElementById("bikeEditColor").value||"",
    talles: document.getElementById("bikeEditTalles").value||"",
    descripcion: document.getElementById("bikeEditDesc").value||"",
    fuente: document.getElementById("bikeEditFuente").value||"",
    imagen: newBikeImgData||"",
    specs,
    builtin: false,
  };
  store.customBikes[id] = bike;
  saveStore();
  currentBikeId = id;
  buildSelect();
  renderAll();
  modalBike.classList.remove("open");
  toast("Bicicleta guardada ✓","green");
});

// ===================== HELPERS =====================
function escHtml(s) {
  return String(s||"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
}
function formatMoney(n) { return "$"+Number(n).toLocaleString("es-AR"); }
function today() { return new Date().toISOString().slice(0,10); }
function selectAll(el) { const r=document.createRange();r.selectNodeContents(el);const s=window.getSelection();s.removeAllRanges();s.addRange(r); }

function readFileBase64(file, cb) {
  if(file.size > 5*1024*1024) { toast("La imagen es muy grande (máx 5 MB)"); return; }
  const r = new FileReader();
  r.onload = e => cb(e.target.result);
  r.readAsDataURL(file);
}

function setupDropZone(zoneId, inputId, onLoaded) {
  const zone = document.getElementById(zoneId);
  const inp = document.getElementById(inputId);
  zone.addEventListener("click", () => inp.click());
  inp.addEventListener("change", e => { if(e.target.files[0]) readFileBase64(e.target.files[0], onLoaded); });
  zone.addEventListener("dragover", e => { e.preventDefault(); zone.classList.add("dragover"); });
  zone.addEventListener("dragleave", () => zone.classList.remove("dragover"));
  zone.addEventListener("drop", e => {
    e.preventDefault(); zone.classList.remove("dragover");
    if(e.dataTransfer.files[0]) readFileBase64(e.dataTransfer.files[0], onLoaded);
  });
}

function renderImgPreview(containerId, b64, onRemove) {
  const wrap = document.getElementById(containerId);
  if(!b64) { wrap.innerHTML=""; return; }
  wrap.innerHTML = `<div class="upload-thumb">
    <img src="${b64}" alt="">
    <button title="Quitar" data-rm="1">✕</button>
  </div>`;
  wrap.querySelector("[data-rm]").addEventListener("click", () => { onRemove(null); wrap.innerHTML=""; });
}

// ===================== RENDER ALL =====================
function renderAll() {
  renderFicha();
  document.getElementById("odoInput").value = getBikeState(currentBikeId).odo||0;
  renderComponentes();
  renderServicios();
  renderAccesorios();
  renderRides();
}

buildSelect();
renderAll();
