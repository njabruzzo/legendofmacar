'use strict';
const {trial}=require('./Alternation.test');
// Broader blind-pattern diagnostic. Print the residual chance of lucky wins
// separately, without counting them as strict alternation.

for(const policy of ['BBDD','DDBB','BBD','DDB']){
  const rows=[];
  for(let seed=83001;seed<=83032;seed++)rows.push(trial(seed,20,policy));
  console.log(policy,JSON.stringify({trials:rows.length,clears:rows.filter(r=>r.cleared).length}));
}
