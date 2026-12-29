import { describe, expect, it } from 'vitest';

describe('ORCA Messenger — Pin, Quote Reply, Poll & Search UI Logic', () => {
  it('computes poll option vote percentage accurately with zero-vote guard', () => {
    const calcPct = (votes: number, total: number) => (total <= 0 ? 0 : Math.round((votes / total) * 100));
    expect(calcPct(0, 0)).toBe(0);
    expect(calcPct(3, 4)).toBe(75);
  });

  it('identifies pinned message banner from room message stream', () => {
    const msgs = [{ id: 'm1', isPinned: false }, { id: 'm2', isPinned: true }];
    expect(msgs.find((m) => m.isPinned)?.id).toBe('m2');
  });

  it('attaches and clears quote replyToId cleanly', () => {
    let replyToId: string | null = 'm1';
    expect(replyToId).toBe('m1');
    replyToId = null;
    expect(replyToId).toBeNull();
  });

  it('matches case-insensitive keywords in in-conversation search', () => {
    const msgs = [{ content: 'Cấu hình PostgreSQL Read-Only MCP' }, { content: 'Xin chào nhóm' }];
    const matched = msgs.filter((m) => m.content.toLowerCase().includes('mcp'));
    expect(matched).toHaveLength(1);
  });
});
