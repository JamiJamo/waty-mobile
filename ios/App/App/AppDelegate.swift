import UIKit
import Capacitor
import AVFoundation

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Play sound even when the silent switch is on (media app behaviour)
        do {
            try AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback, options: [])
            try AVAudioSession.sharedInstance().setActive(true)
        } catch {}
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}


// Main view controller: registers Waty's native plugins
class WatyViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(WatyAudioPlugin())
        bridge?.registerPluginInstance(WatyDevicePlugin())
    }
}

// Extracts the audio track of a video file (e.g. iPhone .MOV) to M4A,
// for videos whose audio the web view cannot decode directly.
@objc(WatyAudioPlugin)
public class WatyAudioPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WatyAudioPlugin"
    public let jsName = "WatyAudio"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "extract", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "proxy", returnType: CAPPluginReturnPromise)
    ]

    @objc func extract(_ call: CAPPluginCall) {
        guard let p = call.getString("path"), let src = URL(string: p) else {
            call.reject("missing path")
            return
        }
        let asset = AVURLAsset(url: src)
        guard let ex = AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetAppleM4A) else {
            call.reject("cannot create export session")
            return
        }
        let out = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".m4a")
        ex.outputURL = out
        ex.outputFileType = .m4a
        ex.exportAsynchronously {
            if src.lastPathComponent.hasPrefix("src-") { try? FileManager.default.removeItem(at: src) }
            if ex.status == .completed, let data = try? Data(contentsOf: out) {
                try? FileManager.default.removeItem(at: out)
                call.resolve(["data": data.base64EncodedString()])
            } else {
                call.reject(ex.error?.localizedDescription ?? "export failed")
            }
        }
    }

    // Light 720p H.264 copy used only for smooth preview; export still reads the original.
    @objc func proxy(_ call: CAPPluginCall) {
        guard let p = call.getString("path"), let src = URL(string: p) else {
            call.reject("missing path")
            return
        }
        let asset = AVURLAsset(url: src)
        guard let ex = AVAssetExportSession(asset: asset, presetName: AVAssetExportPreset1280x720) else {
            call.reject("cannot create export session")
            return
        }
        let dir = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
        let out = dir.appendingPathComponent("proxy-" + UUID().uuidString + ".mp4")
        ex.outputURL = out
        ex.outputFileType = .mp4
        ex.shouldOptimizeForNetworkUse = true
        ex.exportAsynchronously {
            if ex.status == .completed {
                let web = self.bridge?.portablePath(fromLocalURL: out)?.absoluteString ?? out.absoluteString
                call.resolve(["url": web])
            } else {
                call.reject(ex.error?.localizedDescription ?? "proxy failed")
            }
        }
    }
}

// A device id kept in the Keychain, so it survives reinstalling the app
// (used for the subscription device code).
@objc(WatyDevicePlugin)
public class WatyDevicePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WatyDevicePlugin"
    public let jsName = "WatyDevice"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "id", returnType: CAPPluginReturnPromise)
    ]

    @objc func id(_ call: CAPPluginCall) {
        let service = "com.waty.mobile.device"
        let account = "device-id"
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var out: AnyObject?
        if SecItemCopyMatching(query as CFDictionary, &out) == errSecSuccess,
           let data = out as? Data, let s = String(data: data, encoding: .utf8), !s.isEmpty {
            call.resolve(["id": s, "isNew": false])
            return
        }
        let s = UUID().uuidString.lowercased()
        let add: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecValueData as String: Data(s.utf8),
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        ]
        let st = SecItemAdd(add as CFDictionary, nil)
        if st == errSecSuccess {
            call.resolve(["id": s, "isNew": true])
        } else {
            call.reject("keychain error \(st)")
        }
    }
}
