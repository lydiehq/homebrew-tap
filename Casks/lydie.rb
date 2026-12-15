cask "lydie" do
  arch arm: "arm64", intel: "x64"

  version "2.0.0-alpha.13"
  sha256 arm:   "ba0a65b03f020a969f22bd240f812034bb420fcecfa93182e5488910fe737dbc",
         intel: "67d4a1ccb825208415c832094c313f083014199de821b033f2733737669af2e2"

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
  depends_on macos: :ventura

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
