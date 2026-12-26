import { defineConfig, devices } from '@playwright/test';

// The viewer uses WebGL2. Without the GPU, mammograms take minutes to load.
// I've only tried the Windows flags. Linux uses software rendering, which is slow.
const gpuArgs = [
  '--enable-gpu',
  '--ignore-gpu-blocklist',
  ...(process.platform === 'win32'
    ? ['--use-angle=d3d11']
    : process.platform === 'darwin'
      ? ['--use-angle=metal']
      : ['--enable-unsafe-swiftshader']),
];

// The starting zoom depends on the window size, so keep it fixed
const viewport = { width: 1600, height: 1000 };

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // It's a public demo, so keep the load low
  workers: process.env.CI ? 1 : 2,
  // A mammogram usually loads in 10-20 s, but can take minutes when the demo is busy
  timeout: 240_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'https://aws.meddream.com',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'study-list',
      testMatch: /req0[34]/,
      use: { ...devices['Desktop Chrome'], viewport },
    },
    {
      // Two viewers loading at once slow each other down, so run these one at a time.
      // One retry in case the demo is busy (shows up as "flaky" in the report).
      name: 'viewer',
      testMatch: /req0[12567]/,
      workers: 1,
      retries: 1,
      use: { ...devices['Desktop Chrome'], viewport, launchOptions: { args: gpuArgs } },
    },
    {
      // REQ 08 needs a browser that can't show the images
      name: 'viewer-webgl-off',
      testMatch: /req08/,
      workers: 1,
      use: { ...devices['Desktop Chrome'], viewport, launchOptions: { args: ['--disable-webgl'] } },
    },
  ],
});
