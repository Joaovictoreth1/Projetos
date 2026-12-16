# Projetos de navegador

O catálogo na raiz reúne os seis exercícios e a página da Conscar. Pesquise
por nome ou assunto, combine filtros e abra um guia para ver o que testar,
como o original funciona e quais limitações ele tem.

São demonstrações independentes em HTML, CSS e JavaScript. Não é necessário
instalar dependências nem compilar o código.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Abra <http://127.0.0.1:8080/> para explorar. Os arquivos originais continuam
disponíveis diretamente:

- [Calculadora](01_calculadora_simples.html)
- [Lista de tarefas](02_lista_de_tarefas.html)
- [Relógio digital](03_rel_gio_digital.html)
- [Gerador de senhas de demonstração](04_gerador_de_senhas.html)
- [Jogo da velha](05_jogo_da_velha.html)
- [Cronômetro](06_cronometro.html)
- [Página da oficina Conscar](conscar-funilaria/index.html)

A lista de tarefas não salva alterações após recarregar a página. O gerador
é um exercício e não deve ser usado para criar credenciais reais.

## Guias, salvos e modo offline

- Os filtros podem ser compartilhados pelo endereço da página. Salvos e
  etapas verificadas ficam no navegador; não existe conta ou sincronização.
- Cada exercício local tem uma prévia que só carrega quando solicitada. A
  prévia usa um iframe isolado. Para capacidades como a área de transferência,
  abra o original e não utilize as sequências da demo como senhas reais.
- Clique em **Guardar para uso offline** na seção Laboratório para baixar o
  catálogo, seus guias e os seis exercícios que não dependem de rede. O recurso
  requer HTTPS ou localhost. O guia da Conscar faz parte do pacote, mas o site
  original não: ele usa fontes, imagens e destinos externos.
- O catálogo não usa CDN. Sem JavaScript, a busca e as marcações não são
  ativadas, mas os sete guias, links e ilustração local continuam disponíveis.
- Em cada guia, **Preveja o resultado** tem perguntas com correção na página.
  **Código e histórico** mostra a fonte original como texto, com cores, linhas,
  busca e cópia. A inspeção estática cita linhas, mas não substitui um teste
  manual de acessibilidade. O histórico vem dos commits do arquivo, sem
  incluir nomes ou e-mails dos autores.
- **Comparar** abre dois guias em paralelo, mostra os conceitos em comum e
  permite carregar as duas demos locais separadamente.

## Desenvolvimento e validação

Edite os dados em `catalog/js/projects.js` ou os modelos em
`scripts/templates.js`, e regenere o `index.html` e os arquivos em `guias/`.
As páginas são versionadas para servir diretamente no GitHub Pages, sem um
build no servidor. Use um clone Git completo ao gerar ou verificar as
páginas: o histórico é calculado com `git log --follow`.

```sh
npm ci
npm run build
npm run check
npm test
npx playwright install chromium
npm run test:e2e
```

Os testes precisam de Node.js 24 e Python 3. O Playwright verifica os caminhos
como no Pages, sob `/Projetos/`. Para auditar o catálogo em mobile, com
Chrome/Chromium e o servidor local na porta 8080:

```sh
npm run lighthouse -- http://127.0.0.1:8080/ --only-categories=performance,accessibility
```
