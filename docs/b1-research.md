# B1 candidate research and restrictions

8 December 2026. Public vendor documentation reviewed; no third-party model, media, provider key or cloud service activated.

- Babylon.js: https://github.com/BabylonJS/Babylon.js (Apache-2.0; WebGL/WebGPU). Candidate remains suitable to benchmark for B5; retain compatible fallback. Current CI synthetic WebGL2 clear/readback measures primitive availability only, not real scene FPS, asset loading, Babylon integration or target hardware.
- Whisper.cpp: https://github.com/ggml-org/whisper.cpp/blob/master/LICENSE (MIT) and https://github.com/ggml-org/whisper.cpp/tree/master/examples/whisper.wasm (browser WASM demonstration). Multilingual checkpoint candidate https://huggingface.co/openai/whisper-tiny (Apache-2.0 model card); independently review exact conversion, weights and redistribution before use. CI synthetic WebAudio render is not speech recognition, language quality, pronunciation or model latency.
- Browser WASM: deterministic addition benchmark demonstrates a numeric runtime primitive, not actual inference. ONNX Runtime Web remains a candidate, with language-pair model selection, memory, download, timing, fairness and security unresolved.
- Offline: existing IndexedDB round-trip and new interrupted-request/retry test verify limited fixture recovery. Pending attempt is in-memory and does not survive reload while unsaved; no claim of offline pack download or complete sync. B3 must implement and validate persistent offline queues, conflict/revocation and quota behaviour.
- Browser measurements captured by CI in b1-research.json, on headless Chromium/Linux only. Report actual timings; no equivalence to real mobile or desktop GPUs. Model/renderer-specific feasibility benchmarks remain NOT TESTED and conditional capabilities disabled.

B1 acceptance remains conditional on mandatory scoped gates and COST-01. No scope waiver or production claim.
