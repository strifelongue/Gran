# SPDX-License-Identifier: GPL-3.0-only
"""Small, self-contained placement and unit fixtures for the import workers."""
from pathlib import Path
import struct,zlib
out=Path('build/fixtures10')
out.mkdir(exist_ok=True,parents=True)
points=[0.,0.,0., 40.,0.,0.,40.,20.,0.,0.,20.,0.,0.,0.,10.,40.,0.,10.,40.,20.,10.,0.,20.,10.]
faces=[0,3,2,-2,4,5,6,-8,0,1,5,-5,1,2,6,-6,2,3,7,-7,3,0,4,-8]
def node(k,*values,children=()):return (k,values,children)
def props(*a):return node('Properties70',children=a)
def pos(x,y,z):return props(node('P','Lcl Translation','Lcl Translation','','A',float(x),float(y),float(z)))
objects=[node('Geometry',100,'Geometry::Box','Mesh',children=[node('Vertices',points),node('PolygonVertexIndex',faces)]),
 node('Model',200,'Model::Rack','Null',children=[pos(100,0,0)])]
con=[node('C','OO',200,0)]
for j,name in enumerate(['Base','Clamp','Clamp']):
 objects.append(node('Model',201+j,'Model::'+name,'Mesh',children=[pos(0,20*j,0)]))
 con.extend([node('C','OO',100,201+j),node('C','OO',201+j,200)])
tree=[node('FBXHeaderExtension',children=[node('FBXVersion',7400)]),
 node('GlobalSettings',children=[props(node('P','UpAxis','int','Integer','',2),node('P','UpAxisSign','int','Integer','',1),node('P','UnitScaleFactor','double','Number','',0.1))]),
 node('Objects',children=objects),node('Connections',children=con)]
def ascii_node(n,d=0):
 k,values,children=n
 p='\t'*d
 if values and isinstance(values[0],list):
  return p+k+': *'+str(len(values[0]))+' {\n'+p+'\ta: '+','.join(map(str,values[0]))+'\n'+p+'}\n'
 s=p+k+': '+', '.join(('"'+v+'"') if isinstance(v,str) else str(v) for v in values)
 if children:s=s.rstrip()+' {\n'+''.join(ascii_node(c,d+1) for c in children)+p+'}'
 return s+'\n'
(out/'rack-ascii.fbx').write_text('; FBX 7.4.0 project file\n'+''.join(map(ascii_node,tree)),'utf8')
pack=struct.pack
def binary(v):
 if isinstance(v,str):
  s=v.encode();return b'S'+pack('<I',len(s))+s
 if isinstance(v,list):
  code='i' if isinstance(v[0],int) else 'd'
  a=zlib.compress(pack('<'+str(len(v))+code,*v))
  return code.encode()+pack('<III',len(v),1,len(a))+a
 return b'I'+pack('<i',v) if isinstance(v,int) else b'D'+pack('<d',v)
def encode(n,start):
 k,values,children=n
 vals=b''.join(map(binary,values))
 body=k.encode()+vals
 for c in children:body+=encode(c,start+13+len(body))
 if children:body+=bytes(13)
 return pack('<IIIB',start+13+len(body),len(values),len(vals),len(k))+body
a=b'Kaydara FBX Binary  \x00\x1a\x00'+pack('<I',7400)
for n in tree:a+=encode(n,len(a))
(out/'rack-binary.fbx').write_bytes(a+bytes(256))
s="""ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('ViewDefinition [CoordinationView]'),'2;1');
FILE_NAME('Rack.ifc','2026-01-01T00:00:00',('Gran'),('Gran'),'Gran','Gran','');
FILE_SCHEMA(('IFC4'));
ENDSEC;
DATA;
#1=IFCCARTESIANPOINT((0.,0.,0.));
#2=IFCAXIS2PLACEMENT3D(#1,$,$);
#3=IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-5,#2,$);
#4=IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.);
#5=IFCUNITASSIGNMENT((#4));
#6=IFCPROJECT('0abcABCD12345678901234',$,'Rack',$,$,$,$,(#3),#5);
#7=IFCDIRECTION((0.,0.,1.));
#15=IFCCARTESIANPOINT((0.,0.));
#16=IFCAXIS2PLACEMENT2D(#15,$);
#8=IFCRECTANGLEPROFILEDEF(.AREA.,$,#16,40.,20.);
#9=IFCEXTRUDEDAREASOLID(#8,#2,#7,10.);
#10=IFCSHAPEREPRESENTATION(#3,'Body','SweptSolid',(#9));
#11=IFCPRODUCTDEFINITIONSHAPE($,$,(#10));
#12=IFCCARTESIANPOINT((100.,0.,0.));
#13=IFCAXIS2PLACEMENT3D(#12,$,$);
#14=IFCLOCALPLACEMENT($,#13);
"""
for j,name in enumerate(['Base','Clamp','Clamp']):
 i=20+4*j
 s+=f"""#{i}=IFCCARTESIANPOINT((0.,{20*j}.,0.));
#{i+1}=IFCAXIS2PLACEMENT3D(#{i},$,$);
#{i+2}=IFCLOCALPLACEMENT(#14,#{i+1});
#{i+3}=IFCPLATE('0abcABCD1234567890123{j}',$,'{name}',$,$,#{i+2},#11,$,.NOTDEFINED.);
"""
(out/'rack.ifc').write_text(s+'ENDSEC;\nEND-ISO-10303-21;\n','utf8')