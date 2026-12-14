/* Reconcile identical draw commands, including duplicates, without changing draw order. */
"use strict";
function createReusePool(items,draws){
  const bins=new Map();let remaining=0;
  for(const [index,item] of items){
    const command=JSON.stringify(draws[index]);
    if(!bins.has(command))bins.set(command,[]);
    bins.get(command).push(item);remaining++;
  }
  return {
    take(draw){const list=bins.get(JSON.stringify(draw));if(!list?.length)return undefined;remaining--;return list.pop();},
    dispose(){const count=remaining;for(const list of bins.values())for(const item of list)item.destroy();bins.clear();remaining=0;return count;}
  };
}
module.exports={createReusePool};
