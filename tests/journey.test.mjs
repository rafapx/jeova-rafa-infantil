import test from 'node:test';
import assert from 'node:assert/strict';
import {journeyProgress,journeyPage,avatarHTML} from '../journey.js';
import {campaign} from '../campaign.js';
test('one stone per completed day; reading or prayer alone is insufficient',()=>{
  const entries={1:{read:true,prayed:true},2:{read:true,prayed:false},3:{read:false,prayed:true}};
  assert.equal(journeyProgress(entries,campaign.days).count,1);
  entries[1].read=false;assert.equal(journeyProgress(entries,campaign.days).count,0);
  entries[1].read=true;assert.equal(journeyProgress(entries,campaign.days).count,1);
});
test('trophy requires all fifteen days even when a later date is completed first',()=>{
  const entries={15:{read:true,prayed:true}};
  const first=journeyProgress(entries,campaign.days);assert.equal(first.count,1);assert.equal(first.finished,false);
  assert.equal(first.sequence[0].day,15);assert.equal(first.sequence.length,15);
  for(const d of campaign.days)entries[d.day]={read:true,prayed:true};
  assert.equal(journeyProgress(entries,campaign.days).finished,true);
});
test('avatar choice stays bounded and personal names are escaped',()=>{
  assert.ok(avatarHTML('girl').includes('avatar-girl'));
  assert.ok(avatarHTML('boy').includes('avatar-boy'));
  assert.ok(avatarHTML('unexpected').includes('placeholder-avatar'));
  const html=journeyPage({},campaign.days,'girl','<script>test</script>');
  assert.ok(!html.includes('<script>'));assert.ok(html.includes('&lt;script&gt;'));
});
