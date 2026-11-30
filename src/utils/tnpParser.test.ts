import { describe, expect, it } from 'vitest';
import { parseTnpNotice } from './tnpParser';

describe('parseTnpNotice', () => {
  it('extracts company, role, package, stipend, location, eligibility, and dates', () => {
    const notice = `
PUMEX INFOTECH PVT. LTD. – RECRUITMENT DRIVE
Job Role: Software Engineer
CTC: 6-7 LPA
Stipend: 10,000 / month
Location: Kochi
Eligibility: B.Tech CSE/IT, CGPA >= 7.0
Last Date: 05/12/2026 05:00 PM
Drive Date: 10/12/2026 09:30 AM
`;
    const parsed = parseTnpNotice(notice);
    expect(parsed.companyName).toBe('PUMEX INFOTECH PVT. LTD.');
    expect(parsed.jobTitle).toBe('Software Engineer');
    expect(parsed.salaryText).toBe('6-7 LPA');
    expect(parsed.stipendText).toBe('10,000 / month');
    expect(parsed.location).toBe('Kochi');
    expect(parsed.eligibility).toBe('B.Tech CSE/IT, CGPA >= 7.0');
    expect(parsed.registrationDeadline).toBe('2026-12-05T17:00');
    expect(parsed.placementDriveDate).toBe('2026-12-10T09:30');
  });
});
