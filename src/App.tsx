import { useState, useMemo } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

const D = {
  bg0:'#060810',bg1:'#0b0f1a',bg2:'#101620',bg3:'#161f30',bg4:'#1c2840',
  b0:'rgba(60,90,190,0.13)',b1:'rgba(60,90,190,0.24)',b2:'rgba(60,90,190,0.46)',
  t1:'#d4e4f6',t2:'#576a8a',t3:'#273348',
  blue:'#4a9ae0',purple:'#8868dc',teal:'#28b270',amber:'#da9824',red:'#dc4040',coral:'#cc5838',
  blueA:'rgba(74,154,224,0.11)',purpleA:'rgba(136,104,220,0.11)',tealA:'rgba(40,178,112,0.09)',
  amberA:'rgba(218,152,36,0.10)',redA:'rgba(220,64,64,0.10)',
  chartBlue:'#4a9ae0',chartPurple:'#8868dc',chartTeal:'#28b270',chartAmber:'#da9824',chartRed:'#dc4040',
};
const mono = {fontFamily:"'SF Mono','Fira Code','Consolas',monospace"};
const fN=(n,d=0)=>n==null||isNaN(n)?"—":new Intl.NumberFormat("fr-FR",{minimumFractionDigits:d,maximumFractionDigits:d}).format(n);
const fP=(v,d=1)=>v==null||isNaN(v)?"—":`${Number(v).toFixed(d)}%`;
const fX=(v,d=1)=>v==null||isNaN(v)?"—":`${Number(v).toFixed(d)}x`;

function calcDCF(inp,wacc){
  const{ca,margeEbit,tauxIs,daRev,capexMaint,capexCroissance,bfrRev,g1,ebit1,g2,ebit2,gTerminal,margeEbitTV,roicTerminal,roicBase,detteNette,nbActions,midYear}=inp;
  const rows=[];let caVal=ca;
  const nopat0=ca*(margeEbit/100)*(1-tauxIs/100);
  let ic=roicBase>0?nopat0/(roicBase/100):nopat0/(wacc/100);
  for(let yr=1;yr<=10;yr++){
    const ph1=yr<=5,g=(ph1?g1:g2)/100,t=ph1?(yr-1)/4:(yr-6)/4;
    const em=(ph1?margeEbit:ebit1)/100+((ph1?ebit1:ebit2)/100-(ph1?margeEbit:ebit1)/100)*t;
    const prevCa=caVal;caVal=caVal*(1+g);
    const dca=caVal-prevCa,ebit=caVal*em,impot=ebit*(tauxIs/100),nopat=ebit-impot;
    const da=caVal*(daRev/100),capexM=caVal*(capexMaint/100),capexG=dca>0?dca*(capexCroissance/100):0;
    const capex=capexM+capexG,dbfr=dca*(bfrRev/100),fcff=nopat+da-capex-dbfr;
    ic+=capex-da+dbfr;
    const roicCalc=ic>0?nopat/ic:null,reinvRate=nopat>0?(capex-da+dbfr)/nopat:null;
    const expo=midYear?yr-0.5:yr,df=Math.pow(1+wacc/100,expo);
    rows.push({yr,ca:caVal,g:g*100,em:em*100,ebit,impot,nopat,da,capexM,capexG,capex,dbfr,fcff,pvFcff:fcff/df,roicCalc,reinvRate,impliedG:roicCalc!=null&&reinvRate!=null?roicCalc*reinvRate*100:null});
  }
  const w=wacc/100,gT=gTerminal/100;
  if(w<=gT)return{rows,error:true};
  const caTV=rows[9].ca*(1+gT),nopatTV=caTV*(margeEbitTV/100)*(1-tauxIs/100);
  const reinvRateTV=roicTerminal>0?gT/(roicTerminal/100):0,fcffTV=nopatTV*(1-reinvRateTV);
  const tvVal=fcffTV/(w-gT),pvTv=tvVal/Math.pow(1+w,midYear?9.5:10);
  const pv15=rows.slice(0,5).reduce((s,r)=>s+r.pvFcff,0),pv610=rows.slice(5).reduce((s,r)=>s+r.pvFcff,0);
  const ev=pv15+pv610+pvTv,equity=ev-detteNette;
  const ebitda0=ca*(margeEbit+daRev)/100,ebit0=ca*margeEbit/100;
  return{rows,tvVal,pvTv,pv15,pv610,ev,equity,ppa:nbActions>0?equity/nbActions:null,
    tvPct:ev>0?pvTv/ev:0,p1Pct:ev>0?pv15/ev:0,p2Pct:ev>0?pv610/ev:0,
    evEbitda:ebitda0>0?ev/ebitda0:null,evEbit:ebit0>0?ev/ebit0:null,
    fcffTV,nopatTV,reinvRateTV,caTV,error:false};
}

const inp_s={...mono,textAlign:'right',fontSize:12,padding:'4px 8px',border:`0.5px solid ${D.b1}`,borderRadius:6,background:D.bg0,color:D.t1,outline:'none',width:80};
const Num=({value,onChange,suffix,min,max,step=0.1,w=80})=>(
  <div style={{display:'flex',alignItems:'center',gap:5}}>
    <input type="number" value={value} onChange={e=>onChange(e.target.value)} min={min} max={max} step={step} style={{...inp_s,width:w}}/>
    {suffix&&<span style={{fontSize:10,color:D.t3,minWidth:22}}>{suffix}</span>}
  </div>
);
const Card=({children,accent,style={}})=>(
  <div style={{background:D.bg1,border:`0.5px solid ${D.b0}`,borderRadius:12,padding:'1rem 1.1rem',
    ...(accent?{borderLeft:`2px solid ${accent}`}:{}),
    ...style}}>{children}</div>
);
const ST=({children,color=D.blue})=>(
  <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:12,paddingBottom:8,borderBottom:`0.5px solid ${D.b0}`}}>
    <div style={{width:2,height:12,borderRadius:2,background:color,flexShrink:0}}/>
    <span style={{fontSize:10,fontWeight:500,color:D.t2,textTransform:'uppercase',letterSpacing:'0.07em'}}>{children}</span>
  </div>
);
const IRow=({label,hint,children})=>(
  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'7px 0',borderBottom:`0.5px solid ${D.b0}`}}>
    <div><div style={{fontSize:12,color:D.t1}}>{label}</div>{hint&&<div style={{fontSize:10,color:D.t3,marginTop:1}}>{hint}</div>}</div>
    {children}
  </div>
);
const Kpi=({label,value,sub,color})=>(
  <div style={{background:D.bg2,borderRadius:10,padding:'12px 14px',flex:1,minWidth:120,borderBottom:`2px solid ${color}`}}>
    <div style={{fontSize:9,color:D.t2,marginBottom:5,textTransform:'uppercase',letterSpacing:'0.06em'}}>{label}</div>
    <div style={{fontSize:15,fontWeight:500,color:D.t1,...mono}}>{value}</div>
    {sub&&<div style={{fontSize:10,color:D.t3,marginTop:3}}>{sub}</div>}
  </div>
);
const Chip=({label,value,color})=>(
  <div style={{background:D.bg2,border:`0.5px solid ${D.b0}`,borderRadius:8,padding:'7px 12px',flex:'0 0 auto'}}>
    <div style={{fontSize:9,color:D.t3,marginBottom:3,textTransform:'uppercase',letterSpacing:'0.05em'}}>{label}</div>
    <div style={{fontSize:12,fontWeight:500,color,...mono}}>{value}</div>
  </div>
);
const Alrt=({type,msg})=>{
  const c=type==='danger'?D.red:D.amber,bg=type==='danger'?D.redA:D.amberA;
  return<div style={{background:bg,border:`0.5px solid ${c}`,borderRadius:8,padding:'8px 12px',fontSize:11,color:c,marginBottom:6,display:'flex',gap:8}}><span style={{fontWeight:700}}>{type==='danger'?'✕':'!'}</span><span>{msg}</span></div>;
};
const Tag=({children,color})=>(
  <span style={{fontSize:10,fontWeight:500,color,background:color+'22',padding:'2px 8px',borderRadius:4,border:`0.5px solid ${color}44`}}>{children}</span>
);
const ToggleBtn=({on,onToggle,labels})=>(
  <div style={{display:'flex',background:D.bg0,borderRadius:8,border:`0.5px solid ${D.b1}`,overflow:'hidden'}}>
    {labels.map((l,i)=>(
      <button key={i} onClick={()=>onToggle(i===0)} style={{padding:'5px 12px',border:'none',background:on===(i===0)?D.blueA:'transparent',color:on===(i===0)?D.blue:D.t2,cursor:'pointer',fontSize:11,fontWeight:on===(i===0)?500:400}}>{l}</button>
    ))}
  </div>
);

const TABS=["① Données","② Hypothèses","③ WACC","④ Scénarios","⑤ Résultats"];
const SC=[D.red,D.blue,D.teal];

const CustomTooltip=({active,payload,label,devise})=>{
  if(!active||!payload?.length)return null;
  return(
    <div style={{background:D.bg2,border:`0.5px solid ${D.b2}`,borderRadius:8,padding:'8px 12px',fontSize:11}}>
      <div style={{color:D.t2,marginBottom:6}}>{label}</div>
      {payload.map((p,i)=>(
        <div key={i} style={{color:p.color,...mono,marginBottom:2}}>{p.name} : {fN(p.value)} {devise}</div>
      ))}
    </div>
  );
};

export default function DCF(){
  const[tab,setTab]=useState(0);
  const[inp,setInp]=useState({
    nom:"Mon Entreprise",devise:"k€",
    ca:10000,margeEbit:15,tauxIs:25,daRev:5,capexMaint:4,capexCroissance:15,bfrRev:8,
    detteNette:2000,nbActions:1000,roicBase:15,roicTerminal:10,
    g1:10,ebit1:16,g2:5,ebit2:18,gTerminal:2,margeEbitTV:18,midYear:true,
    waccMode:"composants",waccDirect:8.5,rf:3.5,erm:5.5,beta:1.1,kd:4.5,levTarget:25,levCurrent:30,useTarget:true,
  });
  const[scen,setScen]=useState([
    {name:"Pessimiste",g1:5,g2:2.5,ebit1:13,ebit2:15,gTerminal:1.5,margeEbitTV:15,roicTerminal:8},
    {name:"Base",g1:10,g2:5,ebit1:16,ebit2:18,gTerminal:2,margeEbitTV:18,roicTerminal:10},
    {name:"Optimiste",g1:16,g2:8,ebit1:19,ebit2:22,gTerminal:2.5,margeEbitTV:22,roicTerminal:14},
  ]);
  const ni=k=>v=>setInp(p=>({...p,[k]:parseFloat(v)||0}));
  const si=(k,v)=>setInp(p=>({...p,[k]:v}));
  const ns=(i,k)=>v=>setScen(s=>s.map((sc,j)=>j===i?{...sc,[k]:parseFloat(v)||0}:sc));

  const lev=inp.useTarget?inp.levTarget:inp.levCurrent;
  const wacc=useMemo(()=>{
    if(inp.waccMode==="direct")return inp.waccDirect;
    return(inp.rf+inp.beta*inp.erm)*(1-lev/100)+inp.kd*(1-inp.tauxIs/100)*(lev/100);
  },[inp,lev]);
  const ke=inp.rf+inp.beta*inp.erm,kdAt=inp.kd*(1-inp.tauxIs/100);
  const res=useMemo(()=>calcDCF(inp,wacc),[inp,wacc]);
  const scenRes=useMemo(()=>scen.map(s=>calcDCF({...inp,...s},wacc)),[inp,scen,wacc]);
  const sensi=useMemo(()=>
    [-1,-0.5,0,0.5,1].map(dg=>({
      g:inp.gTerminal+dg,
      vals:[-1.5,-1,-0.5,0,0.5,1,1.5].map(dw=>{const r=calcDCF({...inp,gTerminal:inp.gTerminal+dg},wacc+dw);return r.error?null:r.equity;}),
    })),[inp,wacc]);

  const allVals=sensi.flatMap(r=>r.vals.filter(v=>v!==null));
  const sensiMax=Math.max(...allVals),sensiMin=Math.min(...allVals);
  const sensiColor=v=>{
    if(v===null)return{bg:D.redA,c:D.red};
    if(v<0)return{bg:D.redA,c:D.red};
    const t=(v-sensiMin)/(sensiMax-sensiMin||1);
    if(t>0.67)return{bg:D.tealA,c:D.teal};
    if(t>0.33)return{bg:D.blueA,c:D.blue};
    return{bg:D.amberA,c:D.amber};
  };

  const alerts=useMemo(()=>{
    if(res.error)return[];
    const a=[];
    if(wacc-inp.gTerminal<1)a.push({t:"danger",m:`Écart WACC/g insuffisant (${fP(wacc-inp.gTerminal)}). La valeur terminale est hypersensible.`});
    if(res.tvPct>0.75)a.push({t:"warning",m:`La valeur terminale représente ${fP(res.tvPct*100)} de la VE. Hypothèses normatives à vérifier.`});
    if(res.rows.filter(r=>r.fcff<0).length>=3)a.push({t:"warning",m:`${res.rows.filter(r=>r.fcff<0).length} années à FCFF négatif. Revoir CapEx et BFR.`});
    if(inp.gTerminal>3)a.push({t:"warning",m:`g terminal (${inp.gTerminal}%) dépasse la croissance nominale estimée (~2–3%).`});
    const lr=res.rows[9].roicCalc;
    if(lr!=null&&lr*100<wacc)a.push({t:"warning",m:`ROIC A10 (${fP(lr*100)}) < WACC (${fP(wacc)}). Destruction de valeur en fin de période.`});
    if(inp.roicTerminal<wacc)a.push({t:"warning",m:`ROIC terminal (${fP(inp.roicTerminal)}) < WACC (${fP(wacc)}). Réinvestissements perpétuels destructeurs.`});
    return a;
  },[res,wacc,inp]);

  const TH={padding:'7px 9px',fontWeight:500,fontSize:10,color:D.t2,borderBottom:`0.5px solid ${D.b1}`,background:D.bg3,textAlign:'right',textTransform:'uppercase',letterSpacing:'0.05em'};
  const TD=(bold,accent)=>({padding:'5px 9px',borderBottom:`0.5px solid ${D.b0}`,fontSize:11,...mono,textAlign:'right',color:accent||D.t1,fontWeight:bold?500:400,background:accent?accent+'18':'transparent'});

  return(
    <div style={{fontFamily:"system-ui,-apple-system,sans-serif",maxWidth:1080,padding:'0.25rem 0'}}>
      <h2 className="sr-only">Modèle DCF Avancé — Valorisation FCFF</h2>
      <div style={{background:D.bg0,borderRadius:16,border:`0.5px solid ${D.b0}`,overflow:'hidden'}}>

        {/* HEADER */}
        <div style={{padding:'1.5rem',background:D.bg1,borderBottom:`0.5px solid ${D.b0}`}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:12,marginBottom:16}}>
            <div>
              <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}>
                <div style={{width:6,height:6,borderRadius:'50%',background:D.teal}}/>
                <span style={{fontSize:10,color:D.t2,textTransform:'uppercase',letterSpacing:'0.09em'}}>Modèle DCF · Free Cash Flow to the Firm</span>
              </div>
              <div style={{fontSize:22,fontWeight:500,color:D.t1,marginBottom:6}}>
                <input value={inp.nom} onChange={e=>si('nom',e.target.value)}
                  style={{background:'transparent',border:'none',color:D.t1,fontSize:22,fontWeight:500,outline:'none',padding:0,width:'100%',maxWidth:340}}/>
              </div>
              <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                <Tag color={D.blue}>Conv. {inp.midYear?"mi-période":"fin de période"}</Tag>
                <Tag color={D.purple}>VT normalisée (ROIC/g)</Tag>
                <Tag color={D.teal}>Marges interpolées linéairement</Tag>
              </div>
            </div>
            {!res.error&&(
              <div style={{textAlign:'right'}}>
                <div style={{fontSize:9,color:D.t2,marginBottom:4,textTransform:'uppercase',letterSpacing:'0.06em'}}>Fonds propres · Scénario Base</div>
                <div style={{fontSize:30,fontWeight:500,color:res.equity>=0?D.teal:D.red,...mono}}>
                  {fN(res.equity)}<span style={{fontSize:14,color:D.t3,marginLeft:6}}>{inp.devise}</span>
                </div>
                {inp.nbActions>0&&<div style={{fontSize:11,color:D.t3,marginTop:4,...mono}}>{fN(res.ppa,2)} {inp.devise} / action</div>}
              </div>
            )}
          </div>
          {!res.error&&(
            <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
              {[["Valeur d'entreprise",`${fN(res.ev)} ${inp.devise}`,D.blue],["WACC",fP(wacc),D.purple],["Part VT",fP(res.tvPct*100),D.amber],["EV/EBITDA",fX(res.evEbitda),D.coral],["EV/EBIT",fX(res.evEbit),D.coral]]
                .map(([l,v,c])=><Chip key={l} label={l} value={v} color={c}/>)}
            </div>
          )}
        </div>

        {/* TABS */}
        <div style={{display:'flex',background:D.bg0,borderBottom:`0.5px solid ${D.b0}`,overflowX:'auto'}}>
          {TABS.map((t,i)=>(
            <button key={i} onClick={()=>setTab(i)} style={{padding:'12px 20px',border:'none',
              borderBottom:tab===i?`2px solid ${D.blue}`:'2px solid transparent',
              background:'transparent',color:tab===i?D.blue:D.t2,cursor:'pointer',
              fontSize:12,fontWeight:tab===i?500:400,whiteSpace:'nowrap',transition:'color 0.15s'}}>
              {t}
            </button>
          ))}
        </div>

        <div style={{padding:'1.25rem 1.5rem',minHeight:400}}>

          {/* ① DONNÉES */}
          {tab===0&&(
            <div style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,1fr)',gap:10}}>
              <Card>
                <ST color={D.blue}>Général</ST>
                <IRow label="Unité monétaire">
                  <select value={inp.devise} onChange={e=>si('devise',e.target.value)}
                    style={{...inp_s,width:'auto',padding:'4px 8px',cursor:'pointer'}}>
                    {["k€","M€","€","k$","M$"].map(d=><option key={d} style={{background:D.bg1}}>{d}</option>)}
                  </select>
                </IRow>
              </Card>
              <Card>
                <ST color={D.blue}>Compte de résultat — année de base</ST>
                <IRow label="Chiffre d'affaires"><Num value={inp.ca} onChange={ni("ca")} suffix={inp.devise} step={100} w={90}/></IRow>
                <IRow label="Marge EBIT" hint="Point de départ de l'interpolation"><Num value={inp.margeEbit} onChange={ni("margeEbit")} suffix="%" min={-50} max={60}/></IRow>
                <IRow label="Taux d'imposition (IS)"><Num value={inp.tauxIs} onChange={ni("tauxIs")} suffix="%" min={0} max={50} step={1}/></IRow>
              </Card>
              <Card>
                <ST color={D.purple}>Réinvestissement — CapEx décomposé</ST>
                <IRow label="Dotations D&A" hint="% du CA"><Num value={inp.daRev} onChange={ni("daRev")} suffix="% CA"/></IRow>
                <IRow label="CapEx de maintenance" hint="Renouvellement des actifs — % CA"><Num value={inp.capexMaint} onChange={ni("capexMaint")} suffix="% CA"/></IRow>
                <IRow label="CapEx de croissance" hint="Liés à la croissance — % ΔCA"><Num value={inp.capexCroissance} onChange={ni("capexCroissance")} suffix="% ΔCA"/></IRow>
                <IRow label="Variation BFR" hint="% ΔCA"><Num value={inp.bfrRev} onChange={ni("bfrRev")} suffix="% ΔCA"/></IRow>
                <div style={{marginTop:10,background:D.purpleA,border:`0.5px solid ${D.purple}44`,borderRadius:8,padding:'8px 12px',fontSize:11,color:D.purple,...mono}}>
                  FCFF = NOPAT + D&A − CapEx<sub>maint</sub> − CapEx<sub>croiss</sub> − ΔBFR
                </div>
              </Card>
              <Card>
                <ST color={D.teal}>Structure financière & ROIC</ST>
                <IRow label="Dette nette" hint="Dettes financières − trésorerie"><Num value={inp.detteNette} onChange={ni("detteNette")} suffix={inp.devise} step={100} w={90}/></IRow>
                <IRow label="Nombre d'actions en circulation"><Num value={inp.nbActions} onChange={ni("nbActions")} step={100} w={90}/></IRow>
                <IRow label="ROIC année de base" hint="IC₀ = NOPAT₀ / ROIC₀"><Num value={inp.roicBase} onChange={ni("roicBase")} suffix="%" min={1} max={60}/></IRow>
                <div style={{marginTop:10,background:D.bg2,borderRadius:8,padding:'10px 12px',border:`0.5px solid ${D.b0}`}}>
                  {[["EBIT",fN(inp.ca*inp.margeEbit/100)+" "+inp.devise],["NOPAT",fN(inp.ca*inp.margeEbit/100*(1-inp.tauxIs/100))+" "+inp.devise],["EBITDA",fN(inp.ca*(inp.margeEbit+inp.daRev)/100)+" "+inp.devise],["IC₀",fN(inp.ca*inp.margeEbit/100*(1-inp.tauxIs/100)/(inp.roicBase/100))+" "+inp.devise]]
                    .map(([l,v])=>(
                      <div key={l} style={{display:'flex',justifyContent:'space-between',padding:'4px 0',borderBottom:`0.5px solid ${D.b0}`,fontSize:11}}>
                        <span style={{color:D.t2}}>{l}</span>
                        <span style={{color:D.t1,...mono}}>{v}</span>
                      </div>
                    ))}
                </div>
              </Card>
            </div>
          )}

          {/* ② HYPOTHÈSES */}
          {tab===1&&(
            <div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:10,marginBottom:10}}>
                {[
                  {phase:"Phase 1 · A1–A5",color:D.blue,desc:`${fP(inp.margeEbit)} → ${fP(inp.ebit1)} (linéaire)`,caEst:inp.ca*Math.pow(1+inp.g1/100,5),fields:[{l:"Croissance CA",k:"g1",s:"% / an"},{l:"Marge EBIT cible A5",k:"ebit1",s:"%"}]},
                  {phase:"Phase 2 · A6–A10",color:D.purple,desc:`${fP(inp.ebit1)} → ${fP(inp.ebit2)} (linéaire)`,caEst:inp.ca*Math.pow(1+inp.g1/100,5)*Math.pow(1+inp.g2/100,5),fields:[{l:"Croissance CA",k:"g2",s:"% / an"},{l:"Marge EBIT cible A10",k:"ebit2",s:"%"}]},
                  {phase:"Phase 3 · Valeur terminale",color:D.teal,desc:`RR terminal = ${fP(inp.gTerminal/inp.roicTerminal*100)}`,caEst:null,fields:[{l:"g perpétuel",k:"gTerminal",s:"%",step:0.1},{l:"Marge EBIT normative",k:"margeEbitTV",s:"%"},{l:"ROIC terminal",k:"roicTerminal",s:"%"}]},
                ].map(({phase,color,desc,caEst,fields})=>(
                  <Card key={phase} accent={color}>
                    <ST color={color}>{phase}</ST>
                    {fields.map(({l,k,s,step})=>(
                      <IRow key={k} label={l}><Num value={inp[k]} onChange={ni(k)} suffix={s} step={step||0.5}/></IRow>
                    ))}
                    <div style={{marginTop:10,background:color+'11',border:`0.5px solid ${color}33`,borderRadius:8,padding:'8px 10px'}}>
                      <div style={{fontSize:11,color,marginBottom:2,...(caEst?{}:{})}}>{desc}</div>
                      {caEst&&<div style={{fontSize:10,color:D.t2,...mono}}>CA estimé : {fN(caEst)} {inp.devise}</div>}
                    </div>
                  </Card>
                ))}
              </div>
              <Card style={{marginBottom:10}}>
                <ST color={D.amber}>Convention d'actualisation</ST>
                <IRow label="Convention mi-période" hint={`Facteur : 1/(1+WACC)^(t${inp.midYear?"−0.5":""}) · VT : ÷(1+WACC)^${inp.midYear?"9.5":"10"}`}>
                  <ToggleBtn on={inp.midYear} onToggle={v=>si('midYear',v)} labels={["Mi-période ✓","Fin de période"]}/>
                </IRow>
              </Card>
              {!res.error&&(
                <Card>
                  <ST color={D.blue}>Aperçu — CA, FCFF brut et actualisé ({inp.devise})</ST>
                  <div style={{height:200}}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={res.rows.map(r=>({name:`A${r.yr}`,CA:r.ca,FCFF:r.fcff,"FCFF act.":r.pvFcff}))} margin={{top:4,right:4,bottom:4,left:4}}>
                        <CartesianGrid strokeDasharray="3 3" stroke={D.b0}/>
                        <XAxis dataKey="name" tick={{fill:D.t2,fontSize:10}}/><YAxis tick={{fill:D.t2,fontSize:9}}/>
                        <Tooltip content={<CustomTooltip devise={inp.devise}/>}/>
                        <Legend iconSize={9} wrapperStyle={{fontSize:11,color:D.t2}}/>
                        <Bar dataKey="CA" fill={D.b1} radius={[3,3,0,0]}/>
                        <Bar dataKey="FCFF" fill={D.chartBlue} radius={[3,3,0,0]}/>
                        <Bar dataKey="FCFF act." fill={D.chartPurple} radius={[3,3,0,0]}/>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              )}
            </div>
          )}

          {/* ③ WACC */}
          {tab===2&&(
            <div style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,1fr)',gap:10}}>
              <div>
                <Card style={{marginBottom:10}}>
                  <ST color={D.blue}>Mode de calcul</ST>
                  <div style={{display:'flex',gap:8,marginBottom:14}}>
                    {[["composants","Par composantes (MEDAF)"],["direct","Saisie directe"]].map(([v,l])=>(
                      <button key={v} onClick={()=>si('waccMode',v)} style={{flex:1,padding:'8px',borderRadius:8,
                        border:`0.5px solid ${inp.waccMode===v?D.blue:D.b1}`,background:inp.waccMode===v?D.blueA:D.bg2,
                        color:inp.waccMode===v?D.blue:D.t2,cursor:'pointer',fontSize:12,fontWeight:inp.waccMode===v?500:400}}>
                        {l}
                      </button>
                    ))}
                  </div>
                  {inp.waccMode==="direct"?(
                    <IRow label="WACC"><Num value={inp.waccDirect} onChange={ni("waccDirect")} suffix="%" step={0.1}/></IRow>
                  ):(
                    <>
                      <div style={{fontSize:10,fontWeight:500,color:D.t2,margin:'10px 0 6px',textTransform:'uppercase',letterSpacing:'0.05em'}}>Coût des fonds propres (MEDAF)</div>
                      <IRow label="Taux sans risque (Rf)" hint="OAT 10 ans, Bund…"><Num value={inp.rf} onChange={ni("rf")} suffix="%" step={0.1}/></IRow>
                      <IRow label="Prime de risque marché (ERP)"><Num value={inp.erm} onChange={ni("erm")} suffix="%" step={0.1}/></IRow>
                      <IRow label="Bêta endetté (β)" hint="Comparables sectoriels cotés"><Num value={inp.beta} onChange={ni("beta")} min={0.1} max={3} step={0.05}/></IRow>
                      <div style={{fontSize:10,fontWeight:500,color:D.t2,margin:'10px 0 6px',textTransform:'uppercase',letterSpacing:'0.05em'}}>Coût de la dette</div>
                      <IRow label="Coût de la dette brut (Kd)"><Num value={inp.kd} onChange={ni("kd")} suffix="%" step={0.1}/></IRow>
                      <div style={{fontSize:10,fontWeight:500,color:D.t2,margin:'10px 0 6px',textTransform:'uppercase',letterSpacing:'0.05em'}}>Structure du capital</div>
                      <IRow label="Structure actuelle (D/EV)"><Num value={inp.levCurrent} onChange={ni("levCurrent")} suffix="%" step={1}/></IRow>
                      <IRow label="Structure cible (D/EV)"><Num value={inp.levTarget} onChange={ni("levTarget")} suffix="%" step={1}/></IRow>
                      <IRow label="Utiliser la structure cible">
                        <ToggleBtn on={inp.useTarget} onToggle={v=>si('useTarget',v)} labels={["Cible ✓","Actuelle"]}/>
                      </IRow>
                    </>
                  )}
                </Card>
                <Card>
                  <ST color={D.teal}>Références sectorielles (Damodaran)</ST>
                  {[["Technologie / SaaS","9–14%"],["Industrie","7–11%"],["Distribution / Retail","7–10%"],["Immobilier","5–8%"],["Santé / Pharma","8–12%"],["Énergie / Utilities","5–9%"],["Finance / Assurance","8–13%"]].map(([s,r])=>(
                    <div key={s} style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderBottom:`0.5px solid ${D.b0}`,fontSize:11}}>
                      <span style={{color:D.t2}}>{s}</span><span style={{color:D.teal,...mono}}>{r}</span>
                    </div>
                  ))}
                </Card>
              </div>
              <div>
                <Card accent={D.blue} style={{marginBottom:10}}>
                  <ST color={D.blue}>Décomposition WACC</ST>
                  {inp.waccMode==="composants"&&(
                    <table style={{width:'100%',fontSize:11,borderCollapse:'collapse',marginBottom:14}}>
                      <tbody>
                        {[[`Rf`,`${inp.rf.toFixed(1)}%`,false],[`+ β × ERP (${inp.beta.toFixed(2)} × ${inp.erm.toFixed(1)}%)`,`${(inp.beta*inp.erm).toFixed(2)}%`,false],[`= Ke`,`${ke.toFixed(2)}%`,true],null,[`Kd brut`,`${inp.kd.toFixed(1)}%`,false],[`− IS (${inp.tauxIs}%)`,`−${(inp.kd*inp.tauxIs/100).toFixed(2)}%`,false],[`= Kd net`,`${kdAt.toFixed(2)}%`,true],null,[`FP (${(100-lev).toFixed(0)}%) × Ke`,`${((1-lev/100)*ke).toFixed(2)}%`,false],[`+ D (${lev.toFixed(0)}%) × Kd net`,`${(lev/100*kdAt).toFixed(2)}%`,false]].map((row,i)=>
                          row===null?<tr key={i}><td colSpan={2} style={{padding:'4px 0'}}><div style={{borderTop:`0.5px solid ${D.b0}`}}/></td></tr>:(
                          <tr key={i} style={{background:row[2]?D.blueA:'transparent'}}>
                            <td style={{padding:'5px 8px',color:row[2]?D.blue:D.t2}}>{row[0]}</td>
                            <td style={{padding:'5px 8px',textAlign:'right',color:row[2]?D.blue:D.t1,...mono,fontWeight:row[2]?500:400}}>{row[1]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  <div style={{background:D.bg3,border:`1px solid ${D.blue}`,borderRadius:12,padding:'20px',textAlign:'center'}}>
                    <div style={{fontSize:10,color:D.t2,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.07em'}}>WACC · Structure {inp.useTarget?"cible":"actuelle"} (D/EV = {lev.toFixed(0)}%)</div>
                    <div style={{fontSize:38,fontWeight:500,color:D.blue,...mono}}>{wacc.toFixed(2)}<span style={{fontSize:22}}>%</span></div>
                    <div style={{fontSize:10,color:D.t3,marginTop:6}}>= Ke×We + Kd(1−t)×Wd</div>
                  </div>
                </Card>
                <Card>
                  <ST color={D.amber}>ROIC · Réinvestissement · Croissance implicite</ST>
                  {!res.error&&(
                    <div style={{background:D.bg2,borderRadius:8,padding:'10px',fontSize:11}}>
                      {[["g implicite A1",fP(res.rows[0]?.impliedG)],["g implicite A5",fP(res.rows[4]?.impliedG)],["g implicite A10",fP(res.rows[9]?.impliedG)],["g terminal saisi",fP(inp.gTerminal)],["RR terminal (g/ROIC)",fP(inp.gTerminal/inp.roicTerminal*100)]]
                        .map(([l,v])=>(
                          <div key={l} style={{display:'flex',justifyContent:'space-between',padding:'4px 0',borderBottom:`0.5px solid ${D.b0}`}}>
                            <span style={{color:D.t2}}>{l}</span><span style={{color:D.t1,...mono}}>{v}</span>
                          </div>
                        ))}
                    </div>
                  )}
                </Card>
              </div>
            </div>
          )}

          {/* ④ SCÉNARIOS */}
          {tab===3&&(
            <div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:10,marginBottom:10}}>
                {scen.map((s,i)=>(
                  <Card key={i} accent={SC[i]}>
                    <ST color={SC[i]}>{s.name}</ST>
                    {[{l:"g CA ph.1",k:"g1",s:"% / an"},{l:"Marge EBIT A5",k:"ebit1",s:"%"},{l:"g CA ph.2",k:"g2",s:"% / an"},{l:"Marge EBIT A10",k:"ebit2",s:"%"},{l:"g terminal",k:"gTerminal",s:"%",step:0.1},{l:"Marge EBIT norm.",k:"margeEbitTV",s:"%"},{l:"ROIC terminal",k:"roicTerminal",s:"%"}].map(({l,k,s,step=0.5})=>(
                      <IRow key={k} label={l}><Num value={s[k]} onChange={ns(i,k)} suffix={s} step={step} w={64}/></IRow>
                    ))}
                    <div style={{marginTop:10,background:SC[i]+'0e',border:`0.5px solid ${SC[i]}33`,borderRadius:8,padding:'10px'}}>
                      {scenRes[i].error?(
                        <div style={{fontSize:11,color:D.red}}>Modèle invalide (g ≥ WACC)</div>
                      ):[["VE",fN(scenRes[i].ev)+" "+inp.devise],["Fonds propres",fN(scenRes[i].equity)+" "+inp.devise],["EV/EBITDA",fX(scenRes[i].evEbitda)],["Part VT",fP(scenRes[i].tvPct*100)]]
                        .map(([l,v])=>(
                          <div key={l} style={{display:'flex',justifyContent:'space-between',padding:'4px 0',borderBottom:`0.5px solid ${D.b0}`,fontSize:11}}>
                            <span style={{color:D.t2}}>{l}</span>
                            <span style={{color:SC[i],...mono}}>{v}</span>
                          </div>
                        ))}
                    </div>
                  </Card>
                ))}
              </div>
              <Card>
                <ST color={D.blue}>Comparaison des valorisations ({inp.devise})</ST>
                <div style={{height:200}}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[{name:"Valeur d'entreprise",...Object.fromEntries(scen.map((s,i)=>[s.name,scenRes[i].error?0:scenRes[i].ev]))},{name:"Fonds propres",...Object.fromEntries(scen.map((s,i)=>[s.name,scenRes[i].error?0:Math.max(0,scenRes[i].equity)]))}]} margin={{top:4,right:8,bottom:4,left:8}}>
                      <CartesianGrid strokeDasharray="3 3" stroke={D.b0}/>
                      <XAxis dataKey="name" tick={{fill:D.t2,fontSize:11}}/><YAxis tick={{fill:D.t2,fontSize:10}}/>
                      <Tooltip content={<CustomTooltip devise={inp.devise}/>}/>
                      <Legend iconSize={9} wrapperStyle={{fontSize:11,color:D.t2}}/>
                      {scen.map((s,i)=><Bar key={i} dataKey={s.name} fill={SC[i]} radius={[3,3,0,0]}/>)}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          )}

          {/* ⑤ RÉSULTATS */}
          {tab===4&&(
            <div>
              {alerts.map((a,i)=><Alrt key={i} type={a.t} msg={a.m}/>)}
              {res.error?(
                <Alrt type="danger" msg={`Modèle invalide : g terminal (${inp.gTerminal}%) ≥ WACC (${wacc.toFixed(2)}%). Réduisez g ou augmentez le WACC.`}/>
              ):(
                <>
                  <div style={{display:'flex',gap:8,marginBottom:10,flexWrap:'wrap'}}>
                    <Kpi label="Valeur d'entreprise" value={`${fN(res.ev)} ${inp.devise}`} sub="Σ PV FCFF + VT act." color={D.blue}/>
                    <Kpi label="Fonds propres" value={`${fN(res.equity)} ${inp.devise}`} sub={`VE − dette (${fN(inp.detteNette)} ${inp.devise})`} color={res.equity>=0?D.teal:D.red}/>
                    <Kpi label="Part valeur terminale" value={fP(res.tvPct*100)} sub={`${fN(res.pvTv)} ${inp.devise}`} color={D.purple}/>
                    <Kpi label="EV/EBITDA" value={fX(res.evEbitda)} sub="Multiple implicite" color={D.amber}/>
                    <Kpi label="EV/EBIT" value={fX(res.evEbit)} sub="Multiple implicite" color={D.coral}/>
                    {inp.nbActions>0&&<Kpi label="Prix / action" value={`${fN(res.ppa,2)} ${inp.devise}`} sub={`${fN(inp.nbActions)} actions`} color={D.teal}/>}
                  </div>

                  {/* DÉCOMPOSITION */}
                  <Card style={{marginBottom:10}}>
                    <ST color={D.teal}>Décomposition de la valeur d'entreprise</ST>
                    <div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap'}}>
                      {[{l:"Phase 1 (A1–A5)",v:res.pv15,p:res.p1Pct,c:D.blue},{l:"Phase 2 (A6–A10)",v:res.pv610,p:res.p2Pct,c:D.purple},{l:"Valeur terminale",v:res.pvTv,p:res.tvPct,c:D.teal}].map(({l,v,p,c})=>(
                        <Kpi key={l} label={l} value={`${fN(v)} ${inp.devise}`} sub={`${fP(p*100)} de la VE`} color={c}/>
                      ))}
                    </div>
                    <div style={{height:10,display:'flex',borderRadius:6,overflow:'hidden',border:`0.5px solid ${D.b0}`}}>
                      {[{p:res.p1Pct,c:D.blue},{p:res.p2Pct,c:D.purple},{p:res.tvPct,c:D.teal}].map(({p,c},i)=>(
                        <div key={i} style={{width:`${Math.max(0,p*100)}%`,background:c}}/>
                      ))}
                    </div>
                  </Card>

                  {/* PROJECTION TABLE */}
                  <Card style={{marginBottom:10}}>
                    <ST color={D.blue}>Tableau des flux projetés ({inp.devise})</ST>
                    <div style={{overflowX:'auto'}}>
                      <table style={{width:'100%',borderCollapse:'collapse',whiteSpace:'nowrap'}}>
                        <thead>
                          <tr>
                            <th style={{...TH,textAlign:'left',minWidth:180,borderRight:`0.5px solid ${D.b0}`}}>Indicateur</th>
                            {res.rows.map(r=><th key={r.yr} style={{...TH,color:r.yr<=5?D.blue:D.t2}}>A{r.yr}</th>)}
                          </tr>
                        </thead>
                        <tbody>
                          {[
                            {l:"Chiffre d'affaires",k:"ca",f:fN},{l:"Croissance (%)",k:"g",f:v=>fP(v),dim:true},
                            {l:"Marge EBIT (%)",k:"em",f:v=>fP(v),dim:true},{l:"EBIT",k:"ebit",f:fN},
                            {l:"− Impôt (IS)",k:"impot",f:fN},{l:"= NOPAT",k:"nopat",f:fN,bold:true},
                            {l:"+ D&A",k:"da",f:fN},{l:"− CapEx maintenance",k:"capexM",f:fN},
                            {l:"− CapEx croissance",k:"capexG",f:fN},{l:"− CapEx total",k:"capex",f:fN,bold:true},
                            {l:"− Variation BFR",k:"dbfr",f:fN},{l:"= FCFF",k:"fcff",f:fN,bold:true},
                            {l:"FCFF actualisé",k:"pvFcff",f:fN,bold:true,accent:D.blue},
                            {l:"ROIC (%)",k:"roicCalc",f:v=>v!=null?fP(v*100):"—",dim:true},
                          ].map(({l,k,f,bold,accent,dim})=>(
                            <tr key={k} style={{background:accent?accent+'0d':'transparent'}}>
                              <td style={{padding:'5px 9px',borderBottom:`0.5px solid ${D.b0}`,fontSize:11,color:accent?accent:dim?D.t3:D.t2,fontWeight:bold?500:400,borderRight:`0.5px solid ${D.b0}`,textAlign:'left'}}>{l}</td>
                              {res.rows.map(r=>(
                                <td key={r.yr} style={TD(bold,accent)}>{f(r[k])}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>

                  {/* CHARTS */}
                  <div style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,1fr)',gap:10,marginBottom:10}}>
                    <Card>
                      <ST color={D.blue}>FCFF projetés vs actualisés</ST>
                      <div style={{height:180}}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={res.rows.map(r=>({name:`A${r.yr}`,FCFF:r.fcff,"Actualisé":r.pvFcff}))} margin={{top:4,right:4,bottom:4,left:4}}>
                            <CartesianGrid strokeDasharray="3 3" stroke={D.b0}/>
                            <XAxis dataKey="name" tick={{fill:D.t2,fontSize:10}}/><YAxis tick={{fill:D.t2,fontSize:9}}/>
                            <Tooltip content={<CustomTooltip devise={inp.devise}/>}/>
                            <Legend iconSize={9} wrapperStyle={{fontSize:11,color:D.t2}}/>
                            <Bar dataKey="FCFF" fill={D.chartBlue} radius={[3,3,0,0]}/>
                            <Bar dataKey="Actualisé" fill={D.chartPurple} radius={[3,3,0,0]}/>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>
                    <Card>
                      <ST color={D.teal}>ROIC vs WACC (%)</ST>
                      <div style={{height:180}}>
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={res.rows.map(r=>({name:`A${r.yr}`,ROIC:r.roicCalc!=null?parseFloat((r.roicCalc*100).toFixed(2)):null,WACC:parseFloat(wacc.toFixed(2))}))} margin={{top:4,right:4,bottom:4,left:4}}>
                            <CartesianGrid strokeDasharray="3 3" stroke={D.b0}/>
                            <XAxis dataKey="name" tick={{fill:D.t2,fontSize:10}}/><YAxis tick={{fill:D.t2,fontSize:9}}/>
                            <Tooltip content={p=>{
                              if(!p.active||!p.payload?.length)return null;
                              return<div style={{background:D.bg2,border:`0.5px solid ${D.b2}`,borderRadius:8,padding:'8px 12px',fontSize:11}}>
                                <div style={{color:D.t2,marginBottom:6}}>{p.label}</div>
                                {p.payload.map((x,i)=><div key={i} style={{color:x.color,...mono}}>{x.name} : {x.value!=null?fP(x.value):"—"}</div>)}
                              </div>;
                            }}/>
                            <Legend iconSize={9} wrapperStyle={{fontSize:11,color:D.t2}}/>
                            <Line type="monotone" dataKey="ROIC" stroke={D.chartTeal} strokeWidth={2} dot={{r:3,fill:D.chartTeal}} connectNulls/>
                            <Line type="monotone" dataKey="WACC" stroke={D.chartRed} strokeWidth={1.5} strokeDasharray="5 3" dot={false}/>
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>
                  </div>

                  {/* PONT + VT */}
                  <div style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,1fr)',gap:10,marginBottom:10}}>
                    <Card>
                      <ST color={D.teal}>Pont de valorisation</ST>
                      {[{l:`Σ FCFF act. Ph.1 (A1–A5)`,v:res.pv15,c:D.blue},{l:`Σ FCFF act. Ph.2 (A6–A10)`,v:res.pv610,c:D.purple},{l:`+ Valeur terminale actualisée`,v:res.pvTv,c:D.teal},{l:"= Valeur d'entreprise",v:res.ev,c:D.t1,bold:true},{l:"− Dette nette",v:-inp.detteNette,c:D.red},{l:"= Fonds propres",v:res.equity,c:res.equity>=0?D.teal:D.red,bold:true}].map(({l,v,c,bold},i)=>(
                        <div key={i} style={{display:'flex',justifyContent:'space-between',padding:'8px 8px',background:bold?D.bg3:'transparent',borderRadius:bold?8:0,margin:bold?'4px 0':0,borderBottom:`0.5px solid ${D.b0}`}}>
                          <span style={{fontSize:12,color:D.t2,fontWeight:bold?500:400}}>{l}</span>
                          <span style={{fontSize:12,color:c,...mono,fontWeight:bold?500:400}}>{fN(v)} {inp.devise}</span>
                        </div>
                      ))}
                    </Card>
                    <Card>
                      <ST color={D.purple}>Valeur terminale normalisée</ST>
                      {[["CA normalisé (CA₁₀ × (1+g))",fN(res.caTV)+" "+inp.devise],["Marge EBIT normative",fP(inp.margeEbitTV)],["NOPAT normalisé",fN(res.nopatTV)+" "+inp.devise],["Taux de réinvestissement (g/ROIC)",fP(res.reinvRateTV*100)],["FCFF normalisé",fN(res.fcffTV)+" "+inp.devise],["WACC − g",fP(wacc-inp.gTerminal)],["VT brute (FCFF/(WACC−g))",fN(res.tvVal)+" "+inp.devise],["VT actualisée",fN(res.pvTv)+" "+inp.devise]]
                        .map(([l,v])=>(
                          <div key={l} style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderBottom:`0.5px solid ${D.b0}`,fontSize:11}}>
                            <span style={{color:D.t2}}>{l}</span><span style={{color:D.t1,...mono}}>{v}</span>
                          </div>
                        ))}
                    </Card>
                  </div>

                  {/* SENSIBILITÉ */}
                  <Card>
                    <ST color={D.amber}>Analyse de sensibilité — Valeur des fonds propres ({inp.devise})</ST>
                    <div style={{fontSize:10,color:D.t3,marginBottom:10}}>Lignes : g terminal (±1%) · Colonnes : WACC ±1.5% · Cellule centrale = cas Base · Coloration : vert = élevé, bleu = médian, orange = faible, rouge = négatif</div>
                    <div style={{overflowX:'auto'}}>
                      <table style={{fontSize:11,borderCollapse:'collapse',width:'100%'}}>
                        <thead>
                          <tr>
                            <th style={{...TH,textAlign:'center',minWidth:64}}>g \ WACC</th>
                            {[-1.5,-1,-0.5,0,0.5,1,1.5].map(dw=>(
                              <th key={dw} style={{...TH,background:dw===0?D.blueA:D.bg3,color:dw===0?D.blue:D.t2}}>
                                {dw>0?"+":""}{dw}%<br/><span style={{fontWeight:400,fontSize:9,...mono}}>{(wacc+dw).toFixed(1)}%</span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sensi.map((row,ri)=>{
                            const isBaseG=Math.abs(row.g-inp.gTerminal)<0.01;
                            return(
                              <tr key={ri}>
                                <td style={{...TH,textAlign:'center',background:isBaseG?D.blueA:D.bg2,color:isBaseG?D.blue:D.t2,fontWeight:isBaseG?500:400,...mono}}>
                                  {row.g.toFixed(1)}%
                                </td>
                                {row.vals.map((v,ci)=>{
                                  const isBase=ci===3&&isBaseG;
                                  const{bg,c}=sensiColor(v);
                                  return(
                                    <td key={ci} style={{...TD(isBase),background:isBase?D.blueA:bg,color:isBase?D.blue:c,border:`0.5px solid ${D.b0}`,textAlign:'right',padding:'5px 8px',fontWeight:isBase?500:400}}>
                                      {v===null?"N/A":fN(v)}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </>
              )}
            </div>
          )}
        </div>

        <div style={{padding:'12px 20px',borderTop:`0.5px solid ${D.b0}`,background:D.bg0,display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:8}}>
          <span style={{fontSize:10,color:D.t3}}>DCF avancé · FCFF · Conv. {inp.midYear?"mi-période":"fin de période"} · VT normalisée (ROIC/g) · Inspiré de Damodaran & Vernimmen</span>
          <span style={{fontSize:10,color:D.t3}}>À titre indicatif — ne constitue pas un conseil en investissement</span>
        </div>
      </div>
    </div>
  );
}
