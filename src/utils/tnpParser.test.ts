import { describe, expect, it } from 'vitest';
import { parseTnpNotice } from './tnpParser';

describe('parseTnpNotice', () => {
  it('extracts structured TNP notice fields', () => {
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

  it('handles WhatsApp markdown, emojis, next-line values, and city fallback', () => {
    const whatsappNotice = `
*Greetings from TNP Cell!*
🏢 *Company:*
*Acme Robotics Pvt. Ltd.*
📌 *Position* - Graduate Engineer Trainee
💰 *Package:* 8.5 LPA
📍 *Work Location:* Kochi, Ernakulam
🎓 *Eligibility:* 2027 Batch CSE/ECE
📅 *Last Date to Register:* 12th December 2026 4:00 PM
`;
    const parsed = parseTnpNotice(whatsappNotice);
    expect(parsed.companyName).toBe('Acme Robotics Pvt. Ltd.');
    expect(parsed.jobTitle).toBe('Graduate Engineer Trainee');
    expect(parsed.salaryText).toBe('8.5 LPA');
    expect(parsed.location).toBe('Kochi, Ernakulam');
    expect(parsed.eligibility).toBe('2027 Batch CSE/ECE');
    expect(parsed.registrationDeadline).toBe('2026-12-12T16:00');
  });
});
