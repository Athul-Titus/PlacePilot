import { describe, expect, it } from 'vitest';
import { htmlToPlainText, sanitiseHtml } from './sanitize';

describe('sanitiseHtml', () => {
  it('strips script tags and inline event handlers', () => {
    const dirty = '<p>Hello</p><script>alert(1)</script><a href="https://example.com" onclick="steal()">Link</a>';
    const clean = sanitiseHtml(dirty);
    expect(clean).toContain('<p>Hello</p>');
    expect(clean).toContain('<a href="https://example.com">Link</a>');
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('onclick');
  });

  it('extracts plain text cleanly', () => {
    expect(htmlToPlainText('<h2>Role</h2><p>Build <strong>systems</strong>.</p>')).toBe(
      'RoleBuild systems.',
    );
  });
});
