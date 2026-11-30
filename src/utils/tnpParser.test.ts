import { describe, expect, it } from 'vitest';
import { parseTnpNotice } from './tnpParser';

describe('parseTnpNotice', () => {
  it('extracts Pumex Infotech real-world TNP notice accurately', () => {
    const notice = `
🛑🛑🛑# PUMEX INFOTECH PVT. LTD. – RECRUITMENT

**Position:** Software Engineer
**Employment Type:** Full-time
**Work Location:** Infopark, Kochi
**CTC:** ₹4–5 LPA (based on performance and interview evaluation)

### Eligibility Criteria
- B.Tech / B.E. in Computer Science or Information Technology, or MCA.
- Minimum 7.5 CGPA or 75% aggregate in 10th, 12th and graduation.

### Internship & Employment Structure
- A stipend of **₹10,000 per month (₹30,000 in total)** will be payable upon successful completion.

**Registration Deadline: 30 December 2026, 9:00 AM**
`;
    const parsed = parseTnpNotice(notice);
    expect(parsed.companyName).toBe('PUMEX INFOTECH PVT. LTD.');
    expect(parsed.jobTitle).toBe('Software Engineer');
    expect(parsed.employmentType).toBe('Full-time');
    expect(parsed.location).toBe('Infopark, Kochi');
    expect(parsed.salaryText).toContain('₹4–5 LPA');
    expect(parsed.stipendText).toBe('₹10,000 per month');
    expect(parsed.eligibility).toContain('B.Tech / B.E.');
    expect(parsed.registrationDeadline).toBe('2026-12-30T09:00');
  });

  it('extracts Maplerecord real-world TNP notice accurately', () => {
    const notice = `
**MAPLERECORD – RECRUITMENT**

**Position:** Executive Assistant – Founder’s Office

**Eligible Candidates:** IT Graduates (2027 Batch)

**Salary Package:** ₹6–7 LPA (100% Fixed CTC)

**Work Mode:** Fully Remote (Within India)

**Registration Deadline:** 26 November 2026, 12:00 PM
`;
    const parsed = parseTnpNotice(notice);
    expect(parsed.companyName).toBe('MAPLERECORD');
    expect(parsed.jobTitle).toBe('Executive Assistant – Founder’s Office');
    expect(parsed.eligibility).toBe('IT Graduates (2027 Batch)');
    expect(parsed.salaryText).toBe('₹6–7 LPA (100% Fixed CTC)');
    expect(parsed.location).toBe('Fully Remote (Within India)');
    expect(parsed.registrationDeadline).toBe('2026-11-26T12:00');
  });
});
