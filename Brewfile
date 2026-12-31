# temenos's dependencies, reconciled by Agent System's brew-dependencies setup step.

tap "openclaw/tap", trusted: true

brew "flock"
brew "gh"
brew "git"
brew "jq"
brew "openclaw/tap/gogcli"
brew "openssh"
brew "shellcheck"

if Hardware::CPU.arm?
  npm "sqlite-vec-darwin-arm64"
elsif Hardware::CPU.intel?
  npm "sqlite-vec-darwin-x64"
end
