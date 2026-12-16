export const QUIZZES = {
  calculadora: [
    {
      id: 'precedence',
      prompt: 'Se o visor contiver 2+3*4, qual valor aparece ao pressionar =?',
      options: [['twenty', '20'], ['fourteen', '14'], ['nine', '9']],
      correct: 'fourteen',
      why: 'A expressão é avaliada com precedência de operadores: 3*4 é calculado antes da soma.',
    },
    {
      id: 'expression',
      prompt: 'O que Del faz antes de você pressionar =?',
      options: [['undo', 'Desfaz toda a expressão.'], ['calculate', 'Calcula a expressão atual.'], ['last', 'Remove o último caractere do visor.']],
      correct: 'last',
      why: 'O botão apenas corta o último caractere da string. É diferente de limpar tudo ou avaliar a expressão.',
    },
  ],
  'lista-de-tarefas': [
    {
      id: 'markup',
      prompt: 'O que acontece se uma tarefa contiver o texto <b>Estudar</b>?',
      options: [['bold', 'Estudar aparece em negrito.'], ['literal', 'Os sinais < e > aparecem como texto.'], ['ignored', 'A tarefa é descartada.']],
      correct: 'literal',
      why: 'O exercício atribui a anotação a textContent, que não interpreta HTML.',
    },
    {
      id: 'reload',
      prompt: 'Por que as tarefas somem ao recarregar a página?',
      options: [['memory', 'Existem apenas nos elementos da aba.'], ['account', 'É necessário entrar em uma conta.'], ['completed', 'O recarregamento marca tudo como feito.']],
      correct: 'memory',
      why: 'Não há gravação em armazenamento local ou servidor; o navegador começa com a marcação original.',
    },
  ],
  'relogio-digital': [
    {
      id: 'source',
      prompt: 'De onde vem a hora que o relógio exibe?',
      options: [['server', 'De um servidor consultado a cada segundo.'], ['page', 'De um contador que começa em zero.'], ['device', 'Do relógio configurado no aparelho.']],
      correct: 'device',
      why: 'A atualização cria um Date novo e formata o horário local; não existe consulta a um servidor de tempo.',
    },
    {
      id: 'delay',
      prompt: 'Se uma atualização atrasar em segundo plano, qual valor é lido quando ela voltar a ocorrer?',
      options: [['another', 'A hora atual do aparelho.'], ['old', 'A hora anterior mais exatamente um segundo.'], ['zero', 'Zero até a página ser recarregada.']],
      correct: 'another',
      why: 'O script lê a hora outra vez. Ele não mantém um contador de segundos para representar a hora do dia.',
    },
  ],
  'gerador-de-senhas': [
    {
      id: 'length',
      prompt: 'Você acabou de gerar 12 caracteres e move o seletor para 30. O texto muda sem clicar em Gerar?',
      options: [['yes', 'Sim, imediatamente.'], ['no', 'Não, só o valor indicado pelo seletor muda.'], ['later', 'Sim, após um segundo.']],
      correct: 'no',
      why: 'O manipulador do seletor atualiza a legenda. A sequência é criada separadamente pelo botão.',
    },
    {
      id: 'credential',
      prompt: 'Por que este gerador não é indicado para criar credenciais?',
      options: [['special', 'Porque inclui caracteres especiais.'], ['slider', 'Porque usa um seletor HTML.'], ['random', 'Porque Math.random não foi projetado para segurança criptográfica.']],
      correct: 'random',
      why: 'O exercício demonstra a escolha de caracteres; para credenciais, use um gerenciador apropriado.',
    },
  ],
  'jogo-da-velha': [
    {
      id: 'turn',
      prompt: 'X está no centro. O tenta jogar no centro. De quem continua sendo a vez?',
      options: [['cross', 'X'], ['circle', 'O'], ['none', 'De ninguém; a partida termina.']],
      correct: 'circle',
      why: 'Uma casa ocupada é recusada antes da troca do jogador atual.',
    },
    {
      id: 'diagonal',
      prompt: 'Quais casas dão vitória quando todas contêm o mesmo símbolo?',
      options: [['diagonal', 'Superior esquerda, centro e inferior direita.'], ['corners', 'Superior direita, inferior direita e inferior esquerda.'], ['adjacent', 'Superior esquerda, superior central e centro.']],
      correct: 'diagonal',
      why: 'A diagonal principal é uma combinação de vitória, assim como as linhas, colunas e a outra diagonal.',
    },
  ],
  cronometro: [
    {
      id: 'restart',
      prompt: 'O visor mostra 00:00:05 ao pausar. O que acontece no primeiro segundo após Iniciar?',
      options: [['zero', 'O visor começa em zero.'], ['device', 'O visor usa a hora atual do aparelho.'], ['six', 'O visor avança para 00:00:06.']],
      correct: 'six',
      why: 'Pausar cancela a atualização periódica, mas os contadores permanecem. Iniciar ativa o intervalo de novo.',
    },
    {
      id: 'reset',
      prompt: 'Depois de pressionar Zerar enquanto o contador roda, ele volta a avançar sozinho?',
      options: [['no', 'Não. Zerar também para o intervalo.'], ['yes', 'Sim. O mesmo intervalo continua.'], ['when', 'Apenas quando muda o minuto.']],
      correct: 'no',
      why: 'Zerar chama a pausa e reinicia horas, minutos e segundos.',
    },
  ],
  conscar: [
    {
      id: 'quote',
      prompt: 'Alterar a peça selecionada no pré-orçamento envia uma mensagem?',
      options: [['yes', 'Sim, cada clique dispara um contato.'], ['no', 'Não, muda apenas o resumo na página.'], ['mail', 'Sim, envia um e-mail em segundo plano.']],
      correct: 'no',
      why: 'A seleção atualiza dados locais. O botão de envio é que monta a mensagem e abre o serviço externo.',
    },
    {
      id: 'faq',
      prompt: 'Qual valor descreve a pergunta aberta para tecnologias assistivas?',
      options: [['expanded', 'aria-expanded="true" no botão.'], ['selected', 'A cor do painel, sem atributo.'], ['hidden', 'aria-hidden="true" no botão.']],
      correct: 'expanded',
      why: 'O manipulador atualiza aria-expanded conforme a resposta é aberta ou fechada.',
    },
  ],
};

export function grade(questions, answers) {
  return questions.map((question) => {
    const answer = answers.get(question.id);
    const answered = question.options.some(([id]) => id === answer);
    return { id: question.id, answered, correct: answered && question.correct === answer, why: question.why };
  });
}
