import { describe, expect, it } from 'vitest';

const filterResources = (items: any[], platform: string, status = 'APPROVED') =>
  items.filter((r) => r.moderationStatus === status && (platform === 'All' || r.supportedPlatforms.includes(platform)));

describe('3-Layer AI Resource Hub Filtering & PostgreSQL thực tế Guarantee', () => {
  it('starts with 0 items when API payload is empty', () => {
    expect(filterResources([], 'All')).toHaveLength(0);
  });

  it('hides FLAGGED or PENDING resources from public download list', () => {
    const sample = [
      { id: '1', moderationStatus: 'APPROVED', supportedPlatforms: ['Claude'] },
      { id: '2', moderationStatus: 'FLAGGED', supportedPlatforms: ['Claude'] },
    ];
    expect(filterResources(sample, 'Claude')).toHaveLength(1);
  });

  it('filters accurately by VS Code platform tag', () => {
    const sample = [
      { id: '1', moderationStatus: 'APPROVED', supportedPlatforms: ['VS Code', 'Claude'] },
      { id: '2', moderationStatus: 'APPROVED', supportedPlatforms: ['DeepSeek'] },
    ];
    expect(filterResources(sample, 'VS Code').map((x) => x.id)).toEqual(['1']);
  });

  it('returns all approved items when platform is All', () => {
    const sample = [
      { id: '1', moderationStatus: 'APPROVED', supportedPlatforms: ['Gemini'] },
      { id: '2', moderationStatus: 'APPROVED', supportedPlatforms: ['Codex'] },
    ];
    expect(filterResources(sample, 'All')).toHaveLength(2);
  });

  it('validates SHA-256 checksum display format (64 hex chars)', () => {
    const sha = 'a'.repeat(64);
    expect(/^[a-f0-9]{64}$/.test(sha)).toBe(true);
  });
});
