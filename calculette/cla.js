'use strict';

// ─── État ──────────────────────────────────────────────────────────────────
const state = {
    current: '0',
    previous: null,
    operator: null,
    waitingForNext: false,
    justEvaluated: false,
  };
  
  // ─── DOM ───────────────────────────────────────────────────────────────────
  const resultEl     = document.getElementById('result');
  const expressionEl = document.getElementById('expression');
  const clearBtn     = document.getElementById('clearBtn');
  
  // ─── Affichage ─────────────────────────────────────────────────────────────
  function updateDisplay() {
    const text = formatNumber(state.current);
    resultEl.textContent = text;
  
    resultEl.classList.remove('small', 'smaller');
    if (text.length > 9)      resultEl.classList.add('smaller');
    else if (text.length > 6) resultEl.classList.add('small');
  }
  
  function formatNumber(val) {
    if (val === 'Erreur') return 'Erreur';
    const num = parseFloat(val);
    if (isNaN(num)) return '0';
    if (Math.abs(num) >= 1e15 && num !== 0) return num.toExponential(4);
  
    let result = parseFloat(num.toPrecision(9)).toString();
    if (state.current.endsWith('.')) result += '.';
    return result;
  }
  
  function updateExpression() {
    if (state.operator && state.previous !== null) {
      expressionEl.textContent = `${formatNumber(state.previous)} ${state.operator}`;
    } else {
      expressionEl.textContent = '';
    }
  }
  
  // ─── Actions ───────────────────────────────────────────────────────────────
  function handleDigit(digit) {
    clearBtn.textContent = 'C';
  
    if (state.waitingForNext) {
      state.current = digit;
      state.waitingForNext = false;
    } else if (state.justEvaluated) {
      state.current = digit;
      state.justEvaluated = false;
    } else {
      if (state.current === '0') {
        state.current = digit;
      } else if (state.current.length < 9) {
        state.current += digit;
      }
    }
  
    updateDisplay();
    updateExpression();
  }
  
  function handleDecimal() {
    if (state.waitingForNext) {
      state.current = '0.';
      state.waitingForNext = false;
      updateDisplay();
      return;
    }
    if (!state.current.includes('.')) {
      state.current += '.';
      updateDisplay();
    }
  }
  
  function handleOperator(op) {
    state.justEvaluated = false;
  
    // Enchaîner les opérations sans appuyer sur =
    if (state.operator && !state.waitingForNext) {
      evaluate(true); // true = mode silencieux, pas de mise à jour de l'expression finale
    }
  
    state.previous       = state.current;
    state.operator       = op;
    state.waitingForNext = true;
  
    highlightOperator(op);
    updateExpression();
  }
  
  function evaluate(silent = false) {
    if (!state.operator || state.previous === null) return;
  
    const a = parseFloat(state.previous);
    const b = parseFloat(state.current);
    let result;
  
    switch (state.operator) {
      case '+': result = a + b; break;
      case '−': result = a - b; break;
      case '×': result = a * b; break;
      case '÷':
        if (b === 0) {
          result = 'Erreur';
        } else {
          result = a / b;
        }
        break;
      default: return;
    }
  
    if (!silent) {
      expressionEl.textContent =
        `${formatNumber(state.previous)} ${state.operator} ${formatNumber(state.current)} =`;
    }
  
    state.current        = result === 'Erreur' ? 'Erreur' : String(result);
    state.previous       = null;
    state.operator       = null;
    state.waitingForNext = false;
    state.justEvaluated  = !silent;
  
    if (!silent) {
      clearBtn.textContent = 'AC';
      clearAllHighlight();
    }
  
    updateDisplay();
  }
  
  function handleClear() {
    if (clearBtn.textContent === 'C') {
      // Efface uniquement la saisie en cours
      state.current = '0';
      clearBtn.textContent = 'AC';
      updateDisplay();
      updateExpression();
    } else {
      // Réinitialisation complète
      state.current        = '0';
      state.previous       = null;
      state.operator       = null;
      state.waitingForNext = false;
      state.justEvaluated  = false;
      expressionEl.textContent = '';
      clearAllHighlight();
      updateDisplay();
    }
  }
  
  function handleSign() {
    if (state.current === '0' || state.current === 'Erreur') return;
    state.current = state.current.startsWith('-')
      ? state.current.slice(1)
      : '-' + state.current;
    updateDisplay();
  }
  
  function handlePercent() {
    if (state.current === 'Erreur') return;
    state.current = String(parseFloat(state.current) / 100);
    updateDisplay();
  }
  
  // ─── Highlight opérateur ──────────────────────────────────────────────────
  function highlightOperator(op) {
    clearAllHighlight();
    document.querySelectorAll('.btn.op').forEach(btn => {
      if (btn.dataset.value === op) btn.classList.add('active');
    });
  }
  
  function clearAllHighlight() {
    document.querySelectorAll('.btn.op').forEach(btn => btn.classList.remove('active'));
  }
  
  // ─── Événements boutons ────────────────────────────────────────────────────
  document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      const value  = btn.dataset.value;
  
      // Retire le highlight opérateur sauf si on clique sur un opérateur
      if (action !== 'operator') clearAllHighlight();
  
      switch (action) {
        case 'digit':    handleDigit(value);    break;
        case 'decimal':  handleDecimal();        break;
        case 'operator': handleOperator(value); break;
        case 'equals':   evaluate();             break;
        case 'clear':    handleClear();          break;
        case 'sign':     handleSign();           break;
        case 'percent':  handlePercent();        break;
      }
    });
  });
  
  // ─── Support clavier ──────────────────────────────────────────────────────
  document.addEventListener('keydown', e => {
    if (e.key >= '0' && e.key <= '9') {
      handleDigit(e.key);
    } else if (e.key === '.') {
      handleDecimal();
    } else if (e.key === '+') {
      handleOperator('+');
    } else if (e.key === '-') {
      handleOperator('−');
    } else if (e.key === '*') {
      handleOperator('×');
    } else if (e.key === '/') {
      e.preventDefault();
      handleOperator('÷');
    } else if (e.key === 'Enter' || e.key === '=') {
      evaluate();
    } else if (e.key === 'Escape') {
      handleClear();
    } else if (e.key === 'Backspace') {
      if (state.current !== 'Erreur') {
        if (state.current.length > 1) {
          state.current = state.current.slice(0, -1);
        } else {
          state.current = '0';
        }
        updateDisplay();
      }
    }
  });
  
  // ─── Init ──────────────────────────────────────────────────────────────────
  updateDisplay();