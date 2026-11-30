import { describe, expect, it } from 'vitest';
import { escapeCsvFormula, validateCsvRow } from './csv';

describe('csv utilities', () => {
  it('escapes formula injection characters', () => {
    expect(escapeCsvFormula('=CMD()')).toBe("'=CMD()");
    expect(escapeCsvFormula('+SUM(A1:A2)')).toBe("'+SUM(A1:A2)");
    expect(escapeCsvFormula('-1+1')).toBe("'-1+1");
    expect(escapeCsvFormula('@IMPORTXML')).toBe("'@IMPORTXML");
    expect(escapeCsvFormula('Normal Company')).toBe('Normal Company');
  });

  it('validates CSV rows and reports row-level errors', () => {
    const bad = validateCsvRow({ company_name: '', job_role: 'SDE' }, 2, {});
    expect(bad.valid).toBe(false);

    const good = validateCsvRow(
      { company_name: 'Google', job_role: 'SWE Intern', campus_type: 'off_campus' },
      3,
      {},
    );
    expect(good.valid).toBe(true);
  });
});
