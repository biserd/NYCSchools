// node scripts/best-in-class-data.mjs | compare stdout with shared/kindergarten-directory-2026.json
// Read-only. The historical directory is the authority for K choices; our API supplies profile names only.
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { createHash } from 'node:crypto';

const url = 'https://infohub.nyced.org/docs/default-source/default-document-library/ose/fall-2026---es-directory-data-wgo.xlsx';
const [directory, profiles] = await Promise.all([fetch(url),fetch('https://nycschoolsratings.com/api/schools')]);
assert.ok(directory.ok && profiles.ok);
const bytes = Buffer.from(await directory.arrayBuffer());
const rows = XLSX.utils.sheet_to_json(XLSX.read(bytes).Sheets.Data).filter(row=>row.admission_process==='K');
const names = new Map();
for (const {dbn,name} of await profiles.json()) {
  assert.ok(!names.has(dbn), 'Repeated profile: '+dbn);
  names.set(dbn,name);
}
assert.equal(rows.length,798,'Directory changed; recheck counts and article before refreshing');
assert.equal(new Set(rows.map(r=>r.schooldbn)).size,rows.length);
const districts = {};
for (const row of rows) {
  const dbn=row.schooldbn;
  assert.match(dbn,/^\d\d[MXKQR]\d{3}$/);
  assert.equal(Number(dbn.slice(0,2)),row.district);
  const group = districts[row.district] ??= {borough:dbn[2], total:0, schools:[]};
  assert.equal(group.borough,dbn[2]);
  group.total++;
  const programs = [1,2,3,4].map(i=>row['name_prog'+i]).filter(Boolean);
  const gt = programs.find(v=>v.includes('Gifted & Talented'));
  const languages = [...new Set(programs.filter(v=>v.includes('Dual Language')).map(v=>v.match(/^Kindergarten (.+) Dual Language/)[1]))];
  if (!gt && !languages.length) continue;
  if (gt) assert.match(gt,/^Kindergarten (District|Citywide) Gifted & Talented/);
  const school = {dbn, name:names.get(dbn) ?? row.name, matched:names.has(dbn), languages, gt:gt?.split(' ')[1] ?? null};
  assert.ok(school.name);
  group.schools.push(school);
}
assert.equal(Object.keys(districts).length,32);
console.log(JSON.stringify({source:url,sha256:createHash('sha256').update(bytes).digest('hex'),districts},null,2));
