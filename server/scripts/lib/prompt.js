// Terminal questions for the account scripts. Hidden answers (passwords) are never echoed,
// printed or logged. When stdin is not a terminal (piped, for automation), all input is read
// once and handed out one line per question.
let pipedLines;
async function nextPipedLine() {
  if (!pipedLines) {
    let all = '';
    for await (const chunk of process.stdin) all += chunk;
    pipedLines = all.split(/\r?\n/);
  }
  return pipedLines.shift() ?? '';
}

// Reads one line. hidden: true -> nothing is shown while typing.
export async function ask(prompt, { hidden = false } = {}) {
  process.stdout.write(prompt);
  if (!process.stdin.isTTY) {
    const line = await nextPipedLine();
    process.stdout.write(hidden ? '\n' : `${line}\n`);
    return line;
  }
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    let value = '';
    stdin.setRawMode(true);
    stdin.setEncoding('utf8');
    stdin.resume();
    const onKey = (key) => {
      for (const ch of key) {
        if (ch === '\r' || ch === '\n') { finish(); resolve(value); return; }
        if (ch === '\u0003') { finish(); reject(new Error('Cancelled.')); return; } // Ctrl+C
        if (ch === '\u007f' || ch === '\b') {
          if (value && !hidden) stdout.write('\b \b');
          value = value.slice(0, -1);
        } else if (ch >= ' ') {
          value += ch;
          if (!hidden) stdout.write(ch);
        }
      }
    };
    const finish = () => { stdin.off('data', onKey); stdin.setRawMode(false); stdin.pause(); stdout.write('\n'); };
    stdin.on('data', onKey);
  });
}

export const askHidden = (prompt) => ask(prompt, { hidden: true });
