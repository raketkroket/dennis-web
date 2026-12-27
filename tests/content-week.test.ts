import test from 'node:test';
import assert from 'node:assert/strict';
import { currentMonday, plusDays, validMonday, readWeek, freshWeek, revised } from '../src/lib/contentWeek.ts';
const current = () => freshWeek({
  monday:'2026-12-28',
  posts: Array.from({length:7},(_,i)=>({title:'Titel '+i, caption:'Bericht '+i, visual:'Eigen beeld'})),
  blog:'Artikel',
});
test('Dutch Sunday plans next week including year change', () => {
  assert.equal(currentMonday(new Date('2026-12-26T23:30:00Z')), '2026-12-28');
  assert.equal(currentMonday(new Date('2027-01-02T18:00Z')), '2026-12-28');
  assert.equal(currentMonday(new Date('2027-01-03T07:00Z')), '2027-01-04');
  assert.equal(plusDays('2026-12-28', 6), '2027-01-03');
  assert.equal(validMonday('2026-02-30'), false);
  assert.equal(validMonday('2026-12-29'), false);
  assert.equal(validMonday('../other'), false);
});
test('importing cannot import approvals, IDs, extra fields or revisions', () => {
  const x = current();
  assert.deepEqual(freshWeek({...x, approved:Array(8).fill(true), revision:9, owner:'admin'}),x);
  assert.throws(()=>freshWeek({...x,posts:[]}));
  assert.throws(()=>readWeek({...x,approved:[true]}));
  assert.throws(()=>readWeek({...x,revision:-1}));
  x.posts[0].visual='a'.repeat(301);
  assert.throws(()=>freshWeek(x));
});
test('editing revokes only affected approvals and stale writes fail', () => {
  const draft = current();
  draft.approved.fill(true);
  assert.equal(revised(null,draft).approved.some(Boolean),false);
  const approved = revised(current(),draft);
  assert.ok(approved.approved.every(Boolean));
  const later=structuredClone(approved);
  later.posts[2].caption='Andere tekst';
  later.posts[4].visual='Andere foto';
  later.blog='Ander artikel';
  assert.deepEqual(revised(approved,later).approved,[true,true,false,true,false,true,true,false]);
  assert.throws(()=>revised(approved,draft));
});

import { bufferCsv } from '../src/lib/bufferExport.ts';
test('only approved single image posts can be staged for Buffer', () => {
  const x = current();
  const slot = {day:4, image:'/assets/een foto-123.jpg',time:'12:00'};
  assert.throws(()=>bufferCsv(x,[slot]));
  x.approved.fill(true);
  x.posts[4].caption='Eén "foto", graag.\n\nWat denk jij?';
  const content = bufferCsv(x,[slot]);
  assert.match(content, /^Text,Image URL,Tags,Posting Time\r\n/);
  assert.match(content, /Eén ""foto"", graag/);
  assert.match(content, /2027-01-01 12:00/);
  assert.match(content, /een%20foto-123.jpg/);
  assert.ok(!content.includes('Eigen beeld'));
  assert.throws(()=>bufferCsv(x,[slot,slot]));
  assert.throws(()=>bufferCsv(x,[{...slot,image:'https://example.org/a.jpg'}]));
  assert.throws(()=>bufferCsv(x,[{...slot,day:2}]));
  x.posts[4].caption='  =1+1';
  assert.throws(()=>bufferCsv(x,[slot]));
});
