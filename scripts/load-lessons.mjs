// node --import ./scripts/load-lessons.mjs scripts/test-x.mjs
// Fills the app's lesson registry with every lesson, the way the administration sees it, before a test starts.
import { packLessons } from './lessons-lib.mjs';
import { applyLessons } from '../src/lib/lessons.ts';
import { pickLessons } from '../src/lib/pickLessons.ts';
const { parts } = await packLessons();
applyLessons(pickLessons(parts, { id: 'test', role: 'admin' }, []));
