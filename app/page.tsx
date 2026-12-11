"use client";
import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import type { DesignResponse, LogoDesign, LogoElement } from "@/lib/schema";
import { makeSvg, renderElement } from "@/lib/svg";

const initial: LogoDesign = { name:"Mẫu khởi đầu", rationale:"Nhập thông tin rồi nhấn Tạo 3 phương án để bắt đầu.", elements:[
 {id:"symbol",type:"circle",text:null,d:null,x:300,y:210,width:null,height:null,radius:52,x2:null,y2:null,fontFamily:null,fontSize:null,fontWeight:null,letterSpacing:null,anchor:null,fill:null,stroke:"#263b32",strokeWidth:7},
 {id:"brand",type:"text",text:"TÊN THƯƠNG HIỆU",d:null,x:300,y:330,width:null,height:null,radius:null,x2:null,y2:null,fontFamily:"Arial",fontSize:38,fontWeight:"800",letterSpacing:1,anchor:"middle",fill:"#263b32",stroke:null,strokeWidth:null},
 {id:"tagline",type:"text",text:"SLOGAN CỦA BẠN",d:null,x:300,y:375,width:null,height:null,radius:null,x2:null,y2:null,fontFamily:"Arial",fontSize:16,fontWeight:"500",letterSpacing:2,anchor:"middle",fill:"#c49a62",stroke:null,strokeWidth:null}
]};
const blank = (id:string):LogoElement => ({id,type:"text",text:"NỘI DUNG MỚI",d:null,x:300,y:520,width:null,height:null,radius:null,x2:null,y2:null,fontFamily:"Arial",fontSize:22,fontWeight:"600",letterSpacing:0,anchor:"middle",fill:"#222222",stroke:null,strokeWidth:null});
export default function Home(){
 const [brandName,setBrandName]=useState("MỘC COFFEE"),[industry,setIndustry]=useState("Cà phê"),[slogan,setSlogan]=useState("GOOD COFFEE · GOOD MOOD");
 const [phone,setPhone]=useState(""),[address,setAddress]=useState(""),[extra,setExtra]=useState("");
 const [style,setStyle]=useState("Hiện đại tối giản"),[symbol,setSymbol]=useState("Ly đồ uống"),[mainColor,setMainColor]=useState("#263b32"),[accentColor,setAccentColor]=useState("#c49a62");
 const [referenceImage,setReferenceImage]=useState<string|undefined>(),[fileName,setFileName]=useState("");
 const [designs,setDesigns]=useState<LogoDesign[]>([initial,initial,initial]),[active,setActive]=useState(0),[selected,setSelected]=useState("brand");
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(""),[error,setError]=useState(false),[zoom,setZoom]=useState(1),[dark,setDark]=useState(false);
 const [history,setHistory]=useState<string[]>([]),[future,setFuture]=useState<string[]>([]);
 const current=designs[active]||initial, obj=current.elements.find(e=>e.id===selected);
 const setCurrent=(fn:(d:LogoDesign)=>LogoDesign)=>setDesigns(prev=>prev.map((d,i)=>i===active?fn(d):d));
 const snapshot=()=>{setHistory(h=>[...h.slice(-29),JSON.stringify(designs)]);setFuture([])};
 useEffect(()=>{try{const raw=localStorage.getItem("logo-studio-project");if(raw){const p=JSON.parse(raw);if(Array.isArray(p.designs)&&p.designs.length===3)setDesigns(p.designs)}}catch{}},[]);
 useEffect(()=>{localStorage.setItem("logo-studio-project",JSON.stringify({designs,brandName,industry,slogan,phone,address,extra}))},[designs,brandName,industry,slogan,phone,address,extra]);
 async function generate(){setBusy(true);setError(false);setStatus("AI đang phân tích brief và dựng các đối tượng vector...");try{
   const r=await fetch("/api/design",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({brandName,industry,slogan,phone,address,extra,palette:[mainColor,accentColor],style,symbol,referenceImage})});
   const data=await r.json();if(!r.ok)throw new Error(data.error||"Có lỗi xảy ra");
   const d=data as DesignResponse;if(!Array.isArray(d.designs)||d.designs.length!==3)throw new Error("AI không trả về đủ 3 phương án");
   setDesigns(d.designs);setActive(0);setSelected(d.designs[0].elements[0]?.id||"");snapshot();setStatus("Đã tạo 3 phương án vector. Chọn mẫu để chỉnh sửa.");if(!data.rateLimitConfigured)setStatus("Đã tạo 3 phương án. Lưu ý: website chưa cấu hình Upstash chống lạm dụng API.");
 }catch(e:any){setError(true);setStatus(e.message||"Không thể tạo logo");}finally{setBusy(false)}}
 async function upload(e:ChangeEvent<HTMLInputElement>){const f=e.target.files?.[0];if(!f)return;if(f.size>5*1024*1024){setStatus("Ảnh tham khảo tối đa 5 MB.");setError(true);return}if(!["image/png","image/jpeg","image/webp"].includes(f.type)){setStatus("Chỉ hỗ trợ PNG, JPG hoặc WEBP.");setError(true);return}setFileName(f.name);const reader=new FileReader();reader.onload=()=>setReferenceImage(String(reader.result));reader.readAsDataURL(f)}
 function update(key:keyof LogoElement,value:any){if(!obj)return;snapshot();setCurrent(d=>({...d,elements:d.elements.map(e=>e.id===selected?{...e,[key]:value}:e)}))}
 function addText(){snapshot();const e=blank("text-"+Date.now());setCurrent(d=>({...d,elements:[...d.elements,e]}));setSelected(e.id)}
 function addIcon(){snapshot();const e:LogoElement={...blank("icon-"+Date.now()),type:"circle",text:null,fill:null,stroke:mainColor,strokeWidth:6,radius:28};setCurrent(d=>({...d,elements:[...d.elements,e]}));setSelected(e.id)}
 function remove(){if(!obj)return;snapshot();setCurrent(d=>({...d,elements:d.elements.filter(e=>e.id!==selected)}));setSelected(current.elements.find(e=>e.id!==selected)?.id||"")}
 function duplicate(){if(!obj)return;snapshot();const copy={...obj,id:obj.id+"-copy-"+Date.now(),x:obj.x+20,y:obj.y+25};setCurrent(d=>({...d,elements:[...d.elements,copy]}));setSelected(copy.id)}
 function undo(){if(!history.length)return;setFuture(f=>[...f,JSON.stringify(designs)]);const p=JSON.parse(history[history.length-1]);setDesigns(p);setHistory(h=>h.slice(0,-1));setSelected(p[active]?.elements[0]?.id||"")}
 function redo(){if(!future.length)return;setHistory(h=>[...h,JSON.stringify(designs)]);const p=JSON.parse(future[future.length-1]);setDesigns(p);setFuture(f=>f.slice(0,-1));setSelected(p[active]?.elements[0]?.id||"")}
 function download(blob:Blob,name:string){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}
 const filename=(brandName||"logo").toLowerCase().trim().replace(/[^a-z0-9À-ỹ]+/gi,"-").replace(/^-|-$/g,"")||"logo";
 function exportSvg(){download(new Blob([makeSvg(current.elements)],{type:"image/svg+xml;charset=utf-8"}),filename+".svg")}
 async function exportPdf(){try{const {jsPDF}=await import("jspdf");const {svg2pdf}=await import("svg2pdf.js");const doc=new jsPDF({orientation:"portrait",unit:"pt",format:[600,600]});const parser=new DOMParser();const svg=parser.parseFromString(makeSvg(current.elements),"image/svg+xml").documentElement;await svg2pdf(svg,doc,{x:0,y:0,width:600,height:600});doc.save(filename+".pdf")}catch(e:any){setError(true);setStatus("PDF chưa xuất được: "+e.message)}}
 function exportPng(){const svg=makeSvg(current.elements),url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"})),img=new Image();img.onload=()=>{const c=document.createElement("canvas");c.width=c.height=2400;const ctx=c.getContext("2d");ctx?.drawImage(img,0,0,2400,2400);c.toBlob(b=>{if(b)download(b,filename+".png");URL.revokeObjectURL(url)},"image/png")};img.src=url}
 const names=["01 · Tối giản","02 · Cao cấp","03 · Trẻ trung"];
 return <><header className="topbar"><div className="brand">VECTOR STUDIO <small>AI LOGO DESIGNER</small></div><div className="topright">Công cụ thiết kế logo vector · Public beta</div></header>
 <main className="layout"><aside className="panel formpanel">
  <section className="section"><h2>01 / Thông tin thương hiệu</h2>
   <label>Tên quán / thương hiệu *</label><input value={brandName} onChange={e=>setBrandName(e.target.value)} placeholder="Tên thương hiệu"/>
   <label>Ngành nghề</label><select value={industry} onChange={e=>setIndustry(e.target.value)}>{["Cà phê","Trà sữa","Trà trái cây","Nước ép / sinh tố","Ăn vặt","Đồ uống mang đi","Khác"].map(x=><option key={x}>{x}</option>)}</select>
   <label>Slogan</label><input value={slogan} onChange={e=>setSlogan(e.target.value)}/>
   <div className="cols"><div><label>Số điện thoại</label><input value={phone} onChange={e=>setPhone(e.target.value)}/></div><div><label>Facebook / địa chỉ</label><input value={address} onChange={e=>setAddress(e.target.value)}/></div></div>
   <label>Nội dung khác</label><textarea value={extra} onChange={e=>setExtra(e.target.value)} placeholder="Ví dụ: Since 2026, Bạc Liêu..."/>
  </section>
  <section className="section"><h2>02 / Định hướng sáng tạo</h2>
   <label>Màu sắc chủ đạo</label><div className="cols"><input className="colorinput" type="color" value={mainColor} onChange={e=>setMainColor(e.target.value)}/><input className="colorinput" type="color" value={accentColor} onChange={e=>setAccentColor(e.target.value)}/></div>
   <label>Phong cách</label><select value={style} onChange={e=>setStyle(e.target.value)}>{["Hiện đại tối giản","Sang trọng cao cấp","Sáng tạo trẻ trung","Vintage","Thân thiện, dễ thương"].map(x=><option key={x}>{x}</option>)}</select>
   <label>Biểu tượng</label><select value={symbol} onChange={e=>setSymbol(e.target.value)}>{["Ly đồ uống","Hạt cà phê","Lá trà","Giọt nước","Ngôi sao","Không dùng biểu tượng"].map(x=><option key={x}>{x}</option>)}</select>
   <label>Ảnh tham khảo (PNG/JPG/WEBP, tối đa 5 MB)</label><input className="file" type="file" accept="image/png,image/jpeg,image/webp" onChange={upload}/>{fileName&&<div className="hint">Đã chọn: {fileName}</div>}
   <button className="btn dark full" onClick={generate} disabled={busy||!brandName.trim()}>{busy?"ĐANG THIẾT KẾ...":"✦ TẠO 3 PHƯƠNG ÁN LOGO"}</button><div className={"status "+(error?"error":"")}>{status}</div>
  </section>
  <section><h2>03 / Chỉnh sửa đối tượng</h2><div className="hint">{obj?`Đang chọn: ${obj.id} · ${obj.type}`:"Chọn một layer để chỉnh sửa."}</div>
   {obj&&<><label>Nội dung chữ</label><input disabled={obj.type!=="text"} value={obj.text||""} onChange={e=>update("text",e.target.value)}/>
    <label>Font chữ</label><select value={obj.fontFamily||"Arial"} disabled={obj.type!=="text"} onChange={e=>update("fontFamily",e.target.value)}>{["Arial","Georgia","Impact","Trebuchet MS","Palatino Linotype","Courier New"].map(x=><option key={x}>{x}</option>)}</select>
    <div className="cols"><div><label>Cỡ chữ / bán kính</label><input type="number" value={obj.fontSize??obj.radius??20} onChange={e=>update(obj.type==="text"?"fontSize":"radius",Number(e.target.value))}/></div><div><label>Giãn chữ</label><input type="number" value={obj.letterSpacing??0} disabled={obj.type!=="text"} onChange={e=>update("letterSpacing",Number(e.target.value))}/></div></div>
    <label>Màu đối tượng</label><input className="colorinput" type="color" value={obj.fill||obj.stroke||"#222222"} onChange={e=>{update(obj.type==="text"||obj.fill?"fill":"stroke",e.target.value)}}/>
    <div className="cols"><div><label>Tọa độ X</label><input type="number" value={obj.x} onChange={e=>update("x",Number(e.target.value))}/></div><div><label>Tọa độ Y</label><input type="number" value={obj.y} onChange={e=>update("y",Number(e.target.value))}/></div></div>
    <div className="cols"><button className="btn small" onClick={()=>update("anchor","middle")} disabled={obj.type!=="text"}>Căn giữa</button><button className="btn small" onClick={duplicate}>Nhân bản</button></div>
    <div className="cols" style={{marginTop:7}}><button className="btn small" onClick={addText}>+ Thêm chữ</button><button className="btn small" onClick={addIcon}>+ Thêm hình</button></div>
    <button className="btn small full" onClick={remove}>Xóa đối tượng</button>
   </>}
  </section>
 </aside>
 <section className="panel">
  <div className="workhead"><div className="tools"><button className="btn small" onClick={undo} disabled={!history.length}>↶ Undo</button><button className="btn small" onClick={redo} disabled={!future.length}>↷ Redo</button><button className="btn small" onClick={()=>setZoom(z=>Math.max(.5,z-.1))}>−</button><button className="btn small" onClick={()=>setZoom(z=>Math.min(1.5,z+.1))}>+</button><button className="btn small" onClick={()=>setDark(v=>!v)}>Nền sáng / tối</button></div><span className="hint">{Math.round(zoom*100)}% · 600 × 600 px</span></div>
  <div className="variants">{designs.map((d,i)=><button key={i} className={"variant "+(active===i?"active":"")} onClick={()=>{setActive(i);setSelected(d.elements[0]?.id||"")}}><b>{names[i]}</b><span>{d.name}</span></button>)}</div>
  <div className="previewarea"><div className="stagewrap"><div className={"stage "+(dark?"dark":"")} style={{transform:`scale(${zoom})`}}><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="100%" height="100%">{current.elements.map(e=><g key={e.id} onClick={()=>setSelected(e.id)} style={{cursor:"pointer"}} dangerouslySetInnerHTML={{__html:renderElement(e)}}/>)}</svg></div></div>
   <aside className="side"><div><h2>Layers / Thành phần</h2><div className="hint">Mỗi dòng là một đối tượng vector độc lập.</div><div className="layers">{current.elements.map(e=><div key={e.id} className={"layer "+(e.id===selected?"active":"")} onClick={()=>setSelected(e.id)}><span>{e.type==="text"?"T":"◇"} · {e.id}</span><span>{e.type}</span></div>)}</div></div>
    <div className="editor"><h2>Thông tin thiết kế</h2><div className="hint">{current.rationale}</div><div className="notice">File SVG chứa text/path/shape độc lập, không nhúng ảnh raster. Để tránh lỗi font, mở SVG bằng CorelDRAW và dùng Convert to Curves trước khi giao nhà in.</div></div>
   </aside>
  </div>
  <div className="exportbar"><button className="export" onClick={exportSvg}>↓ XUẤT SVG VECTOR</button><button className="export" onClick={exportPdf}>↓ XUẤT PDF VECTOR</button><button className="btn" onClick={exportPng}>Xuất PNG nền trong suốt</button></div>
 </section></main></>;
}
