// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
using GP=System.Drawing.Drawing2D.GraphicsPath;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using ACadSharp.Entities;
using ACadSharp.Tables;
using System.Linq;
using System;
using System.IO;
using ACadSharp;
using ACadSharp.IO;

class Reader56 {
 static void Check(bool dwg){
  var d=new CadDocument();

  d.Entities.Add(
   new ACadSharp.Entities.Line(
    new CSMath.XYZ(0,0,0),
    new CSMath.XYZ(100,0,0)
   )
  );

  using(var ms=new MemoryStream()){
   if(dwg)DwgWriter.Write(ms,d);
   else DxfWriter.Write(ms,d);

   var r=new Cad55();
   r.Read(new MemoryStream(ms.ToArray()),dwg);

   if(r.rows.Count!=1)
    throw new IOException("Не найден контрольный отрезок");
  }
 }

 static int Main(string[] args){
  try{
   if(args.Length>1&&(args[0]=="dwg3"||args[0]=="sat")){new DwgMesh003().Serve(args[0]=="sat");return 0;}
   if(args.Length>1){new Cad55().Serve(args[0]=="dwg");return 0;}
   if(args[0]=="test"){
    Check(false);
    Console.WriteLine("DXF OK");

    Check(true);
    Console.WriteLine("DWG OK");

    return 0;
   }

   using(var ms=new MemoryStream()){
    Console.OpenStandardInput().CopyTo(ms);
    ms.Position=0;

    string s=new Cad55().Read(ms,args[0]=="dwg");

    using(var w=new StreamWriter(
     Console.OpenStandardOutput(),
     new System.Text.UTF8Encoding(false)
    ))w.Write(s);
   }

   return 0;

  }catch(Exception e){
   Console.Error.WriteLine(e.GetBaseException().Message);
   return 1;
  }
 }
}

class Cad55 {
 public bool preview;

 public List<object> rows=new List<object>();
 int count,skipped,serial,failed;
 const double Tau=2*Math.PI;
 // Bound chord error after block and OCS transforms, including nonuniform scales.
 static int CurveSteps004(Map t,double radius,double sweep){
  double r=Math.Abs(radius)*Math.Sqrt(t.a*t.a+t.b*t.b+t.c*t.c+t.d*t.d);
  double step=Math.Max(Tau/4096,Math.Min(Tau/320,Math.Sqrt(.08/Math.Max(1e-12,r))));
  return Math.Max(4,(int)Math.Ceiling(sweep/step));
 }
 struct Map {
  public double a,b,c,d,x,y;
  public static Map Unit {get{return new Map{a=1,d=1};}}
  public Map Then(Map q){
   return new Map{a=a*q.a+c*q.b,b=b*q.a+d*q.b,c=a*q.c+c*q.d,d=b*q.c+d*q.d,x=x+a*q.x+c*q.y,y=y+b*q.x+d*q.y};
  }
  public void Add(List<double> p,double u,double v){p.Add(x+a*u+c*v);p.Add(y+b*u+d*v);}
  public Map Plane(CSMath.XYZ n,double h){
   if(n.X==0&&n.Y==0)return n.Z<0?Then(new Map{a=-1,d=1}):this;
   double u,v,w;
   if(Math.Abs(n.X)<1.0/64&&Math.Abs(n.Y)<1.0/64){u=n.Z;v=0;w=-n.X;}
   else{u=-n.Y;v=n.X;w=0;}
   double l=Math.Sqrt(u*u+v*v+w*w);
   u/=l;v/=l;w/=l;
   return Then(new Map{a=u,b=v,c=n.Y*w-n.Z*v,d=n.Z*u-n.X*w,x=h*n.X,y=h*n.Y});
  }
 }

 class Pen {
  public Color color;
  public int weight;
  public LineType type;
  public int index;
 }
 readonly List<object> pens=new List<object>();
 readonly Dictionary<string,int> ids=new Dictionary<string,int>();
 double global;
 static string Rgb(Color c){
  return !c.IsTrueColor&&c.Index==7 ? "auto" : String.Format("#{0:X2}{1:X2}{2:X2}",c.R,c.G,c.B);
 }
 Pen Style(Entity e,Layer layer,Pen parent){
  Color c=e.Color;
  if(c.IsByBlock)c=parent!=null?parent.color:Color.Default;
  if(c.IsByLayer)c=layer.Color;
  int w=(int)e.LineWeight;
  if(w==-2)w=parent!=null?parent.weight:-3;
  if(w==-1)w=(int)layer.LineWeight;
  LineType lt=e.LineType;
  if(lt==null||String.Equals(lt.Name,"ByBlock",StringComparison.OrdinalIgnoreCase))lt=parent!=null?parent.type:LineType.Continuous;
  if(String.Equals(lt.Name,"ByLayer",StringComparison.OrdinalIgnoreCase))lt=layer.LineType;
  double scale=global*e.LineTypeScale;
  string rgb=Rgb(c);
  int mask=(e.Color.IsByLayer?1:0)|((int)e.LineWeight==-1?2:0)|(String.Equals(e.LineType.Name,"ByLayer",StringComparison.OrdinalIgnoreCase)?4:0);
  string key=mask+" "+layer.Name+"\n"+rgb+" "+w+" "+lt.Handle+" "+scale.ToString("R")+" "+c.Index;
  int id;
  if(!ids.TryGetValue(key,out id)){
   id=ids[key]=pens.Count;
   pens.Add(new object[]{layer.Name,rgb,w,lt.Name,lt.Segments.Select(a=>a.Length).ToArray(),scale,c.IsTrueColor?-1:(int)c.Index,Rgb(layer.Color),(int)layer.LineWeight,layer.LineType.Name,layer.LineType.Segments.Select(a=>a.Length).ToArray(),mask});
  }
  return new Pen{color=c,weight=w,type=lt,index=id};
 }
 void Block(BlockRecord block,Layer layer,int depth,Map t,Pen parent){

  if(depth>32)throw new IOException("Слишком глубокая вложенность блоков");
  var attached=new HashSet<Entity>();
  foreach(var leader in block.Entities.OfType<Leader>()){
   var text=leader.AssociatedAnnotation;
   if(leader.IsInvisible||!leader.Layer.IsOn||((int)leader.Layer.Flags&1)!=0)continue;
   if(text is MText||text is TextEntity)attached.Add(text);
  }
  foreach(var e in Ordered(block)){
   if(attached.Contains(e))continue;
   if(++count>3000000)throw new IOException("Слишком много объектов");
   if(e.IsInvisible||e.Layer!=null&&(!e.Layer.IsOn||((int)e.Layer.Flags&1)!=0))continue;
   Layer l=e.Layer==null||e.Layer.Name=="0"?layer:e.Layer;
   try{Capture(e,l,depth,t,Style(e,l,parent));}
   catch(IOException){throw;}
   catch(Exception ex){if(failed++<6)Console.Error.WriteLine(e.ObjectName+" "+ex.Message);}
  }
 }
 void Emit(int layer,string kind,List<double> p,int group=0){
  if(p.Count>=4)rows.Add(new object[]{layer,kind,Pack(p),group});
 }
 readonly List<object> notes=new List<object>();
 string label=null,measurement="";
 void Group(string kind,int pen,Action action){
  if(label!=null){action();return;}
  int start=rows.Count;
  label="";
  try{
   action();
   if(rows.Count>start)notes.Add(new object[]{kind,label,rows.GetRange(start,rows.Count-start),pen});
  }finally{rows.RemoveRange(start,rows.Count-start);label=null;measurement="";}
 }
 static string Clean(string raw){
  string s=raw??"";
  s=Regex.Replace(s,@"\\U\+([0-9a-fA-F]{4})",m=>((char)Convert.ToInt32(m.Groups[1].Value,16)).ToString());
  s=Regex.Replace(s,@"\\S([^;]+);",m=>m.Groups[1].Value.Replace('#','/').Replace('^','/'));
  s=Regex.Replace(s,@"\\[ACcFfHQTWp][^;\\{}]*;|\\[LlOoKk]","");
  s=Regex.Replace(s,@"(?<!\\)[{}]","");
  return s.Replace(@"\P","\n").Replace(@"\~"," ").Replace(@"\{","{").Replace(@"\}","}").Replace(@"\\",@"\").Replace("\r","").Replace("%%c","Ø").Replace("%%C","Ø").Replace("%%d","°").Replace("%%D","°").Replace("%%p","±").Replace("%%P","±");
 }
 static GP Outline(string str,System.Drawing.FontFamily family,int style){
  var g=new GP();
  g.AddString(str,family,style,1000,System.Drawing.PointF.Empty,System.Drawing.StringFormat.GenericTypographic);
  return g;
 }
 static System.Drawing.FontFamily Face(string name){
  try{return new System.Drawing.FontFamily(name);}
  catch{try{return new System.Drawing.FontFamily("GOST Common");}catch{return System.Drawing.FontFamily.GenericSansSerif;}}
 }
 void Letters(int id,Map t,string raw,TextStyle style,CSMath.XYZ at,double angle,double h,string align,double width,double wrap,double slant=0,int mirror=0,double fit=0,double spacing=1){
  string str=Clean(raw).Replace("<>",measurement);
  if(String.IsNullOrWhiteSpace(str)||!(h>0))return;
  label+=(label.Length>0?" ":"")+str;
  string file=style==null?"":(style.Filename??"").ToLowerInvariant();
  string family=file.StartsWith("isocpe")?"ISOCPEUR":file.StartsWith("isocte")?"ISOCTEUR":file.StartsWith("arial")?"Arial":file.StartsWith("times")?"Times New Roman":file.StartsWith("calibri")?"Calibri":file.StartsWith("romans")?"ISOCP":"GOST Common";
  bool italic=file.EndsWith("i.ttf")||file.Contains("italic");
  using(var font=Face(family)){
   int fs=italic&&font.IsStyleAvailable(System.Drawing.FontStyle.Italic)?2:0;
   if(italic&&fs==0&&slant==0)slant=Math.PI/12;
   System.Drawing.RectangleF cap;
   using(var g=Outline("H",font,fs))cap=g.GetBounds();
   double sy=h/cap.Height,sx=sy*(width>0?width:1);
   Match wide=Regex.Match(raw,@"\\[WT]([0-9.]+)");
   double fac;
   if(wide.Success&&Double.TryParse(wide.Groups[1].Value,System.Globalization.NumberStyles.Float,System.Globalization.CultureInfo.InvariantCulture,out fac)&&fac>0)sx*=fac;
   var lines=new List<string>();
   foreach(var line in str.Split('\n')){
    if(wrap<h||line.Length<2||line.Length>2000){lines.Add(line);continue;}
    string cur="";
    foreach(string word in line.Split(' ')){
     string test=cur.Length==0?word:cur+" "+word;
     if(cur.Length>0&&word.Length>0){
      using(var trial=Outline(test,font,fs))if(trial.GetBounds().Width*sx>wrap*1.03){lines.Add(cur);cur=word;continue;}
     }
     cur=test;
    }
    lines.Add(cur);
   }
   double dy=5*h/3*(spacing>0?spacing:1),total=h+dy*(lines.Count-1);
   double top=align.Contains("Top")?0:align.Contains("Middle")?total/2:total;
   double co=Math.Cos(angle),si=Math.Sin(angle);
   Map m=t.Then(new Map{a=co,b=si,c=-si,d=co,x=at.X,y=at.Y});
   for(int i=0;i<lines.Count;i++){
    if(String.IsNullOrWhiteSpace(lines[i]))continue;
    using(var g=Outline(lines[i],font,fs)){
     var box=g.GetBounds();
     double dx=fit>0&&box.Width>0?fit/box.Width:sx;
     double start=-box.Left*dx-box.Width*dx*(align.Contains("Right")?1:align.Contains("Center")?.5:0);
     if(preview){
      var rect=new List<double>();
      double l=start+box.Left*dx,r=l+box.Width*dx,up=top-i*dy;
      m.Add(rect,l,up);m.Add(rect,r,up);m.Add(rect,r,up-h);m.Add(rect,l,up-h);
      rows.Add(new object[]{id,"LABEL",rect,lines[i],family,italic});
      continue;
     }
     g.Flatten(null,2.1f);
     var pts=g.PathPoints;var types=g.PathTypes;
     var rings=new List<object>();var ring=new List<double>();
     for(int j=0;j<pts.Length;j++){
      if((types[j]&7)==0&&ring.Count!=0){if(ring.Count>=6)rings.Add(Pack(ring));ring=new List<double>();}
      double y=(cap.Bottom-pts[j].Y)*sy;
      m.Add(ring,((mirror&2)!=0?-1:1)*(start+dx*pts[j].X+Math.Tan(slant)*y),((mirror&4)!=0?-1:1)*(top-h-i*dy+y));
     }
     if(ring.Count>=6)rings.Add(Pack(ring));
     if(rings.Count>0)rows.Add(new object[]{id,"GLYPH",rings,0});
    }
   }
  }
 }
 void Arrow(int id,Map t,CSMath.XYZ a,CSMath.XYZ b,double size){
  double x=b.X-a.X,y=b.Y-a.Y,l=Math.Sqrt(x*x+y*y);
  if(l<1e-8||size<=0)return;
  x*=size/l;y*=size/l;
  var p=new List<double>();
  t.Add(p,a.X,a.Y);t.Add(p,a.X+x-y*.17,a.Y+y+x*.17);t.Add(p,a.X+x+y*.17,a.Y+y-x*.17);
  rows.Add(new object[]{id,"GLYPH",new object[]{p},0});
 }
 void Multi(MultiLeader ml,Map t,int id,Layer source,int depth,Pen pen){
  var ctx=ml.ContextData;
  if(ctx==null)return;
  var pt=ctx.TextLocation;
  foreach(var root in ctx.LeaderRoots){
   var end=root.ConnectionPoint;
   foreach(var chain in root.Lines){
    var points=chain.Points.ToList();
    if(points.Count==0)continue;
    points.Add(end);
    var path=new List<double>();
    foreach(var v in points)t.Add(path,v.X,v.Y);
    Emit(id,"LINE",path);
    Arrow(id,t,points[0],points[1],ctx.ArrowheadSize);
   }
   var dir=root.Direction;
   var attach=dir.X<0?ctx.TextRightAttachment:ctx.TextLeftAttachment;
   double len=ml.EnableDogleg?root.LandingDistance:0;
   if(attach.ToString().Contains("Underline"))len=Math.Max(len,(pt.X-end.X)*dir.X+(pt.Y-end.Y)*dir.Y+ctx.LandingGap);
   var leg=new List<double>();
   t.Add(leg,end.X,end.Y);t.Add(leg,end.X+len*dir.X,end.Y+len*dir.Y);
   if(len>0)Emit(id,"LINE",leg);
  }
  if(ctx.HasContentsBlock&&ctx.BlockContent!=null){
   var loc=ctx.BlockContentLocation;var sc=ctx.BlockContentScale;
   double a=Math.Cos(ctx.BlockContentRotation),b=Math.Sin(ctx.BlockContentRotation);
   Block(ctx.BlockContent,source,depth+1,t.Then(new Map{a=a*sc.X,b=b*sc.X,c=-b*sc.Y,d=a*sc.Y,x=loc.X,y=loc.Y}),pen);
  }
  Letters(id,t,ctx.TextLabel,ctx.TextStyle,pt,ctx.TextRotation,ctx.TextHeight,"Top"+ctx.TextAlignment,ctx.TextStyle==null?1:ctx.TextStyle.Width,ctx.BoundaryWidth,spacing:ctx.LineSpacingFactor);
 }
 void Annotation(Entity ent,Layer source,int depth,Map t,Pen pen){
  int id=pen.index;
  if(ent is Dimension){
   var dim=(Dimension)ent;
   measurement=dim.Measurement.ToString("0.###");
   if(dim.Block==null||dim.Block.Entities.Count==0)dim.UpdateBlock();
   if(dim.Block!=null)Block(dim.Block,source,depth+1,t.Plane(dim.Normal,dim.DefinitionPoint.Z),pen);
  }else if(ent is MultiLeader)Multi((MultiLeader)ent,t,id,source,depth,pen);
  else if(ent is Leader){
   var leader=(Leader)ent;
   var text=leader.AssociatedAnnotation;
   if((text is MText||text is TextEntity)&&!text.IsInvisible&&text.Layer.IsOn&&((int)text.Layer.Flags&1)==0){
    var al=text.Layer.Name=="0"?source:text.Layer;
    Annotation(text,al,depth+1,t,Style(text,al,pen));
   }
   var path=new List<double>();
   foreach(var v in leader.Vertices)t.Add(path,v.X,v.Y);
   Emit(id,"LINE",path);
   if(leader.ArrowHeadEnabled&&leader.Vertices.Count>1)Arrow(id,t,leader.Vertices[0],leader.Vertices[1],leader.Style==null?2.5:leader.Style.ArrowSize*leader.Style.ScaleFactor);
  }else if(ent is MText){
   var mt=(MText)ent;
   Letters(id,t,mt.Value,mt.Style,mt.InsertPoint,mt.Rotation,mt.Height,mt.AttachmentPoint.ToString(),mt.Style==null?1:mt.Style.Width,mt.RectangleWidth);
  }else{
   var txt=(TextEntity)ent;
   if(ent is AttributeDefinition&&((int)((AttributeDefinition)ent).Flags&3)!=2)return;
   if(ent is AttributeEntity&&((int)((AttributeEntity)ent).Flags&1)!=0)return;
   string hor=txt.HorizontalAlignment.ToString(),vert=txt.VerticalAlignment.ToString();
   bool span=hor=="Aligned"||hor=="Fit";
   var anchor=span||hor=="Left"&&vert=="Baseline"?txt.InsertPoint:txt.AlignmentPoint;
   double x=txt.AlignmentPoint.X-txt.InsertPoint.X,y=txt.AlignmentPoint.Y-txt.InsertPoint.Y;
   Letters(id,t.Plane(txt.Normal,anchor.Z),txt.Value,txt.Style,anchor,span?Math.Atan2(y,x):txt.Rotation,txt.Height,hor=="Middle"?"MiddleCenter":vert+hor,txt.WidthFactor,0,txt.ObliqueAngle,(int)txt.Mirror,span?Math.Sqrt(x*x+y*y):0);
  }
 }


 void Add(Entity ent,Layer source,int depth,Map t,Pen pen){
  int layer=pen.index;
  string k=ent.ObjectName;
  dynamic e=ent;
  var p=new List<double>();
  if(ent is Dimension||ent is MultiLeader||ent is Leader||ent is MText||ent is TextEntity){
   Group(ent is Dimension?"dim":ent is Leader||ent is MultiLeader?"leader":"text",layer,()=>Annotation(ent,source,depth,t,pen));
   return;
  }
  if(ent is ACadSharp.Entities.Point){
   // Points inside a dimension block are construction markers.
   if(label==null){
    var pt=((ACadSharp.Entities.Point)ent).Location;
    t.Add(p,pt.X,pt.Y);
    rows.Add(new object[]{layer,"POINT",p,0});
   }
   return;
  }
  if(ent is Solid){
   var solid=(Solid)ent;
   foreach(var v in new[]{solid.FirstCorner,solid.SecondCorner,solid.FourthCorner,solid.ThirdCorner})t.Add(p,v.X,v.Y);
   rows.Add(new object[]{layer,label==null?"FILL":"GLYPH",new object[]{p},++serial});return;
  }
  if(ent is Insert){
   var ins=(Insert)ent;
   if(ins.Block==null||ins.Block.Name.StartsWith("*D"))return;
   var o=ins.Block.BlockEntity.BasePoint;
   double c=Math.Cos(ins.Rotation),s=Math.Sin(ins.Rotation);
   int nr=Math.Max(1,(int)ins.RowCount),nc=Math.Max(1,(int)ins.ColumnCount);
   if((long)nr*nc>3000000)throw new IOException("Слишком большой массив блоков");
   for(int i=0;i<nr;i++)for(int j=0;j<nc;j++){
    double u=j*ins.ColumnSpacing-o.X*ins.XScale,v=i*ins.RowSpacing-o.Y*ins.YScale;
    var m=new Map{a=c*ins.XScale,b=s*ins.XScale,c=-s*ins.YScale,d=c*ins.YScale,
     x=ins.InsertPoint.X+c*u-s*v,y=ins.InsertPoint.Y+s*u+c*v};
    Block(ins.Block,source,depth+1,t.Plane(ins.Normal,ins.InsertPoint.Z).Then(m),pen);
   }
   foreach(var attr in ins.Attributes)if(!attr.IsInvisible&&attr.Layer.IsOn){
    var al=attr.Layer.Name=="0"?source:attr.Layer;
    Capture(attr,al,depth+1,t,Style(attr,al,pen));
   }
   return;
  }
  if(ent is Hatch){
   var h=(Hatch)ent;
   int group=++serial;
   t=t.Plane(h.Normal,h.Elevation);
   var rings=new List<List<double>>();
   foreach(var loop in h.Paths){
    var ring=new List<double>();
    foreach(var v in loop.GetPoints(preview?5:256)){
     if(h.IsSolid)t.Add(ring,v.X,v.Y);
     else{ring.Add(v.X);ring.Add(v.Y);}
    }
    if(ring.Count>=6)rings.Add(ring);
   }
   if(rings.Count>0){
    if(h.IsSolid)rows.Add(new object[]{layer,"FILL",rings.Select(Pack).ToArray(),group});
    else if(!preview&&rings.Sum(r=>r.Count)>4096)rows.Add(new object[]{layer,"PAT",new object[0],group,
     h.Pattern.Lines.Select(a=>new object[]{a.Angle,a.BasePoint.X,a.BasePoint.Y,a.LineOffset,a.Shift,a.DashLengths.ToArray(),Scan48(rings,a.Angle,a.BasePoint.X,a.BasePoint.Y,a.LineOffset)}).ToArray(),
     new double[]{t.a,t.b,t.c,t.d,t.x,t.y}});
    else rows.Add(new object[]{layer,"PAT",rings.Select(Pack).ToArray(),group,
     h.Pattern.Lines.Select(a=>new object[]{a.Angle,a.BasePoint.X,a.BasePoint.Y,a.LineOffset,a.Shift,a.DashLengths.ToArray()}).ToArray(),
     new double[]{t.a,t.b,t.c,t.d,t.x,t.y}});
   }
   return;
  }
  if(ent is Wipeout){
   var w=(Wipeout)ent;
   foreach(var v in w.ClipBoundaryVertices){
    double x=v.X+.5,y=w.Size.Y-v.Y-.5;
    t.Add(p,w.InsertPoint.X+w.UVector.X*x+w.VVector.X*y,w.InsertPoint.Y+w.UVector.Y*x+w.VVector.Y*y);
   }
   if(p.Count==4){
    p.Clear();
    var corners=w.ClipBoundaryVertices.ToArray();
    foreach(int i in new[]{0,1,3,2}){
     double x=corners[i&1].X+.5,y=w.Size.Y-corners[i>>1].Y-.5;
     t.Add(p,w.InsertPoint.X+w.UVector.X*x+w.VVector.X*y,w.InsertPoint.Y+w.UVector.Y*x+w.VVector.Y*y);
    }
   }
  }else if(k=="LINE"){
   t.Add(p,e.StartPoint.X,e.StartPoint.Y);t.Add(p,e.EndPoint.X,e.EndPoint.Y);
  }else if(k=="ARC"||k=="CIRCLE"){
   var circle=(Circle)ent;
   t=t.Plane(circle.Normal,circle.Center.Z);
   var arc=ent as Arc;
   double start=arc==null?0:arc.StartAngle,sweep=arc==null?Tau:arc.EndAngle-start;
   if(sweep<=0)sweep+=Tau;
   int n=preview?Math.Max(4,(int)Math.Ceiling(24*sweep/Tau)):CurveSteps004(t,circle.Radius,sweep);
   for(int i=0;i<=n;i++){
    double a=start+sweep*i/n;
    t.Add(p,circle.Center.X+circle.Radius*Math.Cos(a),circle.Center.Y+circle.Radius*Math.Sin(a));
   }
   if(arc==null){p[p.Count-2]=p[0];p[p.Count-1]=p[1];}
  }else if(k=="LWPOLYLINE"||k=="POLYLINE"){
   if(k=="LWPOLYLINE")t=t.Plane(e.Normal,e.Elevation);
   var a=new List<double>();
   foreach(var v in e.Vertices){
    a.Add(v.Location.X);a.Add(v.Location.Y);
    double z=0;try{z=v.Bulge;}catch(Microsoft.CSharp.RuntimeBinder.RuntimeBinderException){}
    a.Add(z);
   }
   if(a.Count>=6&&e.IsClosed){a.Add(a[0]);a.Add(a[1]);a.Add(0);}
   for(int i=0;i<a.Count;i+=3){
    double x=a[i],y=a[i+1],b=a[i+2];
    t.Add(p,x,y);
    if(Math.Abs(b)<1e-10||i+3>=a.Count)continue;
    double dx=a[i+3]-x,dy=a[i+4]-y,f=(1/b-b)/4,u=dx/2-dy*f,v=dy/2+dx*f;
    double r=4*Math.Atan(b);
    int n=preview?(int)Math.Ceiling(Math.Abs(r)*16/Tau):CurveSteps004(t,Math.Sqrt(u*u+v*v),Math.Abs(r));
    for(int j=1;j<n;j++){
     double c=1-Math.Cos(r*j/n),s=Math.Sin(r*j/n);
     t.Add(p,x+u*c+v*s,y+v*c-u*s);
    }
   }
  }else if(k=="ELLIPSE"||k=="SPLINE"){
   if(ent is Spline){
    var sp=(Spline)ent;
    if(preview){
     foreach(var v in sp.ControlPoints.Count==0?sp.FitPoints:sp.ControlPoints)t.Add(p,v.X,v.Y);
     Emit(layer,k,p);return;
    }
    if(sp.ControlPoints.Count==0&&sp.FitPoints.Count>1){
     var copy=(Spline)sp.Clone();
     if(!copy.UpdateFromFitPoints(3)){Fit(sp,t,p);Emit(layer,k,p);return;}
     sp=copy;
    }
    foreach(var v in sp.PolygonalVertexes(512))t.Add(p,v.X,v.Y);
   }else foreach(var v in e.PolygonalVertexes(preview?16:512))t.Add(p,v.X,v.Y);
  }else{skipped++;return;}
  Emit(layer,k,p);
 }
 // Natural cubic through the fit points, chord-length parameter.
 void Fit(Spline sp,Map t,List<double> p){
  var pts=new List<CSMath.XYZ>();var h=new List<double>();
  foreach(var pt in sp.FitPoints){
   if(pts.Count>0){
    var a=pts[pts.Count-1];double dx=pt.X-a.X,dy=pt.Y-a.Y;
    double d=Math.Sqrt(dx*dx+dy*dy);if(d<1e-12)continue;h.Add(d);
   }
   pts.Add(pt);
  }
  int n=pts.Count;if(n<2)return;
  var c=new double[n];var x=new double[n];var y=new double[n];
  for(int i=1;i<n-1;i++){
   double a=h[i-1],b=h[i],z=2*(a+b)-a*c[i-1];
   c[i]=b/z;
   x[i]=(6*((pts[i+1].X-pts[i].X)/b-(pts[i].X-pts[i-1].X)/a)-a*x[i-1])/z;
   y[i]=(6*((pts[i+1].Y-pts[i].Y)/b-(pts[i].Y-pts[i-1].Y)/a)-a*y[i-1])/z;
  }
  for(int i=n-2;i>0;i--){x[i]-=c[i]*x[i+1];y[i]-=c[i]*y[i+1];}
  int steps=Math.Max(10,512/(n-1));
  for(int i=0;i<n-1;i++)for(int j=0;j<steps;j++){
   double b=(double)j/steps,a=1-b,m=h[i]*h[i]/6,u=(a*a*a-a)*m,v=(b*b*b-b)*m;
   t.Add(p,pts[i].X*a+pts[i+1].X*b+u*x[i]+v*x[i+1],pts[i].Y*a+pts[i+1].Y*b+u*y[i]+v*y[i+1]);
  }
  t.Add(p,pts[n-1].X,pts[n-1].Y);
 }
 static object Scan48(List<List<double>> rings,double angle,double ox,double oy,double pitch){
  // Same half-open intersection rule as the sheet renderer. Keep the 256-sample boundaries local.
  var hits=new Dictionary<long,List<double>>();
  if(pitch==0)return new object[0];
  double c=Math.Cos(angle),s=Math.Sin(angle);
  int total=0;
  foreach(var ring in rings){
   double u=0,v=0;
   for(int i=0;i<=ring.Count;i+=2){
    int index=i==ring.Count?0:i;
    double x=ring[index]-ox,y=ring[index+1]-oy,h=x*c+y*s,k=(y*c-x*s)/pitch;
    if(i>0&&v!=k){
     double lo=Math.Ceiling(Math.Min(v,k)),hi=Math.Ceiling(Math.Max(v,k));
     if(!(Math.Abs(lo)<9e15&&Math.Abs(hi)<9e15)||hi-lo>800000)throw new IOException("Проверьте шаг штриховки");
     for(long j=(long)lo;j<(long)hi;j++){
      if(++total>6000000)throw new IOException("Слишком плотная штриховка");
      List<double> row;
      if(!hits.TryGetValue(j,out row))hits[j]=row=new List<double>();
      row.Add(u+(h-u)*((j-v)/(k-v)));
     }
    }
    u=h;v=k;
   }
  }
  return hits.Select(pair=>new object[]{pair.Key,Pack(pair.Value)}).ToArray();
 }


 static object Pack(List<double> p){
  if(p.Count<4)return p;
  byte[] b=new byte[p.Count*8];Buffer.BlockCopy(p.ToArray(),0,b,0,b.Length);
  return Convert.ToBase64String(b);
 }
 readonly List<Action> replay=new List<Action>();
 readonly List<Action> replayNotes=new List<Action>();
 IEnumerable<Entity> Ordered(BlockRecord b){
  if(b.Entities.Count<500)return b.GetSortedEntities();
  var table=b.SortEntitiesTable;
  if(table==null)return b.Entities;
  var order=new Dictionary<ulong,ulong>();
  foreach(var z in table)if(z.Entity!=null)order[z.Entity.Handle]=z.SortHandle;
  return b.Entities.OrderBy(e=>{ulong k;return order.TryGetValue(e.Handle,out k)?k:e.Handle;});
 }
 void Capture(Entity ent,Layer layer,int depth,Map t,Pen pen){
  if(!preview||label!=null||ent is Insert){Add(ent,layer,depth,t,pen);return;}
  int a=rows.Count,b=notes.Count;
  Add(ent,layer,depth,t,pen);
  if(rows.Count==a&&notes.Count==b)return;
  Action replayOne=()=>Add(ent,layer,depth,t,pen);
  while(replay.Count<rows.Count)replay.Add(replayOne);
  while(replayNotes.Count<notes.Count)replayNotes.Add(replayOne);
 }
 int units;
 // Emit only the fixed four-field row shape directly. Geometry is still
 // the original base64 Float64 payload produced by Pack.
 static bool PackedRow427(object obj, System.Text.StringBuilder buf){
  var row=obj as object[];
  if(row==null||row.Length!=4||!(row[0] is int)||!(row[3] is int))return false;
  string kind=row[1] as string, data=row[2] as string;
  if(string.IsNullOrEmpty(kind)||data==null)return false;
  for(int k=0;k<kind.Length;k++)
   if(kind[k]<'A'||kind[k]>'Z')return false;
  buf.Append('[').Append((int)row[0]).Append(",\"").Append(kind).Append("\",\"")
     .Append(data).Append("\",").Append((int)row[3]).Append(']');
  return true;
 }

 public void Serve(bool dwg){
  using(var input=new BinaryReader(Console.OpenStandardInput()))
  using(var output=new BinaryWriter(new BufferedStream(Console.OpenStandardOutput(),262144))){
   int len=input.ReadInt32();
   preview=len>=(dwg?7000000:12000000);
   using(var stream=new MemoryStream(input.ReadBytes(len)))Load(stream,dwg);
   var j=new System.Web.Script.Serialization.JavaScriptSerializer{MaxJsonLength=int.MaxValue};
   var utf=new System.Text.UTF8Encoding(false);
   for(;;){
    var buf=new System.Text.StringBuilder();
    Action flush=()=>{
     if(buf.Length==0)return;
     var chunk=utf.GetBytes(buf.ToString());buf.Clear();
     output.Write(chunk.Length);output.Write(chunk);
    };
    Action<int,object> send=(id,obj)=>{
     buf.Append(id).Append('\t');
     if(!PackedRow427(obj,buf))j.Serialize(obj,buf);buf.Append('\n');
     if(buf.Length>=1500000)flush();
    };
    if(preview||!hasSelection){
     for(int i=0;i<rows.Count;i++)send(i+1,rows[i]);
     for(int i=0;i<notes.Count;i++)send(-i-1,notes[i]);
    }else{
     int n=input.ReadInt32();
     byte[] bytes=input.ReadBytes(checked(n*4));
     for(int i=0;i<n;i++){
      int id=BitConverter.ToInt32(bytes,i*4);
      try{
       if(id>0)replay[id-1]();else replayNotes[-id-1]();
       foreach(var row in rows)send(id,row);
       foreach(var note in notes)send(id,note);
      }catch(IOException){throw;}
      catch(Exception ex){if(failed++<6)Console.Error.WriteLine(ex.Message);}
      rows.Clear();notes.Clear();
     }
    }
    send(0,new object[]{units,skipped,failed,pens,preview});
    flush();output.Write(0);output.Flush();
    if(!preview)return;
    rows.Clear();notes.Clear();preview=false;hasSelection=true;count=0;
   }
  }
 }
 bool hasSelection;


 void Load(Stream s,bool dwg){
  CadDocument doc;
  if(dwg){using(var r=new DwgReader(s))doc=r.Read();}
  else{using(var r=new DxfReader(s))doc=r.Read();}
  global=doc.Header.LineTypeScale;Block(doc.ModelSpace,doc.Layers["0"],0,Map.Unit,null);
  units=(int)doc.Header.InsUnits;
 }
 public string Read(Stream s,bool dwg){
  Load(s,dwg);
  var j=new System.Web.Script.Serialization.JavaScriptSerializer();
  j.MaxJsonLength=int.MaxValue;
  return j.Serialize(new object[]{(int)units,skipped,rows,failed,pens,notes});
 }
}
