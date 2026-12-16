import { CATEGORIES, TOPICS, guidePath, projectById } from '../catalog/js/projects.js';
import { QUIZZES } from '../catalog/js/quizzes.js';

export function escape(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export function shell({ title, description, prefix = './', kind, body }) {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#110e15">
  <meta name="description" content="${escape(description)}">
  <title>${escape(title)}</title>
  <link rel="icon" href="${prefix}catalog/mark.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${prefix}catalog/css/base.css">
  <link rel="stylesheet" href="${prefix}catalog/css/${kind}.css">
  <link rel="stylesheet" href="${prefix}catalog/css/workbench.css">
  <script type="module" src="${prefix}catalog/js/${kind}.js"></script>
</head>
<body>
  <a class="skiplink" href="#principal">Pular para o conteúdo</a>
  <header class="mast wrap">
    <a class="brand" href="${prefix}" aria-label="Projetos, início">
      <img src="${prefix}catalog/mark.svg" width="36" height="36" alt="">
      <span>Projetos<span class="accent">.</span></span>
    </a>
    <nav aria-label="Principal">
      <a href="${prefix}#acervo">Acervo</a>
      <a href="${prefix}comparar.html">Comparar</a>
      <a href="${prefix}#laboratorio">Sobre</a>
    </nav>
  </header>
  <main id="principal" tabindex="-1">
${body}
  </main>
  <footer class="foot wrap">
    <a class="brand" href="${prefix}">Projetos<span class="accent">.</span></a>
    <p>Exercícios e páginas de navegador.</p>
    <a href="${prefix}#acervo">Voltar ao acervo</a>
  </footer>
</body>
</html>
`;
}

export function projectCard(project) {
  return `<li class="catalog-entry" data-project="${project.id}">
  <article class="project-card">
    <div class="card-art art-${project.cue}" aria-hidden="true">
      <span class="card-index">P / ${project.index}</span>
      <span class="card-example">${escape(project.example)}</span>
      <span class="card-corner">◇</span>
    </div>
    <div class="card-body">
      <p class="eyebrow">${CATEGORIES[project.category]}</p>
      <h3><a href="./${guidePath(project)}">${escape(project.name)}</a></h3>
      <p>${escape(project.summary)}</p>
      <ul class="tags" aria-label="Conceitos">${project.topics.map((topic) => `<li>${TOPICS[topic]}</li>`).join('')}</ul>
      <div class="card-actions">
        <a class="quiet-link" href="./${project.original}" aria-label="Original: ${escape(project.name)}">Original <span aria-hidden="true">↗</span></a>
        <button class="button button-outline save" data-save="${project.id}" aria-pressed="false" hidden>Salvar<span class="sr-only"> ${escape(project.name)}</span></button>
      </div>
    </div>
  </article>
</li>`;
}

function optionList(entries) {
  return Object.entries(entries).map(([key, name]) => `<option value="${key}">${escape(name)}</option>`).join('');
}

export function catalog(projects) {
  const count = String(projects.length).padStart(2, '0');
  const samples = projects.filter((project) => !project.external).length;
  return shell({
    title: 'Projetos — Pequenas ideias, código real',
    description: 'Acervo navegável de exercícios HTML, CSS e JavaScript. Compare comportamentos, abra as demonstrações originais e pratique com guias.',
    kind: 'home',
    body: `    <section class="hero wrap" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="eyebrow"><span class="signal" aria-hidden="true"></span> Arquivo de navegador / PT-BR</p>
        <h1 id="hero-title">Pequenas ideias.<br><em>Código real.</em></h1>
        <p>Exercícios web que você pode abrir, experimentar e entender. Do clique que insere um número à página que monta um pré-orçamento.</p>
        <a class="button button-primary" href="#acervo">Explorar o acervo <span aria-hidden="true">↓</span></a>
      </div>
      <figure class="hero-figure" data-scene>
        <div class="scene-box" aria-hidden="true">
          <img class="scene-static" src="./catalog/scene.svg" width="640" height="540" alt="" fetchpriority="high">
        </div>
        <figcaption><span>FIG. 01</span> Camadas de uma página <span aria-hidden="true">◇</span></figcaption>
      </figure>
      <div class="hero-rail" aria-hidden="true"><span>ACERVO / 01—${count}</span><span>HTML · CSS · JS</span><span>ABERTO PARA EXPLORAR</span></div>
    </section>

    <section class="catalog wrap" id="acervo" aria-labelledby="catalog-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow"><span>01 /</span> Acervo</p>
          <h2 id="catalog-title">Escolha um <em>projeto.</em></h2>
        </div>
        <p>Filtre pela ideia que quer praticar. Cada guia explica o comportamento observado e leva à página original.</p>
      </div>
      <details class="filter-panel" id="filters" open hidden>
        <summary>Pesquisar e filtrar</summary>
        <form id="search-form" class="search-form" role="search" aria-label="Projetos">
          <label class="field field-search">Busca
            <input type="search" name="q" maxlength="120" placeholder="Ex.: relógio, DOM">
          </label>
          <label class="field">Categoria
            <select name="category"><option value="">Todas</option>${optionList(CATEGORIES)}</select>
          </label>
          <label class="field">Conceito
            <select name="topic"><option value="">Todos</option>${optionList(TOPICS)}</select>
          </label>
          <label class="field">Ordem
            <select name="sort"><option value="">Do acervo</option><option value="name">Por nome</option></select>
          </label>
          <div class="search-actions">
            <label class="checkbox"><input type="checkbox" name="saved" value="1"> Só salvos</label>
            <button class="button button-primary" type="submit">Aplicar</button>
            <button class="button button-quiet" id="clear" type="button">Limpar filtros</button>
          </div>
        </form>
      </details>
      <p class="muted results-label" id="results-status" role="status">${projects.length} projetos no acervo</p>
      <div class="empty" id="empty" hidden>
        <p id="empty-title"></p>
        <p id="empty-copy"></p>
        <button class="button button-outline" id="empty-clear" type="button">Ver o acervo completo</button>
      </div>
      <ul class="project-grid" id="project-grid">
${projects.map(projectCard).join('\n')}
      </ul>
      <p class="muted" id="saves-note" hidden>Os salvos são guardados apenas neste navegador.</p>
    </section>

    <section class="lab wrap" id="laboratorio" aria-labelledby="lab-title">
      <div class="section-heading" data-reveal>
        <div>
          <p class="eyebrow"><span>02 /</span> Laboratório</p>
          <h2 id="lab-title">Abra. Teste. <em>Entenda.</em></h2>
        </div>
        <p>O original continua como foi escrito. O catálogo acrescenta contexto, não reescreve os exercícios.</p>
      </div>
      <div class="lab-grid">
        <article>
          <p class="eyebrow">01 / Guia</p>
          <h3>Veja o que procurar</h3>
          <p>Siga uma ação e confira o resultado esperado. Anote o avanço marcando as etapas que você testou.</p>
        </article>
        <article>
          <p class="eyebrow">02 / Demonstração</p>
          <h3>Teste o código original</h3>
          <p>Abra uma prévia das demonstrações locais ou vá direto ao arquivo. O site Conscar abre separado.</p>
        </article>
        <article id="offline-panel">
          <p class="eyebrow">03 / Acesso local</p>
          <h3>Acesse sem conexão</h3>
          <p id="offline-copy">${samples} exercícios locais e seus guias podem ser guardados neste navegador. O site Conscar original fica fora do pacote.</p>
          <button class="button button-outline" id="offline-save" type="button" hidden>Guardar para uso offline</button>
          <p id="offline-status" role="status"></p>
        </article>
      </div>
    </section>`,
  });
}

function inspection(project, audit, history) {
  return `      <div class="workbench" id="bancada">
        <section id="source-view" aria-labelledby="source-heading">
          <p class="eyebrow"><span>03 /</span> Código</p>
          <h2 id="source-heading">Examine o original</h2>
          <p class="muted">O visualizador mostra texto: não executa o arquivo. A busca localiza termos nas linhas.</p>
          <a href="../${project.original}" download>Baixar arquivo original</a>
          <button class="button button-outline" type="button" data-source-load hidden>Carregar código</button>
          <form class="source-toolbar" role="search" aria-label="Linhas do código" hidden>
            <label>Termo no código <input name="line-search" type="search" maxlength="100"></label>
            <button class="button button-primary">Localizar</button>
            <button class="button button-outline" type="button" data-source-previous disabled>Anterior</button>
            <button class="button button-outline" type="button" data-source-next disabled>Próxima</button>
          </form>
          <button class="button button-outline" type="button" data-source-copy hidden>Copiar código</button>
          <p data-source-status role="status"></p>
          <pre class="source-code" tabindex="0" aria-label="Código do arquivo original" hidden><code></code></pre>
        </section>
        <section aria-labelledby="audit-title">
          <p class="eyebrow"><span>04 /</span> Inspeção</p>
          <h2 id="audit-title">Indícios de qualidade</h2>
          <p class="muted">Leitura estática do arquivo, não uma auditoria completa. Revise com teclado e tecnologia assistiva antes de concluir.</p>
          <dl class="audit-meta">
            <div><dt>Linhas</dt><dd>${audit.lines}</dd></div>
            <div><dt>Elementos lidos</dt><dd>${audit.elements}</dd></div>
            <div><dt>Idioma declarado</dt><dd>${audit.hasLanguage ? 'Sim' : 'Não detectado'}</dd></div>
            <div><dt>Viewport</dt><dd>${audit.hasViewport ? 'Declarado' : 'Não detectado'}</dd></div>
          </dl>
          <details>
            <summary>Títulos detectados (${audit.headings.length})</summary>
            ${audit.headings.length ? '<ol>' + audit.headings.map(({ level, line }) => `<li>h${level} · linha ${line}</li>`).join('') + '</ol>' : '<p>Nenhum título detectado.</p>'}
          </details>
          ${audit.findings.length ? '<ul>' + audit.findings.map(({ label, lines, evidence }) => `<li>
            <strong>${escape(label)}</strong> · ${lines.length === 1 ? 'linha' : 'linhas'} ${lines.join(', ')}
            <p class="evidence">${escape(evidence)}</p>
            <button class="button button-quiet" type="button" data-source-line="${lines[0]}" hidden>Ver linha ${lines[0]} no código<span class="sr-only">: ${escape(label)}</span></button>
          </li>`).join('') + '</ul>' : '<p>Nenhum indício encontrado pelas regras executadas.</p>'}
        </section>
        <section class="history" aria-labelledby="history-title">
          <p class="eyebrow"><span>05 /</span> Histórico</p>
          <h2 id="history-title">Versões no Git</h2>
          <p class="muted">Até 12 commits do arquivo original, acompanhando renomes registrados. As datas vêm do Git.</p>
          ${history.length ? '<ol>' + history.map(({ hash, date, subject }) => `<li><time datetime="${date}">${date}</time> · <a href="https://github.com/Joaovictoreth1/Projetos/commit/${hash}">${hash.slice(0, 8)} — ${escape(subject)}</a></li>`).join('') + '</ol>' : '<p>Histórico não disponível nesta cópia.</p>'}
        </section>
      </div>`;
}

function quiz(project) {
  return `        <section aria-labelledby="quiz-title">
          <p class="eyebrow"><span>06 /</span> Verificação</p>
          <h2 id="quiz-title">Preveja o resultado</h2>
          <p>A checagem é feita no navegador. Você pode tentar mais de uma vez.</p>
          <p class="muted">Ative JavaScript para responder.</p>
          <form class="quiz" id="quiz-form" hidden>
${QUIZZES[project.id].map(({ id, prompt, options }) => `            <fieldset>
              <legend>${escape(prompt)}</legend>
${options.map(([value, label]) => `              <label><input type="radio" name="${id}" value="${value}"> <span>${escape(label)}</span></label>`).join('\n')}
              <p class="quiz-feedback" data-feedback="${id}" hidden></p>
            </fieldset>`).join('\n')}
            <div class="guide-actions">
              <button class="button button-primary">Conferir respostas</button>
              <button class="button button-outline" type="reset">Limpar respostas</button>
            </div>
            <p data-quiz-status role="status"></p>
          </form>
        </section>`;
}

export function comparison(projects) {
  const options = projects.map(({ id, name }) => `<option value="${id}">${escape(name)}</option>`).join('\n');
  return shell({
    title: 'Comparar projetos — Projetos',
    description: 'Compare conceitos e abra duas demonstrações locais em paralelo.',
    kind: 'compare',
    body: `    <div class="wrap comparison-wrap">
      <section class="comparison" aria-labelledby="comparison-title">
        <p class="eyebrow">Bancada / Comparação</p>
        <h1 id="comparison-title">Compare dois projetos<em>.</em></h1>
        <p>Veja o que as duas demos têm em comum, o que muda e como cada uma funciona. As prévias só carregam quando você pede.</p>
        <form class="comparison-form" id="comparison-form" hidden>
          <label>Primeiro projeto <select name="left"><option value="">Escolha</option>${options}</select></label>
          <label>Segundo projeto <select name="right"><option value="">Escolha</option>${options}</select></label>
          <button class="button button-primary">Comparar agora</button>
          <button class="button button-outline" id="comparison-swap" type="button">Trocar ordem</button>
        </form>
        <noscript><p>Ative JavaScript para comparar ou <a href="./#acervo">abra os guias no acervo</a>.</p></noscript>
        <p id="comparison-status" role="status"></p>
        <div id="comparison-grid" class="comparison-grid"></div>
      </section>
    </div>`,
  });
}

export function guide(project, audit, history = []) {
  const previous = projectById(project.connections[0]);
  const next = projectById(project.connections[1]);
  const title = escape(project.name);
  return shell({
    title: project.name + ' — Guia / Projetos',
    description: project.summary,
    prefix: '../',
    kind: 'guide',
    body: `    <article class="guide wrap" data-guide="${project.id}">
      <nav class="crumb" aria-label="Localização"><a href="../#acervo">Acervo</a><span aria-hidden="true">/</span><span aria-current="page">${title}</span></nav>
      <header class="guide-hero">
        <div>
          <p class="eyebrow"><span>P / ${project.index}</span> ${CATEGORIES[project.category]}</p>
          <h1>${title}<em>.</em></h1>
          <p class="guide-summary">${escape(project.summary)}</p>
          <div class="guide-actions">
            <a class="button button-primary" href="../${project.original}">Abrir original <span aria-hidden="true">↗</span></a>
            <a class="button button-outline" href="#pratica">Passos de prática</a>${project.external ? '' : '\n            <a class="button button-quiet" href="#preview">Ir à prévia</a>'}
            ${audit ? '<a class="button button-quiet" href="#bancada">Código e histórico</a>' : '<span hidden></span>'}
            <a class="button button-quiet" href="../comparar.html?left=${project.id}&amp;right=${project.connections[0]}">Comparar com ${escape(previous.name)}</a>
          </div>
        </div>
        <div class="guide-art art-${project.cue}" aria-hidden="true">
          <span class="card-index">PROJETO / ${project.index}</span><strong>${escape(project.example)}</strong><span class="card-corner">◇</span>
        </div>
      </header>
      <div class="guide-layout">
        <div class="guide-content">
          <section aria-labelledby="reading">
            <p class="eyebrow"><span>01 /</span> Leitura</p>
            <h2 id="reading">Como funciona</h2>
            <p>${escape(project.behavior)}</p>
            <p class="warning"><strong>Limite do original:</strong> ${escape(project.limitation)}</p>
            <dl class="controls">
${project.controls.map(([name, description]) => `              <div><dt>${escape(name)}</dt><dd>${escape(description)}</dd></div>`).join('\n')}
            </dl>
          </section>
          <section aria-labelledby="pratica">
            <p class="eyebrow"><span>02 /</span> Prática</p>
            <h2 id="pratica">Teste e observe</h2>
            <div class="progress-summary" hidden id="progress-box">
              <label for="progress">Etapas verificadas</label>
              <progress id="progress" value="0" max="${project.checks.length}"></progress>
              <strong id="progress-count" role="status"></strong>
              <button id="reset-progress" class="button button-quiet" type="button">Limpar marcações</button>
            </div>
            <ol class="practice">
${project.checks.map((check) => `              <li>
                <h3>${escape(check.title)}</h3>
                <p><strong>Ação:</strong> ${escape(check.action)}</p>
                <p><strong>O que esperar:</strong> ${escape(check.expected)}</p>
                <details><summary>Por que isso acontece?</summary><p>${escape(check.insight)}</p></details>
                <label class="verify" hidden><input type="checkbox" data-step="${check.id}"> Conferi esta etapa<span class="sr-only">: ${escape(check.title)}</span></label>
              </li>`).join('\n')}
            </ol>
          </section>
          ${quiz(project)}
        </div>
        <aside class="guide-side" aria-label="Informações do projeto">
          <div class="panel">
            <p class="eyebrow">Ficha / ${project.index}</p>
            <h2>${escape(project.date)}</h2>
            <ul class="tags" aria-label="Conceitos">${project.topics.map((topic) => `<li><a href="../?topic=${topic}#acervo">${TOPICS[topic]}</a></li>`).join('')}</ul>
            <button class="button button-outline" id="guide-save" type="button" aria-pressed="false" hidden>Salvar no acervo</button>
          </div>
          <div class="panel preview-panel" id="preview">
            <p class="eyebrow">Execução</p>
            <h2>Prévia do projeto</h2>
            <p>${project.external
              ? 'Esta página usa recursos externos. Abra o original para testar a navegação e o pré-orçamento.'
              : 'A prévia abre somente quando solicitada. Ela não tem acesso aos salvos do catálogo nem abre novas janelas.'}</p>${project.external ? '' : '\n            <button class="button button-outline" id="preview-toggle" type="button" aria-expanded="false" aria-controls="preview-host" hidden>Carregar prévia</button>'}
            <div id="preview-host" hidden></div>
          </div>
          <div class="panel related">
            <p class="eyebrow">Continue</p>
            <h2>Veja também</h2>
            <ul>
              <li><a href="./${previous.id}.html">${escape(previous.name)}</a></li>
              <li><a href="./${next.id}.html">${escape(next.name)}</a></li>
            </ul>
          </div>
        </aside>
      </div>
      ${audit ? inspection(project, audit, history) : ''}
    </article>`,
  });
}
