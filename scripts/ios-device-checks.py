"""Local contract tests for the IPA filter. No Xcode, provisioning profile or network."""
from pathlib import Path
from plistlib import dumps
import runpy
import tempfile
import unittest
import zipfile

verify = runpy.run_path(str(Path(__file__).with_name("verify-ios-device.py")))["verify"]


class PublicDeviceArchive(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name)
        self.output = self.base / "result"
        self.apple = self.base / "apple"
        self.apple.mkdir()

    def package(self, *, extra="", executable=b"stub", **updates):
        info = {
            "CFBundleIdentifier": "com.yeonsik.cotek",
            "CFBundleSupportedPlatforms": ["iPhoneOS"],
            "DTPlatformName": "iphoneos",
            "DTSDKName": "iphoneos27.0",
            "CFBundleExecutable": "App",
            **updates,
        }
        path = self.apple / "App.ipa"
        with zipfile.ZipFile(path, "w") as archive:
            archive.writestr("Payload/", "")
            archive.writestr("Payload/App.app/", "")
            archive.writestr("Payload/App.app/Info.plist", dumps(info))
            archive.writestr("Payload/App.app/App", executable)
            if extra:
                archive.writestr("Payload/App.app/" + extra, "stub")
        return path

    def test_preserves_original_archive_and_exports_only_its_executable_for_local_checks(self):
        original = self.package()
        verify(self.apple, self.output)
        self.assertEqual((self.output / "COTEK-Public-unsigned.ipa").read_bytes(), original.read_bytes())
        self.assertEqual((self.output / "native").read_bytes(), b"stub")

    def test_rejects_personal_simulator_and_injected_assets(self):
        for case in [
            {"CFBundleIdentifier": "com.yeonsik.note"},
            {"CFBundleSupportedPlatforms": ["iPhoneSimulator"]},
            {"DTPlatformName": "iphonesimulator"},
            {"DTSDKName": "iphonesimulator27.0"},
            {"executable": b"somaofflinebuildtest"},
            {"extra": "_CodeSignature/CodeResources"},
            {"extra": "embedded.mobileprovision"},
            {"extra": "secrets/.env.local"},
            {"extra": "secrets/token.p8"},
            {"extra": "../other.app/file"},
        ]:
            with self.subTest(case=case):
                self.package(**case)
                with self.assertRaises(ValueError):
                    verify(self.apple, self.output)
                self.assertFalse(self.output.exists())

    def test_rejects_stale_candidates(self):
        with self.assertRaises(ValueError):
            verify(self.apple, self.output)
        self.package()
        (self.apple / "older.ipa").touch()
        with self.assertRaises(ValueError):
            verify(self.apple, self.output)


if __name__ == "__main__":
    unittest.main()
