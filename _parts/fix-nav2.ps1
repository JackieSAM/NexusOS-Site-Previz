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
    
    # Replace nav: find <nav ...>...</nav> (first occurrence)
    $navMatch = [regex]::Match($content, '(?s)<nav\b.*?</nav>')
    if($navMatch.Success) {
        $content = $content.Substring(0, $navMatch.Index) + $newNav + $content.Substring($navMatch.Index + $navMatch.Length)
    }
    
    # Replace footer: find <footer ...>...</footer> (last occurrence)
    $footerMatches = [regex]::Matches($content, '(?s)<footer\b.*?</footer>')
    if($footerMatches.Count -gt 0) {
        $lastFooter = $footerMatches[$footerMatches.Count - 1]
        $content = $content.Substring(0, $lastFooter.Index) + $newFooter + $content.Substring($lastFooter.Index + $lastFooter.Length)
    }
    
    if($content -ne $original) {
        [System.IO.File]::WriteAllText($f.FullName, $content, (New-Object System.Text.UTF8Encoding($false)))
        $fixed++
        Write-Host "Fixed: $relPath (depth=$depth, prefix=$prefix)"
    }
}
Write-Host ""
Write-Host "Total updated: $fixed files"