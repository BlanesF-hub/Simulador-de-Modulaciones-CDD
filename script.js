/* ============================================================
   UTN FRM · Comunicación de Datos
   Simulador Premium - Engine v2 (Vanilla JS)
   ============================================================ */

/** 1. Utilidades y Matemáticas **/
const TAU = Math.PI * 2;
let time = 0;

// Ruido AWGN (Box-Muller transform)
function gaussianNoise() {
  let u = 0, v = 0;
  while(u === 0) u = Math.random();
  while(v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(TAU * v);
}

/** 2. Scroll Reveal & Navbar **/
const reveals = document.querySelectorAll('.reveal');
function checkReveal() {
  const windowHeight = window.innerHeight;
  const elementVisible = 100;
  reveals.forEach(rev => {
    const elementTop = rev.getBoundingClientRect().top;
    if (elementTop < windowHeight - elementVisible) rev.classList.add('visible');
  });
}
window.addEventListener('scroll', checkReveal);
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('eyebrow-hero').classList.add('visible');
    document.getElementById('title-hero').classList.add('visible');
    document.getElementById('sub-hero').classList.add('visible');
    document.getElementById('cta-hero').classList.add('visible');
    checkReveal();
  }, 100);
});

/** 3. Miniaturas Fundamentos **/
const ctxMiniC = document.getElementById('mini-carrier').getContext('2d');
const ctxMiniD = document.getElementById('mini-digital').getContext('2d');

function drawMiniatures() {
  // Carrier (Analogica)
  ctxMiniC.clearRect(0, 0, 400, 60);
  ctxMiniC.beginPath();
  ctxMiniC.strokeStyle = '#8b5cf6'; // var(--v)
  ctxMiniC.lineWidth = 2;
  for(let x=0; x<400; x++) {
    const t = x * 0.05 + time*2;
    const env = 1 + 0.5 * Math.sin(x*0.02 + time); // AM env
    const y = 30 + env * 15 * Math.sin(t);
    if(x===0) ctxMiniC.moveTo(x,y); else ctxMiniC.lineTo(x,y);
  }
  ctxMiniC.stroke();

  // Digital (ASK/FSK)
  ctxMiniD.clearRect(0, 0, 400, 60);
  ctxMiniD.beginPath();
  ctxMiniD.strokeStyle = '#06b6d4'; // var(--c)
  ctxMiniD.lineWidth = 2;
  for(let x=0; x<400; x++) {
    const bitIndex = Math.floor((x + time*50) / 40) % 2; 
    const isOne = bitIndex === 0;
    const freq = isOne ? 0.3 : 0.1; // FSK
    const y = 30 + 15 * Math.sin(x * freq);
    if(x===0) ctxMiniD.moveTo(x,y); else ctxMiniD.lineTo(x,y);
  }
  ctxMiniD.stroke();
}

/** 4. Modulador Analógico **/
let amType = 'AM';
const amCtx = document.getElementById('wave-canvas').getContext('2d');

// Elementos UI
const sldCamp = document.getElementById('sld-c-amp'), valCamp = document.getElementById('val-c-amp');
const sldCfreq = document.getElementById('sld-c-freq'), valCfreq = document.getElementById('val-c-freq');
const sldCphase = document.getElementById('sld-c-phase'), valCphase = document.getElementById('val-c-phase');
const sldMamp = document.getElementById('sld-m-amp'), valMamp = document.getElementById('val-m-amp');
const sldMfreq = document.getElementById('sld-m-freq'), valMfreq = document.getElementById('val-m-freq');

document.querySelectorAll('.mod-type-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    document.querySelectorAll('.mod-type-btn').forEach(b => b.classList.remove('active'));
    e.currentTarget.classList.add('active');
    amType = e.currentTarget.getAttribute('data-mod');
  });
});

// Envolvente toggle
let showEnvelope = false;
const btnEnvelope = document.getElementById('btn-toggle-envelope');
const legEnvIndicator = document.getElementById('leg-env-indicator');

btnEnvelope.addEventListener('click', () => {
  showEnvelope = !showEnvelope;
  btnEnvelope.classList.toggle('active', showEnvelope);
  legEnvIndicator.style.display = showEnvelope ? 'flex' : 'none';
});

function drawAnalogModulator() {
  const w = amCtx.canvas.width = amCtx.canvas.clientWidth;
  const h = amCtx.canvas.height = amCtx.canvas.clientHeight;
  const midY = h / 2;

  // Valores
  const Ac = parseFloat(sldCamp.value);
  const fc = parseFloat(sldCfreq.value);
  const phaseDeg = parseFloat(sldCphase.value);
  const phaseRad = phaseDeg * Math.PI / 180;
  const Am = parseFloat(sldMamp.value);
  const fm = parseFloat(sldMfreq.value);

  // Updates UI
  valCamp.innerText = Ac.toFixed(2); sldCamp.style.setProperty('--pct', (Ac-0.1)/(2-0.1)*100+'%');
  valCfreq.innerText = fc.toFixed(1) + ' Hz'; sldCfreq.style.setProperty('--pct', (fc-0.5)/(8-0.5)*100+'%');
  valCphase.innerText = phaseDeg.toFixed(0) + '°'; sldCphase.style.setProperty('--pct', (phaseDeg+180)/(360)*100+'%');
  valMamp.innerText = Am.toFixed(2); sldMamp.style.setProperty('--pct', (Am)/(1.5)*100+'%');
  valMfreq.innerText = fm.toFixed(1) + ' Hz'; sldMfreq.style.setProperty('--pct', (fm-0.1)/(3-0.1)*100+'%');

  // Metricas
  document.getElementById('am-metric-freq').innerText = fc.toFixed(1) + ' Hz';
  document.getElementById('am-metric-mi').innerText = (amType==='AM') ? (Am/Ac).toFixed(2) : (Am*fc).toFixed(2);
  document.getElementById('am-metric-bw').innerText = (amType==='AM') ? (2*fm).toFixed(1) + ' Hz' : (2*(Am+1)*fm).toFixed(1) + ' Hz';

  amCtx.clearRect(0,0,w,h);

  // Señal Portadora (Fondo, Violeta)
  amCtx.beginPath();
  amCtx.strokeStyle = 'rgba(139,92,246,0.3)';
  amCtx.setLineDash([4,4]);
  amCtx.lineWidth = 1;
  for(let x=0; x<w; x++) {
    const t = (x/w)*5 + time*0.5;
    const y = midY - (Ac * Math.cos(TAU * fc * t + phaseRad)) * (h/4);
    if(x===0) amCtx.moveTo(x,y); else amCtx.lineTo(x,y);
  }
  amCtx.stroke();

  // Señal Mensaje (Fondo, Verde)
  amCtx.beginPath();
  amCtx.strokeStyle = 'rgba(16,185,129,0.4)';
  for(let x=0; x<w; x++) {
    const t = (x/w)*5 + time*0.5;
    const y = midY - (Am * Math.cos(TAU * fm * t)) * (h/4);
    if(x===0) amCtx.moveTo(x,y); else amCtx.lineTo(x,y);
  }
  amCtx.stroke();
  amCtx.setLineDash([]);

  // Señal Modulada
  amCtx.beginPath();
  amCtx.lineWidth = 2.5;
  for(let x=0; x<w; x++) {
    const t = (x/w)*5 + time*0.5;
    const msg = Am * Math.cos(TAU * fm * t);
    let s = 0;
    
    if(amType === 'AM') {
      s = (Ac + msg) * Math.cos(TAU * fc * t + phaseRad);
    } else if (amType === 'FM') {
      // Int(msg) = (Am / (TAU*fm)) * sin(...) -> simplificado visualmente
      const kf = 3.0; 
      s = Ac * Math.cos(TAU * fc * t + phaseRad + kf * (Am/fm) * Math.sin(TAU * fm * t));
    } else if (amType === 'PM') {
      const kp = 2.5;
      s = Ac * Math.cos(TAU * fc * t + phaseRad + kp * msg);
    }
    
    const y = midY - s * (h/4);
    if(x===0) amCtx.moveTo(x,y); else amCtx.lineTo(x,y);
  }
  
  // Gradiente Cyan brillante para Modulada
  const grad = amCtx.createLinearGradient(0,0,w,0);
  grad.addColorStop(0, '#06b6d4');
  grad.addColorStop(0.5, '#38bdf8');
  grad.addColorStop(1, '#0ea5e9');
  amCtx.strokeStyle = grad;
  amCtx.stroke();

  // ── Envolvente ──
  if (showEnvelope) {
    amCtx.setLineDash([6, 4]);
    amCtx.lineWidth = 2;
    amCtx.strokeStyle = 'rgba(249,115,22,0.85)';

    // Envolvente superior +e(t)
    amCtx.beginPath();
    for (let x = 0; x < w; x++) {
      const t = (x / w) * 5 + time * 0.5;
      let env = 0;

      if (amType === 'AM') {
        // AM: la envolvente es |Ac + m(t)| = |Ac + Am·cos(2πfm·t)|
        // En AM convencional, la envolvente positiva es (Ac + Am·cos(2πfm·t))
        env = Ac + Am * Math.cos(TAU * fm * t);
      } else {
        // FM y PM: modulación angular → envolvente constante = Ac
        // Propiedad fundamental: la amplitud no varía en modulación de ángulo
        env = Ac;
      }

      const y = midY - env * (h / 4);
      if (x === 0) amCtx.moveTo(x, y); else amCtx.lineTo(x, y);
    }
    amCtx.stroke();

    // Envolvente inferior -e(t)
    amCtx.beginPath();
    for (let x = 0; x < w; x++) {
      const t = (x / w) * 5 + time * 0.5;
      let env = 0;

      if (amType === 'AM') {
        env = Ac + Am * Math.cos(TAU * fm * t);
      } else {
        env = Ac;
      }

      const y = midY + env * (h / 4);
      if (x === 0) amCtx.moveTo(x, y); else amCtx.lineTo(x, y);
    }
    amCtx.stroke();

    amCtx.setLineDash([]);
  }
}

/** 5. Modulador Digital & Fasor **/
let digType = 'BPSK';
let bitstream = [1, 0, 1, 1, 0, 0, 1, 0]; // 8 bits initiales
const digCtx = document.getElementById('dig-canvas').getContext('2d');
const phaCtx = document.getElementById('phasor-canvas').getContext('2d');
const bitContainer = document.getElementById('bit-editor');

let qamN = 16;

// Botones Modulacion Digital
document.querySelectorAll('.dig-type-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    document.querySelectorAll('.dig-type-btn').forEach(b => b.classList.remove('active'));
    e.currentTarget.classList.add('active');
    digType = e.currentTarget.getAttribute('data-dig');
    
    const qamOpts = document.getElementById('qam-options');
    if(qamOpts) qamOpts.style.display = (digType === 'QAM') ? 'flex' : 'none';
    updateModulationState();
  });
});

document.querySelectorAll('#qam-options .scheme-pill').forEach(btn => {
  btn.addEventListener('click', (e) => {
    document.querySelectorAll('#qam-options .scheme-pill').forEach(b => b.classList.remove('active'));
    e.currentTarget.classList.add('active');
    qamN = parseInt(e.currentTarget.getAttribute('data-n'));
    updateModulationState();
  });
});

function updateModulationState() {
  let requiredBits = 8;
  if (digType === 'QPSK') requiredBits = 8;
  if (digType === 'QAM') {
    if (qamN === 4) requiredBits = 8;
    if (qamN === 16) requiredBits = 16;
    if (qamN === 64) requiredBits = 24;
  }
  
  if (bitstream.length !== requiredBits) {
    const newStream = [];
    for(let i=0; i<requiredBits; i++) {
      newStream.push(i < bitstream.length ? bitstream[i] : (Math.random() > 0.5 ? 1 : 0));
    }
    bitstream = newStream;
    renderBitEditor();
  }
}

// Editor de Bits
function renderBitEditor() {
  bitContainer.innerHTML = '';
  bitstream.forEach((bit, i) => {
    const btn = document.createElement('div');
    btn.className = `bit-btn bit-${bit}`;
    btn.innerText = bit;
    btn.addEventListener('click', () => {
      bitstream[i] = bit === 1 ? 0 : 1;
      renderBitEditor();
    });
    bitContainer.appendChild(btn);
  });
}
document.getElementById('btn-rand-bits').addEventListener('click', () => {
  for(let i=0; i<bitstream.length; i++) bitstream[i] = Math.random() > 0.5 ? 1 : 0;
  renderBitEditor();
});
renderBitEditor();

function bitsToCoord(bits) {
  let bin = bits[0];
  let valInt = bin;
  for(let i=1; i<bits.length; i++) {
    bin = bin ^ bits[i];
    valInt = (valInt << 1) | bin;
  }
  const maxVal = (1 << bits.length) - 1;
  return 2 * valInt - maxVal;
}

let digitalTime = 0;

function drawDigitalModulator() {
  const speedVal = document.getElementById('sld-dig-speed') ? parseFloat(document.getElementById('sld-dig-speed').value) : 0.2;
  digitalTime += 0.016 * speedVal;
  
  if (document.getElementById('val-dig-speed')) {
    const sldDigSpeed = document.getElementById('sld-dig-speed');
    document.getElementById('val-dig-speed').innerText = speedVal.toFixed(2) + 'x';
    sldDigSpeed.style.setProperty('--pct', ((speedVal - 0.05)/(1.0 - 0.05))*100 + '%');
  }

  const w = digCtx.canvas.width = digCtx.canvas.clientWidth;
  const h = digCtx.canvas.height = digCtx.canvas.clientHeight;
  const midY = h / 2;

  const bitsCount = bitstream.length;
  const bitWidth = w / bitsCount;
  
  // Onda cuadrada (NRZ)
  digCtx.beginPath();
  digCtx.strokeStyle = 'rgba(16,185,129,0.35)';
  digCtx.lineWidth = 2;
  for(let x=0; x<w; x++) {
    const t_global = (x/w) + digitalTime;
    const bitIdx = Math.floor(t_global * bitsCount) % bitsCount;
    const bit = bitstream[bitIdx];
    const y = bit === 1 ? h*0.2 : h*0.8;
    if(x===0) digCtx.moveTo(x,y); else digCtx.lineTo(x,y);
  }
  digCtx.stroke();

  // Señal Modulada
  digCtx.beginPath();
  digCtx.lineWidth = 3;
  const fc = 4;
  
  for(let x=0; x<w; x++) {
    const t_global = (x/w) + digitalTime;
    const bitIdx = Math.floor(t_global * bitsCount) % bitsCount;
    const bit = bitstream[bitIdx];
    let s_val = 0;

    if (digType === 'ASK') {
      const amp = bit === 1 ? 1 : 0.2;
      s_val = amp * Math.sin(TAU * fc * bitsCount * t_global);
    } else if (digType === 'FSK') {
      const freq = bit === 1 ? fc*1.5 : fc*0.5;
      s_val = Math.sin(TAU * freq * bitsCount * t_global);
    } else if (digType === 'BPSK') {
      const phase = bit === 1 ? 0 : Math.PI;
      s_val = Math.sin(TAU * fc * bitsCount * t_global + phase);
    } else if (digType === 'QPSK') {
      const symIdx = Math.floor(bitIdx / 2) * 2;
      const bitI = bitstream[symIdx];
      const bitQ = bitstream[(symIdx+1)%bitsCount];
      const phase = (bitI===1 && bitQ===1) ? Math.PI/4 : 
                    (bitI===0 && bitQ===1) ? 3*Math.PI/4 : 
                    (bitI===0 && bitQ===0) ? 5*Math.PI/4 : 7*Math.PI/4;
      s_val = Math.sin(TAU * fc * bitsCount * t_global + phase);
    } else if (digType === 'QAM') {
      const bitsPerSym = Math.log2(qamN);
      const bitsPerAxis = bitsPerSym / 2;
      const symIdx = Math.floor(bitIdx / bitsPerSym) * bitsPerSym;
      
      const i_bits = [];
      const q_bits = [];
      for (let k=0; k<bitsPerAxis; k++) {
        i_bits.push(bitstream[(symIdx + k) % bitsCount]);
        q_bits.push(bitstream[(symIdx + bitsPerAxis + k) % bitsCount]);
      }
      
      const maxVal = (1 << bitsPerAxis) - 1;
      const i_val = bitsToCoord(i_bits) / maxVal;
      const q_val = bitsToCoord(q_bits) / maxVal;
      
      const phase = Math.atan2(q_val, i_val);
      const mag = Math.sqrt(i_val*i_val + q_val*q_val) / Math.SQRT2;
      s_val = mag * Math.sin(TAU * fc * bitsCount * t_global + phase);
    }

    const y = midY - s_val * (h*0.35);
    if(x===0) digCtx.moveTo(x,y); else digCtx.lineTo(x,y);
  }
  
  const grad = digCtx.createLinearGradient(0,0,w,0);
  grad.addColorStop(0, '#06b6d4');
  grad.addColorStop(1, '#8b5cf6');
  digCtx.strokeStyle = grad;
  digCtx.stroke();

  // Grid vertical
  digCtx.beginPath();
  digCtx.strokeStyle = 'rgba(255,255,255,0.05)';
  digCtx.lineWidth = 1;
  const offset = (digitalTime * bitsCount) % 1;
  for(let i=0; i<=bitsCount; i++) {
    const gridX = (i - offset) * bitWidth;
    if(gridX >= 0 && gridX <= w) {
      digCtx.moveTo(gridX, 0);
      digCtx.lineTo(gridX, h);
    }
  }
  digCtx.stroke();

  // === DIBUJAR FASOR ===
  const pw = phaCtx.canvas.width;
  const ph = phaCtx.canvas.height;
  const R = pw/2 - 25; // Espacio para labels
  phaCtx.clearRect(0,0,pw,ph);
  
  phaCtx.beginPath();
  phaCtx.strokeStyle = 'rgba(255,255,255,0.1)';
  phaCtx.moveTo(0, ph/2); phaCtx.lineTo(pw, ph/2);
  phaCtx.moveTo(pw/2, 0); phaCtx.lineTo(pw/2, ph);
  phaCtx.stroke();
  
  phaCtx.beginPath();
  phaCtx.arc(pw/2, ph/2, R, 0, TAU);
  phaCtx.strokeStyle = 'rgba(255,255,255,0.05)';
  phaCtx.stroke();

  // Puntos ideales de constelación y labels
  phaCtx.font = '10px var(--fm)';
  phaCtx.textAlign = 'center';
  phaCtx.textBaseline = 'middle';
  
  let idealPts = [];
  if (digType === 'BPSK') {
    idealPts = [{i:1, q:0, l:'1'}, {i:-1, q:0, l:'0'}];
  } else if (digType === 'QPSK') {
    idealPts = [
      {i:1, q:1, l:'11'}, {i:-1, q:1, l:'01'},
      {i:-1, q:-1, l:'00'}, {i:1, q:-1, l:'10'}
    ];
  } else if (digType === 'QAM') {
    const bitsPerSym = Math.log2(qamN);
    const bitsPerAxis = bitsPerSym / 2;
    const maxVal = (1 << bitsPerAxis) - 1;

    const totalPts = 1 << bitsPerSym;
    for(let i=0; i<totalPts; i++) {
      const bits = i.toString(2).padStart(bitsPerSym, '0').split('').map(Number);
      const i_bits = bits.slice(0, bitsPerAxis);
      const q_bits = bits.slice(bitsPerAxis);
      const i_val = bitsToCoord(i_bits) / maxVal;
      const q_val = bitsToCoord(q_bits) / maxVal;
      idealPts.push({i: i_val, q: q_val, l: bits.join('')});
    }
  } else if (digType === 'ASK') {
    idealPts = [{i:1, q:0, l:'1'}, {i:0.2, q:0, l:'0'}];
  }

  idealPts.forEach(pt => {
    let normI = pt.i;
    let normQ = pt.q;
    if (digType === 'QPSK') {
      normI *= Math.cos(Math.PI/4);
      normQ *= Math.sin(Math.PI/4);
    } else if (digType === 'QAM') {
      normI /= Math.SQRT2;
      normQ /= Math.SQRT2;
    }
    const px = pw/2 + normI * R;
    const py = ph/2 - normQ * R;
    
    phaCtx.beginPath();
    phaCtx.arc(px, py, 2.5, 0, TAU);
    phaCtx.fillStyle = 'rgba(255,255,255,0.4)';
    phaCtx.fill();
    
    phaCtx.fillStyle = 'rgba(255,255,255,0.6)';
    if (digType !== 'QAM' || qamN <= 16) {
      phaCtx.fillText(pt.l, px, py - 10);
    }
  });

  // Determinar bit actual en el centro de la pantalla
  const center_t_global = 0.5 + digitalTime;
  const activeBitIdx = Math.floor(center_t_global * bitsCount) % bitsCount;
  
  const bitBtns = document.querySelectorAll('.bit-btn');
  bitBtns.forEach((b,i) => {
    b.style.transform = (i===activeBitIdx) ? 'scale(1.15) translateY(-3px)' : 'none';
    b.style.boxShadow = (i===activeBitIdx) ? '0 4px 12px rgba(6,182,212,0.4)' : 'none';
  });

  let phaAngle = 0;
  let phaMag = 1;
  const activeBit = bitstream[activeBitIdx];
  
  if (digType === 'ASK') {
    phaMag = activeBit === 1 ? 1 : 0.2;
    phaAngle = 0;
  } else if (digType === 'FSK') {
    const freq = activeBit === 1 ? 2 : -2;
    phaAngle = (digitalTime * 5 * freq) % TAU;
  } else if (digType === 'BPSK') {
    phaAngle = activeBit === 1 ? 0 : Math.PI;
  } else if (digType === 'QPSK') {
    const symIdx = Math.floor(activeBitIdx / 2) * 2;
    const bitI = bitstream[symIdx];
    const bitQ = bitstream[(symIdx+1)%bitsCount];
    phaAngle = (bitI===1 && bitQ===1) ? Math.PI/4 : 
               (bitI===0 && bitQ===1) ? 3*Math.PI/4 : 
               (bitI===0 && bitQ===0) ? 5*Math.PI/4 : 7*Math.PI/4;
  } else if (digType === 'QAM') {
    const bitsPerSym = Math.log2(qamN);
    const bitsPerAxis = bitsPerSym / 2;
    const symIdx = Math.floor(activeBitIdx / bitsPerSym) * bitsPerSym;
    
    const i_bits = [];
    const q_bits = [];
    for (let k=0; k<bitsPerAxis; k++) {
      i_bits.push(bitstream[(symIdx + k) % bitsCount]);
      q_bits.push(bitstream[(symIdx + bitsPerAxis + k) % bitsCount]);
    }
    
    const maxVal = (1 << bitsPerAxis) - 1;
    const i_val = bitsToCoord(i_bits) / maxVal;
    const q_val = bitsToCoord(q_bits) / maxVal;
    
    phaAngle = Math.atan2(q_val, i_val);
    phaMag = Math.sqrt(i_val*i_val + q_val*q_val) / Math.SQRT2;
  }

  const vx = pw/2 + Math.cos(phaAngle) * R * phaMag;
  const vy = ph/2 - Math.sin(phaAngle) * R * phaMag;
  
  phaCtx.beginPath();
  phaCtx.moveTo(pw/2, ph/2);
  phaCtx.lineTo(vx, vy);
  phaCtx.strokeStyle = '#06b6d4';
  phaCtx.lineWidth = 3;
  phaCtx.stroke();
  
  phaCtx.beginPath();
  phaCtx.arc(vx, vy, 4, 0, TAU);
  phaCtx.fillStyle = '#fff';
  phaCtx.fill();
  phaCtx.shadowBlur = 10;
  phaCtx.shadowColor = '#06b6d4';
  phaCtx.shadowBlur = 0;

  document.getElementById('dm-metric-type').innerText = digType === 'QAM' ? `${qamN}QAM` : digType;
  let bps = '1';
  if(digType === 'QPSK') bps = '2';
  if(digType === 'QAM') bps = Math.log2(qamN).toString();
  document.getElementById('dm-metric-bps').innerText = bps;
  document.getElementById('dm-metric-baud').innerText = (fc).toFixed(1);
  document.getElementById('dm-metric-phase').innerText = (digType==='BPSK' || digType==='QPSK' || digType==='QAM') ? 'Var' : '0°';
}


/** 6. Constelación (QAM/PSK) **/
let scheme = 'QAM16';
const constCtx = document.getElementById('const-canvas').getContext('2d');

const sldSnr = document.getElementById('sld-snr'), valSnr = document.getElementById('val-snr');
const sldJitter = document.getElementById('sld-jitter'), valJitter = document.getElementById('val-jitter');
const sldImb = document.getElementById('sld-imbalance'), valImb = document.getElementById('val-imbalance');

document.querySelectorAll('.scheme-pill').forEach(btn => {
  btn.addEventListener('click', (e) => {
    document.querySelectorAll('.scheme-pill').forEach(b => b.classList.remove('active'));
    e.currentTarget.classList.add('active');
    scheme = e.currentTarget.getAttribute('data-scheme');
  });
});

function getIdealPoints(type) {
  let pts = [];
  if(type === 'BPSK') return [{i:1, q:0, l:'1'}, {i:-1, q:0, l:'0'}];
  if(type === 'QPSK') return [{i:1,q:1,l:'00'},{i:-1,q:1,l:'01'},{i:-1,q:-1,l:'11'},{i:1,q:-1,l:'10'}];
  if(type === '8PSK') {
    for(let k=0; k<8; k++) pts.push({i: Math.cos(k*Math.PI/4)*1.4, q: Math.sin(k*Math.PI/4)*1.4, l:k.toString(2).padStart(3,'0')});
    return pts;
  }
  if(type === 'QAM16') {
    let k=0;
    for(let q of [3,1,-1,-3]) {
      for(let i of [-3,-1,1,3]) {
        pts.push({i:i, q:q, l:k.toString(2).padStart(4,'0')}); k++;
      }
    }
    return pts;
  }
  if(type === 'QAM32') {
    // Cross Constellation (6x6 minus corners)
    let k=0;
    for(let q of [5,3,1,-1,-3,-5]) {
      for(let i of [-5,-3,-1,1,3,5]) {
        if(Math.abs(i)===5 && Math.abs(q)===5) continue; // Skip corners
        pts.push({i:i, q:q, l:k.toString(2).padStart(5,'0')}); k++;
      }
    }
    return pts;
  }
  if(type === 'QAM64') {
    let k=0;
    for(let q of [7,5,3,1,-1,-3,-5,-7]) {
      for(let i of [-7,-5,-3,-1,1,3,5,7]) {
        pts.push({i:i, q:q, l:k.toString(2).padStart(6,'0')}); k++;
      }
    }
    return pts;
  }
  return pts;
}

function drawConstellation() {
  const w = constCtx.canvas.width = constCtx.canvas.clientWidth;
  const h = constCtx.canvas.height = constCtx.canvas.clientHeight;
  const cx = w/2 + constOffsetX;
  const cy = h/2 + constOffsetY;
  const scale = (h / 20) * constZoom;
  
  const snr = parseFloat(sldSnr.value);
  const jitterDeg = parseFloat(sldJitter.value);
  const imbPct = parseFloat(sldImb.value);

  valSnr.innerText = snr + ' dB'; sldSnr.style.setProperty('--pct', (snr)/(40)*100+'%');
  valJitter.innerText = jitterDeg + '°'; sldJitter.style.setProperty('--pct', (jitterDeg)/(45)*100+'%');
  valImb.innerText = imbPct + '%'; sldImb.style.setProperty('--pct', (imbPct+30)/(60)*100+'%');

  constCtx.clearRect(0,0,w,h);

  // Ejes I/Q
  constCtx.beginPath();
  constCtx.strokeStyle = 'rgba(255,255,255,0.15)';
  constCtx.lineWidth = 1;
  constCtx.moveTo(0, cy); constCtx.lineTo(w, cy);
  constCtx.moveTo(cx, 0); constCtx.lineTo(cx, h);
  constCtx.stroke();
  constCtx.fillStyle = 'rgba(255,255,255,0.3)';
  constCtx.font = '12px var(--fm)';
  constCtx.fillText('+I', w-20, cy-10);
  constCtx.fillText('+Q', cx+10, 20);

  const ideal = getIdealPoints(scheme);
  const M = ideal.length;
  const bpsHz = Math.log2(M);

  // Distancia minima teórica
  let dmin = 999;
  if(ideal.length > 1) {
    let minD = 999;
    for(let i=0; i<ideal.length; i++) {
        for(let j=i+1; j<ideal.length; j++) {
            let dx = ideal[i].i - ideal[j].i;
            let dy = ideal[i].q - ideal[j].q;
            let d = Math.sqrt(dx*dx + dy*dy);
            if(d < minD) minD = d;
        }
    }
    dmin = minD;
  }

  // Calcular Energía Promedio para normalizar métricas y ruido
  let E_avg = 0;
  ideal.forEach(pt => {
    E_avg += pt.i*pt.i + pt.q*pt.q;
  });
  E_avg /= ideal.length;

  const dmin_norm = dmin / Math.sqrt(E_avg);

  // Canal
  const noiseSigma = Math.pow(10, -snr/20) * 1.5 * Math.sqrt(E_avg); 
  const jitterRad = jitterDeg * Math.PI / 180;
  const gainI = 1 + (imbPct/100);

  // Render nubes
  const pointsPerSymbol = 30; // Particulas por frame

  ideal.forEach(pt => {
    // Dibujar punto ideal
    const idX = cx + pt.i * scale;
    const idY = cy - pt.q * scale;
    
    constCtx.beginPath();
    constCtx.arc(idX, idY, 3, 0, TAU);
    constCtx.fillStyle = '#8b5cf6';
    constCtx.fill();

    // Dibujar nubes ruidosas
    constCtx.fillStyle = (scheme.includes('64') || scheme.includes('32')) ? 'rgba(249,115,22,0.8)' : 'rgba(6,182,212,0.9)';
    for(let n=0; n<pointsPerSymbol; n++) {
      let i = pt.i;
      let q = pt.q;

      // Imbalance
      i *= gainI;

      // Jitter (Rotación)
      const instJitter = (Math.random()-0.5) * jitterRad;
      const r_i = i * Math.cos(instJitter) - q * Math.sin(instJitter);
      const r_q = i * Math.sin(instJitter) + q * Math.cos(instJitter);

      // AWGN
      const f_i = r_i + gaussianNoise() * noiseSigma;
      const f_q = r_q + gaussianNoise() * noiseSigma;

      const px = cx + f_i * scale;
      const py = cy - f_q * scale;

      constCtx.fillRect(px - 1.25, py - 1.25, 2.5, 2.5);
    }
    
    // Etiqueta binaria (solo si M<=16 por legibilidad)
    if(M <= 16) {
      constCtx.fillStyle = 'rgba(255,255,255,0.4)';
      constCtx.font = '10px var(--fm)';
      constCtx.fillText(pt.l, idX+6, idY-6);
    }
  });

  // Metricas
  document.getElementById('metric-M').innerText = M;
  document.getElementById('metric-bpsHz').innerText = bpsHz;
  document.getElementById('metric-dmin').innerText = dmin_norm.toFixed(2);
  
  // Area / Margen de error aproximado
  const margin = Math.max(0, 1 - (noiseSigma * 4 / dmin));
  document.getElementById('metric-area').innerText = margin.toFixed(2);
  document.getElementById('area-bar').style.width = (margin*100) + '%';
  document.getElementById('area-bar').style.background = margin > 0.5 ? 'var(--g)' : margin > 0.2 ? 'var(--o)' : 'var(--r)';
}

let constZoom = 1.0;
let constOffsetX = 0;
let constOffsetY = 0;
let isPanning = false;
let startPanX = 0;
let startPanY = 0;

const constCanvasEl = document.getElementById('const-canvas');

constCanvasEl.addEventListener('mousedown', (e) => {
  isPanning = true;
  startPanX = e.clientX - constOffsetX;
  startPanY = e.clientY - constOffsetY;
  constCanvasEl.style.cursor = 'grabbing';
});

window.addEventListener('mouseup', () => {
  if(isPanning) {
    isPanning = false;
    constCanvasEl.style.cursor = 'grab';
  }
});

window.addEventListener('mousemove', (e) => {
  if (!isPanning) return;
  constOffsetX = e.clientX - startPanX;
  constOffsetY = e.clientY - startPanY;
});

constCanvasEl.addEventListener('wheel', (e) => {
  e.preventDefault();
  
  const rect = constCanvasEl.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;
  
  const w = constCanvasEl.clientWidth;
  const h = constCanvasEl.clientHeight;
  const cx_base = w/2;
  const cy_base = h/2;
  
  const zoomSpeed = 0.15;
  const oldZoom = constZoom;
  
  if (e.deltaY < 0) {
    constZoom *= (1 + zoomSpeed);
  } else {
    constZoom /= (1 + zoomSpeed);
  }
  if (constZoom < 0.2) constZoom = 0.2;
  if (constZoom > 40.0) constZoom = 40.0;
  
  const zoomRatio = constZoom / oldZoom;
  constOffsetX = mouseX - cx_base - (mouseX - cx_base - constOffsetX) * zoomRatio;
  constOffsetY = mouseY - cy_base - (mouseY - cy_base - constOffsetY) * zoomRatio;
}, {passive: false});

constCanvasEl.addEventListener('dblclick', () => {
  constZoom = 1.0;
  constOffsetX = 0;
  constOffsetY = 0;
});


/** 7. Main Render Loop **/
function animate() {
  time += 0.016; // 60fps aprox time step
  
  drawMiniatures();
  drawAnalogModulator();
  drawDigitalModulator();
  drawConstellation();

  requestAnimationFrame(animate);
}

// Iniciar
animate();
