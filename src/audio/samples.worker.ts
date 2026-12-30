import { renderSamples } from './samples'

const worker = self as unknown as DedicatedWorkerGlobalScope
const samples = renderSamples()
worker.postMessage(samples, Object.values(samples).flat().map(channel => channel.buffer))
