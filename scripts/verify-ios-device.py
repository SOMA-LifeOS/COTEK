"""Select the unsigned device IPA from a clean Public build. Never export the workspace."""
from pathlib import Path, PurePosixPath
from plistlib import loads
import shutil
import sys
import zipfile


def require(condition, message):
    if not condition:
        raise ValueError(message)


def verify(apple: Path, output: Path):
    archives = list(apple.rglob("*.ipa"))
    require(len(archives) == 1, "Expected one fresh device archive")
    archive = archives[0]
    with zipfile.ZipFile(archive) as ipa:
        paths = [PurePosixPath(name) for name in ipa.namelist()]
        require(len(set(paths)) == len(paths), "Duplicate IPA entries")
        plists = [path for path in paths if path.match("Payload/*.app/Info.plist") and len(path.parts) == 3]
        require(len(plists) == 1, "Expected one application in Payload")
        bundle = plists[0].parent
        for path in paths:
            require(path == PurePosixPath("Payload") or path == bundle or bundle in path.parents,
                    "Unexpected item outside the application")
            require(".." not in path.parts and "\\" not in str(path), "Invalid IPA path")
            require(not path.name.startswith(".env") and path.suffix.lower() not in {
                ".p8", ".p12", ".key", ".pem", ".jks", ".keystore", ".mobileprovision",
            }, "Unexpected signing or environment asset")
            require(bundle / "_CodeSignature" not in [path, *path.parents], "Expected an unsigned app")
        info = loads(ipa.read(str(plists[0])))
        require(info.get("CFBundleIdentifier") == "com.yeonsik.cotek", "Not COTEK Public")
        require(info.get("CFBundleSupportedPlatforms") == ["iPhoneOS"]
                and info.get("DTPlatformName") == "iphoneos"
                and info.get("DTSDKName", "").startswith("iphoneos27."), "Not an iOS 27 device build")
        name = info.get("CFBundleExecutable", "")
        require(name and PurePosixPath(name).name == name, "Invalid executable name")
        executable = ipa.read(str(bundle / name))
        require(executable and b"somaofflinebuildtest" not in executable, "Unexpected simulator fixture")
    output.mkdir(parents=True, exist_ok=False)
    (output / "native").write_bytes(executable)
    shutil.copyfile(archive, output / "COTEK-Public-unsigned.ipa")


if __name__ == "__main__":
    verify(Path(sys.argv[1]), Path(sys.argv[2]))
