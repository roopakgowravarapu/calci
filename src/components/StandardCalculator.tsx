import React, { useState } from 'react';
import { Delete, RotateCcw } from 'lucide-react';

export const StandardCalculator: React.FC = () => {
  const [display, setDisplay] = useState('0');
  const [equation, setEquation] = useState('');
  const [prevVal, setPrevVal] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [isNewEntry, setIsNewEntry] = useState(true);

  const handleDigit = (digit: string) => {
    if (isNewEntry || display === '0') {
      setDisplay(digit);
      setIsNewEntry(false);
    } else {
      if (display.length < 14) {
        setDisplay(display + digit);
      }
    }
  };

  const handleDecimal = () => {
    if (isNewEntry) {
      setDisplay('0.');
      setIsNewEntry(false);
      return;
    }
    if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };

  const handleOperator = (op: string) => {
    const current = parseFloat(display);

    if (operator && !isNewEntry && prevVal !== null) {
      const result = calculate(prevVal, current, operator);
      setPrevVal(result);
      setDisplay(String(result));
      setEquation(`${result} ${op}`);
    } else {
      setPrevVal(current);
      setEquation(`${current} ${op}`);
    }

    setOperator(op);
    setIsNewEntry(true);
  };

  const calculate = (a: number, b: number, op: string): number => {
    switch (op) {
      case '+':
        return a + b;
      case '−':
      case '-':
        return a - b;
      case '×':
      case '*':
        return a * b;
      case '÷':
      case '/':
        return b === 0 ? 0 : a / b;
      default:
        return b;
    }
  };

  const handleEquals = () => {
    if (!operator || prevVal === null) return;
    const current = parseFloat(display);
    const result = calculate(prevVal, current, operator);

    // Format output
    const cleanResult = parseFloat(result.toFixed(8));
    setEquation(`${prevVal} ${operator} ${current} =`);
    setDisplay(String(cleanResult));
    setPrevVal(null);
    setOperator(null);
    setIsNewEntry(true);
  };

  const handleClear = () => {
    setDisplay('0');
    setEquation('');
    setPrevVal(null);
    setOperator(null);
    setIsNewEntry(true);
  };

  const handleBackspace = () => {
    if (isNewEntry) return;
    if (display.length === 1 || (display.length === 2 && display.startsWith('-'))) {
      setDisplay('0');
      setIsNewEntry(true);
    } else {
      setDisplay(display.slice(0, -1));
    }
  };

  const handlePercent = () => {
    const current = parseFloat(display);
    const result = current / 100;
    setDisplay(String(result));
    setIsNewEntry(true);
  };

  const handleToggleSign = () => {
    const current = parseFloat(display);
    if (current !== 0) {
      setDisplay(String(-current));
    }
  };

  return (
    <div className="max-w-md mx-auto w-full px-4 pt-3 pb-24 flex flex-col min-h-[calc(100vh-3.5rem-3.5rem)] justify-center">
      {/* Display Screen */}
      <div className="bg-navy dark:bg-navy-dark rounded-xl p-5 mb-4 text-white shadow-md border border-lightGray dark:border-navy-light flex flex-col justify-end min-h-[130px]">
        {/* Previous operation / equation */}
        <div className="text-xs font-mono text-gray-400 text-right min-h-[1.25rem] tracking-wider truncate">
          {equation}
        </div>
        {/* Active Value */}
        <div className="text-3xl font-mono font-bold text-white text-right tracking-tight truncate mt-1">
          {display}
        </div>
      </div>

      {/* Calculator Keypad */}
      <div className="grid grid-cols-4 gap-2.5">
        {/* Row 1 */}
        <button
          onClick={handleClear}
          className="h-14 rounded-lg bg-actionRed/10 text-actionRed hover:bg-actionRed/20 active:scale-95 font-bold text-base transition-all"
        >
          AC
        </button>
        <button
          onClick={handleBackspace}
          className="h-14 rounded-lg bg-lightGray-bg dark:bg-navy-card text-darkText dark:text-gray-200 hover:border-teal active:scale-95 flex items-center justify-center transition-all"
          aria-label="Backspace"
        >
          <Delete className="w-5 h-5" />
        </button>
        <button
          onClick={handlePercent}
          className="h-14 rounded-lg bg-lightGray-bg dark:bg-navy-card text-darkText dark:text-gray-200 hover:border-teal active:scale-95 font-semibold text-base transition-all"
        >
          %
        </button>
        <button
          onClick={() => handleOperator('÷')}
          className={`h-14 rounded-lg font-bold text-lg active:scale-95 transition-all ${
            operator === '÷'
              ? 'bg-teal text-white shadow-md'
              : 'bg-teal-subtle dark:bg-teal-subtleDark text-teal dark:text-teal-light'
          }`}
        >
          ÷
        </button>

        {/* Row 2 */}
        <button
          onClick={() => handleDigit('7')}
          className="h-14 rounded-lg bg-white dark:bg-navy border border-lightGray dark:border-navy-light text-navy dark:text-white font-mono font-bold text-xl active:scale-95 transition-all shadow-xs"
        >
          7
        </button>
        <button
          onClick={() => handleDigit('8')}
          className="h-14 rounded-lg bg-white dark:bg-navy border border-lightGray dark:border-navy-light text-navy dark:text-white font-mono font-bold text-xl active:scale-95 transition-all shadow-xs"
        >
          8
        </button>
        <button
          onClick={() => handleDigit('9')}
          className="h-14 rounded-lg bg-white dark:bg-navy border border-lightGray dark:border-navy-light text-navy dark:text-white font-mono font-bold text-xl active:scale-95 transition-all shadow-xs"
        >
          9
        </button>
        <button
          onClick={() => handleOperator('×')}
          className={`h-14 rounded-lg font-bold text-lg active:scale-95 transition-all ${
            operator === '×'
              ? 'bg-teal text-white shadow-md'
              : 'bg-teal-subtle dark:bg-teal-subtleDark text-teal dark:text-teal-light'
          }`}
        >
          ×
        </button>

        {/* Row 3 */}
        <button
          onClick={() => handleDigit('4')}
          className="h-14 rounded-lg bg-white dark:bg-navy border border-lightGray dark:border-navy-light text-navy dark:text-white font-mono font-bold text-xl active:scale-95 transition-all shadow-xs"
        >
          4
        </button>
        <button
          onClick={() => handleDigit('5')}
          className="h-14 rounded-lg bg-white dark:bg-navy border border-lightGray dark:border-navy-light text-navy dark:text-white font-mono font-bold text-xl active:scale-95 transition-all shadow-xs"
        >
          5
        </button>
        <button
          onClick={() => handleDigit('6')}
          className="h-14 rounded-lg bg-white dark:bg-navy border border-lightGray dark:border-navy-light text-navy dark:text-white font-mono font-bold text-xl active:scale-95 transition-all shadow-xs"
        >
          6
        </button>
        <button
          onClick={() => handleOperator('−')}
          className={`h-14 rounded-lg font-bold text-lg active:scale-95 transition-all ${
            operator === '−'
              ? 'bg-teal text-white shadow-md'
              : 'bg-teal-subtle dark:bg-teal-subtleDark text-teal dark:text-teal-light'
          }`}
        >
          −
        </button>

        {/* Row 4 */}
        <button
          onClick={() => handleDigit('1')}
          className="h-14 rounded-lg bg-white dark:bg-navy border border-lightGray dark:border-navy-light text-navy dark:text-white font-mono font-bold text-xl active:scale-95 transition-all shadow-xs"
        >
          1
        </button>
        <button
          onClick={() => handleDigit('2')}
          className="h-14 rounded-lg bg-white dark:bg-navy border border-lightGray dark:border-navy-light text-navy dark:text-white font-mono font-bold text-xl active:scale-95 transition-all shadow-xs"
        >
          2
        </button>
        <button
          onClick={() => handleDigit('3')}
          className="h-14 rounded-lg bg-white dark:bg-navy border border-lightGray dark:border-navy-light text-navy dark:text-white font-mono font-bold text-xl active:scale-95 transition-all shadow-xs"
        >
          3
        </button>
        <button
          onClick={() => handleOperator('+')}
          className={`h-14 rounded-lg font-bold text-lg active:scale-95 transition-all ${
            operator === '+'
              ? 'bg-teal text-white shadow-md'
              : 'bg-teal-subtle dark:bg-teal-subtleDark text-teal dark:text-teal-light'
          }`}
        >
          +
        </button>

        {/* Row 5 */}
        <button
          onClick={handleToggleSign}
          className="h-14 rounded-lg bg-lightGray-bg dark:bg-navy-card text-darkText dark:text-gray-200 font-semibold text-base active:scale-95 transition-all"
        >
          ±
        </button>
        <button
          onClick={() => handleDigit('0')}
          className="h-14 rounded-lg bg-white dark:bg-navy border border-lightGray dark:border-navy-light text-navy dark:text-white font-mono font-bold text-xl active:scale-95 transition-all shadow-xs"
        >
          0
        </button>
        <button
          onClick={handleDecimal}
          className="h-14 rounded-lg bg-white dark:bg-navy border border-lightGray dark:border-navy-light text-navy dark:text-white font-mono font-bold text-xl active:scale-95 transition-all shadow-xs"
        >
          .
        </button>
        <button
          onClick={handleEquals}
          className="h-14 rounded-lg bg-teal hover:bg-teal-dark text-white font-bold text-xl active:scale-95 transition-all shadow-md"
        >
          =
        </button>
      </div>
    </div>
  );
};

