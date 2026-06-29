// ─────────────────────────────────────────────
//  ELEMENTS
// ─────────────────────────────────────────────
const displayEl = document.getElementById('display');
const exprEl    = document.getElementById('expression');

// ─────────────────────────────────────────────
//  STATE
// ─────────────────────────────────────────────
let current   = '0';   // number currently on screen
let operator  = null;  // pending operator ( + - * / )
let prev      = null;  // left-hand operand
let resetNext = false; // clear screen on next digit?

// ─────────────────────────────────────────────
//  DISPLAY HELPERS
// ─────────────────────────────────────────────

/** Update the main number display and auto-shrink font for long values. */
function setDisplay(val) {
  displayEl.textContent = val;
  displayEl.className = 'result';

  const len = String(val).replace('-', '').replace('.', '').length;
  if      (len >= 12) displayEl.classList.add('small');
  else if (len >= 8)  displayEl.classList.add('medium');
}

/** Update the small expression line above the number. */
function setExpr(val) {
  exprEl.textContent = val || '\u00A0';
}

// ─────────────────────────────────────────────
//  MATH HELPERS
// ─────────────────────────────────────────────

/** Human-readable symbol for an operator. */
function symbol(op) {
  return { '+': '+', '-': '−', '*': '×', '/': '÷' }[op] || op;
}

/** Run the pending calculation and return a clean string result. */
function compute(a, b, op) {
  a = parseFloat(a);
  b = parseFloat(b);

  let result;
  if      (op === '+') result = a + b;
  else if (op === '-') result = a - b;
  else if (op === '*') result = a * b;
  else if (op === '/') {
    if (b === 0) return 'Error';
    result = a / b;
  }

  // Strip floating-point noise (e.g. 0.1 + 0.2 = 0.30000000000004)
  return String(parseFloat(result.toPrecision(12)));
}

// ─────────────────────────────────────────────
//  CORE HANDLER
// ─────────────────────────────────────────────

function handle(v) {

  /* ── Clear all ── */
  if (v === 'C') {
    current   = '0';
    operator  = null;
    prev      = null;
    resetNext = false;
    setDisplay('0');
    setExpr('');
    return;
  }

  /* ── Backspace (⌫) ── */
  if (v === 'DEL') {
    if (resetNext || current === 'Error') {
      current = '0';
      resetNext = false;
    } else {
      current = current.length > 1 ? current.slice(0, -1) : '0';
    }
    setDisplay(current);
    return;
  }

  /* ── Equals ── */
  if (v === '=') {
    if (operator && prev != null) {
      const fullExpr = `${prev} ${symbol(operator)} ${current} =`;
      current   = compute(prev, current, operator);
      operator  = null;
      prev      = null;
      resetNext = true;
      setExpr(fullExpr);
      setDisplay(current);
    }
    return;
  }

  /* ── Operator (+  −  ×  ÷) ── */
  if (['+', '-', '*', '/'].includes(v)) {
    if (operator && !resetNext) {
      // Chain: evaluate the pending op first
      current = compute(prev, current, operator);
      setDisplay(current);
    }
    prev      = current;
    operator  = v;
    resetNext = true;
    setExpr(`${current} ${symbol(v)}`);
    return;
  }

  /* ── Digit or decimal point ── */
  if (resetNext) {
    current   = '';
    resetNext = false;
  }

  if (v === '.') {
    if (current.includes('.')) return;   // only one decimal allowed
    if (current === '')        current = '0';
  }

  if (current === '0' && v !== '.') {
    current = v;                         // replace leading zero
  } else if (current.length < 13) {
    current += v;
  }

  // Keep expression line visible while typing the second operand
  if (operator) {
    setExpr(`${prev} ${symbol(operator)}`);
  }

  setDisplay(current);
}

// ─────────────────────────────────────────────
//  MOUSE / TOUCH EVENTS
// ─────────────────────────────────────────────
document.querySelectorAll('.btn').forEach(btn => {
  btn.addEventListener('click', () => handle(btn.dataset.v));
});

// ─────────────────────────────────────────────
//  KEYBOARD EVENTS
// ─────────────────────────────────────────────
const KEY_MAP = {
  '0': '0', '1': '1', '2': '2', '3': '3', '4': '4',
  '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
  '.': '.',
  'Enter'     : '=',
  '='         : '=',
  '+'         : '+',
  '-'         : '-',
  '*'         : '*',
  '/'         : '/',
  'Escape'    : 'C',
  'Backspace' : 'DEL',
  'Delete'    : 'C',
};

document.addEventListener('keydown', e => {
  const v = KEY_MAP[e.key];
  if (!v) return;

  e.preventDefault();
  handle(v);

  // Briefly highlight the matching on-screen button
  const btn = [...document.querySelectorAll('.btn')]
    .find(b => b.dataset.v === v);
  if (btn) {
    btn.classList.add('key-press');
    setTimeout(() => btn.classList.remove('key-press'), 130);
  }
});