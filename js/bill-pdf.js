// Render one A4 sheet at a time. Browser text shaping keeps Hindi glyphs together
// without sending customer information to a PDF service or downloading fonts.
import {storefront} from './bill-art.js?v=20261217-3';

const W = 900, H = 1273, PAD = 54, RIGHT = W-PAD;
const ink = '#102c50', blue = '#174d9c', gray = '#506782', gold = '#edb357';
const rule = '#d6e1ee', wash = '#eff5fe', mint = '#eaf5f2';

// Each PDF page embeds a single JPEG. Use byte offsets, including binary image data.
function pdfFile(images, width, height) {
  const parts = [], offsets = [0];
  let length = 0;
  function append(part) {
    parts.push(part);
    length += typeof part==='string' ? part.length : part.size;
  }
  function object(id, dictionary, stream) {
    offsets[id] = length;
    append(id+' 0 obj\n<< '+dictionary);
    if (stream) {
      append(' /Length '+(typeof stream==='string'? stream.length : stream.size)+' >>\nstream\n');
      append(stream);
      append('\nendstream');
    } else append(' >>');
    append('\nendobj\n');
  }
  append('%PDF-1.4\n');
  object(1,'/Type /Catalog /Pages 2 0 R');
  object(2,'/Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+']');
  images.forEach((image,i)=>{
    const page=3+i*3;
    object(page,`/Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Sheet ${page+1} 0 R >> >> /Contents ${page+2} 0 R`);
    object(page+1,`/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,image);
    object(page+2,'','q 595 0 0 842 0 0 cm /Sheet Do Q');
  });
  const xref=length;
  append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for(const offset of offsets.slice(1)) append(String(offset).padStart(10,'0')+' 00000 n \n');
  append('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}

export async function makePDF(b, logo) {
  const canvas=document.createElement('canvas');
  canvas.width=W*2;
  canvas.height=H*2;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx) throw Error('Canvas unavailable');
  ctx.scale(2,2);
  const scene=new Image();
  scene.src='data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(
    storefront.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="278" height="154" ').replace(/currentColor/g,'#96cafa'));
  await Promise.all([logo,scene].map(img=>img.decode?.().catch(()=>{})));
  // Preview hosts can redirect image requests to a CDN. Only draw artwork that
  // the browser permits us to export, so a missing logo never blocks the bill.
  function printable(image) {
    if (!image.naturalWidth) return false;
    const probe=document.createElement('canvas');
    probe.width=probe.height=1;
    try {
      const test=probe.getContext('2d');
      test.drawImage(image,0,0,1,1);
      test.getImageData(0,0,1,1);
      return true;
    } catch { return false; }
  }
  const useScene=printable(scene), useLogo=printable(logo);
  const sheets=[];
  let y;
  function font(size,bold=false) {
    ctx.font=(bold?'700 ':'400 ')+size+'px Arial, "Noto Sans Devanagari", sans-serif';
  }
  function text(value,x,top,size,color=ink,bold=false,right=false,max=W-2*PAD) {
    font(size,bold);
    ctx.fillStyle=color;
    ctx.textAlign=right?'right':'left';
    ctx.textBaseline='middle';
    ctx.fillText(value,x,top,max);
  }
  function box(x,top,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(x,top,w,h);
  }
  function wrap(value,width,size,bold=false) {
    font(size,bold);
    const result=[];
    let current='';
    for (const word of String(value).trim().split(/\s+/)) {
      const next=current?current+' '+word:word;
      if(ctx.measureText(next).width<=width) {current=next;continue;}
      if(current) result.push(current);
      current='';
      for (const char of word) {
        if(current && ctx.measureText(current+char).width>width) {
          result.push(current);
          current='';
        }
        current+=char;
      }
    }
    if(current) result.push(current);
    return result;
  }
  function begin() {
    box(0,0,W,H,'white');
    if(sheets.length){
      // Compact continuation header, leaving more space for long item lists.
      box(0,0,W,100,ink);
      box(0,100,W,4,gold);
      let x=PAD;
      if(useLogo){
        box(PAD,20,64,60,'white');
        ctx.drawImage(logo,PAD+4,24,56,52);
        x+=80;
      }
      text(b.shop,x,36,24,'white',true,false,430);
      text(b.phone,x,70,17,'#dbeaff',true);
      text(b.reference,RIGHT,36,21,'white',true,true,290);
      text(b.dateLabel+' · '+b.date,RIGHT,70,16,'#dbeaff',false,true,290);
      text(b.title,PAD,134,22,ink,true);
      text(b.countText,RIGHT,134,16,gray,false,true);
      y=165;
      return;
    }
    box(0,0,W,182,ink);
    box(0,182,W,5,gold);
    if(useScene) ctx.drawImage(scene,W-252,40,226,126);
    let x=PAD;
    if (useLogo) {
      box(PAD,47,88,80,'white');
      ctx.drawImage(logo,PAD+4,53,80,68);
      x+=107;
    }
    text(b.shop,x,39,30,'white',true,false,470);
    text(b.proprietor,x,73,18,'#dbeaff',true,false,440);
    b.addressLines.forEach((line,i)=>text(line,x,104+i*24,18,'#dbeaff',false,false,440));
    text(b.phone,x,155,18,'white',true);
    text(b.title,PAD,229,27,ink,true);
    text(b.status,PAD,260,17,'#975312',true);
    text(b.countText,PAD,286,17,gray);
    text(b.numberLabel,RIGHT,212,15,gray,false,true);
    text(b.reference,RIGHT,239,23,blue,true,true,330);
    text(b.dateLabel+' · '+b.date,RIGHT,268,17,gray,false,true,330);
    y=306;
    if (!sheets.length && b.buyer.length) {
      const lines=b.buyer.flatMap(v=>wrap(v,RIGHT-PAD-40,19,true));
      box(PAD,y,RIGHT-PAD,lines.length*26+22,mint);
      lines.forEach((v,i)=>text(v,PAD+20,y+25+i*26,19,'#104c47',i===0));
      y+=lines.length*26+39;
    }
  }
  function columns() {
    box(PAD,y,RIGHT-PAD,46,wash);
    b.columns.forEach((v,i)=>text(v,[PAD+12,PAD+58,548,688,RIGHT-13][i],y+24,17,blue,true,i>1));
    y+=46;
  }
  async function end() {
    box(PAD,H-90,RIGHT-PAD,1,rule);
    text(b.legal,PAD,H-58,16,gray,false,false,460);
    text(b.reference+' / '+(sheets.length+1),RIGHT,H-58,16,ink,true,true,310);
    const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.93));
    if(!image || image.type!=='image/jpeg') throw Error('Image encoding failed');
    sheets.push(image);
  }
  const extraRows = (b.freight ? [[b.freight,b.freightValue]] : []).concat(
    b.freight || b.pending ? [[b.finalLabel,b.finalValue]] : []);
  const summaryHeight=125+extraRows.length*38+(b.pending?32:0);
  const termRows=b.terms.map(term=>wrap(term,RIGHT-PAD-42,17));
  const termsHeight=45+termRows.reduce((h,lines)=>h+lines.length*22+8,0);
  let rowsOnPage=0;
  begin();
  columns();
  for(const [i,r] of b.rows.entries()) {
    const lines=wrap(r.title,295,21,true);
    const meta=wrap([r.brand,r.size,r.id].filter(Boolean).join(' · '),295,17);
    const height=30+lines.length*28+meta.length*24;
    if(height>800) throw Error('Use the print layout for long descriptions');
    const bundle=summaryHeight+termsHeight;
    const reserve=i===b.rows.length-1 && rowsOnPage && height+bundle<790 ? bundle : 0;
    if(y+height+reserve>H-109) {await end();begin();columns();rowsOnPage=0;}
    text(String(i+1).padStart(2,'0'),PAD+12,y+29,16,gray);
    lines.forEach((v,n)=>text(v,PAD+58,y+29+28*n,21,ink,true));
    meta.forEach((v,n)=>text(v,PAD+58,y+27+lines.length*28+n*24,17,gray));
    text(r.priceText,548,y+29,19,gray,false,true,124);
    text(r.qtyText,688,y+29,19,ink,false,true,126);
    text(r.amountText,RIGHT-13,y+29,20,r.rate?ink:'#8a4914',true,true,132);
    y+=height;rowsOnPage+=1;
    box(PAD,y-1,RIGHT-PAD,1,rule);
  }
  const bottom=H-112;
  async function space(height) {
    if(y+height>bottom){await end();begin();}
  }
  await space(summaryHeight);
  y+=20;
  box(PAD,y,RIGHT-PAD,68,wash);
  box(PAD,y,5,68,blue);
  text(b.label,PAD+22,y+35,22,ink,true,false,400);
  text(b.total,RIGHT-20,y+35,29,blue,true,true,330);
  y+=82;
  extraRows.forEach(([label,value],i)=>{
    const final=i===extraRows.length-1;
    box(PAD,y,RIGHT-PAD,33,final?'#fff5e3':'#f4f7fa');
    text(label,PAD+14,y+17,18,gray,final,false,345);
    text(value,RIGHT-14,y+17,18,final?'#864411':ink,true,true,430);
    y+=38;
  });
  if(b.pending){text(b.pending,PAD,y+13,18,'#8a4914',true);y+=32;}
  y+=16;
  await space(termsHeight);
  box(PAD,y,RIGHT-PAD,38,wash);
  text(b.termsTitle,PAD+14,y+20,19,blue,true);
  y+=45;
  for(const [i,lines] of termRows.entries()){
    text(String(i+1)+'.',PAD+7,y+12,17,blue,true);
    lines.forEach((line,j)=>text(line,PAD+37,y+12+j*22,17,gray));
    y+=lines.length*22+8;
  }
  // A courtesy line must never create a page by itself.
  if(y+30<=bottom) text(b.thanks,RIGHT,y+14,18,blue,true,true);
  await end();
  const file=pdfFile(sheets,canvas.width,canvas.height);
  canvas.width=canvas.height=0;
  return file;
}
