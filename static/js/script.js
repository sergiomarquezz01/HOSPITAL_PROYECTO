// static/js/script.js
// Proyecto HIS - Script central (login, dashboard, modal, ECG en tiempo real)

let ecgChart = null;
let sparkCharts = {};
let monitorIntervals = [];

// ------------------- DOMContentLoaded -------------------
document.addEventListener('DOMContentLoaded', () => {
  // Login form?
  const loginForm = document.getElementById('login-form');
  if (loginForm) setupLogin(loginForm);

  // Dashboard present?
  if (document.querySelector('.dashboard-layout')) initDashboard();
});

// ------------------- LOGIN -------------------
function setupLogin(form) {
  const msg = document.getElementById('login-msg');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = '';
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    try {
      const res = await fetch('/login', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({username, password})
      });
      if (res.ok) window.location.href = '/dashboard';
      else {
        const data = await res.json();
        msg.textContent = data.error || 'Credenciales incorrectas';
      }
    } catch (err) {
      console.error(err);
      msg.textContent = 'Error de conexión';
    }
  });
}

// ------------------- DASHBOARD INIT -------------------
function initDashboard() {
  loadPacientes();
  setupModalBehavior();
  loadOverviewCharts();
}

// ------------------- CARGA PACIENTES -------------------
async function loadPacientes() {
  const tbody = document.querySelector('#pacientes-table tbody');
  tbody.innerHTML = '<tr><td colspan="5">Cargando pacientes...</td></tr>';
  try {
    const res = await fetch('/api/pacientes');
    if (!res.ok) throw new Error('No autorizado');
    const pacientes = await res.json();
    tbody.innerHTML = '';
    pacientes.forEach(p => {
      const row = tbody.insertRow();
      row.insertCell().textContent = p.paciente_id;
      row.insertCell().textContent = p.nombre;
      const edad = new Date().getFullYear() - new Date(p.fecha_nacimiento).getFullYear();
      row.insertCell().textContent = `${edad} años`;
      row.insertCell().textContent = p.diagnostico_principal || 'N/A';
      const btnCell = row.insertCell();
      const btn = document.createElement('button');
      btn.className = 'btn-detalle neon-btn';
      btn.textContent = 'Ver Detalle';
      btn.onclick = () => openPacienteModal(p.paciente_id);
      btnCell.appendChild(btn);
    });
  } catch (err) {
    console.error(err);
    tbody.innerHTML = '<tr><td colspan="5">Error cargando pacientes</td></tr>';
  }
}

// ------------------- MODAL BEHAVIOR -------------------
function setupModalBehavior() {
  const modal = document.getElementById('detalle-modal');
  const closeBtn = document.querySelector('.modal-close');
  closeBtn.addEventListener('click', closeModal);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
  window.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
}

async function openPacienteModal(id) {
  try {
    const res = await fetch(`/api/paciente/${id}`);
    if (!res.ok) throw new Error('Paciente no encontrado o no autorizado');
    const p = await res.json();

    // Header
    document.getElementById('modal-paciente-nombre').textContent = p.nombre;
    const edad = new Date().getFullYear() - new Date(p.fecha_nacimiento).getFullYear();
    document.getElementById('modal-paciente-sub').textContent = `${edad} años • ${p.diagnosticos[0] || 'N/A'}`;

    // Avatar
    const avatar = document.getElementById('modal-paciente-avatar');
    avatar.src = `https://randomuser.me/api/portraits/men/${p.paciente_id % 90}.jpg`;
    avatar.onerror = () => avatar.src = '/static/img/default-avatar.png';

    // Lists
    document.getElementById('modal-diagnosticos-list').innerHTML = p.diagnosticos.map(d => `<li>${d}</li>`).join('');
    document.getElementById('modal-tratamientos-list').innerHTML = p.tratamientos.map(t => `<li>${t}</li>`).join('');
    document.getElementById('modal-pruebas-list').innerHTML = p.pruebas.map(pr => `<li>${pr}</li>`).join('');

    // Show modal
    const modal = document.getElementById('detalle-modal');
    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden','false');

    // Start monitor
    startRealTimeMonitor(p);
  } catch (err) {
    console.error(err);
    alert('Error abriendo paciente: ' + (err.message || err));
  }
}

function closeModal() {
  monitorIntervals.forEach(i => clearInterval(i));
  monitorIntervals = [];
  if (ecgChart) { try { ecgChart.destroy(); } catch(e){} ecgChart=null; }
  Object.values(sparkCharts).forEach(c=>{ try{ c.destroy(); }catch(e){} });
  sparkCharts = {};

  const modal = document.getElementById('detalle-modal');
  modal.style.display = 'none';
  modal.setAttribute('aria-hidden','true');
  document.getElementById('ia-text').textContent = 'Cerrado.';
}

// ------------------- REAL-TIME MONITOR -------------------
function startRealTimeMonitor(patient) {
  // Elementos
  const pulseEl = document.getElementById('vital-pulse');
  const spo2El = document.getElementById('vital-spo2');
  const tempEl = document.getElementById('vital-temp');
  const bpEl = document.getElementById('vital-bp');
  const iaText = document.getElementById('ia-text');
  const ecgStatus = document.getElementById('ecg-status');

  // Historiales iniciales
  let pulseHistory = Array.from({length:30}, ()=> 60 + Math.round(Math.random()*25));
  let spo2History = Array.from({length:30}, ()=> 95 + Math.round(Math.random()*3));
  let tempHistory = Array.from({length:30}, ()=> 36 + Math.random()*1.5);
  let bpSysHistory = Array.from({length:30}, ()=> 110 + Math.round(Math.random()*30));
  let bpDiaHistory = Array.from({length:30}, ()=> 70 + Math.round(Math.random()*20));

  // Sparklines
  const createSpark = (containerId, data, color) => {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.width=200; canvas.height=45; container.appendChild(canvas);
    return new Chart(canvas.getContext('2d'), {
      type:'line', data:{ labels:data.map((_,i)=>i), datasets:[{ data:data, borderColor:color, pointRadius:0, borderWidth:1.5, fill:false }]},
      options:{ animation:false, responsive:false, plugins:{legend:{display:false}}, scales:{x:{display:false}, y:{display:false}}}
    });
  };
  sparkCharts.pulse = createSpark('spark-pulse', pulseHistory,'#7efc8d');
  sparkCharts.spo2 = createSpark('spark-spo2', spo2History,'#66e0ff');
  sparkCharts.temp = createSpark('spark-temp', tempHistory,'#ffd966');
  sparkCharts.bp = createSpark('spark-bp', bpSysHistory,'#9ecbff');

  // ECG
  const ecgCtx = document.getElementById('modal-ecg-canvas').getContext('2d');
  let ecgBuffer = generateECGBuffer(500);
  ecgChart = new Chart(ecgCtx, {
    type:'line',
    data:{ labels:Array.from({length:ecgBuffer.length},(_,i)=>i), datasets:[{data:ecgBuffer.slice(), borderColor:'#00ff9f', pointRadius:0, borderWidth:1.2, fill:false}]},
    options:{ animation:false, responsive:true, plugins:{legend:{display:false}}, scales:{x:{display:false}, y:{display:false}}, elements:{line:{tension:0}}}
  });
  ecgStatus.classList.remove('offline'); ecgStatus.classList.add('online');

  // Intervalos
  const ecgInterval = setInterval(()=>{
    ecgBuffer.shift();
    ecgBuffer.push(nextECGSample());
    ecgChart.data.datasets[0].data = ecgBuffer.slice();
    ecgChart.update('none');
  }, 40);
  monitorIntervals.push(ecgInterval);

  const vitalsInterval = setInterval(()=>{
    pulseHistory.push(clamp(Math.round(pulseHistory.at(-1)+(Math.random()-0.5)*4),35,140));
    spo2History.push(clamp(Math.round(spo2History.at(-1)+(Math.random()-0.5)*2),80,100));
    tempHistory.push(Math.round((parseFloat(tempHistory.at(-1))+(Math.random()-0.5)*0.2)*10)/10);
    bpSysHistory.push(clamp(Math.round(bpSysHistory.at(-1)+(Math.random()-0.5)*3),85,190));
    bpDiaHistory.push(clamp(Math.round(bpDiaHistory.at(-1)+(Math.random()-0.5)*2),45,130));
    if(pulseHistory.length>30)pulseHistory.shift();
    if(spo2History.length>30)spo2History.shift();
    if(tempHistory.length>30)tempHistory.shift();
    if(bpSysHistory.length>30)bpSysHistory.shift();
    if(bpDiaHistory.length>30)bpDiaHistory.shift();

    pulseEl.textContent = `${pulseHistory.at(-1)} bpm`;
    spo2El.textContent = `${spo2History.at(-1)} %`;
    tempEl.textContent = `${parseFloat(tempHistory.at(-1)).toFixed(1)} ºC`;
    bpEl.textContent = `${bpSysHistory.at(-1)} / ${bpDiaHistory.at(-1)}`;

    try {
      sparkCharts.pulse.data.datasets[0].data = pulseHistory; sparkCharts.pulse.update('none');
      sparkCharts.spo2.data.datasets[0].data = spo2History; sparkCharts.spo2.update('none');
      sparkCharts.temp.data.datasets[0].data = tempHistory; sparkCharts.temp.update('none');
      sparkCharts.bp.data.datasets[0].data = bpSysHistory; sparkCharts.bp.update('none');
    } catch(e){ console.warn('spark update', e); }

    // IA heuristics
    const latestSys=bpSysHistory.at(-1), latestDia=bpDiaHistory.at(-1), latestSpO2=spo2History.at(-1), latestPulse=pulseHistory.at(-1);
    let iaMsg=[];
    if(latestSys>=160||latestDia>=100) iaMsg.push('⚠️ Tensión MUY elevada — posible riesgo cardiovascular.');
    else if(latestSys>=140||latestDia>=90) iaMsg.push('Tensión alta — controlar.');
    else if(latestSys<90||latestDia<60) iaMsg.push('⚠️ Tensión baja — valorar causa.');
    else iaMsg.push('Tensión dentro de rango.');
    if(latestSpO2<92) iaMsg.push('Saturación baja — posible hipoxemia.');
    else iaMsg.push('Saturación adecuada.');
    if(latestPulse<50) iaMsg.push('Bradicardia detectada.');
    else if(latestPulse>110) iaMsg.push('Taquicardia detectada.');
    else iaMsg.push('Ritmo cardiaco estable.');
    iaText.textContent=iaMsg.join(' ');
  },1000);
  monitorIntervals.push(vitalsInterval);
}

// ------------------- HELPERS -------------------
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function generateECGBuffer(len=500){
  const buf=new Array(len).fill(0);
  for(let i=0;i<len;i++){
    const t=i/len*12; buf[i]=0.02*Math.sin(2*Math.PI*1.2*t)+0.01*Math.sin(2*Math.PI*3*t);
  }
  let pos=0;
  while(pos<len){
    const spikePos=pos+Math.floor(40+Math.random()*80);
    if(spikePos<len){
      const factors=[0.6,1.2,0.9,0.4,0.15,0.05];
      for(let s=0;s<factors.length && spikePos+s<len;s++){ buf[spikePos+s]+=factors[s]+(Math.random()-0.5)*0.05; }
    }
    pos=spikePos;
  }
  for(let i=0;i<len;i++) buf[i]+=(Math.random()-0.5)*0.02;
  return buf;
}
function nextECGSample(){const t=Date.now()/1000;const base=0.02*Math.sin(2*Math.PI*1.2*t)+0.01*Math.sin(2*Math.PI*3*t);const spike=(Math.random()<0.02)?(0.6+Math.random()*0.6):0;const noise=(Math.random()-0.5)*0.03;return base+spike+noise;}

// ------------------- OVERVIEW CHARTS -------------------
async function loadOverviewCharts(){
  try{
    const res=await fetch('/api/analiticas'); if(!res.ok) return; const data=await res.json();
    if(data.diagnosticos && document.getElementById('diagnosticos-chart')){
      new Chart(document.getElementById('diagnosticos-chart').getContext('2d'),{
        type:'bar', data:{labels:Object.keys(data.diagnosticos), datasets:[{data:Object.values(data.diagnosticos), backgroundColor:'#00e096'}]},
        options:{responsive:true, scales:{y:{beginAtZero:true}}}
      });
    }
    if(data.riesgo_reingreso && document.getElementById('riesgo-chart')){
      new Chart(document.getElementById('riesgo-chart').getContext('2d'),{
        type:'pie', data:{labels:Object.keys(data.riesgo_reingreso), datasets:[{data:Object.values(data.riesgo_reingreso), backgroundColor:['#00e096','#ffeaa7','#ff7675']}]},
        options:{responsive:true}
      });
    }
    // ECG overview
    if(document.getElementById('ecg-chart')){
      const ecgSample=Array.from({length:200},(_,i)=>Math.sin(i/6)*0.2+(Math.random()-0.5)*0.05+0.7);
      new Chart(document.getElementById('ecg-chart').getContext('2d'),{type:'line', data:{labels:ecgSample.map((_,i)=>i), datasets:[{data:ecgSample,borderColor:'#00e096', fill:false}]}, options:{responsive:true, scales:{y:{display:false}}}});
    }
    if(document.getElementById('presion-chart')){
      new Chart(document.getElementById('presion-chart').getContext('2d'),{type:'bar', data:{labels:['Sistólica','Diastólica'], datasets:[{data:[120,80], backgroundColor:['#0984e3','#00b894']}]}, options:{responsive:true}});
    }
    if(document.getElementById('spo2-chart')){
      new Chart(document.getElementById('spo2-chart').getContext('2d'),{type:'doughnut', data:{labels:['SpO2','rest'], datasets:[{data:[97,3], backgroundColor:['#00b894','#2d3436']}]}, options:{responsive:true}});
    }
  }catch(e){console.warn('Analiticas no disponibles',e);}
}
