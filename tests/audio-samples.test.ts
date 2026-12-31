import assert from 'node:assert/strict'
import test from 'node:test'
import { effectBuffers, renderSamples, type Samples } from '../src/audio/samples'

// Stand in for Web Audio in Node, including its own storage per channel.
const context = {
  createBuffer(numberOfChannels: number, length: number, sampleRate: number) {
    const pcm = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
    return { numberOfChannels, length, sampleRate, getChannelData: (i: number) => pcm[i] }
  },
} as BaseAudioContext

test('transferring sound effects preserves every sample of the immediate unlock path', () => {
  const source = renderSamples()
  const transfer = Object.values(source).flat().map(channel => channel.buffer)
  const received = structuredClone(source, { transfer })
  assert.ok(transfer.every(buffer => !buffer.byteLength))
  const warm = effectBuffers(context, received), immediate = effectBuffers(context)
  const lengths: Record<keyof Samples, number> = {
    hiss: 75432, drops: 98304, chain: 24000, bell: 24000, motor: 24000, gong: 37200,
    knock: 15840, metal: 15840, horn: 10080, blip: 6120, blare: 28800, release: 8900,
    click: 2220, latch: 4180, hinge: 7860,
  }
  for (const name of Object.keys(lengths) as (keyof Samples)[]) {
    const sound = warm[name]
    assert.equal(sound.sampleRate, 24000)
    assert.equal(sound.length, lengths[name])
    assert.equal(sound.numberOfChannels, name === 'hiss' || name === 'drops' ? 2 : 1)
    for (let i = 0; i < sound.numberOfChannels; i++) {
      const pcm = sound.getChannelData(i)
      assert.ok(pcm.some(Boolean) && pcm.every(Number.isFinite), name)
      assert.deepEqual(pcm, immediate[name].getChannelData(i), name)
      if (i) assert.notDeepEqual(pcm, sound.getChannelData(0), name)
    }
  }
})
