import test from 'node:test';
import assert from 'node:assert/strict';
import { videoIdeas, videoChecks } from '../js/core/video.js';
import { checkCreative, CATEGORIES, CATEGORY_IDS } from '../js/core/compliance.js';

test('ready video ideas raise no errors in any allowed category', () => {
  for (const category of CATEGORY_IDS.filter((id) => CATEGORIES[id].allowed)) {
    for (const idea of videoIdeas(category)) {
      for (const i of [0, 1]) {
        const fields = { headline: idea.headline[i], cta: idea.cta[i] };
        if (category !== 'awareness') Object.assign(fields, { productName: 'Demo', inn: 'demo', usage: 'Διάβασε τις οδηγίες.', eofNumber: '00000/01-01-2026' });
        const r = checkCreative({ category, template: 'video-upload', duration: 15, fields }, {});
        assert.ok(['pass', 'warnings'].includes(r.status), `${category} ${idea.id} ${JSON.stringify(r.findings)}`);
      }
    }
  }
});

test('file checks', () => {
  assert.deepEqual(videoChecks({}, 15, 'landscape'), []);
  const media = { videoKey: 'v', videoLength: 8, videoWidth: 480, videoHeight: 854, muted: false };
  assert.deepEqual(videoChecks(media, 15, 'landscape').map((c) => c.ok), [false, false, false, false]);
  const good = { videoKey: 'v', videoLength: 15, videoWidth: 1920, videoHeight: 1080, muted: true };
  assert.ok(videoChecks(good, 15, 'landscape').every((c) => c.ok));
});
