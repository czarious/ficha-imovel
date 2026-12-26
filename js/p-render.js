/* arquivo: p-render.js | versao: 0.7.9 */
/* ============================================================
   p-render.js — Renderização da ficha técnica completa (p-imovel.html)
   Depende de: p-ui.js (formatarData, formatarEndereco, escaparHTML)
   ============================================================ */

function renderizarFicha(imovel) {
  const container = document.getElementById('ficha-container');
  if (!container) return;

  if (!imovel) {
    container.innerHTML = `
      <div class="ficha-erro">
        <h3>Imóvel não encontrado</h3>
        <p>O ID informado não corresponde a nenhum imóvel cadastrado.</p>
        <a href="index.html" class="btn btn-verde" style="margin-top:20px;display:inline-flex;">
          ← Voltar ao portal
        </a>
      </div>`;
    return;
  }

  const loc = imovel.localizacao || {};
  const cad = imovel.anunciante || {};
  const endereco = formatarEndereco(loc);
  document.title = `${endereco} — ${APP_NOME}`;

  let html = `
    <header class="ficha-cabecalho">
      <h1 class="ficha-titulo">${escaparHTML(loc['Rua'] || 'Imóvel')}, ${escaparHTML(loc['Número'] || loc['Numero'])}</h1>
      <p class="ficha-subtitulo">
        ${escaparHTML(loc['Cidade'])}${loc['Estado'] ? ', ' + escaparHTML(loc['Estado']) : ''}
        ${loc['CEP'] ? '&nbsp;·&nbsp; CEP ' + escaparHTML(loc['CEP']) : ''}
      </p>
      ${loc['Complemento'] ? `<p class="ficha-complemento">${escaparHTML(loc['Complemento'])}</p>` : ''}
      <span class="ficha-importado">📅 Importado em ${formatarData(imovel.importadoEm, 'longo')}</span>
    </header>`;

  /* Seção Destaques — badges automáticos dos atributos = Sim */
  if (imovel.comodos && imovel.comodos.length > 0) {
    const destaquesHTML = renderDestaques(imovel.comodos);
    if (destaquesHTML) html += destaquesHTML;
  }

  /* Tabela resumo de cômodos */
  if (imovel.comodos && imovel.comodos.length > 0) {
    html += renderTabelaResumo(imovel.comodos);
  }

  /* Grupos do Imóvel (Localização, Informações Técnicas…) — dinâmicos com pré-ordem */
  html += renderGruposImovel(imovel);

  /* Anunciante — fechada por padrão */
  if (Object.keys(cad).length > 0) {
    html += renderSecaoAccordion('anunciante', '👤 Anunciante',
      `<div class="ficha-grid-atributos">
        ${Object.entries(cad).map(([k, v]) => renderAtributo(k, v)).join('')}
      </div>`, false);
  }

  /* Cômodos ou Edificações */
  if (imovel.edificacoes && imovel.edificacoes.length > 0) {
    html += renderEdificacoes(imovel.edificacoes);
  } else if (imovel.comodos && imovel.comodos.length > 0) {
    const comodosHTML = imovel.comodos.map((c, idx) => renderComodoAccordion(c, idx)).join('');
    html += `
      <section class="ficha-secao">
        <h2 class="ficha-secao-titulo">🏠 Detalhamento por cômodo</h2>
        <div class="comodos-lista">${comodosHTML}</div>
      </section>`;
  }

  container.innerHTML = html;
}

/* ================================================================
   EDIFICAÇÕES
   ================================================================ */
function renderEdificacoes(edificacoes) {
  const containers = edificacoes.map((ed, i) => {
    const titulo    = ed.nome || `Edificação ${i + 1}`;
    const areaConstr = ed['Área construída (m²)'];
    const areaTag   = areaConstr ? `<span class="ed-area-tag">🏗 ${escaparHTML(areaConstr)} m²</span>` : '';
    const comodosHTML = (ed.comodos && ed.comodos.length > 0)
      ? `<div class="ed-comodos-lista">${ed.comodos.map((c, idx) => renderComodoAccordion(c, idx)).join('')}</div>`
      : '';
    return `
      <div class="ed-container">
        <div class="ed-container-header" onclick="toggleEdContainer(${i})">
          <span class="ed-container-nome">🏚 ${escaparHTML(titulo)}</span>
          ${areaTag}
          <span class="ed-container-arrow aberto" id="arrow-ed-${i}">▾</span>
        </div>
        <div class="ed-container-body" id="corpo-ed-${i}">
          ${comodosHTML}
        </div>
      </div>`;
  }).join('');

  return `
    <section class="ficha-secao">
      <h2 class="ficha-secao-titulo">🏗 Edificações</h2>
      ${containers}
    </section>`;
}

/* ================================================================
   SEÇÃO DESTAQUES
   Extrai automaticamente todos os atributos com valor = Sim
   e exibe como badges visuais no topo da ficha
   ================================================================ */
function renderDestaques(comodos) {
  const destaques = [];

  for (const comodo of comodos) {
    for (const grupo of (comodo.grupos || [])) {
      for (const item of (grupo.itens || [])) {
        if (item.valor === 'Sim') {
          /* Evita duplicatas */
          const chave = item.caracteristica.toLowerCase();
          if (!destaques.find(d => d.chave === chave)) {
            destaques.push({ chave, label: item.caracteristica });
          }
        }
      }
    }
  }

  if (destaques.length === 0) return '';

  const badges = destaques.map(d => `
    <span class="destaque-badge">✓ ${escaparHTML(d.label)}</span>
  `).join('');

  return `
    <section class="ficha-destaques-wrap">
      <h2 class="ficha-destaques-titulo">✨ Destaques</h2>
      <div class="ficha-destaques-lista">${badges}</div>
    </section>`;
}

/* ================================================================
   TABELA RESUMO
   ================================================================ */
function renderTabelaResumo(comodos) {
  const linhas = comodos.map(c => {
    const area = extrairArea(c);
    return `
      <tr class="resumo-linha">
        <td class="resumo-nome">${escaparHTML(c.nome)}</td>
        <td class="resumo-area">${area ? escaparHTML(area) + ' m²' : '—'}</td>
      </tr>`;
  }).join('');

  const areaTotal = comodos.reduce((soma, c) => soma + (parseFloat(extrairArea(c)) || 0), 0);
  const totalHTML = areaTotal > 0 ? `
    <tr class="resumo-total">
      <td>Área total dos cômodos</td>
      <td>${areaTotal.toFixed(2)} m²</td>
    </tr>` : '';

  return `
    <section class="ficha-resumo-wrap">
      <h2 class="ficha-resumo-titulo ficha-resumo-toggle" onclick="toggleResumoFicha()">
        <span>Resumo</span>
        <span class="ficha-secao-arrow" id="arrow-resumo">▾</span>
      </h2>
      <table class="ficha-resumo-tabela">
        <thead id="resumo-thead" style="display:none"><tr><th>Cômodo</th><th>Metragem</th></tr></thead>
        <tbody id="resumo-corpo" style="display:none">${linhas}</tbody>
        <tbody>${totalHTML}</tbody>
      </table>
    </section>`;
}

function toggleResumoFicha() {
  const corpo = document.getElementById('resumo-corpo');
  const thead = document.getElementById('resumo-thead');
  const arrow = document.getElementById('arrow-resumo');
  if (!corpo) return;
  const aberto = corpo.style.display !== 'none';
  corpo.style.display = aberto ? 'none' : '';
  thead.style.display = aberto ? 'none' : '';
  arrow?.classList.toggle('aberto', !aberto);
}

function extrairArea(comodo) {
  for (const grupo of (comodo.grupos || [])) {
    for (const item of (grupo.itens || [])) {
      if (item.caracteristica === 'Área total (m²)' || item.caracteristica === 'Area total (m2)') {
        return item.valor || null;
      }
    }
  }
  return null;
}

/* ================================================================
   GRUPOS DO IMÓVEL — pré-ordem + dinâmico
   Novos grupos adicionados na ficha aparecem automaticamente aqui,
   após os grupos registrados em ORDEM_GRUPOS_IMOVEL.
   Para controlar a ordem de exibição de um grupo novo, registre-o
   neste array antes de criar os campos na ficha.
   ================================================================ */
const ORDEM_GRUPOS_IMOVEL = [
  'Localização',
  'Informações Técnicas',
  'Custos',
  // grupos novos: adicionar aqui para controlar a ordem de exibição
];

const ICONES_GRUPO = {
  'Localização':          '📍',
  'Informações Técnicas': '🏠',
  'Custos':               '💰',
};

const EXCLUIR_CAMPOS_GRUPO = new Set(['Latitude', 'Longitude']);

function renderGruposImovel(imovel) {
  /* Backward compat: arquivos antigos têm localizacao + dadosTecnicos, sem grupos */
  let grupos = imovel.grupos;
  if (!grupos || Object.keys(grupos).length === 0) {
    grupos = {};
    const locAntigo = imovel.localizacao || {};
    const dtAntigo  = imovel.dadosTecnicos || {};
    if (Object.keys(locAntigo).length > 0) grupos['Localização']          = locAntigo;
    if (Object.keys(dtAntigo).length  > 0) grupos['Informações Técnicas'] = dtAntigo;
  }

  /* Ordena: grupos da pré-ordem primeiro; desconhecidos append no final */
  const chaves = Object.keys(grupos);
  chaves.sort((a, b) => {
    const ia = ORDEM_GRUPOS_IMOVEL.indexOf(a);
    const ib = ORDEM_GRUPOS_IMOVEL.indexOf(b);
    if (ia === -1 && ib === -1) return 0;
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  let html = '';
  for (const grupo of chaves) {
    const entradas = Object.entries(grupos[grupo])
      .filter(([k]) => !EXCLUIR_CAMPOS_GRUPO.has(k));
    if (entradas.length === 0) continue;

    const icone = ICONES_GRUPO[grupo] || '📋';
    const idSec = 'grupo-' + grupo.toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, ''); /* vira id e argumento de onclick: só caracteres seguros */

    html += renderSecaoAccordion(idSec, `${icone} ${escaparHTML(grupo)}`,
      `<div class="ficha-tabela-grupo">
        <table class="ficha-tabela">
          ${entradas.map(([k, v]) => renderAtributoTabela(k, v)).join('')}
        </table>
      </div>`, true);
  }
  return html;
}

/* ================================================================
   ACCORDION DE SEÇÃO
   ================================================================ */
function renderSecaoAccordion(id, titulo, conteudoHTML, aberta) {
  return `
    <section class="ficha-secao ficha-secao-accordion" id="sec-${id}">
      <h2 class="ficha-secao-titulo ficha-secao-toggle" onclick="toggleSecaoFicha('${id}')">
        <span>${titulo}</span>
        <span class="ficha-secao-arrow ${aberta ? 'aberto' : ''}" id="arrow-sec-${id}">▾</span>
      </h2>
      <div class="ficha-secao-corpo" id="corpo-sec-${id}" style="display:${aberta ? 'block' : 'none'}">
        ${conteudoHTML}
      </div>
    </section>`;
}

function toggleEdContainer(i) {
  const corpo = document.getElementById('corpo-ed-' + i);
  const arrow = document.getElementById('arrow-ed-' + i);
  if (!corpo) return;
  const aberto = corpo.style.display !== 'none';
  corpo.style.display = aberto ? 'none' : 'block';
  arrow?.classList.toggle('aberto', !aberto);
}

function toggleSecaoFicha(id) {
  const corpo = document.getElementById('corpo-sec-' + id);
  const arrow = document.getElementById('arrow-sec-' + id);
  if (!corpo) return;
  const aberto = corpo.style.display !== 'none';
  corpo.style.display = aberto ? 'none' : 'block';
  arrow?.classList.toggle('aberto', !aberto);
}

/* ================================================================
   ACCORDION DE CÔMODO
   ================================================================ */
function renderComodoAccordion(comodo, idx) {
  const aberto   = idx === 0;
  const area     = extrairArea(comodo);
  const idComodo = 'comodo-' + idx;

  const gruposHTML = comodo.grupos.map(grupo => `
    <div class="grupo-bloco">
      <h4 class="grupo-titulo">${escaparHTML(grupo.nome)}</h4>
      <div class="ficha-grid-atributos">
        ${grupo.itens.map(item => renderAtributo(item.caracteristica, item.valor)).join('')}
      </div>
    </div>`).join('');

  return `
    <div class="comodo-card">
      <div class="comodo-cabecalho comodo-toggle" onclick="toggleComodoFicha('${idComodo}')">
        <div class="comodo-cabecalho-left">
          <h3 class="comodo-nome">${escaparHTML(comodo.nome)}</h3>
          ${area ? `<span class="comodo-area-badge">${escaparHTML(area)} m²</span>` : ''}
        </div>
        <span class="comodo-arrow-ficha ${aberto ? 'aberto' : ''}" id="arrow-${idComodo}">▾</span>
      </div>
      <div class="comodo-grupos" id="${idComodo}" style="display:${aberto ? 'block' : 'none'}">
        ${gruposHTML}
      </div>
    </div>`;
}

function toggleComodoFicha(idComodo) {
  const corpo = document.getElementById(idComodo);
  const arrow = document.getElementById('arrow-' + idComodo);
  if (!corpo) return;
  const aberto = corpo.style.display !== 'none';
  corpo.style.display = aberto ? 'none' : 'block';
  arrow?.classList.toggle('aberto', !aberto);
}

/* ================================================================
   HELPERS
   ================================================================ */
function renderAtributoTabela(chave, valor) {
  let valorFormatado = escaparHTML(valor);
  if (valor === 'Sim') valorFormatado = '<span style="color:var(--verde);font-weight:700;">✓ Sim</span>';
  else if (valor === 'Não' || valor === 'Nao') valorFormatado = '<span style="color:var(--texto-fraco);">✗ Não</span>';
  else if (chave.includes('(R$') && valor && !isNaN(parseFloat(valor)))
    valorFormatado = parseFloat(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const def = typeof getDefPorLabel === 'function' ? getDefPorLabel(chave) : null;
  const chaveHTML = def
    ? `<span class="campo-tip" tabindex="0">${escaparHTML(chave)}<span class="tooltip-pop">${escaparHTML(def.texto)}</span></span>`
    : escaparHTML(chave);

  return `<tr><td>${chaveHTML}</td><td>${valorFormatado}</td></tr>`;
}

function renderAtributo(chave, valor) {
  let valorFormatado = escaparHTML(valor);
  if (valor === 'Sim') valorFormatado = '<span style="color:var(--verde);font-weight:700;">✓ Sim</span>';
  else if (valor === 'Não' || valor === 'Nao') valorFormatado = '<span style="color:var(--texto-fraco);">✗ Não</span>';
  else if (chave.includes('(R$') && valor && !isNaN(parseFloat(valor)))
    valorFormatado = parseFloat(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const def = typeof getDefPorLabel === 'function' ? getDefPorLabel(chave) : null;
  const chaveHTML = def
    ? `<span class="campo-tip atributo-chave" tabindex="0">${escaparHTML(chave)}<span class="tooltip-pop">${escaparHTML(def.texto)}</span></span>`
    : `<span class="atributo-chave">${escaparHTML(chave)}</span>`;

  return `
    <div class="atributo">
      ${chaveHTML}
      <span class="atributo-valor">${valorFormatado}</span>
    </div>`;
}
