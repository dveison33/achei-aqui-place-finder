import {beforeEach,expect,it} from 'vitest';
import {dailyVisitor} from '@/lib/clicks';
beforeEach(()=>localStorage.clear());
it('mantém o mesmo código no dia e troca no dia seguinte',()=>{
  const first=dailyVisitor('2026-12-28');
  expect(first).toMatch(/^[0-9a-f-]{36}$/);
  expect(dailyVisitor('2026-12-28')).toBe(first);
  expect(dailyVisitor('2026-12-29')).not.toBe(first);
});
