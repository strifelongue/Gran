// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Windows.Forms;

sealed class Splash456 : Form {
    static Splash456 current;
    readonly Timer pulse = new Timer { Interval=33 };
    readonly System.Diagnostics.Stopwatch clock = System.Diagnostics.Stopwatch.StartNew();
    readonly Bitmap artwork;
    public static bool Active {get {return current!=null;}}
    protected override bool ShowWithoutActivation {get{return true;}}

    Splash456() {
        FormBorderStyle=FormBorderStyle.None;
        ShowInTaskbar=false;
        StartPosition=FormStartPosition.Manual;
        AutoScaleMode=AutoScaleMode.None;
        DoubleBuffered=true;
        BackColor=Color.FromArgb(6,23,45);
        var bounds=Screen.FromPoint(Cursor.Position).WorkingArea;
        int w;
        using(var dc=Graphics.FromHwnd(IntPtr.Zero)){
            w=(int)Math.Min(Math.Min(bounds.Width*.84,bounds.Height*1.52),Math.Min(1280,760*dc.DpiX/96));
        }
        ClientSize=new Size(w,w/2);
        Location=new Point(bounds.Left+(bounds.Width-w)/2,bounds.Top+(bounds.Height-Height)/2);
        using(var f=typeof(Splash456).Assembly.GetManifestResourceStream("splash.png"))
        using(var image=Image.FromStream(f))artwork=new Bitmap(image);
        pulse.Tick+=(s,e)=>{
            if(clock.ElapsedMilliseconds>8500){Finish();return;}
            Invalidate(new Rectangle(0,Height-4,Width,4));
        };
        KeyDown+=(s,e)=>{if(e.KeyCode==Keys.Escape)Finish();};
        MouseDown+=(s,e)=>Finish();
        FormClosed+=(s,e)=>{
            if(Owner!=null&&!Owner.IsDisposed)Owner.Opacity=1;
            current=null;
        };
    }
    protected override void OnPaint(PaintEventArgs e){
        var gc=e.Graphics;
        gc.InterpolationMode=InterpolationMode.HighQualityBicubic;
        gc.PixelOffsetMode=PixelOffsetMode.HighQuality;
        gc.DrawImage(artwork,ClientRectangle);
        double t=(clock.ElapsedMilliseconds%1350)/1350.0;
        using(var accent=new SolidBrush(Color.FromArgb(79,192,255)))
            gc.FillRectangle(accent,(int)((t*1.27-.27)*Width),Height-3,Width*27/100,3);
    }
    public static void Begin(){
        try{
            current=new Splash456();
            current.Show();
            current.Update();
            current.pulse.Start();
        }catch(Exception e){Diagnostic454.Error("splash",e);Finish();}
    }
    public static void Attach(Form main){
        if(current==null)return;
        current.Owner=main;
        current.BringToFront();
    }
    public static void Finish(){
        var window=current;
        if(window==null)return;
        current=null;
        if(window.Owner!=null&&!window.Owner.IsDisposed)window.Owner.Opacity=1;
        window.Dispose();
    }
    protected override void Dispose(bool disposing){
        if(disposing){
            pulse.Dispose();
            if(artwork!=null)artwork.Dispose();
        }
        base.Dispose(disposing);
    }
}
