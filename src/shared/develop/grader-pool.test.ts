import { describe, expect, it } from 'vitest';
import { makeGraderPool, type PoolClock } from './grader-pool';

function fakeClock() {
  let now = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  let next = 1;
  const clock: PoolClock = {
    set: (fn, ms) => {
      const id = next++;
      timers.set(id, { at: now + ms, fn });
      return id;
    },
    clear: (id) => void timers.delete(id as number),
  };
  const advance = (ms: number) => {
    now += ms;
    for (const [id, t] of [...timers]) {
      if (t.at <= now) {
        timers.delete(id);
        t.fn();
      }
    }
  };
  return { clock, advance, pending: () => timers.size };
}

function record(lost = false) {
  const grader = { disposed: 0, lost: () => lost, dispose() { this.disposed++; } };
  return { grader };
}

describe('the grader pool', () => {
  it('hands a parked grader to the next slot of its kind, once', () => {
    const { clock } = fakeClock();
    const pool = makeGraderPool<ReturnType<typeof record>>(4000, clock);
    const r = record();
    pool.park('stage', r);
    expect(pool.take('hist')).toBeNull();
    expect(pool.take('stage')).toBe(r);
    expect(pool.take('stage')).toBeNull();
    expect(r.grader.disposed).toBe(0);
  });

  it('lets a grader nobody takes go after its rest', () => {
    const { clock, advance, pending } = fakeClock();
    const pool = makeGraderPool<ReturnType<typeof record>>(4000, clock);
    const r = record();
    pool.park('stage', r);
    advance(3999);
    expect(r.grader.disposed).toBe(0);
    advance(1);
    expect(r.grader.disposed).toBe(1);
    expect(pool.size()).toBe(0);
    expect(pending()).toBe(0);
  });

  it('keeps one per kind, letting the older go', () => {
    const { clock, pending } = fakeClock();
    const pool = makeGraderPool<ReturnType<typeof record>>(4000, clock);
    const a = record();
    const b = record();
    pool.park('stage', a);
    pool.park('stage', b);
    expect(a.grader.disposed).toBe(1);
    expect(pool.take('stage')).toBe(b);
    expect(pending()).toBe(0);
  });

  it('never parks nor hands back a grader whose context is lost', () => {
    const { clock } = fakeClock();
    const pool = makeGraderPool<ReturnType<typeof record>>(4000, clock);
    const lost = record(true);
    pool.park('stage', lost);
    expect(lost.grader.disposed).toBe(1);
    expect(pool.size()).toBe(0);
  });

  it('a taken grader is no longer the pool’s to dispose', () => {
    const { clock, advance } = fakeClock();
    const pool = makeGraderPool<ReturnType<typeof record>>(4000, clock);
    const r = record();
    pool.park('stage', r);
    pool.take('stage');
    advance(10000);
    expect(r.grader.disposed).toBe(0);
  });
});
