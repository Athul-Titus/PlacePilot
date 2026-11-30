export interface ParsedTnpNotice {
  companyName?: string;
  jobTitle?: string;
  salaryText?: string;
  stipendText?: string;
  employmentType?: string;
  location?: string;
  eligibility?: string;
  registrationDeadline?: string;
  placementDriveDate?: string;
}

function matchLineValue(text: string, labels: string[]): string | undefined {
  const joined = labels.join('|');
  const regex = new RegExp(`(?:^|\\n)\\s*(?:${joined})\\s*[:\\-]\\s*(.+)`, 'i');
  const match = text.match(regex);
  return match?.[1]?.trim();
}

function parseDateToLocalInput(raw: string | undefined, includeTime = true): string | undefined {
  if (!raw) return undefined;
  // Match DD/MM/YYYY or DD-MM-YYYY or YYYY-MM-DD with optional HH:MM AM/PM
  const dmy = raw.match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:\s+(\d{1,2}):(\d{2})\s*(am|pm)?)?/i);
  if (dmy) {
    const day = dmy[1].padStart(2, '0');
    const month = dmy[2].padStart(2, '0');
    const year = dmy[3];
    if (!includeTime) return `${year}-${month}-${day}`;
    let hour = dmy[4] ? Number(dmy[4]) : 18;
    const min = dmy[5] ? dmy[5].padStart(2, '0') : '00';
    const ampm = dmy[6]?.toLowerCase();
    if (ampm === 'pm' && hour < 12) hour += 12;
    if (ampm === 'am' && hour === 12) hour = 0;
    return `${year}-${month}-${day}T${String(hour).padStart(2, '0')}:${min}`;
  }

  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    const iso = parsed.toISOString();
    return includeTime ? iso.slice(0, 16) : iso.slice(0, 10);
  }
  return undefined;
}

export function parseTnpNotice(rawText: string): ParsedTnpNotice {
  const text = rawText.trim();
  if (!text) return {};

  const result: ParsedTnpNotice = {};

  // Company Name: explicit label or first headline before '-' / '–' / 'Recruitment'
  const explicitCompany = matchLineValue(text, ['company name', 'company', 'organisation', 'organization']);
  if (explicitCompany) {
    result.companyName = explicitCompany;
  } else {
    const firstLine = text.split('\n').map((l) => l.trim()).find(Boolean);
    if (firstLine) {
      const cleaned = firstLine
        .split(/\s*[–—-]\s*(?:recruitment|campus|hiring|placement|drive)/i)[0]
        ?.trim();
      if (cleaned && cleaned.length <= 80) {
        result.companyName = cleaned;
      }
    }
  }

  // Job Role
  const role = matchLineValue(text, ['job role', 'role', 'position', 'designation', 'profile', 'job title']);
  if (role) result.jobTitle = role;

  // CTC / Package
  const ctc = matchLineValue(text, ['ctc', 'package', 'salary', 'compensation']);
  if (ctc) {
    result.salaryText = ctc;
  } else {
    const lpaMatch = text.match(/(\d+(?:\.\d+)?(?:\s*-\s*\d+(?:\.\d+)?)?\s*LPA)/i);
    if (lpaMatch) result.salaryText = lpaMatch[1].trim();
  }

  // Stipend
  const stipend = matchLineValue(text, ['stipend', 'internship stipend']);
  if (stipend) result.stipendText = stipend;

  // Employment Type
  const empType = matchLineValue(text, ['employment type', 'job type', 'type']);
  if (empType) {
    result.employmentType = empType;
  } else if (/intern\s*\+\s*fte|internship\s+and\s+full/i.test(text)) {
    result.employmentType = 'Intern + FTE';
  } else if (/\binternship\b/i.test(text)) {
    result.employmentType = 'Internship';
  } else if (/full[\s-]*time/i.test(text)) {
    result.employmentType = 'Full-Time';
  }

  // Location
  const location = matchLineValue(text, ['job location', 'work location', 'location', 'venue']);
  if (location) result.location = location;

  // Eligibility
  const eligibility = matchLineValue(text, ['eligibility criteria', 'eligibility', 'eligible branches', 'cgpa']);
  if (eligibility) result.eligibility = eligibility;

  // Registration Deadline
  const regDeadRaw = matchLineValue(text, [
    'registration deadline',
    'last date to register',
    'last date to apply',
    'last date',
    'deadline',
  ]);
  const regDeadline = parseDateToLocalInput(regDeadRaw, true);
  if (regDeadline) result.registrationDeadline = regDeadline;

  // Placement Drive Date
  const driveRaw = matchLineValue(text, [
    'placement drive date',
    'drive date',
    'date of drive',
    'interview date',
    'test date',
  ]);
  const driveDate = parseDateToLocalInput(driveRaw, true);
  if (driveDate) result.placementDriveDate = driveDate;

  return result;
}
