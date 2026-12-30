import { ATELIER_PARAMS } from '../src/voxel/params.ts';
import { validateAtelierClearances } from '../src/voxel/spatialGuard.ts';

const report = validateAtelierClearances(ATELIER_PARAMS);
console.log(JSON.stringify(report, null, 2));
if (!report.ok) {
  console.error(`\nSpatial Clearance Guard FAILED with ${report.violations.length} violation(s)!`);
  process.exit(1);
}
console.log('\nSpatial Clearance Guard PASSED (0 interpenetrations, all props grounded & contained, IK reach ergonomic).');
