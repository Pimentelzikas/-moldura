param([int]$ParentId)
# Lê e ajusta o volume de verdade do Windows (Core Audio). Recebe comandos pela entrada: get, set 40, mute.
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IVitralVolume {
  // a ordem segue a do Windows; os que não usamos ficam só para guardar o lugar
  void RegisterControlChangeNotify(IntPtr n); void UnregisterControlChangeNotify(IntPtr n); void GetChannelCount(out uint c);
  void SetMasterVolumeLevel(float db, ref Guid ctx); void SetMasterVolumeLevelScalar(float v, ref Guid ctx);
  void GetMasterVolumeLevel(out float db); void GetMasterVolumeLevelScalar(out float v);
  void SetChannelVolumeLevel(uint c, float db, ref Guid ctx); void SetChannelVolumeLevelScalar(uint c, float v, ref Guid ctx);
  void GetChannelVolumeLevel(uint c, out float db); void GetChannelVolumeLevelScalar(uint c, out float v);
  void SetMute([MarshalAs(UnmanagedType.Bool)] bool m, ref Guid ctx); void GetMute([MarshalAs(UnmanagedType.Bool)] out bool m);
}
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IVitralDevice { void Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IVitralDevices { void EnumAudioEndpoints(int flow, int mask, out IntPtr list); void GetDefaultAudioEndpoint(int flow, int role, out IVitralDevice dev); }
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] public class VitralEnumerator { }
public static class VitralSom {
  static IVitralVolume Get() {
    IVitralDevice dev; ((IVitralDevices)new VitralEnumerator()).GetDefaultAudioEndpoint(0, 1, out dev);
    Guid iid = typeof(IVitralVolume).GUID; object o; dev.Activate(ref iid, 23, IntPtr.Zero, out o);
    return (IVitralVolume)o;
  }
  public static string Run(string cmd, int value) {
    IVitralVolume v = Get(); Guid ctx = Guid.Empty;
    if (cmd == "set") { v.SetMasterVolumeLevelScalar(Math.Max(0, Math.Min(100, value)) / 100f, ref ctx); v.SetMute(false, ref ctx); }
    bool m; v.GetMute(out m);
    if (cmd == "mute") { m = !m; v.SetMute(m, ref ctx); }
    float level; v.GetMasterVolumeLevelScalar(out level);
    return (int)Math.Round(level * 100) + " " + (m ? 1 : 0);
  }
}
'@
while ($null -ne ($line = [Console]::In.ReadLine())) {
  $cmd, $value = $line.Trim().Split(' ')
  try { [Console]::Out.WriteLine([VitralSom]::Run($cmd, [int]$value)) }
  catch { [Console]::Out.WriteLine('erro'); [Console]::Error.WriteLine($_.Exception.Message) }
  [Console]::Out.Flush()
  if ($ParentId -and -not (Get-Process -Id $ParentId -ErrorAction SilentlyContinue)) { break }
}
