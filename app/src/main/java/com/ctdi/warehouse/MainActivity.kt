package com.ctdi.warehouse

import android.Manifest
import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioTrack
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.MediaStore
import android.provider.Settings
import android.util.Base64
import android.util.Size
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.Text
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import kotlin.math.PI
import kotlin.math.min
import kotlin.math.sin

/**
 * CTDI Warehouse.
 * The screens are a web app in assets/www (WebView). This activity adds what a web page can't do well:
 * the camera (CameraX) with Google's on-device text reader (ML Kit), scanner sounds, vibration,
 * saving export files to Downloads, sharing them, and opening Outlook with a pickup email.
 * Only printed TEXT is read. There is no barcode or QR scanning anywhere in the app.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var web: WebView
    private lateinit var preview: PreviewView
    private lateinit var analysisExecutor: ExecutorService
    private var camera: Camera? = null
    private var cameraProvider: ProcessCameraProvider? = null
    private val recognizer by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }

    @Volatile private var scanning = false
    @Volatile private var busy = false
    private var pageReady = false

    private val askCamera = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) {
            startCameraNow()
        } else {
            val forever = !shouldShowRequestPermissionRationale(Manifest.permission.CAMERA)
            js("RXN.onCameraError(${q(if (forever) "denied-forever" else "denied")})")
        }
    }

    private val pickImage = registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri == null) js("RXN.onImageCancelled()") else readImage(uri)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        volumeControlStream = AudioManager.STREAM_MUSIC
        analysisExecutor = Executors.newSingleThreadExecutor()

        val root = FrameLayout(this)
        preview = PreviewView(this).apply {
            // TextureView mode so the transparent web layer can sit on top of the camera picture
            implementationMode = PreviewView.ImplementationMode.COMPATIBLE
            scaleType = PreviewView.ScaleType.FILL_CENTER
            visibility = View.GONE
        }
        web = WebView(this).apply {
            setBackgroundColor(Color.TRANSPARENT)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = true
            settings.mediaPlaybackRequiresUserGesture = false
            overScrollMode = View.OVER_SCROLL_NEVER
            addJavascriptInterface(Bridge(), "Native")
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    val u = request.url
                    if (u.scheme == "file") return false
                    try {
                        startActivity(Intent(Intent.ACTION_VIEW, u))
                    } catch (_: Exception) {
                    }
                    return true
                }

                override fun onPageFinished(view: WebView, url: String) {
                    pageReady = true
                }
            }
        }
        val mp = ViewGroup.LayoutParams.MATCH_PARENT
        root.addView(preview, FrameLayout.LayoutParams(mp, mp))
        root.addView(web, FrameLayout.LayoutParams(mp, mp))
        setContentView(root)
        web.loadUrl("file:///android_asset/www/index.html")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("(window.RXN&&RXN.onBack())?'1':'0'") { r ->
                    if (r == null || !r.contains("1")) finish()
                }
            }
        })
    }

    override fun onPause() {
        super.onPause()
        if (scanning) {
            stopCameraNow()
            js("RXN.onCameraPaused()")
        }
    }

    override fun onResume() {
        super.onResume()
        if (pageReady) js("RXN.onResume()")
    }

    override fun onDestroy() {
        super.onDestroy()
        scanning = false
        analysisExecutor.shutdown()
        recognizer.close()
    }

    // ---------------------------------------------------------------- camera + text reader

    private fun startCameraNow() {
        preview.visibility = View.VISIBLE
        val future = ProcessCameraProvider.getInstance(this)
        future.addListener({
            try {
                val provider = future.get()
                cameraProvider = provider
                val prev = Preview.Builder().build()
                prev.setSurfaceProvider(preview.surfaceProvider)
                val selector = ResolutionSelector.Builder()
                    .setResolutionStrategy(
                        ResolutionStrategy(Size(1280, 720), ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER)
                    )
                    .build()
                val analysis = ImageAnalysis.Builder()
                    .setResolutionSelector(selector)
                    .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .build()
                analysis.setAnalyzer(analysisExecutor) { proxy -> analyze(proxy) }
                provider.unbindAll()
                val cam = provider.bindToLifecycle(this, CameraSelector.DEFAULT_BACK_CAMERA, prev, analysis)
                camera = cam
                scanning = true
                js("RXN.onCameraStarted(${cam.cameraInfo.hasFlashUnit()})")
            } catch (e: Exception) {
                preview.visibility = View.GONE
                js("RXN.onCameraError(${q("busy:" + (e.message ?: e.javaClass.simpleName))})")
            }
        }, ContextCompat.getMainExecutor(this))
    }

    private fun stopCameraNow() {
        scanning = false
        try {
            cameraProvider?.unbindAll()
        } catch (_: Exception) {
        }
        camera = null
        preview.visibility = View.GONE
    }

    @androidx.annotation.OptIn(markerClass = [ExperimentalGetImage::class])
    private fun analyze(proxy: ImageProxy) {
        val media = proxy.image
        if (!scanning || media == null || busy) {
            proxy.close()
            return
        }
        busy = true
        val t0 = SystemClock.elapsedRealtime()
        val rot = proxy.imageInfo.rotationDegrees
        val w = if (rot % 180 == 0) proxy.width else proxy.height
        val h = if (rot % 180 == 0) proxy.height else proxy.width
        recognizer.process(InputImage.fromMediaImage(media, rot))
            .addOnSuccessListener { text ->
                if (scanning) js("RXN.onText(${linesJson(text, w, h)},${SystemClock.elapsedRealtime() - t0})")
            }
            .addOnCompleteListener {
                busy = false
                proxy.close()
            }
    }

    private fun readImage(uri: Uri) {
        try {
            val img = InputImage.fromFilePath(this, uri)
            val t0 = SystemClock.elapsedRealtime()
            recognizer.process(img)
                .addOnSuccessListener { t ->
                    js("RXN.onImageText(${linesJson(t, img.width, img.height)},${SystemClock.elapsedRealtime() - t0})")
                }
                .addOnFailureListener { e -> js("RXN.onImageError(${q(e.message ?: "read failed")})") }
        } catch (e: Exception) {
            js("RXN.onImageError(${q(e.message ?: "open failed")})")
        }
    }

    /** Every text line with its position, so the app can rebuild the label's layout (columns, blocks). */
    private fun linesJson(text: Text, w: Int, h: Int): String {
        val arr = JSONArray()
        for (block in text.textBlocks) {
            for (line in block.lines) {
                val r = line.boundingBox ?: continue
                arr.put(
                    JSONObject().put("t", line.text).put("l", r.left).put("tp", r.top).put("r", r.right).put("b", r.bottom)
                )
            }
        }
        return JSONObject().put("w", w).put("h", h).put("lines", arr).toString()
    }

    // ---------------------------------------------------------------- sounds + vibration

    private val rate = 44100
    private val beepPcm: ShortArray by lazy { pcm { tone(2380.0, 120, false, 0.85) } }
    private val buzzPcm: ShortArray by lazy { pcm { tone(165.0, 140, true, 0.7); silence(70); tone(165.0, 140, true, 0.7) } }

    private inner class Pcm {
        val out = ArrayList<Short>()
        fun tone(freq: Double, ms: Int, saw: Boolean, vol: Double) {
            val n = rate * ms / 1000
            for (i in 0 until n) {
                val t = i.toDouble() / rate
                val env = min(1.0, min(i / (rate * 0.005), (n - i) / (rate * 0.012)))
                val v = if (saw) 2.0 * ((t * freq) % 1.0) - 1.0 else sin(2.0 * PI * freq * t)
                out.add((v * env * vol * Short.MAX_VALUE).toInt().toShort())
            }
        }

        fun silence(ms: Int) {
            repeat(rate * ms / 1000) { out.add(0) }
        }
    }

    private fun pcm(build: Pcm.() -> Unit): ShortArray = Pcm().apply(build).out.toShortArray()

    private fun play(samples: ShortArray) {
        Thread {
            try {
                val track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(rate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .setBufferSizeInBytes(samples.size * 2)
                    .build()
                track.write(samples, 0, samples.size)
                track.play()
                Thread.sleep(samples.size * 1000L / rate + 100)
                track.release()
            } catch (_: Exception) {
            }
        }.start()
    }

    private fun vibrate(pattern: LongArray) {
        try {
            val v: Vibrator = if (Build.VERSION.SDK_INT >= 31) {
                getSystemService(VibratorManager::class.java).defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                getSystemService(VIBRATOR_SERVICE) as Vibrator
            }
            v.vibrate(VibrationEffect.createWaveform(pattern, -1))
        } catch (_: Exception) {
        }
    }

    // ---------------------------------------------------------------- files + mail

    private fun saveToDownloads(name: String, mime: String, bytes: ByteArray): String {
        return if (Build.VERSION.SDK_INT >= 29) {
            val values = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, name)
                put(MediaStore.MediaColumns.MIME_TYPE, mime)
                put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/CTDI Warehouse")
            }
            val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                ?: throw IllegalStateException("Could not create the file")
            contentResolver.openOutputStream(uri).use { out ->
                if (out == null) throw IllegalStateException("Could not write the file")
                out.write(bytes)
            }
            "Downloads/CTDI Warehouse/$name"
        } else {
            val dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: filesDir
            dir.mkdirs()
            val f = File(dir, name)
            f.writeBytes(bytes)
            f.absolutePath
        }
    }

    private fun shareBytes(name: String, mime: String, bytes: ByteArray) {
        val dir = File(cacheDir, "exports").apply { mkdirs() }
        val f = File(dir, name)
        f.writeBytes(bytes)
        val uri = FileProvider.getUriForFile(this, "$packageName.files", f)
        val send = Intent(Intent.ACTION_SEND)
            .setType(mime)
            .putExtra(Intent.EXTRA_STREAM, uri)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        startActivity(Intent.createChooser(send, name))
    }

    private fun openMailNow(to: String, subject: String, body: String) {
        val base = Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:$to")).apply {
            if (to.isNotBlank()) putExtra(Intent.EXTRA_EMAIL, arrayOf(to))
            putExtra(Intent.EXTRA_SUBJECT, subject)
            putExtra(Intent.EXTRA_TEXT, body)
        }
        try {
            startActivity(Intent(base).setPackage("com.microsoft.office.outlook"))
        } catch (_: ActivityNotFoundException) {
            try {
                startActivity(Intent.createChooser(base, "Send pickup notice"))
            } catch (_: Exception) {
                js("RXN.toast(${q("No email app found on this phone")})")
            }
        }
    }

    // ---------------------------------------------------------------- bridge to the screens

    private fun js(code: String) {
        runOnUiThread {
            if (::web.isInitialized) web.evaluateJavascript("try{$code}catch(e){console.log(e)}", null)
        }
    }

    private fun q(s: String): String = JSONObject.quote(s)

    inner class Bridge {
        @JavascriptInterface
        fun startCamera() = runOnUiThread {
            if (ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.CAMERA) ==
                PackageManager.PERMISSION_GRANTED
            ) {
                startCameraNow()
            } else {
                askCamera.launch(Manifest.permission.CAMERA)
            }
        }

        @JavascriptInterface
        fun stopCamera() = runOnUiThread { stopCameraNow() }

        @JavascriptInterface
        fun beep() {
            play(beepPcm)
            vibrate(longArrayOf(0, 45))
        }

        @JavascriptInterface
        fun buzz() {
            play(buzzPcm)
            vibrate(longArrayOf(0, 110, 70, 110))
        }

        @JavascriptInterface
        fun haptic() = vibrate(longArrayOf(0, 45))

        @JavascriptInterface
        fun torch(on: Boolean) = runOnUiThread { camera?.cameraControl?.enableTorch(on) }

        @JavascriptInterface
        fun pickImage() = runOnUiThread { pickImage.launch("image/*") }

        @JavascriptInterface
        fun saveFile(name: String, mime: String, base64: String): String = try {
            "ok:" + saveToDownloads(name, mime, Base64.decode(base64, Base64.DEFAULT))
        } catch (e: Exception) {
            "err:" + (e.message ?: "could not save")
        }

        @JavascriptInterface
        fun shareFile(name: String, mime: String, base64: String) = runOnUiThread {
            try {
                shareBytes(name, mime, Base64.decode(base64, Base64.DEFAULT))
            } catch (e: Exception) {
                js("RXN.toast(${q("Could not share: " + (e.message ?: "error"))})")
            }
        }

        @JavascriptInterface
        fun openMail(to: String, subject: String, body: String) = runOnUiThread { openMailNow(to, subject, body) }

        @JavascriptInterface
        fun openAppSettings() = runOnUiThread {
            try {
                startActivity(
                    Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null))
                )
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun version(): String = try {
            packageManager.getPackageInfo(packageName, 0).versionName ?: ""
        } catch (_: Exception) {
            ""
        }
    }
}
