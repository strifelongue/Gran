// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
using System;
using System.Drawing;
using System.Windows.Forms;
using System.Drawing.Drawing2D;

sealed class Strip442:Control {
    readonly Workbench442 host;
    readonly Font label=new Font("Segoe UI",9f);
    readonly Font active=new Font("Segoe UI Semibold",9f);
    int first,over=-1;
    const int Plus=-2,Folder=-3,Back=-4,Forward=-5,Upgrade=-6;
    int UpdateWidth{get{return host.Available==null?SizeB:Math.Max(U(90),TextRenderer.MeasureText(host.Available,active).Width+U(48));}}
    int U(int px){return (int)Math.Round(px*Font.Height/13.0);}
    int SizeB{get{return Height;}}
    int Space{get{return Math.Max(1,Width-4*SizeB-U(12)-UpdateWidth);}}
    int Count{get{return Math.Max(1,Math.Min(host.Docs.Count,Space/U(138)));}}
    int SizeT{get{return Math.Min(Space/Count,U(230));}}
    int Start{get{return U(6);}}
    int EndTabs{get{return Start+SizeT*Count;}}
    public Strip442(Workbench442 parent){
        host=parent;Dock=DockStyle.Top;Height=U(35);DoubleBuffered=true;
        BackColor=Color.FromArgb(25,41,59);ResizeRedraw=true;TabStop=false;
        SetStyle(ControlStyles.Selectable,false);
    }
    protected override void Dispose(bool disposing){
        if(disposing){label.Dispose();active.Dispose();}
        base.Dispose(disposing);
    }
    public void Reveal(){
        int index=host.Docs.IndexOf(host.Current);
        first=Math.Max(0,Math.Min(Math.Max(0,host.Docs.Count-Count),Math.Max(index-Count+1,Math.Min(first,index))));
        Invalidate();
    }
    protected override void OnResize(EventArgs e){base.OnResize(e);if(host!=null)Reveal();}
    Rectangle Tab(int i){return new Rectangle(Start+(i-first)*SizeT,U(4),SizeT-U(2),Height-U(4));}
    Rectangle Button(int code){
        if(code==Upgrade)return new Rectangle(Width-UpdateWidth,0,UpdateWidth,Height);
        int x=code==Plus?EndTabs:code==Folder?EndTabs+SizeB:code==Back?Width-UpdateWidth-2*SizeB:Width-UpdateWidth-SizeB;
        return new Rectangle(x,0,SizeB,Height);
    }
    int Hit(Point pt){
        if(!ClientRectangle.Contains(pt))return -1;
        if(Button(Upgrade).Contains(pt))return Upgrade;
        if(Button(Plus).Contains(pt))return Plus;
        if(Button(Folder).Contains(pt))return Folder;
        if(host.Docs.Count>Count){
            if(Button(Back).Contains(pt))return Back;
            if(Button(Forward).Contains(pt))return Forward;
        }
        for(int i=first;i<first+Count&&i<host.Docs.Count;i++){
            var rect=Tab(i);
            if(rect.Contains(pt))return 2*i+(pt.X>rect.Right-U(26)?1:0);
        }
        return -1;
    }
    public string Help451(Point pt){
        int id=Hit(pt);
        switch(id){
            case Upgrade:return "nativeUpdate";
            case Plus:return "nativeNew";
            case Folder:return "nativeOpen";
            case Back:return "nativeBack";
            case Forward:return "nativeNext";
            default:return id<0?"":(id%2==1?"nativeClose":"nativeTab");
        }
    }
    protected override void OnMouseMove(MouseEventArgs e){
        int hit=Hit(e.Location);
        if(over==hit)return;
        over=hit;Invalidate();
Cursor=hit==-1?Cursors.Default:Cursors.Hand;
        string path="";
        if(hit>=0&&hit%2==0){
            var t=host.Docs[hit/2];
            path=(t.File442??t.Label442)+(t.Info.dirty?"\nЕсть несохранённые изменения":"");
        }
        Notify452(Help451(e.Location),e.X,path);
    }
    async void Notify452(string key="",int x=0,string detail=""){
        var tab=host.Current;
        if(tab==null||tab.IsDisposed||!tab.Loaded442.IsCompleted||host.IsDisposed)return;
        var json=new System.Web.Script.Serialization.JavaScriptSerializer();
        var args=json.Serialize(new{key=key,x=x/(double)Math.Max(Width,1),detail=detail});
        try{await tab.Eval442("window.stripTip452?.("+args+")");}
        catch(InvalidOperationException){}
        catch(System.Runtime.InteropServices.COMException){}
    }
    protected override void OnMouseLeave(EventArgs e){over=-1;Notify452();Invalidate();}
    protected override void OnMouseDown(MouseEventArgs e){
        int id=Hit(e.Location);Notify452();

        if(e.Button==MouseButtons.Middle&&id>=0){host.Close442(host.Docs[id/2]);return;}
        if(e.Button!=MouseButtons.Left)return;
        if(id==Upgrade)host.UpdateDialog();
        else if(id==Plus)host.Command442(host.Current,"new");
        else if(id==Folder)host.Command442(host.Current,"pick");
        else if(id==Back||id==Forward)host.Step442(id==Back?-1:1);
        else if(id>=0){if(id%2==1)host.Close442(host.Docs[id/2]);else host.Activate442(host.Docs[id/2]);}
    }
    protected override void OnPaint(PaintEventArgs e){
        var g=e.Graphics;g.SmoothingMode=SmoothingMode.AntiAlias;
        Color pale=Color.FromArgb(204,222,239),blue=Color.FromArgb(21,117,210);
        using(var hover=new SolidBrush(Color.FromArgb(57,81,106)))
        using(var idle=new SolidBrush(Color.FromArgb(37,56,78)))
        using(var accent=new SolidBrush(blue)){
            for(int i=first;i<first+Count&&i<host.Docs.Count;i++){
                var t=host.Docs[i];var r=Tab(i);
                bool selected=host.Current==t,hot=over==i*2||over==i*2+1;
                Color ink=selected?Color.FromArgb(24,52,81):pale;
                g.FillRectangle(selected?Brushes.WhiteSmoke:hot?hover:idle,r);
                if(selected)g.FillRectangle(accent,r.X,r.Y,r.Width,U(3));
                int x=r.Left+U(15),y=r.Top+r.Height/2;
                using(var pen=new Pen(selected?blue:pale,1.4f)){
                    g.DrawRectangle(pen,x-U(5),y-U(6),U(10),U(12));
                    g.DrawLine(pen,x-U(2),y-U(2),x+U(2),y-U(2));
                    g.DrawLine(pen,x-U(2),y+U(2),x+U(2),y+U(2));
                }
                var text=new Rectangle(r.X+U(26),r.Y,r.Width-U(66),r.Height);
                TextRenderer.DrawText(g,t.Label442,selected?active:label,text,ink,TextFormatFlags.VerticalCenter|TextFormatFlags.SingleLine|TextFormatFlags.NoPrefix|TextFormatFlags.EndEllipsis);
                if(t.Info.dirty)g.FillEllipse(Brushes.DarkOrange,r.Right-U(36),y-U(3),U(7),U(7));
                x=r.Right-U(14);
                if(over==2*i+1)g.FillEllipse(selected?Brushes.Gainsboro:idle,x-U(9),y-U(9),U(18),U(18));
                using(var p=new Pen(ink,1.4f)){
                    int d=U(4);g.DrawLine(p,x-d,y-d,x+d,y+d);g.DrawLine(p,x-d,y+d,x+d,y-d);
                }
            }
            var zone=Button(Upgrade);
            bool newer=host.Available!=null;
            if(newer||over==Upgrade)g.FillRectangle(over==Upgrade?hover:accent,zone);
            int cx=zone.Left+SizeB/2,cy=Height/2;
            using(var arrow=new Pen(newer?Color.White:pale,U(2))){
                arrow.StartCap=arrow.EndCap=LineCap.Round;
                g.DrawLine(arrow,cx,cy-U(8),cx,cy+U(2));
                g.DrawLines(arrow,new[]{new Point(cx-U(5),cy-U(2)),new Point(cx,cy+U(3)),new Point(cx+U(5),cy-U(2))});
                g.DrawLine(arrow,cx-U(6),cy+U(7),cx+U(6),cy+U(7));
            }
            if(newer){
                g.FillEllipse(Brushes.Orange,cx+U(6),cy-U(12),U(6),U(6));
                TextRenderer.DrawText(g,host.Available,active,new Rectangle(zone.Left+SizeB,0,zone.Width-SizeB,Height),Color.White,TextFormatFlags.VerticalCenter|TextFormatFlags.SingleLine);
            }
            using(var p=new Pen(pale,1.6f)){
                for(int id=Plus;id>=(host.Docs.Count>Count?Forward:Folder);id--){
                    var r=Button(id);if(over==id)g.FillRectangle(hover,r);
                    int x=r.X+r.Width/2,y=r.Height/2,d=U(6);
                    if(id==Plus){g.DrawLine(p,x-d,y,x+d,y);g.DrawLine(p,x,y-d,x,y+d);}
                    else if(id==Folder){
                        g.DrawPolygon(p,new[]{new Point(x-d,y-d),new Point(x-1,y-d),new Point(x+2,y-d+3),new Point(x+d,y-d+3),new Point(x+d,y+d),new Point(x-d,y+d)});
                        g.DrawLine(p,x-d,y-1,x+d,y-1);
                    }else{
                        int k=id==Back?1:-1;g.DrawLines(p,new[]{new Point(x+k*3,y-d),new Point(x-k*3,y),new Point(x+k*3,y+d)});
                    }
                }
            }
        }
    }
}
