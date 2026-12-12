import {defineConfig,devices} from "@playwright/test";
import {FAKE_MIC_WAV} from "./tests/browser/fake-mic.ts";
// Chromium is the primary engine (main CI job). Firefox and WebKit run the same suite in the
// "Cross-browser validation" CI job (B4 PR #17). Each engine gets its own fake microphone setup.
export default defineConfig({testDir:"./tests/browser",fullyParallel:false,workers:1,retries:0,use:{baseURL:"http://127.0.0.1:3000",trace:"retain-on-failure",screenshot:"only-on-failure"},
 projects:[
  {name:"chromium",use:{...devices["Desktop Chrome"],permissions:["microphone"],launchOptions:{args:["--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream","--use-file-for-fake-audio-capture="+FAKE_MIC_WAV]}}},
  {name:"firefox",use:{...devices["Desktop Firefox"],launchOptions:{firefoxUserPrefs:{"media.navigator.streams.fake":true,"media.navigator.permission.disabled":true,"media.autoplay.default":0,"media.autoplay.block-webaudio":false,"media.autoplay.blocking_policy":0,"webgl.force-enabled":true,"webgl.out-of-process":false,"webgl.disable-fail-if-major-performance-caveat":true}}}},
  {name:"webkit",use:{...devices["Desktop Safari"]}},
 ],
 webServer:{command:"pnpm start",url:"http://127.0.0.1:3000",reuseExistingServer:false,timeout:120000}});
