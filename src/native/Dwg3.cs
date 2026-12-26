// SPDX-License-Identifier: GPL-3.0-only
// DWG solid reader. Decode bounded ASM/ACIS binary records from ACadSharp.
// Build boundary loops from shared topological edges, including bodies without
// a wireframe. No AutoCAD process, plug-in or temporary converted drawing.
using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using ACadSharp.Entities;
using ACadSharp.Tables;
using ACadSharp.IO;
using V=CSMath.XYZ;

sealed class DwgMesh003 {
 static int lastPercent;
 static void Report(int percent){
  if(percent<=lastPercent)return;
  lastPercent=percent;
  Console.Error.WriteLine("GRAN_PCT "+percent);
 }
 long processed,totalBodies;
 long BodyCount(BlockRecord block,HashSet<ulong> visited){
  if(visited.Count>48||!visited.Add(block.Handle))throw new InvalidDataException("Вложенность блоков");
  long n=0;
  foreach(var e in block.Entities){
   if(e.IsInvisible||e.Layer!=null&&(!e.Layer.IsOn||((int)e.Layer.Flags&1)!=0))continue;
   var ins=e as Insert;
   if(ins!=null&&ins.Block!=null){
    long copies=(long)Math.Max(1,(int)ins.RowCount)*Math.Max(1,(int)ins.ColumnCount);
    n=checked(n+copies*BodyCount(ins.Block,visited));
   }else if(e is Solid3D||e is CadBody)n++;
  }
  visited.Remove(block.Handle);return n;
 }
 const double tau=Math.PI*2;
 static double Dot(V a,V b){return a.X*b.X+a.Y*b.Y+a.Z*b.Z;}
 static double Len(V a){return Math.Sqrt(Dot(a,a));}
 static V Unit(V a){return a/Math.Max(1e-20,Len(a));}
 static double Wrap(double a){return a-tau*Math.Round(a/tau);}
 sealed class Sab {
  readonly List<object[]> records=new List<object[]>();
  readonly Dictionary<int,List<V>> edges=new Dictionary<int,List<V>>();
  readonly Dictionary<int,object[]> splines=new Dictionary<int,object[]>();
  public readonly List<V> points=new List<V>();
  public readonly List<int> tags=new List<int>();
  public int partial,approx=0,faces;
  public readonly List<V> joins=new List<V>();
  static string Str(BinaryReader r,int length){
   if(length<0||length>r.BaseStream.Length-r.BaseStream.Position)throw new InvalidDataException();
   return Encoding.ASCII.GetString(r.ReadBytes(length));
  }
  static object Token(BinaryReader r){
   switch(r.ReadByte()){
    case 2:return (int)r.ReadByte();
    case 3:return (int)r.ReadInt16();
    case 4:case 12:case 21:return r.ReadInt32();
    case 5:return (double)r.ReadSingle();
    case 6:return r.ReadDouble();
    case 7:case 13:case 14:return Str(r,r.ReadByte());
    case 8:return Str(r,r.ReadUInt16());
    case 9:case 18:return Str(r,r.ReadInt32());
    case 10:return true;
    case 11:return false;
    case 15:return "{";
    case 16:return "}";
    case 17:return null;
    case 19:case 20:return new V(r.ReadDouble(),r.ReadDouble(),r.ReadDouble());
    case 23:return r.ReadInt64();
    default:throw new InvalidDataException("SAB tag");
   }
  }
  public Sab(byte[] data){
   using(var r=new BinaryReader(new MemoryStream(data))){
    var sig=Str(r,15);
    if(sig!="ASM BinaryFile4"&&sig!="ACIS BinaryFile")throw new InvalidDataException("SAB");
    r.ReadInt32();
    r.ReadBytes(12);
    for(int j=0;j<6;j++)Token(r);
    int index=0;
    while(r.BaseStream.Position<data.Length){
     var row=new List<object>();
     object token;
     while((token=Token(r))!=null){
      if(row.Count==0&&token as string=="End")break;
      row.Add(token);
     }
     if(row.Count==0)break;
     if(row[0] as string=="tvertex"||row[0] as string=="tedge"||row[0] as string=="tcoedge")row.RemoveAt(0);
     for(int k=0;k+1<row.Count;k++)if(row[k] as string=="{"&&row[k+1] as string!="ref"){
      if(k==6&&row[0] as string=="intcurve")splines[index]=row.ToArray();
      index++;
     }
     records.Add(row.ToArray());
     if(records.Count>3000000)throw new InvalidDataException();
    }
   }
   V origin=new V(),x=new V(1,0,0),y=new V(0,1,0),z=new V(0,0,1);
   foreach(var rec in records)if(rec[0] as string=="body"&&(int)rec[6]>=0){
    var tr=Ref(rec[6]);origin=(V)tr[6];x=(V)tr[3];y=(V)tr[4];z=(V)tr[5];break;
   }
   foreach(var rec in records)if(rec[0] as string=="face"){
    int old=tags.Count;faces++;
    try{Face(rec);}catch(Exception){points.RemoveRange(old*3,points.Count-old*3);tags.RemoveRange(old,tags.Count-old);}
    if(tags.Count==old)partial++;
   }
   for(int i=0;i<joins.Count;i++){
    var delta=joins[i];joins[i]=x*delta.X+y*delta.Y+z*delta.Z;
   }
   if(CappedShank()){
    openings.Clear();
    var surfaces=records.Where(rec=>rec[0] as string=="face").Select(rec=>Ref(rec[8])).ToArray();
    int face=Enumerable.Range(0,surfaces.Length).Where(i=>surfaces[i][0] as string=="cone").OrderByDescending(i=>Len((V)surfaces[i][7])).First();
    var shaft=surfaces[face];var center=(V)shaft[5];var axis=Unit((V)shaft[6]);
    var u=(V)shaft[7];var v=V.Cross(axis,u);
    double lo=double.PositiveInfinity,hi=double.NegativeInfinity;
    bool round=true;
    for(int j=0;j<tags.Count;j++)if(tags[j]==face+1)for(int k=0;k<3;k++){
     var diff=points[j*3+k]-center;
     double h=Dot(diff,axis);
     lo=Math.Min(lo,h);hi=Math.Max(hi,h);
     if(Math.Abs(Len(diff-axis*h)-Len(u))>precision)round=false;
    }
    if(round&&hi>lo)foreach(double h in new[]{lo,hi}){
     var c=center+axis*h;openings.Add(new[]{c,c+u,c+v});
    }
   }
   foreach(var ring in openings){
    for(int j=0;j<ring.Length;j++){
     var a=ring[j];ring[j]=origin+x*a.X+y*a.Y+z*a.Z;
    }
   }
   for(int i=0;i<points.Count;i++){
    var p=points[i];p=origin+x*p.X+y*p.Y+z*p.Z;
    if(!(Len(p)<1e15))throw new InvalidDataException();
    points[i]=p;
   }
  }
  // Store centre and two rim points. This preserves orientation through
  // nested inserts and lets us reject non-circular scaled instances.
  readonly List<V[]> openings=new List<V[]>();
  void PlaneOpenings(List<List<V>> loops,V normal){
   if(loops.Count<2)return;
   var outer=loops.OrderByDescending(path=>{
    var a=path[0];double area=0;
    for(int i=2;i<path.Count;i++)area+=Dot(V.Cross(path[i-1]-a,path[i]-a),normal);
    return Math.Abs(area);
   }).First();
   foreach(var path in loops){
    int n=path.Count;
    if(n<10||path==outer)continue;
    V p=path[0],u=path[n/3]-p,v=path[2*n/3]-p,w=V.Cross(u,v);
    if(Len(w)<1e-10)continue;
    V c=p+(V.Cross(v,w)*Dot(u,u)+V.Cross(w,u)*Dot(v,v))/(2*Dot(w,w));
    double r=Len(p-c);
    if(!(r>precision)||path.Any(q=>Math.Abs(Len(q-c)-r)>Math.Max(1e-6,r*1e-6)))continue;
    double turn=0;
    for(int i=0;i<n;i++){
     V a=path[i]-c,b=path[(i+1)%n]-c;
     turn+=Math.Atan2(Dot(normal,V.Cross(a,b)),Dot(a,b));
    }
    if(Math.Abs(Math.Abs(turn)-tau)<1e-5)openings.Add(new[]{c,p,c+V.Cross(normal,p-c)});
   }
  }
  public List<double[]> Features(Func<V,V> world){
   var result=new List<double[]>();
   Action<V,V,V> add=(center,a,b)=>{
    var c=world(center);var u=world(a)-c;var v=world(b)-c;
    double r=Len(u);
    if(!(r>1e-8)||Math.Abs(Len(v)-r)>r*1e-6||Math.Abs(Dot(u,v))>r*r*1e-6)return;
    var normal=Unit(V.Cross(u,v));
    result.Add(new[]{c.X,c.Y,c.Z,normal.X,normal.Y,normal.Z,2*r});
   };
   foreach(var q in openings)add(q[0],q[1],q[2]);
   return result;
  }
  // A separate turned fastener inside a plate insert must not add another
  // plate to the parts list. Recognise the paired caps, shank and recess,
  // without guessing a product code or a nominal stock length.
  public bool CappedShank(){
   if(faces!=12||partial!=0)return false;
   var f=records.Where(rec=>rec[0] as string=="face").Select(rec=>Ref(rec[8])).ToArray();
   if(f.Count(a=>a[0] as string=="plane")!=4||f.Count(a=>a[0] as string=="torus")!=4)return false;
   var shank=f.Where(a=>a[0] as string=="cone").ToArray();
   if(shank.Length!=4)return false;
   var radii=shank.Select(a=>Len((V)a[7])).OrderBy(v=>v).ToArray();
   if(radii[1]>=radii[2]*.8||radii[1]-radii[0]>precision||radii[3]-radii[2]>precision)return false;
   V o=(V)shank[0][5],axis=Unit((V)shank[0][6]);
   return f.All(a=>Len(V.Cross(axis,(V)a[6]))<1e-6&&
    (a[0] as string=="plane"||Len(V.Cross(axis,(V)a[5]-o))<precision));
  }
  // Both halves of a turned cap share a torus centre. Emit explicit face
  // groups, excluding the planar underside, cylindrical shank and recess.
  public int[] CapGroups(int offset){
   var f=records.Where(rec=>rec[0] as string=="face").Select(rec=>Ref(rec[8])).ToArray();
   var groups=new int[f.Length];
   for(int i=0;i<f.Length;i++)if(f[i][0] as string=="torus"){
    groups[i]=offset+i+1;
    for(int j=0;j<i;j++)if(groups[j]!=0&&Len((V)f[i][5]-(V)f[j][5])<precision){
     groups[i]=groups[j];break;
    }
   }
   return groups;
  }
  // SAT stores topology as pointers, while the binary reader above uses
  // typed records. Normalize the fields needed by Edge and Face only.
  static double Real(string value){
   double d=double.Parse(value.Replace('D','E').Replace('d','e'),System.Globalization.NumberStyles.Float,System.Globalization.CultureInfo.InvariantCulture);
   if(!(Math.Abs(d)<1e100))throw new InvalidDataException("Число SAT");
   return d;
  }
  static int Ptr(string value){
   if(!value.StartsWith("$"))throw new InvalidDataException("Ссылка SAT");
   return int.Parse(value.Substring(1),System.Globalization.CultureInfo.InvariantCulture);
  }
  static V Vec(List<string> t,int i){return new V(Real(t[i]),Real(t[i+1]),Real(t[i+2]));}
  static IEnumerable<List<string>> SatRows(string text,int pos){
   var row=new List<string>();
   while(pos<text.Length){
    char c=text[pos];
    if(char.IsWhiteSpace(c)){pos++;continue;}
    if(c=='#'){
     if(row.Count!=0)yield return row;
     row=new List<string>();pos++;continue;
    }
    int start=pos++;
    while(pos<text.Length&&text[pos]!='#'&&!char.IsWhiteSpace(text[pos]))pos++;
    string token=text.Substring(start,pos-start);
    if(token=="End-of-ACIS-data"||token=="End-of-ASM-data"||token=="Begin-of-ACIS-History-Data")yield break;
    int length;
    if(c=='@'&&int.TryParse(token.Substring(1),out length)){
     if(length<0||length>text.Length-pos-1)throw new InvalidDataException("Строка SAT");
     pos+=1+length;token="@";
    }
    row.Add(token);
   }
   if(row.Count!=0)throw new InvalidDataException("Незавершённая запись SAT");
  }
  static object[] SatRow(List<string> t,int version){
   string name=t[0];
   if(name=="tvertex-vertex"||name=="tedge-edge"||name=="tcoedge-coedge")name=name.Substring(name.IndexOf('-')+1);
   // Older versions omit the numeric entity ID and/or the pattern pointer.
   int i=version>=700?4:2;
   if(t.Count>3&&t[2][0]!='$'&&t[3][0]=='$')i=4;
   object[] r=new object[12];r[0]=name;
   switch(name){
    case "body":r[4]=Ptr(t[i]);r[6]=Ptr(t[i+2]);break;
    case "shell":r[6]=Ptr(t[i+2]);goto case "lump";
    case "lump":case "loop":
     r[4]=Ptr(t[i]);r[5]=Ptr(t[i+1]);break;
    case "face":
     r[4]=Ptr(t[i]);r[5]=Ptr(t[i+1]);r[8]=Ptr(t[i+4]);break;
    case "coedge":
     r[4]=Ptr(t[i]);r[7]=Ptr(t[i+3]);r[8]=t[i+4]=="reversed";break;
    case "edge":
     r[4]=Ptr(t[i++]);r[5]=t[i][0]=='$'?0.0:Real(t[i++]);
     r[6]=Ptr(t[i++]);r[7]=t[i][0]=='$'?0.0:Real(t[i++]);
     r[9]=Ptr(t[i+1]);r[10]=t[i+2]=="reversed";break;
    case "vertex":r[6]=Ptr(t[i+1]);break;
    case "point":r[4]=Vec(t,i);break;
    case "spline-surface":case "intcurve-curve":{
     int j=t.FindIndex(i,value=>value=="nubs"||value=="nurbs");
     if(j>=0){
      bool surface=name=="spline-surface";
      if(!t.Contains(surface?"exactsur":"exactcur")&&!t.Contains("full"))break;
      r[4]=new Patch(t,j,surface);r[0]=surface?"patch":"spline-curve";
     }
     break;
    }
    case "straight-curve":r[0]="straight";break;
    case "plane-surface":r[0]="plane";r[5]=Vec(t,i);r[6]=Vec(t,i+3);break;
    case "ellipse-curve":case "cone-surface":
     r[0]=name=="ellipse-curve"?"ellipse":"cone";
     r[5]=Vec(t,i);r[6]=Vec(t,i+3);r[7]=Vec(t,i+6);r[8]=Real(t[i+9]);break;
    case "torus-surface":
     r[0]="torus";r[5]=Vec(t,i);r[6]=Vec(t,i+3);r[7]=Real(t[i+6]);r[8]=Real(t[i+7]);r[9]=Vec(t,i+8);break;
    case "sphere-surface":
     r[0]="sphere";r[5]=Vec(t,i);r[6]=Math.Abs(Real(t[i+3]));break;
    case "transform":
     i=version>=700?3:2;
     if(t[i][0]=='$')i++;
     r[3]=Vec(t,i);r[4]=Vec(t,i+3);r[5]=Vec(t,i+6);r[6]=Vec(t,i+9);break;
   }
   return r;
  }
  // Evaluate the source rational B-spline, including the weights. ACIS
  // end multiplicities may omit the extra clamping knot.
  sealed class Basis {
   public double[] knots;
   public int degree,count;
   public double lo,hi;
   public Basis(List<string> row,ref int pos,int degree,int distinct){
    if(degree<1||distinct<2||distinct>(row.Count-pos)/2||degree>row.Count)throw new InvalidDataException("узлы сплайна");
    this.degree=degree;
    var list=new List<double>();
    for(int j=0;j<distinct;j++){
     double x=Real(row[pos++]);int n=int.Parse(row[pos++]);
     if(n<1||n>degree+1||j>0&&x<=list.Last())throw new InvalidDataException("кратность узла");
     if(j==0||j==distinct-1)n=degree+1;
     while(n-->0)list.Add(x);
    }
    knots=list.ToArray();count=list.Count-degree-1;lo=knots[0];hi=knots.Last();
   }
   public int Values(double x,double[] values){
    x=Math.Max(lo,Math.Min(hi,x));
    int a=degree,b=count;
    while(a+1<b){int m=(a+b)/2;if(knots[m]>x)b=m;else a=m;}
    values[0]=1;
    for(int j=1;j<=degree;j++){
     double carry=0;
     for(int k=0;k<j;k++){
      double left=x-knots[a+1-j+k],right=knots[a+1+k]-x;
      double scale=values[k]/(left+right);
      values[k]=carry+right*scale;carry=left*scale;
     }
     values[j]=carry;
    }
    return a-degree;
   }
  }
  sealed class Patch {
   public Basis u,v;
   V[] points;
   double[] weights,bu,bv;
   public Patch(List<string> row,int pos,bool surface){
    bool rational=row[pos++]=="nurbs";
    int du=int.Parse(row[pos++]),dv=surface?int.Parse(row[pos++]):0;
    if(surface&&(row[pos]=="u"||row[pos]=="v"||row[pos]=="both"))pos++;
    if(row[pos]=="periodic"||surface&&row[pos+1]=="periodic")throw new InvalidDataException("периодический сплайн SAT");
    pos+=surface?4:1;
    int nu=int.Parse(row[pos++]),nv=surface?int.Parse(row[pos++]):0;
    u=new Basis(row,ref pos,du,nu);
    if(surface)v=new Basis(row,ref pos,dv,nv);
    int size=checked(u.count*(surface?v.count:1));
    if(size>(row.Count-pos)/(rational?4:3))throw new InvalidDataException("контрольные точки");
    points=new V[size];weights=new double[size];bu=new double[du+1];bv=new double[dv+1];bv[0]=1;
    for(int i=0;i<size;i++){
     var p=Vec(row,pos);pos+=3;double w=rational?Real(row[pos++]):1;
     points[i]=p*w;weights[i]=w;
    }
   }
   public V At(double x,double y){
    int a=u.Values(x,bu),b=v==null?0:v.Values(y,bv);
    V p=new V();double w=0;
    for(int j=0;j<bv.Length;j++)for(int i=0;i<bu.Length;i++){
     int k=(b+j)*u.count+(a+i);double f=bu[i]*bv[j];
     p+=points[k]*f;w+=weights[k]*f;
    }
    if(Math.Abs(w)<1e-20)throw new InvalidDataException("веса сплайна");
    return p/w;
   }
   public V Eval(V t){return At(u.lo+(u.hi-u.lo)*t.X,v.lo+(v.hi-v.lo)*t.Y);}
   public V Parameter(V p,double eps){
    // Project the known trim boundary onto its supporting surface.
    V uv=new V();double d=double.MaxValue;
    for(int j=0;j<=8;j++)for(int i=0;i<=8;i++){
     V q=new V(i/8.0,j/8.0,0);double f=Len(p-Eval(q));
     if(f<d){uv=q;d=f;}
    }
    for(int it=0;it<32;it++){
     var q=Eval(uv);var r=p-q;
     if(Len(r)<eps*.01)break;
     double h=1e-6;
     var x=new V(uv.X>.5?-h:h,0,0);var y=new V(0,uv.Y>.5?-h:h,0);
     var a=(Eval(uv+x)-q)/x.X;var b=(Eval(uv+y)-q)/y.Y;
     double aa=Dot(a,a),ab=Dot(a,b),bb=Dot(b,b),det=aa*bb-ab*ab;
     if(det<=1e-24)break;
     var step=new V(bb*Dot(r,a)-ab*Dot(r,b),aa*Dot(r,b)-ab*Dot(r,a),0)/det;
     var t=uv+step;
     uv=new V(Math.Min(1,Math.Max(0,t.X)),Math.Min(1,Math.Max(0,t.Y)),0);
    }
    if(Len(p-Eval(uv))>eps)throw new InvalidDataException("граница вне поверхности сплайна");
    return uv;
   }
  }
  void TrimPatch(Patch patch,List<List<V>> loops){
   Func<V,V> eval=patch.Eval;
   if(loops.Count==0){
    var us=patch.u.knots.Distinct().Select(x=>(x-patch.u.lo)/(patch.u.hi-patch.u.lo)).ToList();
    var vs=patch.v.knots.Distinct().Select(y=>(y-patch.v.lo)/(patch.v.hi-patch.v.lo)).ToList();
    for(int j=1;j<vs.Count;j++)for(int i=1;i<us.Count;i++){
     V a=new V(us[i-1],vs[j-1],0),b=new V(us[i],vs[j-1],0),c=new V(us[i],vs[j],0),d=new V(us[i-1],vs[j],0);
     Subdivide(eval,a,b,c,0);Subdivide(eval,c,d,a,0);
    }
   }else{
    var rings=loops.Select(loop=>loop.Select(p=>patch.Parameter(p,precision)).ToList()).ToList();
    Tess.Fill(rings,new V(0,0,1),(a,b,c)=>Subdivide(eval,a,b,c,0));
   }
  }
  // Split according to the measured deviation in model space. Adjacent
  // triangles use the same midpoint criterion for their shared edge.
  void Subdivide(Func<V,V> eval,V a,V b,V c,int depth){
   if(depth>32)throw new InvalidDataException("не достигнута точность поверхности");
   var ab=(a+b)*.5;var bc=(b+c)*.5;var ca=(c+a)*.5;
   var x=eval(a);var y=eval(b);var z=eval(c);
   double e0=Len(eval(ab)-(x+y)*.5),e1=Len(eval(bc)-(y+z)*.5),e2=Len(eval(ca)-(z+x)*.5);
   if(Math.Max(e0,Math.Max(e1,e2))<=precision){
    if(Len(eval((a+b+c)/3)-(x+y+z)/3)<=precision&&
       Len(eval(a*.75+b*.25)-(x*.75+y*.25))<=precision&&
       Len(eval(b*.75+c*.25)-(y*.75+z*.25))<=precision&&
       Len(eval(c*.75+a*.25)-(z*.75+x*.25))<=precision){Tri(x,y,z);return;}
    e0=Len(a-b);e1=Len(b-c);e2=Len(c-a);
   }
   if(e1>e0&&e1>=e2){Subdivide(eval,b,bc,a,depth+1);Subdivide(eval,bc,c,a,depth+1);}
   else if(e2>e0&&e2>e1){Subdivide(eval,c,ca,b,depth+1);Subdivide(eval,ca,a,b,depth+1);}
   else{Subdivide(eval,a,ab,c,depth+1);Subdivide(eval,ab,b,c,depth+1);}
  }
  void Curve(List<V> path,Func<double,V> eval,double a,double b,int d){
   if(d>32)throw new InvalidDataException("не достигнута точность кривой");
   var p=eval(a);var q=eval(b);double mid=(a+b)*.5;
   if(Len(eval(mid)-(p+q)*.5)<=precision&&Len(eval(a*.75+b*.25)-(p*.75+q*.25))<=precision&&Len(eval(a*.25+b*.75)-(p*.25+q*.75))<=precision)return;
   Curve(path,eval,a,mid,d+1);path.Add(eval(mid));Curve(path,eval,mid,b,d+1);
  }
  int ArcSteps(double radius,double angle){
   return Math.Max(2,checked((int)Math.Ceiling(Math.Abs(angle)/Math.Min(.075,Math.Sqrt(8*precision/Math.Max(1e-15,radius))))));
  }
  public int satBodies;
  public readonly List<object> satItems=new List<object>();
  bool strict;
  double precision=.002;
  public Sab(string sat){
   string[] header=new string[3];int pos=0;
   for(int line=0;line<3;line++){
    int end=sat.IndexOf('\n',pos);
    if(end<0)throw new InvalidDataException("Отсутствует заголовок ACIS SAT");
    header[line]=sat.Substring(pos,end-pos).Trim();pos=end+1;
   }
   int version;
   if(!int.TryParse(header[0].Split(' ')[0],out version)||version<400)throw new InvalidDataException("Нужен текстовый ACIS SAT версии 4 или новее");
   double unit=Real(header[2].Split(new[]{' ','\t'},StringSplitOptions.RemoveEmptyEntries)[0]);
   if(unit<=0)unit=1;
   foreach(var row in SatRows(sat,pos)){
    int id=records.Count;
    if(row[0][0]=='-'){id=int.Parse(row[0].Substring(1));row.RemoveAt(0);}
    if(id<0||id>=3000000||row.Count==0)throw new InvalidDataException("Индекс записи SAT");
    while(records.Count<=id)records.Add(null);
    if(records[id]!=null)throw new InvalidDataException("Повтор записи SAT");
    try{records[id]=SatRow(row,version);}
    catch(Exception){throw new InvalidDataException("Не удалось прочитать запись SAT № "+id+" ("+row[0].Substring(0,Math.Min(40,row[0].Length))+"). Попробуйте STEP.");}
   }
   // Associate each face with its own body's placement. Shell records
   // link to the first face after the optional subshell pointer.
   strict=true;precision=.002/unit;
   satFaces=records.Count(a=>a!=null&&a[0] as string=="face");Report(15);
   var used=new HashSet<int>();
   foreach(var b in records)if(b!=null&&b[0] as string=="body"){
    satBodies++;
    var lumps=Chain((int)b[4],"lump").ToList();
    foreach(int lump in lumps){
     var list=new List<int>();
     foreach(int shell in Chain((int)records[lump][5],"shell"))
      foreach(int face in Chain((int)records[shell][6],"face")){
       if(!used.Add(face))throw new InvalidDataException("Повтор грани ACIS");
       list.Add(face);
      }
     SatPart(list,(int)b[6],unit,lumps.Count>1?"Тело ACIS "+satBodies:"ACIS",lump);
    }
   }
   for(int i=0;i<records.Count;i++)if(records[i]!=null&&records[i][0] as string=="face"&&!used.Contains(i))
    SatPart(new List<int>{i},-1,unit,"Поверхности",i);
  }
  int satFaces;
  void SatPart(List<int> list,int tr,double unit,string layer,int handle){
   int start=tags.Count,first=faces+1;
   var matrix=tr<0?null:records[tr];
   if(tr>=0&&(matrix==null||matrix[0] as string!="transform"))throw new InvalidDataException("Размещение тела SAT");
   foreach(int i in list){
    var rec=records[i];int old=tags.Count;faces++;
    Report(15+(int)(60L*(faces-1)/Math.Max(1,satFaces)));
    try{
     var surface=Ref(rec[8]);
     if((int)rec[5]<0&&surface[0] as string=="sphere")Sphere((V)surface[5],(double)surface[6]);
     else Face(rec);
     if(tags.Count==old)throw new InvalidDataException("нет поверхности");
     for(int j=old*3;j<points.Count;j++){
      var v=points[j];
      if(matrix!=null)v=(V)matrix[6]+(V)matrix[3]*v.X+(V)matrix[4]*v.Y+(V)matrix[5]*v.Z;
      v=v*unit;if(!(Len(v)<1e15))throw new InvalidDataException("координаты");
      points[j]=v;
     }
    }catch(Exception e){
     throw new InvalidDataException("SAT · грань № "+i+" · "+e.Message+". Для этой детали попробуйте STEP.");
    }
   }
   if(tags.Count>start)satItems.Add(new{layer,handle=handle.ToString(),blockName="Тело "+handle,start,n=tags.Count-start,firstFace=first,faces=list.Count});
  }
  IEnumerable<int> Chain(int first,string name){
   var seen=new HashSet<int>();
   for(int i=first;i>=0;i=(int)records[i][4]){
    if(i>=records.Count||records[i]==null||records[i][0] as string!=name||!seen.Add(i))throw new InvalidDataException("Неверная связь SAT · "+name);
    yield return i;
   }
  }
  void Sphere(V center,double radius){
   int n=ArcSteps(radius,Math.PI);
   V[] prev=null;
   for(int j=0;j<=n;j++){
    double phi=Math.PI*(j/(double)n-.5),r=j==0||j==n?0:radius*Math.Cos(phi);
    var ring=new V[n*2];
    for(int k=0;k<ring.Length;k++)ring[k]=center+new V(r*Math.Cos(Math.PI*k/n),r*Math.Sin(Math.PI*k/n),radius*Math.Sin(phi));
    if(prev!=null)for(int k=0;k<ring.Length;k++){
     int l=(k+1)%ring.Length;Tri(prev[k],prev[l],ring[l]);Tri(prev[k],ring[l],ring[k]);
    }
    prev=ring;
   }
  }
  object[] Ref(object id){return records[(int)id];}
  V Vertex(object id){return (V)Ref(Ref(id)[6])[4];}
  // Rational and non-rational intersection splines. ACIS omits one copy of each end knot.
  static Func<double,V> Spline(object[] c){
   // ASM SAB stores the spline type immediately after the sequence
   // number. Some writers insert an extra field before the type.
   int j0=c[9] as string=="nurbs"||c[9] as string=="nubs"?9:10;
   bool rational=c[j0] as string=="nurbs";
   if(!rational&&c[j0] as string!="nubs")throw new InvalidDataException();
   int degree=(int)c[j0+1],n=(int)c[j0+3],pos=j0+4;
   if(degree<1||degree>12||n<2||n>c.Length/2)throw new InvalidDataException();
   var knots=new List<double>();
   for(int i=0;i<n;i++){
    double t=(double)c[pos++];int k=(int)c[pos++];
    if(k<1||k>degree+1)throw new InvalidDataException();
    if(i==0||i==n-1)k=degree+1;
    while(k-->0)knots.Add(t);
   }
   int count=knots.Count-degree-1;
   var poles=new V[count];var weights=new double[count];
   for(int i=0;i<count;i++){
    var p=new V((double)c[pos++],(double)c[pos++],(double)c[pos++]);
    weights[i]=rational?(double)c[pos++]:1;
    poles[i]=p*weights[i];
   }
   return t=>{
    t=Math.Max(knots[0],Math.Min(knots.Last(),t));int k=degree;
    while(k+1<count&&knots[k+1]<=t)k++;
    var b=new V[degree+1];var ws=new double[degree+1];Array.Copy(weights,k-degree,ws,0,degree+1);Array.Copy(poles,k-degree,b,0,degree+1);
    for(int r=1;r<=degree;r++)for(int j=degree;j>=r;j--){
     int i=k+j-degree;double w=(t-knots[i])/(knots[i+degree-r+1]-knots[i]);
     b[j]=b[j-1]*(1-w)+b[j]*w;ws[j]=ws[j-1]*(1-w)+ws[j]*w;
    }
    return b[degree]/ws[degree];
   };
  }
  // Some ASM exporters mark a shared knife edge as illegal_geometry and
  // put its vertices midway between two planar trims. Each coedge has its
  // own plane. Recover that trim only when both adjacent lines corroborate
  // its endpoints; a face-specific edge must never enter the shared cache.
  public int planeTrims;
  bool Knife(object[] e){
   return !strict&&e.Length>11&&e[11] as string=="knife"&&(int)e[1]>=0&&Ref(e[1])[0] as string=="illegal_geometry";
  }
  V LineEnd(object[] co,bool end){
   var edge=Ref(co[7]);var c=Ref(edge[9]);
   if(c[0] as string!="straight")throw new InvalidDataException("смежная кривая");
   double t=(double)edge[end!=(bool)co[8]?7:5];
   return (V)c[5]+(V)c[6]*((bool)edge[10]?-t:t);
  }
  List<V> KnifeTrim(object[] co,object[] plane){
   var edge=Ref(co[7]);var c=Ref(edge[9]);
   var mate=Ref(co[6]);var other=Ref(Ref(Ref(mate[9])[6])[8]);
   if(other[0] as string!="plane"||c[0] as string!="intcurve"||c[7] as string!="exact_int_cur")
    throw new InvalidDataException("неоднозначный контур");
   V origin=(V)plane[5],normal=Unit((V)plane[6]),second=(V)other[5];
   if((int)mate[7]!=(int)co[7]||Math.Abs(Dot(normal,Unit((V)other[6])))<1-1e-10)throw new InvalidDataException("непараллельные плоскости");
   Func<V,V> project=p=>p-normal*Dot(p-origin,normal);
   var curve=Spline(c);
   double t=(double)edge[5],u=(double)edge[7];
   if((bool)edge[10]!=(bool)c[5]){t=-t;u=-u;}
   var a=project(curve(t));var b=project(curve(u));
   bool back=(bool)co[8];
   if(Len((back?b:a)-LineEnd(Ref(co[5]),true))>precision||Len((back?a:b)-LineEnd(Ref(co[4]),false))>precision)
    throw new InvalidDataException("стык контура");
   for(int j=0;j<=16;j++){
    var q=curve(t+(u-t)*j/16);
    if(Math.Min(Math.Abs(Dot(q-origin,normal)),Math.Abs(Dot(q-second,normal)))>precision)
     throw new InvalidDataException("кривая вне плоскости");
   }
   var result=new List<V>{a};
   Curve(result,x=>project(curve(x)),t,u,0);
   result.Add(b);planeTrims++;
   return result;
  }
  List<V> Edge(int id){
   List<V> path;if(edges.TryGetValue(id,out path))return path;
   var edge=records[id];var a=Vertex(edge[4]);var b=Vertex(edge[6]);
   path=new List<V>{a};
   if((int)edge[9]>=0){
    var c=Ref(edge[9]);double t=(double)edge[5],u=(double)edge[7];
    if((bool)edge[10]){t=-t;u=-u;}
    if(c[0] as string=="ellipse"){
     V o=(V)c[5],m=(V)c[7],n=V.Cross((V)c[6],m)*(double)c[8];
     int steps=ArcSteps(Math.Max(Len(m),Len(n)),u-t);
     for(int j=1;j<steps;j++){
      double angle=t+(u-t)*j/steps;
      path.Add(o+m*Math.Cos(angle)+n*Math.Sin(angle));
     }
    }else if(c[0] as string=="spline-curve"){
     var patch=(Patch)c[4];Func<double,V> eval=value=>patch.At(value,0);
     if(Len(eval(t)-a)>precision||Len(eval(u)-b)>precision)throw new InvalidDataException("концы сплайна");
     var cuts=patch.u.knots.Where(x=>x>Math.Min(t,u)&&x<Math.Max(t,u)).Distinct().ToList();
     if(t>u)cuts.Reverse();
     double prev=t;
     foreach(double x in cuts){Curve(path,eval,prev,x,0);path.Add(eval(x));prev=x;}
     Curve(path,eval,prev,u,0);
    }else if(c[0] as string=="intcurve"){
     try{
      if(c[7] as string=="ref")c=splines[(int)c[8]];
      var eval=Spline(c);
      if(c[5] is bool&&(bool)c[5]){t=-t;u=-u;}
      // Tolerant ACIS vertices can differ from the spline endpoints.
      // Keep both the actual trim and the shared topological vertex.
      double gap=Math.Max(Len(eval(t)-a),Len(eval(u)-b));
      if(!Double.IsNaN(gap)&&gap>precision&&gap<=.15){
       if(Len(eval(t)-a)>precision)joins.Add(eval(t)-a);
       if(Len(eval(u)-b)>precision)joins.Add(eval(u)-b);
      }else if(!(gap<=precision))throw new InvalidDataException("концы кривой");
      if(Len(eval(t)-a)>precision)path.Add(eval(t));
      var refined=new List<V>();
      for(int j=0;j<16;j++){
       double from=t+(u-t)*j/16,to=t+(u-t)*(j+1)/16;
       if(j>0)refined.Add(eval(from));
       Curve(refined,eval,from,to,0);
      }
      path.AddRange(refined);
      if(Len(eval(u)-b)>precision)path.Add(eval(u));
     }catch(Exception ex){throw new InvalidDataException("кривая пересечения",ex);}
    }else if(c[0] as string!="straight"){
     throw new InvalidDataException("неподдерживаемая кривая "+c[0]);
    }
   }
   path.Add(b);edges[id]=path;return path;
  }
  void Tri(V a,V b,V c){
   if(Len(V.Cross(b-a,c-a))<1e-13)return;
   points.Add(a);points.Add(b);points.Add(c);tags.Add(faces);
  }
  // Opposite circular boundaries may use different start angles and counts.
  void Band(List<V> a,List<V> b,bool closed){
   if(closed){
    int best=0;
    for(int j=1;j<b.Count;j++)if(Len(a[0]-b[j])<Len(a[0]-b[best]))best=j;
    b=b.Skip(best).Concat(b.Take(best)).ToList();
    if(a.Count>1&&b.Count>1&&Dot(a[1]-a.Last(),b[1]-b.Last())<0)b.Reverse(1,b.Count-1);
    a.Add(a[0]);b.Add(b[0]);
   }else if(Len(a[0]-b.Last())+Len(a.Last()-b[0])<Len(a[0]-b[0])+Len(a.Last()-b.Last()))b.Reverse();
   int i1=0,i2=0;
   while(i1+1<a.Count||i2+1<b.Count){
    if(i2+1>=b.Count||i1+1<a.Count&&Len(a[i1+1]-b[i2])<=Len(b[i2+1]-a[i1])){Tri(a[i1],b[i2],a[i1+1]);i1++;}
    else{Tri(a[i1],b[i2],b[i2+1]);i2++;}
   }
  }
  // Sample the meridian on rotational fillets instead of spanning the
  // two rims with a single straight cone. Share the original rim vertices.
  bool Rounded(object[] s,List<V> a,List<V> b){
   if(a.Count<b.Count)return Rounded(s,b,a);
   if(a.Count<3)return false;
   V o=(V)s[5],z=(V)s[6];
   double major=(double)s[7],minor=Math.Abs((double)s[8]);
   Func<V,double> angle=p=>{
    V d=p-o;double h=Dot(d,z);
    return Math.Atan2(h,Len(d-z*h)-major);
   };
   double start=angle(a[0]),end=angle(b[0]),arc=Wrap(end-start);
   if(a.Any(p=>Math.Abs(Wrap(angle(p)-start))>1e-4)||b.Any(p=>Math.Abs(Wrap(angle(p)-end))>1e-4))return false;
   int count=ArcSteps(minor,arc);
   var previous=new List<V>(a);
   for(int i=1;i<count;i++){
    double t=start+arc*i/count,r=major+minor*Math.Cos(t),h=minor*Math.Sin(t);
    var ring=new List<V>();
    foreach(V p in a)ring.Add(o+z*h+Unit((p-o)-z*Dot(p-o,z))*r);
    Band(previous,ring,true);previous=ring;
   }
   Band(previous,b,true);return true;
  }
  // Split toroidal caps have two circular rims and two meridians. A
  // triangulation of the boundary alone cuts straight across the dome.
  bool TorusPatch(object[] s,List<List<V>> arcs){
   V o=(V)s[5],z=Unit((V)s[6]);
   double major=(double)s[7],minor=Math.Abs((double)s[8]);
   Func<V,V> radial=p=>p-o-z*Dot(p-o,z);
   Func<V,double> angle=p=>Math.Atan2(Dot(p-o,z),Len(radial(p))-major);
   foreach(var arc in arcs)foreach(var p in arc){
    double h=Dot(p-o,z),r=Len(radial(p));
    if(r<=precision||Math.Abs(Math.Sqrt((r-major)*(r-major)+h*h)-minor)>precision)return false;
   }
   var rims=arcs.Where(a=>a.All(p=>Math.Abs(Dot(p-a[0],z))<precision)).ToList();
   var sides=arcs.Except(rims).Select(a=>new List<V>(a)).ToList();
   if(rims.Count!=2||sides.Count!=2)return false;
   var top=rims[0];var bottom=new List<V>(rims[1]);
   if(Len(top[0]-sides[0][0])>precision&&Len(top[0]-sides[0].Last())>precision)sides.Reverse();
   var left=sides[0];var right=sides[1];
   if(Len(top[0]-left[0])>precision)left.Reverse();
   if(Len(top.Last()-right[0])>precision)right.Reverse();
   if(Len(bottom[0]-left.Last())>precision)bottom.Reverse();
   if(left.Count!=right.Count||Len(top[0]-left[0])>precision||Len(top.Last()-right[0])>precision||
      Len(bottom[0]-left.Last())>precision||Len(bottom.Last()-right.Last())>precision)return false;
   foreach(var arc in sides)if(arc.Any(p=>Len(Unit(radial(p))-Unit(radial(arc[0])))>1e-5))return false;
   if((long)top.Count*left.Count>2000000)return false;
   var rays=top.Select(p=>Unit(radial(p))).ToArray();
   if(bottom.Any(p=>Math.Abs(Wrap(angle(p)-angle(bottom[0])))>1e-5))return false;
   if(top.Any(p=>Math.Abs(Wrap(angle(p)-angle(top[0])))>1e-5))return false;
   for(int j=0;j<left.Count;j++)if(Math.Abs(Wrap(angle(left[j])-angle(right[j])))>.01)return false;
   var previous=new List<V>(top);
   for(int j=1;j<left.Count-1;j++){
    var row=new List<V>();double start=angle(left[j]),delta=Wrap(angle(right[j])-start);
    for(int i=0;i<rays.Length;i++){
     double t=start+delta*i/(rays.Length-1);
     row.Add(o+z*(minor*Math.Sin(t))+rays[i]*(major+minor*Math.Cos(t)));
    }
    row[0]=left[j];row[row.Count-1]=right[j];
    Band(previous,row,false);previous=row;
   }
   Band(previous,bottom,false);return true;
  }
  void Face(object[] face){
   var s=Ref(face[8]);var type=s[0] as string;
   var loops=new List<List<V>>();var arcs=new List<List<V>>();int steps=0;
   for(int i=(int)face[5];i>=0;i=(int)records[i][4]){
    var path=new List<V>();int first=(int)records[i][5],next=first;
    do{
     if(++steps>records.Count)throw new InvalidDataException("cycle");
     var co=records[next];var edge=Ref(co[7]);
     var part=type=="plane"&&Knife(edge)?KnifeTrim(co,s):Edge((int)co[7]);
     if(type=="plane"&&!strict&&Knife(Ref(Ref(co[5])[7]))){
      // This coedge follows the repaired trim. Use its own line parameter,
      // not the off-plane shared vertex; leave all other points unchanged.
      part=new List<V>(part);
      part[(bool)co[8]?part.Count-1:0]=LineEnd(co,false);
     }
     if(part.Count>2)arcs.Add(part);
     if((bool)co[8])for(int j=part.Count-1;j>0;j--)path.Add(part[j]);
     else for(int j=0;j<part.Count-1;j++)path.Add(part[j]);
     next=(int)co[4];
    }while(next!=first);
    if(path.Count>0)loops.Add(path);
   }
   // An extruded spline and a two-section translated loft are ruled
   // surfaces. Use the same sampled edges as their neighbouring faces.
   if(type=="spline"&&s.Length>12&&loops.Count==1&&steps==4&&arcs.Count==2&&
      (s[7] as string=="cyl_spl_sur"||s[7] as string=="skin_spl_sur"&&(int)s[12]==2)){
    var a=arcs[0];var b=new List<V>(arcs[1]);
    if(a.Count!=b.Count)throw new InvalidDataException("разбиение сплайна");
    if(Len(a[0]-b.Last())<Len(a[0]-b[0]))b.Reverse();
    var delta=b[0]-a[0];
    if(Len(delta)<precision)throw new InvalidDataException("нулевая образующая");
    // Confirm the two side edges really connect opposite ends. Check the
    // support's own extrusion direction or its translated ellipse sections.
    var sides=new List<V>();int first=(int)Ref(face[5])[5],next=first;
    do{
     var co=records[next];var part=Edge((int)co[7]);
     if(part.Count==2)sides.Add(part[1]-part[0]);
     next=(int)co[4];
    }while(next!=first);
    if(sides.Count!=2||sides.Any(v=>Math.Min(Len(v-delta),Len(v+delta))>precision))
     throw new InvalidDataException("боковые рёбра сплайна");
    if(s[7] as string=="skin_spl_sur"){
     var ellipses=Enumerable.Range(0,s.Length).Where(i=>s[i] as string=="ellipse").ToArray();
     if(ellipses.Length!=2)throw new InvalidDataException("сечения сплайна");
     int left=ellipses[0],right=ellipses[1];
     V offset=(V)s[left+1]-(V)s[right+1];
     if(Math.Min(Len(offset-delta),Len(offset+delta))>precision||
        Len((V)s[left+2]-(V)s[right+2])>1e-9||Len((V)s[left+3]-(V)s[right+3])>precision||
        Math.Abs((double)s[left+4]-(double)s[right+4])>1e-10)
      throw new InvalidDataException("поворот сечений");
    }else{
     int end=Array.FindIndex(s,9,z=>z as string=="}");
     if(end<0||!(s[end+5] is V)||Len(V.Cross(Unit((V)s[end+5]),Unit(delta)))>1e-8)
      throw new InvalidDataException("ось выдавливания");
    }
    for(int j=0;j<a.Count;j++)if(!(Len(b[j]-a[j]-delta)<=precision))
     throw new InvalidDataException("непараллельные сечения");
    for(int j=1;j<a.Count;j++){
     Tri(a[j-1],b[j-1],a[j]);Tri(a[j],b[j-1],b[j]);
    }
    return;
   }
   if(type=="patch"){TrimPatch((Patch)s[4],loops);return;}
   if(strict&&type=="torus"&&loops.Count==0){
    V center=(V)s[5],axis=Unit((V)s[6]),a=Unit((V)s[9]),b=V.Cross(axis,a);
    double major=(double)s[7],minor=Math.Abs((double)s[8]);
    int meridians=ArcSteps(major+minor,tau),parallels=ArcSteps(minor,tau);
    List<V> prev=null,first=null;
    for(int q=0;q<=parallels;q++){
     double alpha=tau*q/parallels,rad=major+minor*Math.Cos(alpha);
     var ring=new List<V>();
     if(q==parallels)ring=first;
     else for(int j=0;j<meridians;j++){
      double beta=tau*j/meridians;
      ring.Add(center+axis*(minor*Math.Sin(alpha))+(a*Math.Cos(beta)+b*Math.Sin(beta))*rad);
     }
     if(q==0)first=ring;
     if(prev!=null)Band(new List<V>(prev),new List<V>(ring),true);
     prev=ring;
    }
    return;
   }
   if(loops.Count==0)return;
   if(type=="plane"){Tess.Fill(loops,(V)s[6],Tri);if(!strict)PlaneOpenings(loops,Unit((V)s[6]));return;}
   if(type=="sphere"){
    V center=(V)s[5];double radius=(double)s[6];
    V normal=new V();
    foreach(var a in loops[0])normal+=a-center;
    if(Len(normal)<radius*1e-6)normal=V.Cross(loops[0][0]-center,loops[0][1]-center);
    if(Len(normal)<1e-12)throw new InvalidDataException("ось сферической поверхности");
    normal=Unit(normal);
    V axis=Unit(V.Cross(normal,Math.Abs(normal.X)<.7?new V(1,0,0):new V(0,1,0))),other=V.Cross(normal,axis);
    var rings=new List<List<V>>();
    foreach(var loop in loops){
     var ring=new List<V>();
     foreach(var p in loop){
      var v=p-center;double h=radius+Dot(v,normal);
      if(h<=1e-12||Math.Abs(Len(v)-radius)>precision)throw new InvalidDataException("контур сферы");
      ring.Add(new V(Dot(v,axis)/h,Dot(v,other)/h,0));
     }
     rings.Add(ring);
    }
    Func<V,V> eval=uv=>{
     double d=uv.X*uv.X+uv.Y*uv.Y;
     return center+(axis*(2*uv.X)+other*(2*uv.Y)+normal*(1-d))*(radius/(1+d));
    };
    Tess.Fill(rings,new V(0,0,1),(a,b,c)=>Subdivide(eval,a,b,c,0));
    return;
   }
   if(type=="cone"||type=="torus"){
    if(!strict&&type=="torus"&&loops.Count==1&&steps==4&&arcs.Count==4&&TorusPatch(s,arcs))return;
    if(loops.Count==2&&type=="torus"&&Rounded(s,loops[0],loops[1]))return;
    if(strict&&type=="torus"&&loops.Count==2)throw new InvalidDataException("границы тора");
    if(loops.Count==2){Band(loops[0],loops[1],true);return;}
    if((!strict||type=="cone")&&loops.Count==1&&arcs.Count==2&&steps==4){Band(new List<V>(arcs[0]),new List<V>(arcs[1]),false);return;}
    // Unwrap angular seams before triangulating trimmed patches.
    V o=(V)s[5],z=(V)s[6],x=Unit((V)s[type=="cone"?7:9]),y=V.Cross(z,x);
    var paths=new List<List<V>>();var original=new List<V>();
    foreach(var loop in loops){
     var path=new List<V>();double last=0,previousH=0;
     foreach(V p in loop){
      var v=p-o;double a=Math.Atan2(Dot(v,y)/(strict&&type=="cone"?(double)s[8]:1),Dot(v,x)),h=Dot(v,z);
      if(path.Count>0)a=last+Wrap(a-last);
      last=a;
      if(type=="torus")h=Math.Atan2(h,Math.Sqrt(Math.Max(0,Dot(v,v)-h*h))-(double)s[7]);
      if(strict&&type=="torus"){
       if(path.Count!=0)h=previousH+Wrap(h-previousH);
       previousH=h;
      }
      path.Add(new V(a,h,original.Count));original.Add(p);
     }
     paths.Add(path);
    }
    if(strict){
     double major=type=="torus"?(double)s[7]:Len((V)s[7]),minor=type=="torus"?Math.Abs((double)s[8]):0;
     double ratio=type=="cone"?(double)s[8]:1,slope=0;
     if(type=="cone"){
      if(ratio<=0)throw new InvalidDataException("оси конуса");
      V far=original.OrderByDescending(p=>Math.Abs(Dot(p-o,z))).First()-o;
      double height=Dot(far,z),u=Dot(far,x),v=Dot(far,y)/ratio;
      if(Math.Abs(height)>1e-12)slope=(Math.Sqrt(u*u+v*v)-major)/height;
     }
     Func<V,V> eval=uv=>{
      double r=major+(type=="torus"?minor*Math.Cos(uv.Y):slope*uv.Y);
      return o+(x*Math.Cos(uv.X)+y*(ratio*Math.Sin(uv.X)))*r+z*(type=="torus"?minor*Math.Sin(uv.Y):uv.Y);
     };
     foreach(var path in paths)foreach(var uv in path)if(Len(eval(uv)-original[(int)uv.Z])>precision)
      throw new InvalidDataException("контур не совпадает с поверхностью");
     Tess.Fill(paths,new V(0,0,1),(a,b,c)=>Subdivide(eval,a,b,c,0));return;
    }
    Tess.Fill(paths,new V(0,0,1),(a,b,c)=>Tri(original[(int)a.Z],original[(int)b.Z],original[(int)c.Z]),true);
    return;
   }
   throw new InvalidDataException("неподдерживаемая поверхность "+type);
  }
 }

 // Windows GLU odd-winding tessellation handles holes and concave contours.
 sealed class Tess {
  const string lib="glu32.dll";
  [DllImport(lib)]static extern IntPtr gluNewTess();
  [DllImport(lib)]static extern void gluDeleteTess(IntPtr t);
  [DllImport(lib)]static extern void gluTessNormal(IntPtr t,double x,double y,double z);
  [DllImport(lib)]static extern void gluTessBeginPolygon(IntPtr t,IntPtr data);
  [DllImport(lib)]static extern void gluTessBeginContour(IntPtr t);
  [DllImport(lib)]static extern void gluTessEndContour(IntPtr t);
  [DllImport(lib)]static extern void gluTessEndPolygon(IntPtr t);
  [DllImport(lib)]static extern void gluTessVertex(IntPtr t,double[] xyz,IntPtr id);
  [DllImport(lib)]static extern void gluTessCallback(IntPtr t,int which,IntPtr cb);
  delegate void Begin(int mode);
  delegate void Vertex(IntPtr id);
  delegate void Combine(IntPtr xyz,IntPtr ids,IntPtr weights,out IntPtr v);
  public static void Fill(List<List<V>> loops,V normal,Action<V,V,V> tri,bool uv=false){
   var p=new List<V>();int mode=0,n=0;V a=new V(),b=new V();
   var t=gluNewTess();if(t==IntPtr.Zero)throw new OutOfMemoryException();
   Begin begin=m=>{mode=m;n=0;};
   Vertex vertex=id=>{
    V v=p[(int)id-1];
    if(n==0)a=v;
    if(n>=2){
     tri(a,b,v);
     if(mode==4)n=-1;
     else if(mode==5)a=b;
    }
    b=v;n++;
   };
   Combine combine=(IntPtr xyz,IntPtr ids,IntPtr weights,out IntPtr id)=>{
    double[] w=new double[3];Marshal.Copy(xyz,w,0,3);
    p.Add(uv?p[(int)Marshal.ReadIntPtr(ids)-1]:new V(w[0],w[1],w[2]));id=(IntPtr)p.Count;
   };
   try{
    gluTessCallback(t,100100,Marshal.GetFunctionPointerForDelegate(begin));
    gluTessCallback(t,100101,Marshal.GetFunctionPointerForDelegate(vertex));
    gluTessCallback(t,100105,Marshal.GetFunctionPointerForDelegate(combine));
    gluTessNormal(t,normal.X,normal.Y,normal.Z);gluTessBeginPolygon(t,IntPtr.Zero);
    foreach(var loop in loops){
     gluTessBeginContour(t);
     foreach(var v in loop){
      if(!(Len(v)<1e20))throw new InvalidDataException();
      p.Add(v);gluTessVertex(t,new[]{v.X,v.Y,uv?0:v.Z},(IntPtr)p.Count);
     }
     gluTessEndContour(t);
    }
    gluTessEndPolygon(t);
   }finally{gluDeleteTess(t);GC.KeepAlive(begin);GC.KeepAlive(vertex);GC.KeepAlive(combine);}
  }
 }
 readonly Dictionary<ulong,Sab> cache=new Dictionary<ulong,Sab>();
 readonly Dictionary<string,int> layers=new Dictionary<string,int>();
 readonly List<object> bodies=new List<object>();
 readonly List<double> data=new List<double>();
 int bad,partial,count,faces,approx,joins,planeTrims; double maxJoin;
 int nextInstance;
 void Walk(BlockRecord block,Func<V,V> world,string inherited,HashSet<ulong> visited){
  if(visited.Count>48||!visited.Add(block.Handle))throw new InvalidDataException("Вложенность блоков");
  int insert=++nextInstance;
  foreach(var e in block.Entities){
   if(e.IsInvisible||e.Layer!=null&&(!e.Layer.IsOn||((int)e.Layer.Flags&1)!=0))continue;
   var layer=e.Layer==null||e.Layer.Name=="0"?inherited:e.Layer.Name;
   var ins=e as Insert;
   if(ins!=null&&ins.Block!=null){
    var tr=ins.GetTransform();V basePt=ins.Block.BlockEntity.BasePoint;
    int rows=Math.Max(1,(int)ins.RowCount),cols=Math.Max(1,(int)ins.ColumnCount);
    if((long)rows*cols>1000000)throw new InvalidDataException("Размер массива");
    for(int r=0;r<rows;r++)for(int col=0;col<cols;col++){
     var d=new V(col*ins.ColumnSpacing/ins.XScale,r*ins.RowSpacing/ins.YScale,0)-basePt;
     Walk(ins.Block,p=>world(tr.ApplyTransform(p+d,true)),layer,visited);
    }
    continue;
   }
   // Revit exports both 3DSOLID and BODY records, including individual
   // fasteners nested inside the same insert as their supporting plate.
   if(!(e is Solid3D||e is CadBody))continue;
   Report(15+(int)(60.0*processed++/Math.Max(1,totalBodies)));
   var body=(ModelerGeometry)e;
   Sab mesh;
   if(!cache.TryGetValue(e.Handle,out mesh)){
    try{mesh=new Sab(body.AcisData);}
    catch(Exception){mesh=null;}
    cache[e.Handle]=mesh;
   }
   if(mesh==null||mesh.tags.Count==0){bad++;continue;}
   if(mesh.joins.Count!=0){
    V zero=world(new V());
    foreach(var delta in mesh.joins){
     maxJoin=Math.Max(maxJoin,Len(world(delta)-zero));joins++;
    }
   }
   count++;planeTrims+=mesh.planeTrims;partial+=mesh.partial;approx+=mesh.approx;
   if(!layers.ContainsKey(layer))layers[layer]=0;
   layers[layer]++;
   // One range per instance, even when ten inserts share a solid handle.
   bool capped=mesh.CappedShank();
   bodies.Add(new{layer,insert,acisBody=e is CadBody,capped,caps=capped?mesh.CapGroups(faces):null,rings6=mesh.Features(world),blockName=visited.Count>1?block.Name:"",
    handle=body.Handle.ToString("X"),start=data.Count/10,n=mesh.tags.Count,
    firstFace=faces+1,faces=mesh.faces,partial=mesh.partial,approx=mesh.approx,planeTrims=mesh.planeTrims});
   for(int i=0;i<mesh.tags.Count;i++){
    for(int j=0;j<3;j++){
     var p=world(mesh.points[3*i+j]);
     if(!(Len(p)<1e15))throw new InvalidDataException("Координаты DWG");
     data.Add(p.X);data.Add(p.Y);data.Add(p.Z);
    }
    data.Add(faces+mesh.tags[i]);
   }
   faces+=mesh.faces;
  }
  visited.Remove(block.Handle);
 }
 public void Serve(bool sat=false){
  using(var input=new BinaryReader(Console.OpenStandardInput()))
  using(var output=new BinaryWriter(new BufferedStream(Console.OpenStandardOutput(),262144))){
   try{
    var bytes=input.ReadBytes(input.ReadInt32());
    Report(6);
    if(sat){
     var mesh=new Sab(Encoding.GetEncoding(28591).GetString(bytes).TrimStart('\u00EF','\u00BB','\u00BF'));
     faces=mesh.faces;bodies.AddRange(mesh.satItems);count=bodies.Count;partial=mesh.partial;approx=mesh.approx;
     for(int i=0;i<mesh.tags.Count;i++){
      for(int j=0;j<3;j++){
       V p=mesh.points[3*i+j];data.Add(p.X);data.Add(p.Y);data.Add(p.Z);
      }
      data.Add(mesh.tags[i]);
     }
    }else using(var reader=new DwgReader(new MemoryStream(bytes))){
     var doc=reader.Read();
     Report(14);
     totalBodies=BodyCount(doc.ModelSpace,new HashSet<ulong>());
     double[] scales={1,25.4,304.8,1609344,1,10,1000,1000000,.0000254,.0254,914.4,1e-7,1e-6,.001,100,10000,100000,1e12,1.495978707e14,9.46073e18,3.08568e19,304.8006096012192};
     int u=(int)doc.Header.InsUnits;double scale=u>=0&&u<scales.Length?scales[u]:1;
     Walk(doc.ModelSpace,p=>p*scale,"0",new HashSet<ulong>());
    }
    Report(75);
    var json=new System.Web.Script.Serialization.JavaScriptSerializer{MaxJsonLength=int.MaxValue}.Serialize(new{count,bad,partial,approx,planeTrims,joins,maxJoin,faces,layers,bodies,n=data.Count/10});
    var header=Encoding.UTF8.GetBytes(json);output.Write(header.Length);output.Write(header);
    var chunk=new double[100000];
    for(int i=0;i<data.Count;i+=chunk.Length){
     Report(76+(int)(14L*i/data.Count));
     int n=Math.Min(chunk.Length,data.Count-i);data.CopyTo(i,chunk,0,n);
     var block=new byte[n*8];Buffer.BlockCopy(chunk,0,block,0,block.Length);
     output.Write(block.Length);output.Write(block);
    }
   }catch(Exception e){
    var msg=Encoding.UTF8.GetBytes(new System.Web.Script.Serialization.JavaScriptSerializer().Serialize(new{error=e.Message}));
    output.Write(msg.Length);output.Write(msg);
   }
   output.Write(0);
  }
 }
}
