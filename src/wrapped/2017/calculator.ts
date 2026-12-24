/** A pocket calculator with eight digits, like the ones on a wrist. */
export class Calculator {
  shown = '0';
  private left = 0;
  private sign = '';
  private fresh = true;

  press(key: string) {
    if (this.shown === 'E' && key !== 'C') return;
    if (/[0-9.]/.test(key)) {
      if (this.fresh) this.shown = key === '.' ? '0.' : key;
      else if (this.shown.replace(/\D/g, '').length < 8 && !(key === '.' && this.shown.includes('.'))) this.shown = this.shown === '0' && key !== '.' ? key : this.shown + key;
      this.fresh = false;
    } else if (key === 'C') {
      this.shown = '0';
      this.sign = '';
      this.fresh = true;
    } else {
      if (this.sign && !this.fresh) this.show(this.result());
      this.left = Number(this.shown);
      this.sign = key === '=' ? '' : key;
      this.fresh = true;
    }
  }

  private result() {
    const right = Number(this.shown);
    if (this.sign === '+') return this.left + right;
    if (this.sign === '-') return this.left - right;
    if (this.sign === '×') return this.left * right;
    return this.left / right;
  }

  show(value: number) {
    this.shown = fit(value);
  }
}

/** Eight digits, or the error of a number too large for them */
export function fit(value: number) {
  if (!Number.isFinite(value) || Math.abs(value) >= 1e8) return 'E';
  const whole = String(Math.trunc(Math.abs(value))).length;
  return String(Number(value.toFixed(Math.max(0, 8 - whole))));
}
