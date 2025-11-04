const API = 'https://estoque-backend-yolf.onrender.com';
const listaEl = document.getElementById('lista');
const alertaEl = document.getElementById('alerta');

async function carregar(){
  try{
    const res = await fetch(`${API}/itens`);
    const itens = await res.json();
    renderLista(itens);
    checarAlertas(itens);
  }catch(err){
    console.error(err);
    alertaEl.textContent = 'Erro ao conectar com o servidor';
    alertaEl.classList.remove('hidden');
  }
}

function checarAlertas(itens){
  const baixos = itens.filter(i => i.quantidade <= i.minimo);
  if(baixos.length){
    alertaEl.textContent = `⚠️ ${baixos.length} item(s) abaixo do mínimo: ${baixos.map(b=>b.nome).join(', ')}`;
    alertaEl.classList.remove('hidden');
  } else {
    alertaEl.classList.add('hidden');
  }
}

function renderLista(itens){
  if(!itens.length){
    listaEl.innerHTML = `<p style="color:var(--muted)">Nenhum item no estoque — adicione um item.</p>`;
    return;
  }
  listaEl.innerHTML = itens.map(i => {
    const status = i.quantidade <= i.minimo ? 'baixo' : (i.quantidade <= Math.ceil(i.minimo*1.5) ? 'atencao' : 'ok');
    const tagText = status === 'baixo' ? 'BAIXO' : status === 'atencao' ? 'ATENÇÃO' : 'OK';
    return `
      <div class="card" data-id="${i.id}">
        <div class="left">
          <input type="checkbox" class="sel" value="${i.id}">
          <div class="meta">
            <div class="nome">${i.nome}</div>
            <div class="qtd">${i.quantidade} ${i.unidade} • mínimo ${i.minimo}</div>
          </div>
        </div>
        <div class="actions">
          <span class="tag ${status}">${tagText}</span>
          <input type="number" class="qinput" id="q${i.id}" placeholder="Qtd" min="1">
          <button class="smallbtn" onclick="entradaItem(${i.id})">+ Entrada</button>
          <button class="smallbtn" onclick="saidaItem(${i.id})">- Saída</button>
          <button class="delete" onclick="deletar(${i.id})">Excluir</button>
        </div>
      </div>
    `;
  }).join('');
}

async function entradaItem(id){
  const v = Number(document.getElementById(`q${id}`).value) || 0;
  if(!v){ alert('Digite a quantidade'); return; }
  await fetch(`${API}/entrada`, {
    method:'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({id, quantidade: v})
  });
  await carregar();
}

async function saidaItem(id){
  const v = Number(document.getElementById(`q${id}`).value) || 0;
  if(!v){ alert('Digite a quantidade'); return; }
  await fetch(`${API}/saida`, {
    method:'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({id, quantidade: v})
  });
  await carregar();
}

document.getElementById('btnAdd').addEventListener('click', async ()=>{
  const nome = document.getElementById('novoNome').value.trim();
  const qtd = Number(document.getElementById('novoQtd').value) || 0;
  const min = Number(document.getElementById('novoMin').value) || 5;
  const un = document.getElementById('novoUn').value.trim() || 'un';
  if(!nome){ alert('Digite o nome'); return; }
  await fetch(`${API}/itens`, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({nome, quantidade: qtd, minimo: min, unidade: un})
  });
  document.getElementById('novoNome').value='';
  document.getElementById('novoQtd').value='';
  document.getElementById('novoMin').value='';
  document.getElementById('novoUn').value='';
  await carregar();
});

document.getElementById('btnEntrada').addEventListener('click', async ()=>{
  const checked = [...document.querySelectorAll('.sel:checked')].map(i=>i.value);
  if(!checked.length){ alert('Selecione itens'); return; }
  for(const id of checked){
    const q = Number(document.getElementById(`q${id}`).value) || 1;
    await fetch(`${API}/entrada`, {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({id:Number(id), quantidade:q})
    });
  }
  await carregar();
});

document.getElementById('btnSaida').addEventListener('click', async ()=>{
  const checked = [...document.querySelectorAll('.sel:checked')].map(i=>i.value);
  if(!checked.length){ alert('Selecione itens'); return; }
  for(const id of checked){
    const q = Number(document.getElementById(`q${id}`).value) || 1;
    await fetch(`${API}/saida`, {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({id:Number(id), quantidade:q})
    });
  }
  await carregar();
});

async function deletar(id){
  if(!confirm('Excluir esse item? Isso removerá também movimentações relacionadas.')) return;
  try {
    const res = await fetch(`${API}/itens/${id}`, { method:'DELETE' });
    if(res.status === 200 || res.status === 204){
      await carregar();
      alert('Item excluído.');
    } else {
      const txt = await res.text();
      alert('Erro ao excluir no servidor. Se o backend não suporta DELETE, execute a rota de exclusão no backend. Resposta: ' + txt);
    }
  } catch(err){
    alert('Erro ao tentar excluir: ' + err.message);
  }

  if('serviceWorker' in navigator){
  navigator.serviceWorker.register('/service-worker.js').catch(()=>console.log('sw fail'));
}

}

carregar();
