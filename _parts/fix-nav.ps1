$root = "C:\Users\JACK\Videos\NexusOX-Site-Local - Copy"
$origNav = [System.IO.File]::ReadAllText("$root\_parts\orig-nav.html", [System.Text.Encoding]::UTF8)
$origFooter = [System.IO.File]::ReadAllText("$root\_parts\orig-footer.html", [System.Text.Encoding]::UTF8)

function Convert-Paths($html, $prefix) {
    $result = [regex]::Replace($html, 'href="/([^"]*)"', {
        param($m)
        $path = $m.Groups[1].Value
        if($path -eq "") { return 'href="' + $prefix + 'index.html"' }
        return 'href="' + $prefix + $path + '"'
    })
    $result = $result.Replace(' w--current', '')
    $result = $result.Replace(' aria-current="page"', '')
    return $result
}

$htmlFiles = Get-ChildItem $root -Recurse -Filter "index.html" | Where-Object { 
    $_.FullName -ne "$root\index.html" -and $_.FullName -notmatch '\\_parts\\' 
}

$fixed = 0
foreach($f in $htmlFiles) {
    $content = [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8)
    $original = $content
    
    $relPath = $f.FullName.Substring($root.Length + 1)
    $depth = ($relPath -split '\\').Count - 1
    $prefix = "../" * $depth
    
    $newNav = Convert-Paths $origNav $prefix
    $newFooter = Convert-Paths $origFooter $prefix
    
    $navStart = $content.IndexOf('<!-- ============ NAVIGATION ============ -->')
    $navEnd = $content.IndexOf('<!-- ============ /NAVIGATION ============ -->') + 39
    if($navStart -ge 0 -and $navEnd -gt 39) {
        $content = $content.Substring(0, $navStart) + "<!-- ============ NAVIGATION ============ -->`n" + $newNav + "`n<!-- ============ /NAVIGATION ============ -->" + $content.Substring($navEnd)
    }
    
    $footerStart = $content.IndexOf('<!-- ============ FOOTER ============ -->')
    $footerEnd = $content.IndexOf('<!-- ============ /FOOTER ============ -->') + 38
    if($footerStart -ge 0 -and $footerEnd -gt 38) {
        $content = $content.Substring(0, $footerStart) + "<!-- ============ FOOTER ============ -->`n" + $newFooter + "`n<!-- ============ /FOOTER ============ -->" + $content.Substring($footerEnd)
    }
    
    if($content -ne $original) {
        [System.IO.File]::WriteAllText($f.FullName, $content, (New-Object System.Text.UTF8Encoding($false)))
        $fixed++
    }
}
Write-Host "Updated nav/footer in $fixed files"