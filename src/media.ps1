param([int]$ParentId)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); if (-not $t.Wait(4000)) { throw 'tempo' }; $t.Result }
$mgrT = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$propT = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime]
$mgr = Await ($mgrT::RequestAsync()) $mgrT
$last = ''
while (Get-Process -Id $ParentId -ErrorAction SilentlyContinue) {
  $o = @{ title = ''; artist = ''; playing = $false }
  try {
    $s = $mgr.GetCurrentSession()
    if ($s) {
      $p = Await ($s.TryGetMediaPropertiesAsync()) $propT
      $o = @{ title = [string]$p.Title; artist = [string]$p.Artist; playing = ($s.GetPlaybackInfo().PlaybackStatus.ToString() -eq 'Playing') }
    }
  } catch { }
  $j = ConvertTo-Json $o -Compress
  if ($j -ne $last) { $last = $j; [Console]::Out.WriteLine([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($j))); [Console]::Out.Flush() }
  Start-Sleep -Milliseconds 1500
}
