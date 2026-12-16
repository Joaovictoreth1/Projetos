const grammars = {
  html: [
    ['comment', /<!--[\s\S]*?(?:-->|$)/y],
    ['keyword', /<!doctype\b[^>]*>/iy],
    ['tag', /<\/?[\w:-]+/y],
    ['string', /"[^"]*"|'[^']*'/y],
    ['operator', /\/?>|=/y],
    ['entity', /&(?:#x[\da-f]+|#\d+|[a-z]+);/iy],
  ],
  css: [
    ['comment', /\/\*[\s\S]*?(?:\*\/|$)/y],
    ['string', /"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'/y],
    ['keyword', /@[\w-]+|!important\b/y],
    ['property', /--[\w-]+|[\w-]+(?=\s*:)/y],
    ['number', /#[\da-f]{3,8}\b|\d*\.?\d+(?:%|[a-z]+)?/iy],
    ['operator', /[{}();:,]/y],
  ],
  js: [
    ['comment', /\/\/[^\r\n]*|\/\*[\s\S]*?(?:\*\/|$)/y],
    ['string', /"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\x60(?:\\[\s\S]|[^\x60\\])*\x60/y],
    ['keyword', /\b(?:const|let|var|function|return|if|else|for|of|while|try|catch|throw|new|class|async|await|true|false|null|undefined)\b/y],
    ['number', /\b\d+(?:\.\d+)?\b/y],
    ['operator', /[{}[\]()+*/=:;!<>&|?-]/y],
  ],
};

export function sourceParts(source) {
  const parts = [];
  const opening = /<!--[\s\S]*?(?:-->|$)|<(style|script)\b[^>]*>/gi;
  let cursor = 0;
  for (let match; (match = opening.exec(source));) {
    if (!match[1]) continue;
    const language = match[1].toLowerCase();
    const ending = new RegExp('</' + language + '\\s*>', 'gi');
    ending.lastIndex = opening.lastIndex;
    const close = ending.exec(source);
    const offset = opening.lastIndex;
    const end = close?.index ?? source.length;
    parts.push(
      { start: cursor, text: source.slice(cursor, offset), language: 'html' },
      { start: offset, text: source.slice(offset, end), language: language === 'style' ? 'css' : 'js' },
    );
    cursor = end;
    opening.lastIndex = close ? ending.lastIndex : source.length;
  }
  parts.push({ start: cursor, text: source.slice(cursor), language: 'html' });
  return parts;
}

export function lex(text, language) {
  const rules = Object.hasOwn(grammars, language) ? grammars[language] : [];
  const tokens = [];
  let position = 0;
  let plain = 0;
  while (position < text.length) {
    let matched = false;
    for (const [kind, pattern] of rules) {
      pattern.lastIndex = position;
      const match = pattern.exec(text);
      if (!match) continue;
      if (plain < position) tokens.push({ kind: '', text: text.slice(plain, position) });
      tokens.push({ kind, text: match[0] });
      position = plain = pattern.lastIndex;
      matched = true;
      break;
    }
    if (!matched) position++;
  }
  if (plain < text.length) tokens.push({ kind: '', text: text.slice(plain) });
  return tokens;
}

export function highlight(source) {
  const lines = [[]];
  for (const part of sourceParts(source)) {
    for (const { kind, text } of lex(part.text, part.language)) {
      const chunks = text.split(/\r\n|\r|\n/);
      chunks.forEach((chunk, index) => {
        if (index) lines.push([]);
        if (chunk) lines.at(-1).push({ kind, text: chunk });
      });
    }
  }
  return lines;
}

export function matchingLines(lines, query) {
  const key = query.trim().toLocaleLowerCase('pt-BR');
  if (!key) return [];
  return lines.flatMap((tokens, index) => {
    const text = tokens.map((token) => token.text).join('').toLocaleLowerCase('pt-BR');
    return text.includes(key) ? [index + 1] : [];
  });
}
