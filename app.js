(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };

  var banco = [];          // todas as questões válidas do questoes.json
  var rodada = null;       // { itens: [...], modo: 'treino'|'prova', atual: 0 }
  var historico = {};      // id da questão -> { usadas: [índices], ultima: índice }

  /* ---------- Utilidades ---------- */

  function embaralhar(lista) {
    var a = lista.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }

  function limpar(no) { while (no.firstChild) no.removeChild(no.firstChild); }

  function formatarNota(n) { return n.toFixed(1).replace('.', ','); }

  function irPara(id) {
    ['tela-config', 'tela-quiz', 'tela-resultado'].forEach(function (t) {
      $('#' + t).hidden = (t !== id);
    });
    window.scrollTo(0, 0);
    var foco = { 'tela-config': '#titulo-config', 'tela-quiz': '#progresso-texto', 'tela-resultado': '#titulo-resultado' }[id];
    var alvo = $(foco);
    if (alvo) alvo.focus({ preventScroll: true });
  }

  /* ---------- Carregamento ---------- */

  function questaoValida(q) {
    return q && q.id && q.disciplina && q.assunto && Array.isArray(q.variacoes) && q.variacoes.length > 0 &&
      q.variacoes.every(function (v) {
        return v && v.enunciado && Array.isArray(v.alternativas) && v.alternativas.length >= 2 &&
          typeof v.correta === 'number' && v.alternativas[v.correta] !== undefined;
      });
  }

  function carregar() {
    fetch('questoes.json', { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (dados) {
        var lista = Array.isArray(dados) ? dados : dados.questoes;
        banco = (lista || []).filter(function (q) {
          var ok = questaoValida(q);
          if (!ok) console.warn('Questão ignorada (formato inválido):', q && q.id);
          return ok;
        });
        if (!banco.length) throw new Error('Nenhuma questão válida');
        preencherDisciplinas();
        preencherAssuntos();
        atualizarDisponiveis();
      })
      .catch(function (e) {
        console.error(e);
        var m = $('#msg-erro');
        m.textContent = 'Não foi possível carregar as questões. Se você abriu o arquivo direto do computador, ' +
          'publique no Netlify ou use um servidor local (por exemplo: python -m http.server).';
        m.hidden = false;
      });
  }

  /* ---------- Tela de configuração ---------- */

  function unicos(lista) {
    return lista.filter(function (v, i) { return lista.indexOf(v) === i; });
  }

  function preencherDisciplinas() {
    var sel = $('#sel-disciplina');
    limpar(sel);
    var o = el('option', '', 'Todas'); o.value = ''; sel.appendChild(o);
    unicos(banco.map(function (q) { return q.disciplina; })).sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); })
      .forEach(function (d) { var op = el('option', '', d); op.value = d; sel.appendChild(op); });
  }

  function preencherAssuntos() {
    var disc = $('#sel-disciplina').value;
    var sel = $('#sel-assunto');
    limpar(sel);
    var o = el('option', '', 'Todos'); o.value = ''; sel.appendChild(o);
    var base = banco.filter(function (q) { return !disc || q.disciplina === disc; });
    unicos(base.map(function (q) { return q.assunto; })).sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); })
      .forEach(function (a) { var op = el('option', '', a); op.value = a; sel.appendChild(op); });
  }

  function filtradas() {
    var disc = $('#sel-disciplina').value;
    var ass = $('#sel-assunto').value;
    return banco.filter(function (q) {
      return (!disc || q.disciplina === disc) && (!ass || q.assunto === ass);
    });
  }

  function atualizarDisponiveis() {
    var n = filtradas().length;
    $('#disponiveis').textContent = n === 0
      ? 'Nenhuma questão encontrada para essa escolha.'
      : n + (n === 1 ? ' questão disponível.' : ' questões disponíveis.');
    $('#btn-iniciar').disabled = (n === 0);
  }

  function iniciar() {
    var pool = embaralhar(filtradas());
    if (!pool.length) return;
    var q = $('#sel-quantidade').value;
    var total = q === 'todas' ? pool.length : Math.min(parseInt(q, 10), pool.length);
    var modo = document.querySelector('input[name="modo"]:checked').value;
    historico = {};
    rodada = { modo: modo, atual: 0, itens: pool.slice(0, total).map(criarItem) };
    mostrarQuestao();
    irPara('tela-quiz');
  }

  /* ---------- Motor de reformulação e embaralhamento ---------- */

  // Escolhe uma variação ainda não usada; se todas já foram usadas, recomeça o ciclo
  // sem repetir a última. Assim, ao refazer, o enunciado sempre muda (se houver mais de uma).
  function escolherVariacao(q) {
    var n = q.variacoes.length;
    if (n === 1) return 0;
    var h = historico[q.id] || { usadas: [], ultima: -1 };
    var candidatas = [];
    for (var i = 0; i < n; i++) if (h.usadas.indexOf(i) === -1) candidatas.push(i);
    if (!candidatas.length) {
      h.usadas = [];
      for (var k = 0; k < n; k++) if (k !== h.ultima) candidatas.push(k);
    }
    var escolhida = candidatas[Math.floor(Math.random() * candidatas.length)];
    h.usadas.push(escolhida);
    h.ultima = escolhida;
    historico[q.id] = h;
    return escolhida;
  }

  function criarItem(q) {
    var idx = escolherVariacao(q);
    var v = q.variacoes[idx];
    var alts = embaralhar(v.alternativas.map(function (texto, i) {
      return { texto: texto, correta: i === v.correta };
    }));
    return { q: q, v: v, varIdx: idx, alts: alts, marcada: null, acertou: null };
  }

  function refazer() {
    var itens = rodada.itens;
    var ordem;
    if ($('#chk-erradas').checked) {
      var erradas = embaralhar(itens.filter(function (i) { return !i.acertou; }));
      var certas = embaralhar(itens.filter(function (i) { return i.acertou; }));
      ordem = erradas.concat(certas);
    } else {
      ordem = embaralhar(itens);
    }
    rodada = { modo: rodada.modo, atual: 0, itens: ordem.map(function (i) { return criarItem(i.q); }) };
    mostrarQuestao();
    irPara('tela-quiz');
  }

  /* ---------- Exibição da questão ---------- */

  function desenharRelacao(destino, v) {
    limpar(destino);
    if (!v.colunaA || !v.colunaB) return;
    var rolagem = el('div', 'tabela-rolagem');
    var tabela = el('table', 'relacao');
    var cab = el('tr');
    cab.appendChild(el('th', '', 'Coluna A'));
    cab.appendChild(el('th', '', 'Coluna B'));
    var thead = el('thead'); thead.appendChild(cab); tabela.appendChild(thead);
    var corpo = el('tbody');
    var linhas = Math.max(v.colunaA.length, v.colunaB.length);
    for (var i = 0; i < linhas; i++) {
      var tr = el('tr');
      tr.appendChild(el('td', '', v.colunaA[i] !== undefined ? (i + 1) + ' – ' + v.colunaA[i] : ''));
      tr.appendChild(el('td', '', v.colunaB[i] !== undefined ? String.fromCharCode(65 + i) + ') ' + v.colunaB[i] : ''));
      corpo.appendChild(tr);
    }
    tabela.appendChild(corpo);
    rolagem.appendChild(tabela);
    destino.appendChild(rolagem);
  }

  function mostrarQuestao() {
    var total = rodada.itens.length;
    var item = rodada.itens[rodada.atual];

    $('#progresso-texto').textContent = 'Questão ' + (rodada.atual + 1) + ' de ' + total;
    $('#modo-tag').textContent = rodada.modo === 'treino' ? 'Modo Treino' : 'Modo Prova';
    var pct = (rodada.atual / total) * 100;
    $('#barra-preenchimento').style.width = pct + '%';
    $('.barra').setAttribute('aria-valuenow', String(Math.round(pct)));
    $('#tag-disc').textContent = item.q.disciplina;
    $('#tag-assunto').textContent = item.q.assunto;
    $('#enunciado').textContent = item.v.enunciado;
    desenharRelacao($('#relacao'), item.v);

    var caixa = $('#alternativas');
    limpar(caixa);
    item.alts.forEach(function (alt, i) {
      var b = el('button', 'alt', alt.texto);
      b.type = 'button';
      b.addEventListener('click', function () { escolher(i); });
      caixa.appendChild(b);
    });

    var fb = $('#feedback');
    fb.hidden = true; fb.className = 'feedback'; limpar(fb);

    var prox = $('#btn-proxima');
    prox.disabled = true;
    prox.textContent = (rodada.atual === total - 1) ? 'Ver resultado' : 'Próxima';
    window.scrollTo(0, 0);
    $('#progresso-texto').focus({ preventScroll: true });
  }

  function escolher(i) {
    var item = rodada.itens[rodada.atual];
    var botoes = $('#alternativas').children;

    if (rodada.modo === 'treino') {
      if (item.marcada !== null) return;
      item.marcada = i;
      item.acertou = item.alts[i].correta;
      for (var k = 0; k < botoes.length; k++) {
        botoes[k].setAttribute('aria-disabled', 'true');
        if (item.alts[k].correta) botoes[k].classList.add('certa');
        else if (k === i) botoes[k].classList.add('errada');
      }
      var fb = $('#feedback');
      limpar(fb);
      fb.className = 'feedback ' + (item.acertou ? 'ok' : 'erro');
      fb.appendChild(el('strong', '', item.acertou ? 'Acertou!' : 'Não foi dessa vez.'));
      if (!item.acertou) {
        var certa = item.alts.filter(function (a) { return a.correta; })[0];
        fb.appendChild(el('span', '', 'Resposta correta: ' + certa.texto + '. '));
      }
      fb.appendChild(el('span', '', item.v.explicacao || ''));
      fb.hidden = false;
    } else {
      item.marcada = i;
      item.acertou = item.alts[i].correta;
      for (var m = 0; m < botoes.length; m++) {
        botoes[m].classList.toggle('selecionada', m === i);
        botoes[m].setAttribute('aria-pressed', m === i ? 'true' : 'false');
      }
    }
    $('#btn-proxima').disabled = false;
  }

  function proxima() {
    if (rodada.itens[rodada.atual].marcada === null) return;
    if (rodada.atual < rodada.itens.length - 1) {
      rodada.atual++;
      mostrarQuestao();
    } else {
      mostrarResultado();
    }
  }

  /* ---------- Resultado ---------- */

  function mostrarResultado() {
    var itens = rodada.itens;
    var total = itens.length;
    var acertos = itens.filter(function (i) { return i.acertou; }).length;
    var nota = (acertos / total) * 10;

    $('#nota-valor').textContent = formatarNota(nota);
    $('#resumo-acertos').textContent = acertos + (acertos === 1 ? ' acerto' : ' acertos') + ' e ' +
      (total - acertos) + (total - acertos === 1 ? ' erro' : ' erros') + ' em ' + total + ' questões.';

    var lista = $('#lista-revisao');
    limpar(lista);
    itens.forEach(function (item, n) {
      var li = el('li');
      var topo = el('div', 'rev-topo');
      topo.appendChild(el('span', '', 'Questão ' + (n + 1) + ' · ' + item.q.disciplina + ' · ' + item.q.assunto));
      topo.appendChild(el('span', 'status ' + (item.acertou ? 'ok' : 'erro'), item.acertou ? 'Acertou' : 'Errou'));
      li.appendChild(topo);
      li.appendChild(el('p', 'rev-enunciado', item.v.enunciado));
      var rel = el('div');
      desenharRelacao(rel, item.v);
      li.appendChild(rel);

      var marcou = item.alts[item.marcada];
      var certa = item.alts.filter(function (a) { return a.correta; })[0];
      var l1 = el('p', 'rev-linha ' + (item.acertou ? 'certo' : 'errou'));
      l1.appendChild(el('b', '', 'Você marcou: '));
      l1.appendChild(el('span', '', marcou.texto));
      li.appendChild(l1);
      if (!item.acertou) {
        var l2 = el('p', 'rev-linha certo');
        l2.appendChild(el('b', '', 'Resposta correta: '));
        l2.appendChild(el('span', '', certa.texto));
        li.appendChild(l2);
      }
      if (item.v.explicacao) li.appendChild(el('p', 'rev-explica', item.v.explicacao));
      lista.appendChild(li);
    });

    $('#barra-preenchimento').style.width = '100%';
    irPara('tela-resultado');
  }

  /* ---------- Eventos ---------- */

  $('#sel-disciplina').addEventListener('change', function () { preencherAssuntos(); atualizarDisponiveis(); });
  $('#sel-assunto').addEventListener('change', atualizarDisponiveis);
  $('#btn-iniciar').addEventListener('click', iniciar);
  $('#btn-proxima').addEventListener('click', proxima);
  $('#btn-refazer').addEventListener('click', refazer);
  $('#btn-outra').addEventListener('click', function () { rodada = null; historico = {}; irPara('tela-config'); });
  $('#btn-sair').addEventListener('click', function () {
    if (window.confirm('Sair desta rodada? Seu progresso será perdido.')) { rodada = null; irPara('tela-config'); }
  });

  carregar();
})();
