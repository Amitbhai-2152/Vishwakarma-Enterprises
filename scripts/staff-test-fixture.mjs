export const staffSampleItems=[
 ['यूपीवीसी पाइप','UPVC pipe','25 mm',450,2],
 ['यूपीवीसी एल्बो','UPVC elbow','25 mm',45,4],
 ['सीपीवीसी टी','CPVC tee','20 mm',68,2],
 ['ब्रास एमटीए','Brass MTA','20 mm',110,2],
 ['टैंक निप्पल','Tank nipple','32 mm',95,1],
 ['सॉकेट','Socket','25 mm',39,3],
 ['बॉल वाल्व','Ball valve','25 mm',220,1],
 ['पाइप क्लैंप','Pipe clamp','32 mm',24,5],
 ['एंड कैप','End cap','20 mm',27,2],
 ['यूनियन','Union','25 mm',105,1]
].map(([hi,en,size,price,qty],i)=>({id:'DEMO-'+String(i+1).padStart(2,'0'),brand:'Sample',name:{hi,en},size,price,qty}));
