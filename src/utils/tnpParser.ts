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

const KNOWN_CITIES = [
  'Kochi',
  'Cochin',
  'Ernakulam',
  'Trivandrum',
  'Thiruvananthapuram',
  'Kozhikode',
  'Calicut',
  'Bengaluru',
  'Bangalore',
  'Hyderabad',
  'Chennai',
  'Pune',
  'Mumbai',
  'Navi Mumbai',
  'Noida',
  'Gurugram',
  'Gurgaon',
  'New Delhi',
  'Delhi',
  'Kolkata',
  'Coimbatore',
  'Ahmedabad',
  'Jaipur',
  'Chandigarh',
  'Indore',
  'Pan India',
  'Remote',
];

const MONTHS: Record<string, string> = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12',
};

function cleanLine(line: string): string {
  return line
    .replace(/[*_~`]/g, '')
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractLabeledValue(lines: string[], labels: string[]): string | undefined {
  const escaped = labels.map((l) => l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const labelRegex = new RegExp(`^(?:${escaped})\\s*(?:[:\\-–—]|is)\\s*(.*)$`, 'i');

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(labelRegex);
    if (!match) continue;
    const inlineVal = match[1]?.trim();
    if (inlineVal) return inlineVal;
    for (let j = i + 1; j < lines.length; j++) {
      if (lines[j]) return lines[j];
    }
  }
  return undefined;
}

function extractSectionBullets(rawLines: string[], headingPattern: RegExp): string | undefined {
  for (let i = 0; i < rawLines.length; i++) {
    const cleaned = cleanLine(rawLines[i]);
    if (!headingPattern.test(cleaned)) continue;
    const collected: string[] = [];
    for (let j = i + 1; j < rawLines.length; j++) {
      const nextRaw = rawLines[j].trim();
      if (!nextRaw) {
        if (collected.length > 0) break;
        continue;
      }
      if (/^#{1,4}\s/.test(nextRaw) || /^\*\*[^*]+:\*\*/.test(nextRaw)) break;
      collected.push(cleanLine(nextRaw));
      if (collected.length >= 3) break;
    }
    if (collected.length > 0) return collected.join('; ');
  }
  return undefined;
}

function parseDateToLocalInput(raw: string | undefined, includeTime = true): string | undefined {
  if (!raw) return undefined;

  // 1. DD/MM/YYYY or DD-MM-YYYY
  const dmy = raw.match(
    /(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:[,\s]+(\d{1,2}):(\d{2})\s*(am|pm)?)?/i,
  );
  if (dmy) {
    const day = dmy[1].padStart(2, '0');
    const month = dmy[2].padStart(2, '0');
    const year = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    if (!includeTime) return `${year}-${month}-${day}`;
    let hour = dmy[4] ? Number(dmy[4]) : 18;
    const min = dmy[5] ? dmy[5].padStart(2, '0') : '00';
    const ampm = dmy[6]?.toLowerCase();
    if (ampm === 'pm' && hour < 12) hour += 12;
    if (ampm === 'am' && hour === 12) hour = 0;
    return `${year}-${month}-${day}T${String(hour).padStart(2, '0')}:${min}`;
  }

  // 2. "30 December 2026, 9:00 AM" / "12th December 2026 4:00 PM"
  const textDate = raw.match(
    /(\d{1,2})(?:st|nd|rd|th)?\s+(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)[,\s]+(\d{4})(?:[,\s]+(\d{1,2}):(\d{2})\s*(am|pm)?)?/i,
  );
  if (textDate) {
    const day = textDate[1].padStart(2, '0');
    const month = MONTHS[textDate[2].toLowerCase()];
    const year = textDate[3];
    if (!includeTime) return `${year}-${month}-${day}`;
    let hour = textDate[4] ? Number(textDate[4]) : 18;
    const min = textDate[5] ? textDate[5].padStart(2, '0') : '00';
    const ampm = textDate[6]?.toLowerCase();
    if (ampm === 'pm' && hour < 12) hour += 12;
    if (ampm === 'am' && hour === 12) hour = 0;
    return `${year}-${month}-${day}T${String(hour).padStart(2, '0')}:${min}`;
  }

  return undefined;
}

function cleanCompanySuffix(raw: string): string {
  return raw
    .split(
      /\s*[–—|]\s*(?:recruitment|campus|hiring|placement|drive|off[\s-]*campus|on[\s-]*campus)/i,
    )[0]
    .replace(/\s+(?:recruitment|campus|hiring|placement)\s+drive.*$/i, '')
    .trim();
}

function extractCompanyName(lines: string[], fullText: string): string | undefined {
  const labeled = extractLabeledValue(lines, [
    'company name',
    'name of the company',
    'name of company',
    'company',
    'organisation',
    'organization',
    'recruiter',
  ]);
  if (labeled) return cleanCompanySuffix(labeled);

  const recruitmentHeadline = lines.find((l) =>
    /[–—-]\s*(?:recruitment|campus\s+drive|hiring)/i.test(l),
  );
  if (recruitmentHeadline) {
    return cleanCompanySuffix(recruitmentHeadline);
  }

  const hiringMatch = fullText.match(
    /(?:greetings from|welcome to|drive by|opportunity at|join)\s+([A-Z][A-Za-z0-9&.,\s]{2,55}?)(?:\s+(?:is hiring|recruitment|campus|for|!|\n|,)|$)/i,
  );
  if (hiringMatch?.[1]) {
    return cleanCompanySuffix(hiringMatch[1]);
  }

  const isHiringMatch = fullText.match(
    /(?:^|\n)\s*([A-Z][A-Za-z0-9&.,\s]{2,55}?)\s+(?:is hiring|invites applications|campus recruitment)/i,
  );
  if (isHiringMatch?.[1]) {
    return cleanCompanySuffix(isHiringMatch[1]);
  }

  const suffixLine = lines.find((l) =>
    /\b(?:pvt\.?\s*ltd\.?|private\s+limited|limited|infotech|technologies|solutions|systems|labs|inc\.?|llp)\b/i.test(
      l,
    ),
  );
  if (suffixLine) {
    const cleaned = cleanCompanySuffix(suffixLine);
    if (cleaned.length >= 2 && cleaned.length <= 80) return cleaned;
  }

  const headline = lines.find(
    (l) =>
      l.length >= 2 &&
      l.length <= 70 &&
      !/^(dear|hello|hi|greetings|attention|notice)/i.test(l),
  );
  return headline ? cleanCompanySuffix(headline) : undefined;
}

function extractLocation(lines: string[], fullText: string): string | undefined {
  const labeled = extractLabeledValue(lines, [
    'job location',
    'work location',
    'posting location',
    'place of posting',
    'base location',
    'location',
    'work mode',
    'city',
    'venue',
  ]);
  if (labeled) return labeled;

  const foundCities = KNOWN_CITIES.filter((city) =>
    new RegExp(`\\b${city}\\b`, 'i').test(fullText),
  );
  if (foundCities.length > 0) {
    return Array.from(new Set(foundCities)).join(', ');
  }
  return undefined;
}

export function parseTnpNotice(rawText: string): ParsedTnpNotice {
  const trimmed = rawText.trim();
  if (!trimmed) return {};

  const rawLines = trimmed.split('\n');
  const lines = rawLines.map(cleanLine).filter((l) => l.length > 0);
  const cleanedText = lines.join('\n');

  const result: ParsedTnpNotice = {};

  result.companyName = extractCompanyName(lines, cleanedText);
  result.jobTitle = extractLabeledValue(lines, [
    'job role',
    'role',
    'job title',
    'position',
    'designation',
    'profile',
    'post',
  ]);

  const ctc = extractLabeledValue(lines, [
    'salary package',
    'ctc',
    'package',
    'salary',
    'annual package',
    'compensation',
  ]);
  if (ctc) {
    result.salaryText = ctc;
  } else {
    const lpa = cleanedText.match(/₹?\s*(\d+(?:\.\d+)?(?:\s*(?:[-–—]|to)\s*\d+(?:\.\d+)?)?\s*LPA)/i);
    if (lpa) result.salaryText = lpa[1].trim();
  }

  const stipend = extractLabeledValue(lines, ['internship stipend', 'stipend']);
  if (stipend) {
    result.stipendText = stipend;
  } else {
    const stipMatch = cleanedText.match(
      /(?:rs\.?|inr|₹)\s*[\d,]+\s*(?:\/|\s*per\s*)(?:month|mo|m)/i,
    );
    if (stipMatch) result.stipendText = stipMatch[0].trim();
  }

  const empType = extractLabeledValue(lines, ['employment type', 'job type', 'type']);
  if (empType) {
    result.employmentType = empType;
  } else if (/intern\s*(?:\+|&|and|to)\s*fte|internship\s+leading\s+to|transition\s+to\s+full[\s-]*time/i.test(cleanedText)) {
    result.employmentType = 'Intern + FTE';
  } else if (/\binternship\b/i.test(cleanedText)) {
    result.employmentType = 'Internship';
  } else if (/full[\s-]*time/i.test(cleanedText)) {
    result.employmentType = 'Full-Time';
  }

  result.location = extractLocation(lines, cleanedText);

  result.eligibility =
    extractLabeledValue(lines, [
      'eligibility criteria',
      'eligible candidates',
      'eligibility',
      'eligible branches',
      'eligible courses',
      'cgpa criteria',
      'cgpa',
    ]) ?? extractSectionBullets(rawLines, /^eligibility\s*(?:criteria)?$/i);

  const regRaw = extractLabeledValue(lines, [
    'registration deadline',
    'last date to register',
    'last date to apply',
    'last date of registration',
    'last date',
    'apply before',
    'register before',
    'deadline',
  ]);
  result.registrationDeadline = parseDateToLocalInput(regRaw, true);

  const driveRaw = extractLabeledValue(lines, [
    'placement drive date',
    'drive date',
    'date of drive',
    'interview date',
    'test date',
    'selection date',
  ]);
  result.placementDriveDate = parseDateToLocalInput(driveRaw, true);

  return result;
}
