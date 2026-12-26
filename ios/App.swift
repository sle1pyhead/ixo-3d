import UIKit
import WebKit
import AVFoundation

func anota(_ t: String) { FileHandle.standardError.write(("IXO " + t + "\n").data(using: .utf8)!) }

/// Sirve los archivos del juego incluidos en la app. No usa Internet.
final class Archivos: NSObject, WKURLSchemeHandler {
    private let tipos = ["html": "text/html", "js": "text/javascript", "css": "text/css", "webp": "image/webp", "woff2": "font/woff2", "txt": "text/plain"]
    func webView(_ web: WKWebView, start t: WKURLSchemeTask) {
        guard let u = t.request.url, let base = Bundle.main.resourceURL?.appendingPathComponent("juego").standardizedFileURL else { return }
        let f = base.appendingPathComponent(u.path).standardizedFileURL
        guard f.path.hasPrefix(base.path + "/"), let d = try? Data(contentsOf: f) else { t.didFailWithError(URLError(.fileDoesNotExist)); return }
        let r = HTTPURLResponse(url: u, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": tipos[f.pathExtension] ?? "application/octet-stream", "Content-Length": String(d.count)])!
        t.didReceive(r); t.didReceive(d); t.didFinish()
    }
    func webView(_ web: WKWebView, stop t: WKURLSchemeTask) {}
}

final class Pantalla: UIViewController, WKNavigationDelegate {
    private var web: WKWebView!
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }

    override func viewDidLoad() {
        super.viewDidLoad()
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(Archivos(), forURLScheme: "ixo")
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        web = WKWebView(frame: view.bounds, configuration: c)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 0.12, green: 0.64, blue: 0.65, alpha: 1)
        web.scrollView.isScrollEnabled = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        view.addSubview(web)
        abre()
        if ProcessInfo.processInfo.environment["IXO_PRUEBA"] != nil { anota("abierta"); prueba() }
    }
    private func abre() { web.load(URLRequest(url: URL(string: "ixo://juego/index.html")!)) }
    // Si iOS cierra el proceso por memoria, vuelve a cargar: la partida está guardada.
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { anota("proceso cerrado"); abre() }

    /// Solo para la prueba automática: empieza una partida y escribe el resultado en el registro.
    private func prueba() {
        let pasos: [(Double, String)] = [
            (15, "window.E=[];addEventListener('error',e=>E.push(e.message));document.querySelector('#lenguas button').click();'idioma'"),
            (18, "document.getElementById('jugar').click();'jugar'"),
            (20, "document.getElementById('entendido').click();'ayuda'"),
            (24, "document.getElementById('relF').click();'escena'"),
            (40, "JSON.stringify({hud:!document.getElementById('hud').hidden,tactil:!document.getElementById('tactil').hidden,webgl2:!!document.createElement('canvas').getContext('webgl2'),ancho:innerWidth,alto:innerHeight,errores:E,guardado:!!localStorage.ixo3d})")]
        for (s, js) in pasos { DispatchQueue.main.asyncAfter(deadline: .now() + s) { self.web.evaluateJavaScript(js) { r, e in anota("\(r ?? "-") " + (e.map { "ERROR \($0)" } ?? "")) } } }
        // Sin callAsyncJavaScript: obliga a cargar una biblioteca que solo existe desde iOS 26.
        let musica = "(()=>{const o=Sound.pista;let b;Sound.pista=(n,q)=>{b=q};const s=document.createElement('script');s.src='musica/hub.js';s.onload=()=>{Sound.pista=o;const u=Uint8Array.from(atob(b.base),c=>c.charCodeAt(0));new OfflineAudioContext(1,1,48000).decodeAudioData(u.buffer).then(a=>window.M='musica '+a.duration.toFixed(3)+' s',e=>window.M='musica ERROR '+e)};document.head.append(s)})();'pidiendo musica'"
        DispatchQueue.main.asyncAfter(deadline: .now() + 41) { self.web.evaluateJavaScript(musica) { r, e in anota("\(r ?? "-") \(e.map { "\($0)" } ?? "")") } }
        DispatchQueue.main.asyncAfter(deadline: .now() + 48) { self.web.evaluateJavaScript("window.M||'musica sin respuesta'") { r, _ in anota("\(r ?? "-")"); anota("FIN") } }
    }
}

@main
final class App: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        try? AVAudioSession.sharedInstance().setCategory(.playback, options: [.mixWithOthers])
        a.isIdleTimerDisabled = true
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.rootViewController = Pantalla()
        window?.makeKeyAndVisible()
        return true
    }
}
