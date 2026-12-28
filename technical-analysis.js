(() => {
"use strict";
const el=id=>document.getElementById(id);
const num=v=>Number.isFinite(Number(v))?Number(v):null;
function parseCSV(text){
 const lines=text.replace(/^\uFEFF/,"").split(/\r?\n/).filter(x=>x.trim());
 if(lines.length<3) throw new Error("CSV needs a header and at least two candle rows.");
 const split=line=>{const out=[];let cur="",q=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(q&&line[i+1]==='"'){cur+='"';i++;}else q=!q;}else if(ch===","&&!q){out.push(cur.trim());cur="";}else cur+=ch;}out.push(cur.trim());return out;};
 const headers=split(lines[0]).map(x=>x.toLowerCase().replace(/[^a-z0-9]/g,""));
 const aliases={date:["date","datetime","timestamp","time"],open:["open","o"],high:["high","h"],low:["low","l"],close:["close","adjclose","c"],volume:["volume","vol","v"]};
 const find=k=>headers.findIndex(h=>aliases[k].includes(h));
 const ix={};["date","open","high","low","close","volume"].forEach(k=>ix[k]=find(k));
 for(const k of ["date","open","high","low","close"])if(ix[k]<0)throw new Error("Missing required column: "+k);
 const rows=lines.slice(1).map(line=>{const a=split(line);return {date:a[ix.date],open:num(a[ix.open]),high:num(a[ix.high]),low:num(a[ix.low]),close:num(a[ix.close]),volume:ix.volume<0?null:num(a[ix.volume])};}).filter(r=>r.close!==null&&r.high!==null&&r.low!==null&&r.open!==null&&r.high>=r.low);
 if(rows.length<30)throw new Error("At least 30 valid candles are required; 60 or more are recommended.");
 rows.sort((a,b)=>new Date(a.date)-new Date(b.date));return rows;
}
function sma(v,n){return v.length<n?null:v.slice(-n).reduce((a,b)=>a+b,0)/n;}
function emaSeries(v,n){if(v.length<n)return [];let e=v.slice(0,n).reduce((a,b)=>a+b,0)/n;const out=Array(n-1).fill(null);out.push(e);const k=2/(n+1);for(let i=n;i<v.length;i++){e=v[i]*k+e*(1-k);out.push(e);}return out;}
function rsi(v,n=14){if(v.length<=n)return null;let gain=0,loss=0;for(let i=1;i<=n;i++){const d=v[i]-v[i-1];gain+=Math.max(d,0);loss+=Math.max(-d,0);}gain/=n;loss/=n;for(let i=n+1;i<v.length;i++){const d=v[i]-v[i-1];gain=(gain*(n-1)+Math.max(d,0))/n;loss=(loss*(n-1)+Math.max(-d,0))/n;}return loss===0?100:100-100/(1+gain/loss);}
function atr(rows,n=14){if(rows.length<=n)return null;const tr=rows.slice(1).map((r,i)=>Math.max(r.high-r.low,Math.abs(r.high-rows[i].close),Math.abs(r.low-rows[i].close)));return sma(tr.slice(-n),n);}
function fmt(v){return v===null||!Number.isFinite(v)?"N/A":v.toLocaleString("en-IN",{maximumFractionDigits:2});}
function box(label,value,sub=""){return '<article class="kpi ta-card"><span>'+label+'</span><strong>'+value+'</strong>'+(sub?'<div class="ta-note">'+sub+'</div>':"")+'</article>';}
function analyse(rows){
 const closes=rows.map(r=>r.close),last=rows[rows.length-1],e20=emaSeries(closes,20),e50=emaSeries(closes,50),m12=emaSeries(closes,12),m26=emaSeries(closes,26);
 const macd=m12.length&&m26.length?m12[m12.length-1]-m26[m26.length-1]:null;
 const vals={close:last.close,sma20:sma(closes,20),sma50:sma(closes,50),ema20:e20.length?e20[e20.length-1]:null,ema50:e50.length?e50[e50.length-1]:null,rsi:rsi(closes),atr:atr(rows),macd};
 const trend=vals.ema20!==null&&vals.ema50!==null?(last.close>vals.ema20&&vals.ema20>vals.ema50?"Uptrend structure":last.close<vals.ema20&&vals.ema20<vals.ema50?"Downtrend structure":"Mixed / range structure"):"Insufficient history";
 return {vals,trend,last};
}
el("taCsvFile")?.addEventListener("change",async ev=>{
 const file=ev.target.files?.[0];if(!file)return;
 el("taStatus").textContent="Reading CSV…";
 try{
  const rows=parseCSV(await file.text()),a=analyse(rows),v=a.vals,sym=(el("taSymbol").value||"Instrument").trim().slice(0,40);
  el("taRows").textContent=String(rows.length);el("taLastDate").textContent=a.last.date||"Not supplied";
  el("taStatus").textContent="Loaded "+rows.length+" valid candles. Source and timestamps are user-supplied and not independently verified.";
  el("taResults").innerHTML=box("Latest close","₹"+fmt(v.close),sym)+" "+box("Trend structure",a.trend)+" "+box("RSI (14)",fmt(v.rsi),v.rsi===null?"Insufficient history":v.rsi>=70?"Overbought zone; not a sell signal":v.rsi<=30?"Oversold zone; not a buy signal":"Middle range")+" "+box("SMA 20","₹"+fmt(v.sma20))+" "+box("SMA 50","₹"+fmt(v.sma50))+" "+box("EMA 20","₹"+fmt(v.ema20))+" "+box("EMA 50","₹"+fmt(v.ema50))+" "+box("MACD (12,26)","₹"+fmt(v.macd))+" "+box("ATR (14)","₹"+fmt(v.atr),"Absolute price units; not a target.");
 }catch(err){el("taStatus").textContent=err.message;el("taStatus").classList.add("danger");}
});
})();