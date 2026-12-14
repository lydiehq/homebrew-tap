cask "lydie" do
  arch arm: "arm64", intel: "x64"

  version "2.0.0-alpha.11"
  sha256 arm:   "f1be4143b19541300c95f5e258d88253789e59be780532a043c2ae3bfea761c3",
         intel: "3f3afca57494b02cfa8f939a4bc997d5e06f409d8d7b1df0d09c72a0626bb40b"

  url "https://github.com/lydiehq/lydie/releases/download/v#{version}/Lydie-#{version}-#{arch}.dmg",
      verified: "github.com/lydiehq/lydie/"
  name "Lydie"
  desc "Notes, documents and databases in a folder of Markdown files or in the cloud"
  homepage "https://lydie.co/"

  livecheck do
    url :url
    regex(/^v?(\d+(?:\.\d+)+(?:-[a-z]+\.\d+)?)$/i)
    strategy :github_releases do |json, regex|
      json.map do |release|
        next if release["draft"]

        release["tag_name"]&.[](regex, 1)
      end
    end
  end

  auto_updates true
  depends_on macos: ">= :ventura"

  app "Lydie.app"

  zap trash: [
    "~/Library/Application Support/Lydie",
    "~/Library/Caches/@lydiedesktop-updater",
    "~/Library/Caches/co.lydie.app",
    "~/Library/Caches/co.lydie.app.ShipIt",
    "~/Library/Caches/Lydie",
    "~/Library/HTTPStorages/co.lydie.app",
    "~/Library/Preferences/co.lydie.app.plist",
    "~/Library/Saved Application State/co.lydie.app.savedState",
  ]
end
