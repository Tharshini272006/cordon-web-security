$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\.." )).Path
$frontendRoot = Join-Path $repoRoot "frontend"
$runtimeRoot = Join-Path $frontendRoot ".local-agentic-web-mvp"
$revision = "c1083748806d7c1d84fea06e85142630c39f73cb"
$repository = "https://github.com/cognizant-ai-labs/agentic-web.git"

if (Test-Path $runtimeRoot) {
  Write-Host "Refreshing the managed local Agentic Web checkout (local edits in this folder will be removed)."
  git -C $runtimeRoot fetch --depth 1 origin $revision
  if ($LASTEXITCODE -ne 0) { throw "Could not fetch the pinned Agentic Web revision." }
  git -C $runtimeRoot checkout --detach --force $revision
  if ($LASTEXITCODE -ne 0) { throw "Could not check out the pinned Agentic Web revision." }
  git -C $runtimeRoot clean -fdx
  if ($LASTEXITCODE -ne 0) { throw "Could not clean the managed Agentic Web checkout." }
} else {
  git clone --filter=blob:none --sparse --no-checkout $repository $runtimeRoot
  if ($LASTEXITCODE -ne 0) { throw "Could not clone Agentic Web." }
  git -C $runtimeRoot fetch --depth 1 origin $revision
  if ($LASTEXITCODE -ne 0) { throw "Could not fetch the pinned Agentic Web revision." }
  git -C $runtimeRoot checkout --detach $revision
  if ($LASTEXITCODE -ne 0) { throw "Could not check out the pinned Agentic Web revision." }
}

git -C $runtimeRoot sparse-checkout set examples/guesthouse_agentified examples/harbor_tours_agentified skills/agentify-website/runtime skills/agentify-website/scripts skills/agentify-website/templates
if ($LASTEXITCODE -ne 0) { throw "Could not select the guesthouse runtime files." }

$runtimePatch = Join-Path $frontendRoot "src\lib\trust-gate\agentic-web-runtime.patch"
git -C $runtimeRoot apply --check $runtimePatch
if ($LASTEXITCODE -ne 0) { throw "The CORDON runtime patch does not apply to the pinned Agentic Web revision." }
git -C $runtimeRoot apply $runtimePatch
if ($LASTEXITCODE -ne 0) { throw "Could not apply the CORDON runtime patch." }

node (Join-Path $PSScriptRoot "prepare-agentic-web-mvp.mjs") $runtimeRoot
if ($LASTEXITCODE -ne 0) { throw "Could not prepare the controlled local Agentic Web peers." }

Write-Host ""
Write-Host "Setup complete. The runtime checkout is at $runtimeRoot"
Write-Host "The two peer sites are explicitly controlled local scenarios; they are not external production agents."
Write-Host "Run .\frontend\scripts\start-agentic-web-mvp.ps1 to launch the local system."
