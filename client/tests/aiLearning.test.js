import test from 'node:test';import assert from 'node:assert/strict';import {localPlan,mergeGeneratedCards} from '../src/utils/aiLearning.js';
test('local plan allocates full time',()=>{assert.match(localPlan('SQL',30),/9 min[\s\S]*12 min[\s\S]*9 min/);});
test('card import deduplicates, validates, and sets review metadata',()=>{const r=mergeGeneratedCards([],[{front:' A ',back:'B'},{front:'a',back:'C'},{front:'',back:'D'}],'SQL',()=> 'id',100);assert.deepEqual(r,[{id:'id',front:'A',back:'B',subject:'SQL',level:0,due:100}]);});
