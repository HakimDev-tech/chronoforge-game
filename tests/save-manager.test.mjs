import test from 'node:test';
import assert from 'node:assert/strict';
import { SaveManager } from '../src/core/SaveManager.ts';

class MemoryStorage {
  values = new Map();
  failReads = false;
  failWrites = false;
  getItem(key) {
    if (this.failReads) throw new Error('storage read denied');
    return this.values.get(key) ?? null;
  }
  setItem(key, value) {
    if (this.failWrites) throw new Error('quota exceeded');
    this.values.set(key, String(value));
  }
}
function useStorage(storage) {
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: storage } });
}

test('missing save returns deterministic v3 defaults without creating a save', () => {
  const storage = new MemoryStorage(); useStorage(storage);
  const state = SaveManager.load();
  assert.equal(state.version, 3); assert.equal(state.credits, 0); assert.equal(state.lang, 'fr');
  assert.equal(state.commission, null);
  assert.equal(SaveManager.getIssue(), null); assert.equal(storage.values.size, 0);
});

test('v3 save round-trips progression, automation and nested commission progress', () => {
  const storage = new MemoryStorage(); useStorage(storage);
  const state = SaveManager.load();
  state.credits = 925; state.ordersCompleted = 7; state.lang = 'ar';
  state.automation.machines.ultrasonic_bath = { unlocked: true, level: 3 };
  state.commission = {
    orderNumber: 8,
    instrumentId: 'compass',
    diagnostic: { phase: 'repair', evidence: ['needle-wobble'], attempts: 2 },
    components: { sequence: 4, parts: [{ id: 'gear-01', assembly: 'removed', condition: { wear: 0.2 } }] },
  };
  assert.equal(SaveManager.save(state), true);
  const loaded = SaveManager.load();
  assert.equal(loaded.credits, 925); assert.equal(loaded.ordersCompleted, 7); assert.equal(loaded.lang, 'ar');
  assert.deepEqual(loaded.automation.machines.ultrasonic_bath, { unlocked: true, level: 3 });
  assert.deepEqual(loaded.commission, state.commission);
});

test('legacy v2 save migrates to v3 while retaining the original record', () => {
  const storage = new MemoryStorage();
  storage.values.set('chronoforge_save_v2', JSON.stringify({version:2,credits:450,ordersCompleted:4,muted:true,lang:'en',upgrades:{brush_efficiency:2}}));
  useStorage(storage);
  const loaded = SaveManager.load();
  assert.equal(loaded.credits,450); assert.equal(loaded.ordersCompleted,4); assert.equal(loaded.lang,'en');
  assert.equal(loaded.automation.cleanedParts,0);
  assert.equal(JSON.parse(storage.values.get('chronoforge_save_v3')).version,3);
  assert.ok(storage.values.has('chronoforge_save_v2'));
});

test('legacy v1 save migrates to v3 while retaining the original record', () => {
  const storage = new MemoryStorage();
  storage.values.set('chronoforge_save_v1', JSON.stringify({version:1,credits:450,ordersCompleted:4,muted:true,lang:'en',upgrades:{brush_efficiency:2}}));
  useStorage(storage);
  const loaded = SaveManager.load();
  assert.equal(loaded.credits,450); assert.equal(loaded.ordersCompleted,4); assert.equal(loaded.lang,'en');
  assert.equal(JSON.parse(storage.values.get('chronoforge_save_v3')).version,3);
  assert.ok(storage.values.has('chronoforge_save_v1'));
});

test('corrupt JSON is reported and never overwritten by periodic saves', () => {
  const storage = new MemoryStorage(); storage.values.set('chronoforge_save_v3','{broken'); useStorage(storage);
  const loaded=SaveManager.load();
  assert.equal(loaded.credits,0); assert.equal(SaveManager.getIssue(),'corrupt');
  assert.equal(SaveManager.save(loaded),false); assert.equal(storage.values.get('chronoforge_save_v3'),'{broken');
});

test('corrupt current save recovers a valid legacy copy without overwriting either record', () => {
  const storage=new MemoryStorage(), corrupt='{broken-current';
  const legacy=JSON.stringify({version:2,credits:640,ordersCompleted:6,lang:'en',upgrades:{}});
  storage.values.set('chronoforge_save_v3',corrupt); storage.values.set('chronoforge_save_v2',legacy); useStorage(storage);
  const loaded=SaveManager.load();
  assert.equal(loaded.credits,640); assert.equal(loaded.ordersCompleted,6); assert.equal(SaveManager.getIssue(),'corrupt');
  assert.equal(SaveManager.save(loaded),false);
  assert.equal(storage.values.get('chronoforge_save_v3'),corrupt); assert.equal(storage.values.get('chronoforge_save_v2'),legacy);
});

test('future save schema is protected from older application writes', () => {
  const storage=new MemoryStorage(), future=JSON.stringify({version:4,credits:9999});
  storage.values.set('chronoforge_save_v3',future); useStorage(storage);
  SaveManager.load();
  assert.equal(SaveManager.getIssue(),'unsupported-version');
  assert.equal(SaveManager.save(SaveManager.load()),false);
  assert.equal(storage.values.get('chronoforge_save_v3'),future);
});

test('invalid commission payload is rejected without overwriting the original save', () => {
  const storage=new MemoryStorage(); useStorage(storage);
  const state=SaveManager.load();
  state.commission={orderNumber:1,invalid:NaN};
  assert.equal(SaveManager.save(state),false);
  assert.equal(SaveManager.getIssue(),'write-failed');
  assert.equal(storage.values.has('chronoforge_save_v3'),false);
});

test('commission payload is bounded against excessive nesting and object pollution keys', () => {
  const storage=new MemoryStorage(); useStorage(storage);
  const state=SaveManager.load();
  state.commission=JSON.parse('{"__proto__":{"polluted":true}}');
  assert.equal(SaveManager.save(state),false);
  const deep={}; let cursor=deep;
  for(let i=0;i<20;i++){cursor.child={};cursor=cursor.child;}
  state.commission=deep;
  assert.equal(SaveManager.save(state),false);
});

test('storage read and write failures are surfaced without throwing', () => {
  const storage=new MemoryStorage(); storage.failReads=true; useStorage(storage);
  assert.doesNotThrow(()=>SaveManager.load()); assert.equal(SaveManager.getIssue(),'unavailable');
  storage.failReads=false; storage.failWrites=true;
  const state=SaveManager.load(); assert.equal(SaveManager.save(state),false);
  assert.equal(SaveManager.getIssue(),'write-failed');
});
