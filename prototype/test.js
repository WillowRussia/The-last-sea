"use strict";
const assert=require("node:assert/strict");
const E=require("./game.js")();
let count=0;
for(const week of [1,2]){const state={...E.initial(),week},owned=E.catalog(state).map(f=>f.id),slots=E.candidates(state,owned);let max=0;for(let mask=0;mask<2**slots.length;mask++){const pick=slots.filter((_,i)=>mask&(1<<i));if(!E.validSchedule(pick))continue;max=Math.max(max,pick.reduce((n,s)=>n+s.value,0));const lim=E.limits(state,owned,pick),problem=E.linear(pick,lim),sol=E.simplex(problem);assert(E.feasible(pick,lim,sol.x));assert(Math.abs(sol.value-problem.c.reduce((a,v,i)=>a+v*sol.x[i],0))<1e-6);const r=E.calculate(state,owned,pick,sol.x);assert(Math.abs(r.cash-state.cash-r.profit)<1e-7);count++}assert.equal(E.bellman(slots).value,max)}
const result=E.simplex({n:2,A:[[2,1],[1,2],[1,0],[0,1]],b:[8,8,4,4],c:[120,100]});assert(Math.abs(result.value-586.6666666667)<1e-6);
const u=E.upgrade(E.initial());assert.equal(u.capacity,52);assert.equal(u.cash,4350);assert.equal(E.upgrade(u),null);console.log("Passed: "+count+" feasible schedules; Bellman, simplex, cash, upgrade");
