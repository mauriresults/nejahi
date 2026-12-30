// Semantic visual categories only; never use these to select curricula or results.
const clean=value=>String(value||"").normalize("NFD").replace(/\p{M}/gu,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").toLowerCase();
const v=(tone,glyph)=>({tone,glyph});
export function examVisual(value){
 const s=clean(typeof value==="object"?[value.id,value.source,value.title?.ar,value.title?.fr].join(" "):value);
 if(/تكميلي|استدراكي|complement|sessionnaire|rattrapage|bac2|supplement/.test(s))return v("plum","repeat");
 if(/فروض|اختبارات|devoir|test scolaire/.test(s))return v("slate","clipboard");
 if(/امتياز|excellence/.test(s))return /ثانوي|4as|secondaire|lycee/.test(s)?v("rose","medal"):v("gold","trophy");
 if(/اولمبياد|olymp/.test(s))return v("gold","medal");
 if(/ابريف|بريف|brevet|bepc/.test(s))return v("blue","book");
 if(/باك|\bbac\b|baccalaur/.test(s))return v("green","graduation");
 if(/كونكور|concours|سادس|6af/.test(s))return v("teal","school");
 if(/معهد|institut/.test(s))return v("plum","landmark");
 return v("blue","clipboard");
}
export function domainVisual(value){
 const s=clean(value);
 if(/\bmpi[c]?\b|رياضيات.*فيزياء.*معلوم|math.*phys.*inform/.test(s))return v("blue","code");
 if(/\bpc\b|physique.*chimie|فيزياء.*كيمي/.test(s))return v("plum","atom");
 if(/\bbg\b|biolog|geolog|احياء|جيولوج|زراع|agri|بيولوج|بيئه|environnement|nutrition|aliment|اغذ/.test(s))return v("green","dna");
 if(/طب|صح[هة]|صحي|medec|sante|pharma|dent|clinique/.test(s))return v("teal","health");
 if(/chim|كيمي|laboratoire/.test(s))return v("plum","flask");
 if(/informati|numerique|digit|logiciel|برمج|معلوم|رقمن|cyber|intelligence artificielle|ذكاء اصطناعي/.test(s))return v("blue","code");
 if(/math|رياضيات|احصا|statist|data/.test(s))return v("blue","calculator");
 if(/physique|فيزياء|طاق|energie|electri|كهرب|electron/.test(s))return v("gold","atom");
 if(/droit|jurid|قانون|حقوق|شريع|فقه/.test(s))return v("plum","scale");
 if(/eco[nm]|gestion|finance|compta|management|commerce|اقتصاد|تسيير|محاسب|ادار|مالي|اعمال/.test(s))return v("gold","briefcase");
 if(/langue|litter|lettres|انجليزي|اداب|لغ|ترجم|فرنسي|عربي/.test(s))return v("rose","languages");
 if(/ingeni|هندس|mecan|industri|civil|techni|تقني|صناعي/.test(s))return v("teal","tools");
 if(/تاريخ|histoire|جغراف|geograph|humanit|انساني|اجتماع|sociolog/.test(s))return v("rose","globe");
 if(/اسلام|islam|دين|relig|قران/.test(s))return v("green","book");
 if(/بحر|marin|naval/.test(s))return v("teal","globe");
 return v("slate","book");
}
export function programmeVisual(p){
 const root=String(p.id||"").toUpperCase();
 if(root==="L1-BG")return v("green","dna");
 if(root==="L1-PC")return v("plum","atom");
 if(root==="L1-MPI")return v("blue","code");
 return domainVisual([p.ar,p.fr,...(p.domains||[])].join(" "));
}
export function institutionVisual(i){
 const groups={un:"green",undb:"blue",usia:"gold",polytech:"teal"};
 return groups[i.id]?v(groups[i.id],"landmark"):domainVisual([i.ar,i.fr,i.acronym].join(" "));
}
export function studyVisual(label,kind="subject"){
 if(kind==="exam")return examVisual(label);
 if(kind==="branch") {const code=String(label).toUpperCase();if(code==="C")return v("blue","calculator");if(code==="D")return v("green","dna");if(/^(LM|LO|A|O)$/.test(code))return v("rose","languages");}
 if(kind==="year" || /^\d{4}/.test(String(label)))return v("blue","calendar");
 if(kind==="level")return /ثانو|second|lycee/i.test(clean(label))?v("green","graduation"):/اعداد|college/i.test(clean(label))?v("blue","book"):v("teal","school");
 if(kind==="type")return /كتاب|livre|book/i.test(clean(label))?v("green","book"):/تصحيح|corrig|solution/i.test(clean(label))?v("teal","check"):v("plum","file");
 return domainVisual(label);
}
