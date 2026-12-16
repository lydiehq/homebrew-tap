cask "lydie" do
  arch arm: "arm64", intel: "x64"

  version "2.0.0-alpha.14"
  sha256 arm:   "a1427cfee16d17077fe170d533d7ebc325f4537c11bdf7704b675396f30470bf",
         intel: "42470d695c49b92d8e7f7b8d822d52b48ada4174d4e2071a5a7e0bc043511d2b"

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
