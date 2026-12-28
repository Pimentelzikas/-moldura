param([int]$ParentId)
# Pega o ícone que a própria janela usa (o mesmo da barra do Windows). Recebe o número da janela pela entrada.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class VitralIcone {
  [DllImport("user32.dll")] static extern IntPtr SendMessageTimeout(IntPtr h, uint msg, IntPtr w, IntPtr l, uint flags, uint ms, out IntPtr res);
  [DllImport("user32.dll", EntryPoint = "GetClassLongPtrW")] static extern IntPtr GetClassLongPtr(IntPtr h, int i);
  static IntPtr Ask(IntPtr h, int size) { IntPtr r; return SendMessageTimeout(h, 0x7F, (IntPtr)size, IntPtr.Zero, 2, 300, out r) == IntPtr.Zero ? IntPtr.Zero : r; }
  public static IntPtr Find(long window) {
    IntPtr h = (IntPtr)window, i = Ask(h, 1);
    if (i == IntPtr.Zero) i = GetClassLongPtr(h, -14);
    if (i == IntPtr.Zero) i = Ask(h, 2);
    if (i == IntPtr.Zero) i = GetClassLongPtr(h, -34);
    return i;
  }
}
'@
while ($null -ne ($line = [Console]::In.ReadLine())) {
  $id = $line.Trim()
  $png = '-'
  try {
    $icon = [VitralIcone]::Find([long]$id)
    if ($icon -ne [IntPtr]::Zero) {
      $bmp = [System.Drawing.Icon]::FromHandle($icon).ToBitmap()
      $mem = New-Object System.IO.MemoryStream
      $bmp.Save($mem, [System.Drawing.Imaging.ImageFormat]::Png)
      $png = [Convert]::ToBase64String($mem.ToArray())
      $bmp.Dispose(); $mem.Dispose()
    }
  } catch { [Console]::Error.WriteLine($_.Exception.Message) }
  [Console]::Out.WriteLine("$id $png")
  [Console]::Out.Flush()
  if ($ParentId -and -not (Get-Process -Id $ParentId -ErrorAction SilentlyContinue)) { break }
}
