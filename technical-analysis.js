(() => {
"use strict";
const el=id=>document.getElementById(id);
const num=v=>v===undefined||v===null||String(v).trim()===""?null:(Number.isFinite(Number(v))?Number(v):null);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function parseCSV(text){
 const lines=text.replace(/^\uFEFF/,"").split(/\r?\n/).filter(x=>x.trim());
 if(lines.length<3) throw new Error("CSV needs a header and at least two candle rows.");
 const split=line=>{const out=[];let cur="",q=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(q&&line[i+1]==='"'){cur+='"';i++;}else q=!q;}else if(ch===","&&!q){out.push(cur.trim());cur="";}else cur+=ch;}if(q)throw new Error("CSV contains an unclosed quoted field.");out.push(cur.trim());return out;};
 const headers=split(lines[0]).map(x=>x.toLowerCase().replace(/[^a-z0-9]/g,""));
 const aliases={date:["date","datetime","timestamp","time"],open:["open","o"],high:["high","h"],low:["low","l"],close:["close","adjclose","c"],volume:["volume","vol","v"]};
 const find=k=>headers.findIndex(h=>aliases[k].includes(h));
 const ix={};["date","open","high","low","close","volume"].forEach(k=>ix[k]=find(k));
 for(const k of ["date","open","high","low","close"])if(ix[k]<0)throw new Error("Missing required column: "+k);
 const rows=lines.slice(1).map((line,i)=>{const a=split(line);return {date:a[ix.date],open:num(a[ix.open]),high:num(a[ix.high]),low:num(a[ix.low]),close:num(a[ix.close]),volume:ix.volume<0?null:num(a[ix.volume]),line:i+2};});
 const valid=rows.filter(r=>r.date&&Number.isFinite(Date.parse(r.date))&&[r.open,r.high,r.low,r.close].every(v=>v!==null&&v>0)&&r.high>=Math.max(r.open,r.close,r.low)&&r.low<=Math.min(r.open,r.close)&& (r.volume===null||r.volume>=0));
 if(valid.length<30)throw new Error("Only "+valid.length+" valid candles found. At least 30 valid rows are required; 60 or more are recommended. Check dates and OHLC values.");
 valid.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
 for(let i=1;i<valid.length;i++)if(Date.parse(valid[i].date)===Date.parse(valid[i-1].date))throw new Error("Duplicate candle date/time found: "+valid[i].date);
 return valid;
}
function sma(v,n){return v.length<n?null:v.slice(-n).reduce((a,b)=>a+b,0)/n;}
function emaSeries(v,n){if(v.length<n)return [];let e=v.slice(0,n).reduce((a,b)=>a+b,0)/n;const out=Array(n-1).fill(null);out.push(e);const k=2/(n+1);for(let i=n;i<v.length;i++){e=v[i]*k+e*(1-k);out.push(e);}return out;}
function rsi(v,n=14){if(v.length<=n)return null;let gain=0,loss=0;for(let i=1;i<=n;i++){const d=v[i]-v[i-1];gain+=Math.max(d,0);loss+=Math.max(-d,0);}gain/=n;loss/=n;for(let i=n+1;i<v.length;i++){const d=v[i]-v[i-1];gain=(gain*(n-1)+Math.max(d,0))/n;loss=(loss*(n-1)+Math.max(-d,0))/n;}return loss===0?100:100-100/(1+gain/loss);}
function atr(rows,n=14){if(rows.length<=n)return null;const tr=rows.slice(1).map((r,i)=>Math.max(r.high-r.low,Math.abs(r.high-rows[i].close),Math.abs(r.low-rows[i].close)));return sma(tr.slice(-n),n);}
function vwap(rows){if(rows.some(r=>r.volume===null))return null;let pv=0,vol=0;for(const r of rows){pv+=((r.high+r.low+r.close)/3)*r.volume;vol+=r.volume;}return vol>0?pv/vol:null;}
function fmt(v){return v===null||!Number.isFinite(v)?"N/A":v.toLocaleString("en-IN",{maximumFractionDigits:2});}
function box(label,value,sub=""){return '<article class="kpi ta-card"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong>'+(sub?'<div class="ta-note">'+esc(sub)+'</div>':"")+'</article>';}
function analyse(rows){
 const closes=rows.map(r=>r.close),last=rows[rows.length-1],e20=emaSeries(closes,20),e50=emaSeries(closes,50),m12=emaSeries(closes,12),m26=emaSeries(closes,26);
 const macdSeries=m12.map((v,i)=>v===null||m26[i]===null?null:v-m26[i]).filter(v=>v!==null);
 const macd=macdSeries.length?macdSeries[macdSeries.length-1]:null,signal=macdSeries.length>=9?emaSeries(macdSeries,9).slice(-1)[0]:null;
 const avg=sma(closes,20),sd=closes.length>=20?Math.sqrt(closes.slice(-20).reduce((s,x)=>s+(x-avg)**2,0)/20):null;
 const recent=rows.slice(-20),vals={close:last.close,sma20:avg,sma50:sma(closes,50),ema20:e20.length?e20[e20.length-1]:null,ema50:e50.length?e50[e50.length-1]:null,rsi:rsi(closes),atr:atr(rows),macd,signal,vwap:vwap(rows),bbUpper:sd===null?null:avg+2*sd,bbLower:sd===null?null:avg-2*sd,support:Math.min(...recent.map(r=>r.low)),resistance:Math.max(...recent.map(r=>r.high))};
 const trend=vals.ema20!==null&&vals.ema50!==null?(last.close>vals.ema20&&vals.ema20>vals.ema50?"Uptrend structure":last.close<vals.ema20&&vals.ema20<vals.ema50?"Downtrend structure":"Mixed / range structure"):"Insufficient history";
 return {vals,trend,last};
}
el("taCsvFile")?.addEventListener("change",async ev=>{
 const file=ev.target.files?.[0];if(!file)return;
 el("taStatus").textContent="Reading CSV…";el("taStatus").classList.remove("danger");
 try{
  const rows=parseCSV(await file.text()),a=analyse(rows),v=a.vals,sym=(el("taSymbol").value||"Instrument").trim().slice(0,40);
  el("taRows").textContent=String(rows.length);el("taLastDate").textContent=a.last.date||"Not supplied";
  el("taStatus").textContent="Loaded "+rows.length+" valid candles. Source and timestamps are user-supplied and not independently verified.";
  el("taResults").innerHTML=box("Instrument",sym)+" "+box("Latest close","₹"+fmt(v.close))+" "+box("Trend structure",a.trend)+" "+box("RSI (14)",fmt(v.rsi),v.rsi===null?"Insufficient history":v.rsi>=70?"Above 70; not a sell signal":v.rsi<=30?"Below 30; not a buy signal":"Between 30 and 70")+" "+box("SMA 20","₹"+fmt(v.sma20))+" "+box("SMA 50","₹"+fmt(v.sma50))+" "+box("EMA 20","₹"+fmt(v.ema20))+" "+box("EMA 50","₹"+fmt(v.ema50))+" "+box("MACD (12,26)","₹"+fmt(v.macd),"Signal: "+fmt(v.signal))+" "+box("ATR (14)","₹"+fmt(v.atr),"Absolute price units; not a target.")+" "+box("VWAP (loaded period)","₹"+fmt(v.vwap),v.vwap===null?"Volume column required":"Not session-reset; interpret only for the imported period")+" "+box("20-candle support","₹"+fmt(v.support),"Lowest low in last 20 candles")+" "+box("20-candle resistance","₹"+fmt(v.resistance),"Highest high in last 20 candles")+" "+box("Bollinger upper","₹"+fmt(v.bbUpper))+" "+box("Bollinger lower","₹"+fmt(v.bbLower));
 }catch(err){el("taStatus").textContent=err.message||"Could not read this CSV file.";el("taStatus").classList.add("danger");}
});
})();