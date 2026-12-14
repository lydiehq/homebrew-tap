cask "lydie" do
  arch arm: "arm64", intel: "x64"

  version "2.0.0-alpha.10"
  sha256 arm:   "57807423c3d6b4dac3978a7333867f79f23f14d9ed8574ce821fa59af7906d37",
         intel: "8197bbd1c33a24b4799f2647f3709a5cb2385c0b3ff9ec158174cfd5bad112dc"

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
