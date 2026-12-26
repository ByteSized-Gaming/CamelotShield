Add-Type -AssemblyName System.Drawing

$outputDirectory = Join-Path $PSScriptRoot "..\icons"
New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null

foreach ($size in 16, 32, 48, 128) {
    $bitmap = [System.Drawing.Bitmap]::new($size, $size)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.Clear([System.Drawing.Color]::Transparent)

    $scale = $size / 128.0
    $shieldPoints = [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new(64 * $scale, 7 * $scale),
        [System.Drawing.PointF]::new(113 * $scale, 25 * $scale),
        [System.Drawing.PointF]::new(106 * $scale, 82 * $scale),
        [System.Drawing.PointF]::new(89 * $scale, 105 * $scale),
        [System.Drawing.PointF]::new(64 * $scale, 121 * $scale),
        [System.Drawing.PointF]::new(39 * $scale, 105 * $scale),
        [System.Drawing.PointF]::new(22 * $scale, 82 * $scale),
        [System.Drawing.PointF]::new(15 * $scale, 25 * $scale)
    )

    $backgroundBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 18, 31, 45))
    $borderPen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(255, 217, 173, 82), [Math]::Max(1.5, 6 * $scale))
    $borderPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $graphics.FillPolygon($backgroundBrush, $shieldPoints)
    $graphics.DrawPolygon($borderPen, $shieldPoints)

    $diamondPoints = [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new(64 * $scale, 36 * $scale),
        [System.Drawing.PointF]::new(84 * $scale, 61 * $scale),
        [System.Drawing.PointF]::new(64 * $scale, 87 * $scale),
        [System.Drawing.PointF]::new(44 * $scale, 61 * $scale)
    )
    $diamondBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 231, 200, 121))
    $graphics.FillPolygon($diamondBrush, $diamondPoints)

    $path = Join-Path $outputDirectory "icon-$size.png"
    $bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)

    $diamondBrush.Dispose()
    $borderPen.Dispose()
    $backgroundBrush.Dispose()
    $graphics.Dispose()
    $bitmap.Dispose()
}
