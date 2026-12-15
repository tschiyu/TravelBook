const assert=require('node:assert/strict'), C=require('../core.js');
const expected={TWD:'NT$',KRW:'₩',JPY:'¥',USD:'US$',EUR:'€',GBP:'£',HKD:'HK$',THB:'฿',SGD:'S$',AUD:'A$',CNY:'CN¥',VND:'₫'};
assert.deepEqual(C.CURRENCY_SYMBOLS,expected);for(const [code,sym] of Object.entries(expected)){assert.equal(C.currencyLabel(code),`${sym} ${code}`);assert.equal(C.formatMoney(1234.5,code),`${sym} 1,234.5`);assert.equal(C.formatMoney(-12,code),`−${sym} 12`);assert.equal(C.formatMoney(0,code),`${sym} 0`);}
assert.equal(C.formatMoney(Infinity),'—');assert.equal(C.summary(C.seed()).total,107095);assert.equal(C.twd({currency:'JPY',amount:1000,rate:.22}),220);console.log('PASS: 12 currency symbols, negative/zero/decimal, unchanged TWD accounting');
