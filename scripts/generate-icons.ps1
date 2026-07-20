Add-Type -AssemblyName System.Drawing
$projectRoot = Split-Path -Parent $PSScriptRoot
$webIconsDir = Join-Path $projectRoot "assets\icons"
$extIconsDir = Join-Path $projectRoot "chrome-extension\icons"

New-Item -ItemType Directory -Path $webIconsDir -Force | Out-Null
New-Item -ItemType Directory -Path $extIconsDir -Force | Out-Null

function New-MacIcon {
    param(
        [int]$Size,
        [string]$OutputPath
    )
    $bmp = [System.Drawing.Bitmap]::new($Size, $Size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    
    # Fondo transparente real
    $g.Clear([System.Drawing.Color]::Transparent)

    # Coordenadas del Squircle de macOS
    $pad = [Math]::Max(1, [int]($Size * 0.05))
    $bgRect = [System.Drawing.Rectangle]::new(
        [int]$pad,
        [int]$pad,
        [int]($Size - (2 * $pad)),
        [int]($Size - (2 * $pad))
    )
    
    # 22.5% es el radio estándar de redondeo en iconos de Apple
    $radius = [Math]::Max(2, [int]($bgRect.Width * 0.225))
    
    $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $x = $bgRect.X
    $y = $bgRect.Y
    $w = $bgRect.Width
    $h = $bgRect.Height

    $path.AddArc($x, $y, $radius * 2, $radius * 2, 180, 90)
    $path.AddArc($x + $w - ($radius * 2), $y, $radius * 2, $radius * 2, 270, 90)
    $path.AddArc($x + $w - ($radius * 2), $y + $h - ($radius * 2), $radius * 2, $radius * 2, 0, 90)
    $path.AddArc($x, $y + $h - ($radius * 2), $radius * 2, $radius * 2, 90, 90)
    $path.CloseFigure()

    # Gradiente Azul de macOS (#5AC8FA a #007AFF)
    $colorTop = [System.Drawing.Color]::FromArgb(255, 90, 200, 250)
    $colorBottom = [System.Drawing.Color]::FromArgb(255, 0, 122, 255)
    $gradBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new($bgRect, $colorTop, $colorBottom, [System.Drawing.Drawing2D.LinearGradientMode]::Vertical)
    
    $g.FillPath($gradBrush, $path)

    # Dibujar un calendario / checklist interno estilo minimalista
    $calWidth = [int]($Size * 0.55)
    $calHeight = [int]($Size * 0.55)
    $calX = [int](($Size - $calWidth) / 2)
    $calY = [int](($Size - $calHeight) / 2) + [int]($Size * 0.04)
    $calRadius = [Math]::Max(1, [int]($calWidth * 0.15))
    
    $calPath = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $calPath.AddArc($calX, $calY, $calRadius * 2, $calRadius * 2, 180, 90)
    $calPath.AddArc($calX + $calWidth - ($calRadius * 2), $calY, $calRadius * 2, $calRadius * 2, 270, 90)
    $calPath.AddArc($calX + $calWidth - ($calRadius * 2), $calY + $calHeight - ($calRadius * 2), $calRadius * 2, $calRadius * 2, 0, 90)
    $calPath.AddArc($calX, $calY + $calHeight - ($calRadius * 2), $calRadius * 2, $calRadius * 2, 90, 90)
    $calPath.CloseFigure()

    $whiteBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::White)
    $g.FillPath($whiteBrush, $calPath)

    # Línea divisoria del header del calendario (usa el color base para simular recorte)
    $headerLineY = $calY + [int]($calHeight * 0.28)
    $headerPen = [System.Drawing.Pen]::new($colorBottom, [single][Math]::Max(1, $Size / 20))
    $g.DrawLine($headerPen, $calX, $headerLineY, $calX + $calWidth, $headerLineY)

    # Dibujar un punto/check dentro
    $dotSize = [Math]::Max(2, [int]($Size * 0.12))
    $dotX = $calX + [int]($calWidth * 0.2)
    $dotY = $headerLineY + [int]($calHeight * 0.15)
    $g.FillEllipse($gradBrush, $dotX, $dotY, $dotSize, $dotSize)

    # Línea al lado del punto (simula una tarea)
    $linePen = [System.Drawing.Pen]::new($colorBottom, [single][Math]::Max(1, $Size / 25))
    $lineStartX = $dotX + $dotSize + [int]($Size * 0.04)
    $lineEndX = $calX + $calWidth - [int]($calWidth * 0.2)
    $lineY = $dotY + [int]($dotSize / 2)
    $g.DrawLine($linePen, $lineStartX, $lineY, $lineEndX, $lineY)

    $bmp.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)

    # Liberar recursos en memoria
    $linePen.Dispose()
    $headerPen.Dispose()
    $whiteBrush.Dispose()
    $calPath.Dispose()
    $gradBrush.Dispose()
    $path.Dispose()
    $g.Dispose()
    $bmp.Dispose()
}

$sizes = @(16, 32, 48, 128)
foreach ($size in $sizes) {
    New-MacIcon -Size $size -OutputPath (Join-Path $webIconsDir "book-$size.png")
    New-MacIcon -Size $size -OutputPath (Join-Path $extIconsDir "book-$size.png")
}
Copy-Item -Path (Join-Path $webIconsDir "book-32.png") -Destination (Join-Path $webIconsDir "favicon.png") -Force
Write-Output "Iconos Apple-style generados con éxito."