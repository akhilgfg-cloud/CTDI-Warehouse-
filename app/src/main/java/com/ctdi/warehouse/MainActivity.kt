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
import android.view.KeyEvent
import android.media.Image
import android.view.WindowManager
import android.graphics.BitmapFactory
import android.graphics.Matrix
import androidx.exifinterface.media.ExifInterface
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import com.google.android.gms.tasks.Tasks
import kotlin.math.max
import android.graphics.Bitmap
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
import androidx.camera.core.FocusMeteringAction
import androidx.camera.core.resolutionselector.AspectRatioStrategy
import androidx.camera.core.CameraSelector
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import java.util.concurrent.TimeUnit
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

    private lateinit var root: FrameLayout
    private lateinit var web: WebView
    private lateinit var preview: PreviewView
    private lateinit var analysisExecutor: ExecutorService
    private var camera: Camera? = null
    private var imageCapture: ImageCapture? = null
    private var photoCapture: ImageCapture? = null
    private var mode = "photo"           // "photo": tap to take photos, read in the background; "live": read the video
    @Volatile private var cameraOn = false
    private val ocrExecutor: ExecutorService = Executors.newSingleThreadExecutor()
    private val ai = LabelAI { st -> js("RXN.onAiStatus&&RXN.onAiStatus(${q(st)})") }
    @Volatile private var capturing = false
    private var cameraProvider: ProcessCameraProvider? = null
    private val recognizer by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }

    @Volatile private var scanning = false
    @Volatile private var busy = false

    // Reading direction search: labels can be held at any angle. If a frame finds little text,
    // the next frame is read turned 90°/270°/180°, and the direction that reads best is kept.
    private val offsets = intArrayOf(0, 90, 270, 180)
    @Volatile private var offIdx = 0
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
        // label photos: deleted after 24 h, now and every 6 h in the background
        ocrExecutor.execute { Photos.cleanup(this) }
        ocrExecutor.execute { ai.prepare() }
        WorkManager.getInstance(this).cancelUniqueWork("photo-cleanup")
        WorkManager.getInstance(this).enqueueUniquePeriodicWork(
            "photo-cleanup-hourly", ExistingPeriodicWorkPolicy.KEEP,
            PeriodicWorkRequestBuilder<PhotoCleanup>(1, TimeUnit.HOURS).build()
        )

        WindowCompat.setDecorFitsSystemWindows(window, false)
        root = FrameLayout(this)
        root.setBackgroundColor(Color.parseColor("#F5F4F0"))
        // keep the app clear of the status bar and navigation bar (Android 15 draws apps edge to edge)
        ViewCompat.setOnApplyWindowInsetsListener(root) { v, insets ->
            val b = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            v.setPadding(b.left, b.top, b.right, b.bottom)
            insets
        }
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
        if (cameraOn) {
            stopCameraNow()
            js("RXN.onCameraPaused()")
        }
    }

    override fun onResume() {
        super.onResume()
        ocrExecutor.execute { Photos.cleanup(this) }
        if (pageReady) js("RXN.onResume()")
    }

    override fun onDestroy() {
        super.onDestroy()
        scanning = false
        analysisExecutor.shutdown()
        ocrExecutor.shutdown()
    }

    // ---------------------------------------------------------------- camera + text reader

    private fun startCameraNow() {
        preview.visibility = View.VISIBLE
        val future = ProcessCameraProvider.getInstance(this)
        future.addListener({
            try {
                val provider = future.get()
                cameraProvider = provider
                if (mode == "photo") {
                    bindPhotoMode(provider)
                    return@addListener
                }
                val prev = Preview.Builder()
                    .setResolutionSelector(
                        ResolutionSelector.Builder()
                            .setAspectRatioStrategy(AspectRatioStrategy.RATIO_16_9_FALLBACK_AUTO_STRATEGY)
                            .build()
                    )
                    .build()
                prev.setSurfaceProvider(preview.surfaceProvider)
                val selector = ResolutionSelector.Builder()
                    .setAspectRatioStrategy(AspectRatioStrategy.RATIO_16_9_FALLBACK_AUTO_STRATEGY)
                    .setResolutionStrategy(
                        ResolutionStrategy(Size(1920, 1080), ResolutionStrategy.FALLBACK_RULE_CLOSEST_LOWER_THEN_HIGHER)
                    )
                    .build()
                val analysis = ImageAnalysis.Builder()
                    .setResolutionSelector(selector)
                    .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .build()
                analysis.setAnalyzer(analysisExecutor) { proxy -> analyze(proxy) }
                // Sharp still photos (about 4 MP, same 16:9 view as the screen) for reliable reads
                val cap = ImageCapture.Builder()
                    .setResolutionSelector(
                        ResolutionSelector.Builder()
                            .setAspectRatioStrategy(AspectRatioStrategy.RATIO_16_9_FALLBACK_AUTO_STRATEGY)
                            .setResolutionStrategy(
                                ResolutionStrategy(Size(2560, 1440), ResolutionStrategy.FALLBACK_RULE_CLOSEST_LOWER_THEN_HIGHER)
                            )
                            .build()
                    )
                    .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY)
                    .build()
                provider.unbindAll()
                val cam = try {
                    provider.bindToLifecycle(this, CameraSelector.DEFAULT_BACK_CAMERA, prev, analysis, cap).also { imageCapture = cap }
                } catch (e: Exception) {
                    // some phones can't run three camera streams at once: keep live reading without stills
                    imageCapture = null
                    provider.unbindAll()
                    provider.bindToLifecycle(this, CameraSelector.DEFAULT_BACK_CAMERA, prev, analysis)
                }
                camera = cam
                scanning = true
                cameraOn = true
                window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                js("RXN.onCameraStarted(${cam.cameraInfo.hasFlashUnit()},${imageCapture != null})")
            } catch (e: Exception) {
                preview.visibility = View.GONE
                js("RXN.onCameraError(${q("busy:" + (e.message ?: e.javaClass.simpleName))})")
            }
        }, ContextCompat.getMainExecutor(this))
    }

    /** Photo mode: full-resolution photos (same 4:3 view as the screen), no live reading. */
    private fun bindPhotoMode(provider: ProcessCameraProvider) {
        val sel43 = ResolutionSelector.Builder()
            .setAspectRatioStrategy(AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY)
        val prev = Preview.Builder().setResolutionSelector(sel43.build()).build()
        prev.setSurfaceProvider(preview.surfaceProvider)
        val cap = ImageCapture.Builder()
            .setResolutionSelector(
                ResolutionSelector.Builder()
                    .setAspectRatioStrategy(AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY)
                    .setResolutionStrategy(ResolutionStrategy.HIGHEST_AVAILABLE_STRATEGY)
                    .build()
            )
            .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY)
            .build()
        provider.unbindAll()
        val cam = provider.bindToLifecycle(this, CameraSelector.DEFAULT_BACK_CAMERA, prev, cap)
        camera = cam
        photoCapture = cap
        cameraOn = true
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        js("RXN.onCameraStarted(${cam.cameraInfo.hasFlashUnit()},false,'photo')")
    }

    /** Take a photo into the app's private folder; reading happens in the background queue. */
    private fun shoot(id: String, crop: DoubleArray) {
        val cap = photoCapture ?: imageCapture   // live scan takes its automatic photos with the still camera
        if (cap == null) {
            js("RXN.onPhotoError(${q(id)},${q("camera not ready")})")
            return
        }
        val f = File(Photos.dir(this), "$id.jpg")
        val vw = preview.width
        val vh = preview.height
        cap.takePicture(
            ImageCapture.OutputFileOptions.Builder(f).build(),
            ContextCompat.getMainExecutor(this),
            object : ImageCapture.OnImageSavedCallback {
                override fun onImageSaved(output: ImageCapture.OutputFileResults) {
                    js("RXN.onPhotoSaved(${q(id)})")
                    ocrExecutor.execute { processPhoto(id, f, crop, vw, vh) }
                }

                override fun onError(exception: ImageCaptureException) {
                    js("RXN.onPhotoError(${q(id)},${q(exception.message ?: "capture failed")})")
                }
            })
    }

    /** Read one saved photo: upright it, keep only what the frame showed, try every direction, keep the best. */
    private fun processPhoto(id: String, f: File, crop: DoubleArray, vw: Int, vh: Int) {
        try {
            val t0 = SystemClock.elapsedRealtime()
            var bmp = decodeFile(f, 4096) ?: throw IllegalStateException("could not open the photo")
            bmp = rotateByExif(f, bmp)
            val iw = bmp.width
            val ih = bmp.height
            if (vw > 0 && vh > 0 && crop.size == 4 && crop[2] > crop[0] && crop[3] > crop[1]) {
                val s = max(vw.toDouble() / iw, vh.toDouble() / ih)
                val mx = (crop[2] - crop[0]) * 0.04
                val my = (crop[3] - crop[1]) * 0.04
                val x0 = (((crop[0] - mx) * vw - vw / 2.0) / s + iw / 2.0).toInt().coerceIn(0, iw - 1)
                val x1 = (((crop[2] + mx) * vw - vw / 2.0) / s + iw / 2.0).toInt().coerceIn(1, iw)
                val y0 = (((crop[1] - my) * vh - vh / 2.0) / s + ih / 2.0).toInt().coerceIn(0, ih - 1)
                val y1 = (((crop[3] + my) * vh - vh / 2.0) / s + ih / 2.0).toInt().coerceIn(1, ih)
                if (x1 - x0 > 200 && y1 - y0 > 200) bmp = Bitmap.createBitmap(bmp, x0, y0, x1 - x0, y1 - y0)
            }
            bmp = fitLong(bmp, 3200)
            // 1) read the photo turned all four ways (the image itself is turned, so positions are simple)
            data class Read(val off: Int, val text: Text, val score: Int, val w: Int, val h: Int, val zoom: Boolean)
            val reads = ArrayList<Read>()
            for (off in offsets) {
                val r = turn(bmp, off)
                val t = Tasks.await(recognizer.process(InputImage.fromBitmap(r, 0)))
                reads.add(Read(off, t, quality(t), r.width, r.height, false))
                if (r !== bmp) r.recycle()
            }
            reads.sortByDescending { it.score }
            val top = reads.first()
            var aiImg: Bitmap? = null
            // 2) zoom in on the label: crop to where the text is and enlarge, then read again
            if (top.score > 0) {
                val r = turn(bmp, top.off)
                var x0 = Int.MAX_VALUE; var y0 = Int.MAX_VALUE; var x1 = 0; var y1 = 0
                for (b in top.text.textBlocks) for (l in b.lines) {
                    val bb = l.boundingBox ?: continue
                    if (l.text.count { it.isLetterOrDigit() } < 3) continue
                    x0 = minOf(x0, bb.left); y0 = minOf(y0, bb.top); x1 = maxOf(x1, bb.right); y1 = maxOf(y1, bb.bottom)
                }
                if (x1 > x0 && y1 > y0) {
                    val mx = ((x1 - x0) * 0.08).toInt() + 20
                    val my = ((y1 - y0) * 0.08).toInt() + 20
                    val cx0 = (x0 - mx).coerceIn(0, r.width - 1); val cy0 = (y0 - my).coerceIn(0, r.height - 1)
                    val cx1 = (x1 + mx).coerceIn(cx0 + 1, r.width); val cy1 = (y1 + my).coerceIn(cy0 + 1, r.height)
                    val cw = cx1 - cx0; val ch = cy1 - cy0
                    if (cw * ch < r.width * r.height * 0.8 && cw > 100 && ch > 100) {
                        var z = Bitmap.createBitmap(r, cx0, cy0, cw, ch)
                        val k = minOf(2.5, 3200.0 / max(cw, ch))
                        if (k > 1.05) z = Bitmap.createScaledBitmap(z, (cw * k).toInt(), (ch * k).toInt(), true)
                        val t = Tasks.await(recognizer.process(InputImage.fromBitmap(z, 0)))
                        reads.add(0, Read(top.off, t, quality(t), z.width, z.height, true))
                        aiImg = fitLong(z, 1536)
                    }
                }
                if (aiImg == null) aiImg = fitLong(r, 1536)
            }
            // send every useful reading; the app keeps the one that gives a name and address
            val best = reads.maxOf { it.score }
            val arr = reads.filter { it.score > 0 && it.score >= best * 0.3 }.take(4)
                .joinToString(",", "[", "]") { linesJson(it.text, it.w, it.h, 0) }
            // Gemini Nano on the phone reads the receiver and sender from the upright label
            val aiJson = if (ai.state == "ready") {
                val ocr = reads.maxByOrNull { it.score }?.text?.text ?: ""
                ai.read(aiImg, ocr) ?: "null"
            } else "null"
            // picture fingerprint of the label, so the app can tell when the same box is photographed again
            val fp = aiImg?.let { q(dHash(it)) } ?: "''"
            js("RXN.onPhotoText(${q(id)},$arr,${SystemClock.elapsedRealtime() - t0},$aiJson,$fp)")
        } catch (e: Exception) {
            js("RXN.onPhotoError(${q(id)},${q(e.message ?: "read failed")})")
        }
    }

    /** 256-bit difference hash of a grey 17x16 thumbnail: near-identical photos give near-identical hashes. */
    private fun dHash(b: Bitmap): String {
        val t = Bitmap.createScaledBitmap(b, 17, 16, true)
        val px = IntArray(17 * 16)
        t.getPixels(px, 0, 17, 0, 0, 17, 16)
        fun g(c: Int) = ((c shr 16 and 255) * 299 + (c shr 8 and 255) * 587 + (c and 255) * 114)
        val sb = StringBuilder()
        var nib = 0; var n = 0
        for (y in 0 until 16) for (x in 0 until 16) {
            nib = (nib shl 1) or (if (g(px[y * 17 + x]) > g(px[y * 17 + x + 1])) 1 else 0)
            if (++n % 4 == 0) { sb.append("0123456789abcdef"[nib]); nib = 0 }
        }
        return sb.toString()
    }

    private fun fitLong(b: Bitmap, maxSide: Int): Bitmap {
        val l = max(b.width, b.height)
        if (l <= maxSide) return b
        val k = maxSide.toDouble() / l
        return Bitmap.createScaledBitmap(b, (b.width * k).toInt(), (b.height * k).toInt(), true)
    }

    private fun turn(b: Bitmap, deg: Int): Bitmap {
        if (deg % 360 == 0) return b
        val m = Matrix().apply { postRotate(deg.toFloat()) }
        return Bitmap.createBitmap(b, 0, 0, b.width, b.height, m, true)
    }

    private fun decodeFile(f: File, maxSide: Int): Bitmap? {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(f.absolutePath, bounds)
        var sample = 1
        while (bounds.outWidth / sample > maxSide || bounds.outHeight / sample > maxSide) sample *= 2
        return BitmapFactory.decodeFile(f.absolutePath, BitmapFactory.Options().apply { inSampleSize = sample })
    }

    private fun rotateByExif(f: File, bmp: Bitmap): Bitmap {
        val deg = when (ExifInterface(f.absolutePath).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
            ExifInterface.ORIENTATION_ROTATE_90 -> 90
            ExifInterface.ORIENTATION_ROTATE_180 -> 180
            ExifInterface.ORIENTATION_ROTATE_270 -> 270
            else -> 0
        }
        if (deg == 0) return bmp
        val m = Matrix().apply { postRotate(deg.toFloat()) }
        return Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, m, true)
    }

    private fun stopCameraNow() {
        scanning = false
        cameraOn = false
        photoCapture = null
        try {
            cameraProvider?.unbindAll()
        } catch (_: Exception) {
        }
        camera = null
        imageCapture = null
        capturing = false
        busy = false
        preview.visibility = View.GONE
        window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }

    @androidx.annotation.OptIn(markerClass = [ExperimentalGetImage::class])
    private fun analyze(proxy: ImageProxy) {
        val media = proxy.image
        if (!scanning || media == null || busy || capturing) {
            proxy.close()
            return
        }
        busy = true
        val t0 = SystemClock.elapsedRealtime()
        val rot = proxy.imageInfo.rotationDegrees
        val uw = if (rot % 180 == 0) proxy.width else proxy.height
        val uh = if (rot % 180 == 0) proxy.height else proxy.width
        val off = offsets[offIdx]
        recognizer.process(InputImage.fromMediaImage(media, (rot + off) % 360))
            .addOnSuccessListener { text ->
                if (quality(text) < 40) offIdx = (offIdx + 1) % offsets.size
                if (scanning) js("RXN.onText(${linesJson(text, uw, uh, off)},${SystemClock.elapsedRealtime() - t0})")
            }
            .addOnCompleteListener {
                busy = false
                proxy.close()
            }
    }

    // ---------------------------------------------------------------- sharp still photo

    private fun captureStill() {
        val cap = imageCapture
        if (cap == null) {
            js("RXN.onStillError(${q("unavailable")})")
            return
        }
        if (capturing || !scanning) return
        capturing = true
        busy = true // live reading pauses while the photo is read
        js("RXN.onShutter()")
        val t0 = SystemClock.elapsedRealtime()
        var fired = false
        val take: () -> Unit = {
            if (!fired) {
                fired = true
                cap.takePicture(ContextCompat.getMainExecutor(this), object : ImageCapture.OnImageCapturedCallback() {
                    @androidx.annotation.OptIn(markerClass = [ExperimentalGetImage::class])
                    override fun onCaptureSuccess(image: ImageProxy) {
                        val media = image.image
                        if (media == null) {
                            image.close()
                            doneCapture()
                            js("RXN.onStillError(${q("no image")})")
                            return
                        }
                        val rot = image.imageInfo.rotationDegrees
                        val uw = if (rot % 180 == 0) image.width else image.height
                        val uh = if (rot % 180 == 0) image.height else image.width
                        readStill(image, media, rot, uw, uh, 0, null, -1, 0, t0)
                    }

                    override fun onError(exception: ImageCaptureException) {
                        doneCapture()
                        js("RXN.onStillError(${q(exception.message ?: "capture failed")})")
                    }
                })
            }
        }
        // focus on the middle of the frame first (or go after 0.7 s at most)
        val cam = camera
        if (cam != null) {
            try {
                val pt = preview.meteringPointFactory.createPoint(preview.width / 2f, preview.height / 2f)
                val f = cam.cameraControl.startFocusAndMetering(
                    FocusMeteringAction.Builder(pt).setAutoCancelDuration(2, TimeUnit.SECONDS).build()
                )
                f.addListener({ take() }, ContextCompat.getMainExecutor(this))
            } catch (_: Exception) {
                take()
            }
            web.postDelayed({ take() }, 700)
        } else {
            take()
        }
    }

    /** Read the photo in the last good direction first, then the others; keep the best. */
    private fun readStill(
        image: ImageProxy, media: Image, rot: Int, uw: Int, uh: Int,
        i: Int, best: Text?, bestScore: Int, bestOff: Int, t0: Long
    ) {
        if (i >= offsets.size || bestScore >= 120) {
            image.close()
            doneCapture()
            if (best == null) {
                js("RXN.onStillError(${q("no text")})")
            } else {
                offIdx = offsets.indexOf(bestOff).coerceAtLeast(0)
                js("RXN.onStill(${linesJson(best, uw, uh, bestOff)},${SystemClock.elapsedRealtime() - t0})")
            }
            return
        }
        val off = offsets[(offIdx + i) % offsets.size]
        recognizer.process(InputImage.fromMediaImage(media, (rot + off) % 360))
            .addOnSuccessListener { t ->
                val sc = quality(t)
                if (sc > bestScore) readStill(image, media, rot, uw, uh, i + 1, t, sc, off, t0)
                else readStill(image, media, rot, uw, uh, i + 1, best, bestScore, bestOff, t0)
            }
            .addOnFailureListener { readStill(image, media, rot, uw, uh, i + 1, best, bestScore, bestOff, t0) }
    }

    private fun doneCapture() {
        capturing = false
        busy = false
    }

    /** Volume buttons are the shutter while the camera is open (easy with gloves). */
    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (cameraOn && (event.keyCode == KeyEvent.KEYCODE_VOLUME_DOWN || event.keyCode == KeyEvent.KEYCODE_VOLUME_UP)) {
            if (event.action == KeyEvent.ACTION_DOWN && event.repeatCount == 0) {
                js("RXN.volumeShutter()")
            }
            return true
        }
        return super.dispatchKeyEvent(event)
    }

    /** Characters read with good confidence: the score used to pick the reading direction. */
    private fun quality(text: Text): Int {
        var n = 0
        for (b in text.textBlocks) for (l in b.lines) if (l.confidence >= 0.6f) n += l.text.count { it.isLetterOrDigit() }
        return n
    }

    private fun readImage(uri: Uri) {
        // gallery photos go through the same reader as camera photos: all angles, zoomed in, and the on-phone AI
        try {
            val id = "ph" + System.currentTimeMillis().toString(36) + (0..999).random().toString(36)
            val f = File(Photos.dir(this), "$id.jpg")
            contentResolver.openInputStream(uri)?.use { inp -> f.outputStream().use { inp.copyTo(it) } } ?: throw IllegalStateException("could not open the photo")
            js("RXN.onGalleryPhoto(${q(id)})")
            ocrExecutor.execute { processPhoto(id, f, DoubleArray(0), 0, 0) }
            return
        } catch (e: Exception) {
            // fall back to the simple reader below
        }
        try {
            val bmp = decodeSampled(uri, 2200) ?: throw IllegalStateException("could not open the photo")
            val t0 = SystemClock.elapsedRealtime()
            readBest(bmp, 0, null, -1, 0, t0)
        } catch (e: Exception) {
            js("RXN.onImageError(${q(e.message ?: "open failed")})")
        }
    }

    /** Gallery photos: try every reading direction and keep the one that reads best. */
    private fun readBest(bmp: Bitmap, i: Int, best: Text?, bestScore: Int, bestOff: Int, t0: Long) {
        if (i >= offsets.size || bestScore >= 120) {
            if (best == null) js("RXN.onImageError(${q("no text found")})")
            else js("RXN.onImageText(${linesJson(best, bmp.width, bmp.height, bestOff)},${SystemClock.elapsedRealtime() - t0})")
            return
        }
        val off = offsets[i]
        recognizer.process(InputImage.fromBitmap(bmp, off))
            .addOnSuccessListener { t ->
                val sc = quality(t)
                if (sc > bestScore) readBest(bmp, i + 1, t, sc, off, t0) else readBest(bmp, i + 1, best, bestScore, bestOff, t0)
            }
            .addOnFailureListener { readBest(bmp, i + 1, best, bestScore, bestOff, t0) }
    }

    private fun decodeSampled(uri: Uri, maxSide: Int): Bitmap? {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
        var sample = 1
        while (bounds.outWidth / sample > maxSide * 2 || bounds.outHeight / sample > maxSide * 2) sample *= 2
        val opts = BitmapFactory.Options().apply { inSampleSize = sample }
        return contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opts) }
    }

    /**
     * Every text line with its four corners in reading direction (so tilted labels can be straightened),
     * its confidence, and its centre in the upright camera picture (so only text inside the frame is used).
     */
    private fun linesJson(text: Text, uw: Int, uh: Int, off: Int): String {
        val arr = JSONArray()
        // keep the reader's own text blocks (sender, recipient, ...) so side-by-side blocks never get mixed
        for ((bi, block) in text.textBlocks.withIndex()) {
            for (line in block.lines) {
                val cp = line.cornerPoints ?: continue
                if (cp.size < 4) continue
                val pts = JSONArray()
                var cx = 0.0
                var cy = 0.0
                for (p in cp) {
                    pts.put(p.x); pts.put(p.y)
                    cx += p.x; cy += p.y
                }
                cx /= cp.size; cy /= cp.size
                val up = toUpright(cx, cy, off, uw, uh)
                arr.put(
                    JSONObject().put("t", line.text).put("c", line.confidence.toDouble()).put("bk", bi)
                        .put("p", pts).put("ux", up.first).put("uy", up.second)
                )
            }
        }
        return JSONObject().put("w", uw).put("h", uh).put("off", off).put("lines", arr).toString()
    }

    private fun toUpright(x: Double, y: Double, off: Int, w: Int, h: Int): Pair<Double, Double> = when (off) {
        90 -> Pair(y, h - x)
        180 -> Pair(w - x, h - y)
        270 -> Pair(w - y, x)
        else -> Pair(x, y)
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

    private var lastSaved: Uri? = null

    /** Save to Downloads, then open it in Excel (or another app) with permission to edit and save it. */
    private fun openForEditing(name: String, mime: String, bytes: ByteArray) {
        val where = saveToDownloads(name, mime, bytes)
        val uri = lastSaved ?: FileProvider.getUriForFile(this, "$packageName.files", File(where))
        val view = Intent(Intent.ACTION_VIEW).setDataAndType(uri, mime)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
        try {
            startActivity(Intent(view).setPackage("com.microsoft.office.excel"))
        } catch (_: ActivityNotFoundException) {
            try { startActivity(Intent.createChooser(view, name)) } catch (_: Exception) { js("RXN.toast(${q("Saved to $where — no app found to open it")})") }
        }
    }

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
            lastSaved = uri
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
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
        startActivity(Intent.createChooser(send, name))
    }

    private fun openMailNow(to: String, subject: String, body: String, app: String = "outlook") {
        val uri = Uri.parse("mailto:" + Uri.encode(to, "@.+-_") + "?subject=" + Uri.encode(subject) + "&body=" + Uri.encode(body))
        val base = Intent(Intent.ACTION_SENDTO, uri).apply {
            if (to.isNotBlank()) putExtra(Intent.EXTRA_EMAIL, arrayOf(to))
            putExtra(Intent.EXTRA_SUBJECT, subject)
            putExtra(Intent.EXTRA_TEXT, body)
        }
        val pkg = when (app) { "gmail" -> "com.google.android.gm"; "ask" -> null; else -> "com.microsoft.office.outlook" }
        try {
            if (pkg == null) throw ActivityNotFoundException()
            startActivity(Intent(base).setPackage(pkg))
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
        fun startCamera(m: String) = runOnUiThread {
            mode = if (m == "live") "live" else "photo"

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
        fun focus(x: Double, y: Double) = runOnUiThread {
            val cam = camera ?: return@runOnUiThread
            try {
                val pt = preview.meteringPointFactory.createPoint((x * preview.width).toFloat(), (y * preview.height).toFloat())
                cam.cameraControl.startFocusAndMetering(
                    FocusMeteringAction.Builder(pt).setAutoCancelDuration(3, TimeUnit.SECONDS).build()
                )
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun setChrome(color: String, darkIcons: Boolean) = runOnUiThread {
            try {
                val c = Color.parseColor(color)
                root.setBackgroundColor(c)
                @Suppress("DEPRECATION")
                if (Build.VERSION.SDK_INT < 35) window.statusBarColor = c
                WindowCompat.getInsetsController(window, window.decorView).isAppearanceLightStatusBars = darkIcons
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun capture() = runOnUiThread { captureStill() }

        /** Photo mode shutter. Crop = the on-screen frame as fractions of the screen (left, top, right, bottom). */
        @JavascriptInterface
        fun takePhoto(x0: Double, y0: Double, x1: Double, y1: Double): String {
            val id = "ph" + System.currentTimeMillis().toString(36) + (0..999).random().toString(36)
            runOnUiThread { shoot(id, doubleArrayOf(x0, y0, x1, y1)) }
            return id
        }

        /** A kept photo, for the Needs review screen ("" once it has been deleted). */
        @JavascriptInterface
        fun photoUrl(id: String): String {
            val f = File(Photos.dir(this@MainActivity), "$id.jpg")
            return if (id.matches(Regex("[a-z0-9]+")) && f.exists()) "file://" + f.absolutePath else ""
        }

        @JavascriptInterface
        fun deletePhoto(id: String) {
            if (id.matches(Regex("[a-z0-9]+"))) File(Photos.dir(this@MainActivity), "$id.jpg").delete()
        }

        @JavascriptInterface
        fun aiState(): String = ai.state

        @JavascriptInterface
        fun deleteAllPhotos() {
            Photos.dir(this@MainActivity).listFiles()?.forEach { it.delete() }
        }

        @JavascriptInterface
        fun pickImage() = runOnUiThread { pickImage.launch("image/*") }

        @JavascriptInterface
        fun openFile(name: String, mime: String, base64: String): String = try {
            val bytes = Base64.decode(base64, Base64.DEFAULT)
            runOnUiThread { try { openForEditing(name, mime, bytes) } catch (e: Exception) { js("RXN.toast(${q(e.message ?: "could not open")})") } }
            "ok"
        } catch (e: Exception) { "err:" + (e.message ?: "could not open") }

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
        fun openMailWith(to: String, subject: String, body: String, app: String) = runOnUiThread { openMailNow(to, subject, body, app) }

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
