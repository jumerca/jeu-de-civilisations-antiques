import * as W from './site/js/world.js';
let t=performance.now(),n=0,land=0,flat=0,water=0;for(let x=-2040;x<2048;x+=16)for(let z=-2040;z<2048;z+=16){const h=W.height(x,z);n++;if(h<1.7){water++;continue}land++;const s=Math.max(Math.abs(W.height(x+12,z)-h),Math.abs(W.height(x,z+12)-h));if(s<2.2)flat++}
console.log('µs/eval',(performance.now()-t)*1000/(n+land*2),'eau %',100*water/n,'constructible %',100*flat/n);
console.log('village plat', [[0,0],[-30,-20],[30,20],[0,-30],[-25,79],[25,64],[58,-20]].map(p=>W.height(...p).toFixed(2)).join());
