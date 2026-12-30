import {GraduationCap,BookOpen,School,Trophy,RefreshCw,ClipboardList,FlaskConical,Dna,Calculator,Atom,Code2,Scale,Landmark,Stethoscope,Languages,Wrench,CalendarDays,FileText,Globe,BriefcaseBusiness,Medal,CircleCheck,Users,ChartBar,TrendingUp,Compass,LibraryBig,SlidersHorizontal} from "lucide-react";
const icons={graduation:GraduationCap,book:BookOpen,school:School,trophy:Trophy,repeat:RefreshCw,clipboard:ClipboardList,flask:FlaskConical,dna:Dna,calculator:Calculator,atom:Atom,code:Code2,scale:Scale,landmark:Landmark,health:Stethoscope,languages:Languages,tools:Wrench,calendar:CalendarDays,file:FileText,globe:Globe,briefcase:BriefcaseBusiness,medal:Medal,check:CircleCheck,users:Users,chart:ChartBar,trend:TrendingUp,compass:Compass,library:LibraryBig,sliders:SlidersHorizontal};
export default function CardGlyph({glyph,className="mr-card-glyph"}){
 const Icon=icons[glyph]||BookOpen;
 return <span className={className} aria-hidden="true"><Icon size={22} strokeWidth={1.85}/></span>;
}
