// A short, repeatable desktop exercise of the shop and the separate film.
const assert = require('node:assert/strict')
require('./base.cjs')(async ({ p, go, sleep }) => {
  const errors = []
  p.on('pageerror', error => errors.push(error.message))
  const wait = s => p.waitForFunction(s, null, {timeout:25000})
  const state = () => p.evaluate(() => {
    const { i, worn, bag, watch } = shopDemo.M
    return [i, worn, bag.length, watch]
  })
  await p.evaluate(() => {
    window.overlapCount = 0
    const { world, M } = shopDemo
    world.onBeforeRender = () => { if (M.watch || M.vr) window.overlapCount++ }
  })
  for (const i of [1,2,3,4,5,0]) {
    await go('pick' + i)
    await wait('shopDemo.flight() == null')
    await go('wear')
    await sleep(600)
    await go('buy')
    const before = await state()
    assert.deepEqual(before.slice(0,3), [i,i,i || 6])
    await go('film')
    await wait('shopDemo.M.watch && !shopDemo.video.paused && shopDemo.video.currentTime > 0.15')
    await go('pick' + (i+1)%6)
    assert.equal((await state())[0], i)
    await p.keyboard.press('Escape')
    await wait('!shopDemo.M.watch && shopDemo.video.paused')
    assert.deepEqual(await state(), before)
    console.log('Returned to garment',i,'with',before[2],'items in bag')
  }
  assert.equal(await p.evaluate(() => window.overlapCount), 0)
  assert.deepEqual(errors, [])
  console.log('PASS six cycles, state preserved, no shop frames during film')
}, {w:1152,h:720})
