# Vigia: se a Moldura fechar ou travar com a barra do Windows escondida, devolve a barra.
param([int]$ParentId, [string]$Mark)
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
public static class MolduraBarra {
  [StructLayout(LayoutKind.Sequential)] public struct APPBARDATA { public uint cbSize; public IntPtr hWnd; public uint uCallbackMessage; public uint uEdge; public int l, t, r, b; public IntPtr lParam; }
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr p, IntPtr a, string c, string n);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int n);
  [DllImport("shell32.dll")] static extern IntPtr SHAppBarMessage(uint m, ref APPBARDATA d);
  public static void Restore(bool autoHide) {
    foreach (var cls in new[] { "Shell_TrayWnd", "Shell_SecondaryTrayWnd" }) {
      IntPtr h = IntPtr.Zero;
      while ((h = FindWindowEx(IntPtr.Zero, h, cls, null)) != IntPtr.Zero) {
        if (cls == "Shell_TrayWnd") { var d = new APPBARDATA(); d.cbSize = (uint)Marshal.SizeOf(d); d.hWnd = h; d.lParam = (IntPtr)(autoHide ? 1 : 2); SHAppBarMessage(10, ref d); }
        ShowWindow(h, 5);
      }
    }
  }
}
'@
Wait-Process -Id $ParentId -ErrorAction SilentlyContinue
# Fechamento normal: a própria Moldura já devolveu a barra e apagou a marca.
if (Test-Path -LiteralPath $Mark) {
  [MolduraBarra]::Restore((Get-Content -LiteralPath $Mark -Raw).Trim() -eq '1')
  Remove-Item -LiteralPath $Mark -Force -ErrorAction SilentlyContinue
}
