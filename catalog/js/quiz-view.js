import { grade, QUIZZES } from './quizzes.js';

export function mountQuiz(project) {
  const form = document.querySelector('#quiz-form');
  if (!form) return;
  const status = form.querySelector('[data-quiz-status]');
  const questions = QUIZZES[project.id];
  const notes = new Map([...form.querySelectorAll('[data-feedback]')].map((note) => [note.dataset.feedback, note]));

  function resetNote(note) {
    note.hidden = true;
    delete note.dataset.correct;
    note.textContent = '';
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const results = grade(questions, new FormData(form));
    for (const { id, answered, correct, why } of results) {
      const note = notes.get(id);
      note.hidden = false;
      note.dataset.correct = String(correct);
      note.textContent = !answered ? 'Selecione uma resposta.' : correct ? 'Certo. ' + why : 'Ainda não. ' + why;
    }
    status.textContent = results.filter(({ correct }) => correct).length + ' de ' + results.length + ' respostas corretas.';
  });

  form.addEventListener('change', (event) => {
    const note = notes.get(event.target.name);
    if (note) resetNote(note);
    status.textContent = '';
  });
  form.addEventListener('reset', () => {
    for (const note of notes.values()) resetNote(note);
    status.textContent = 'Respostas limpas.';
  });

  form.hidden = false;
  form.previousElementSibling.hidden = true;
}
