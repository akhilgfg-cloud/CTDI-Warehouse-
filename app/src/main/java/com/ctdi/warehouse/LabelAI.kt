package com.ctdi.warehouse

import android.graphics.Bitmap
import com.google.mlkit.genai.common.DownloadStatus
import com.google.mlkit.genai.common.FeatureStatus
import com.google.mlkit.genai.prompt.Generation
import com.google.mlkit.genai.prompt.GenerativeModel
import com.google.mlkit.genai.prompt.ImagePart
import com.google.mlkit.genai.prompt.TextPart
import com.google.mlkit.genai.prompt.generateContentRequest
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import org.json.JSONObject

/**
 * Gemini Nano, on the phone itself (no internet, photos never leave the phone).
 * Reads the receiver and sender from a label photo. Works on supported phones (Pixel 9/10 and others);
 * everywhere else the app keeps using its normal text reading.
 */
class LabelAI(private val status: (String) -> Unit) {
    private var model: GenerativeModel? = null
    @Volatile var state = "checking"   // checking | downloading | ready | unavailable
        private set
    @Volatile private var imageOk = true

    private fun set(s: String) { state = s; status(s) }

    /** Call on a background thread. Downloads the model once if the phone supports it. */
    fun prepare() {
        try {
            val m = Generation.getClient()
            model = m
            runBlocking {
                when (m.checkStatus()) {
                    FeatureStatus.AVAILABLE -> set("ready")
                    FeatureStatus.DOWNLOADABLE, FeatureStatus.DOWNLOADING -> {
                        set("downloading")
                        m.download().collect { st ->
                            when (st) {
                                is DownloadStatus.DownloadCompleted -> set("ready")
                                is DownloadStatus.DownloadFailed -> set("unavailable")
                                else -> {}
                            }
                        }
                        if (state == "downloading") set(if (m.checkStatus() == FeatureStatus.AVAILABLE) "ready" else "unavailable")
                    }
                    else -> set("unavailable")
                }
            }
        } catch (e: Throwable) {
            set("unavailable")
        }
    }

    private val PROMPT = """
You read shipping labels and packing slips in a warehouse receiving dock.
Read ONLY printed text. Ignore barcodes and QR codes completely.
The RECEIVER is in the block marked TO, TO/A, SHIP TO, DELIVER TO or CONSIGNEE.
The SENDER is in the block marked FROM, FROM/DE, SHIP FROM, SHIPPER or RETURN.
weight is the printed weight with its unit, for example "19 LB".
to_name is the PERSON's full name, first and last in the receiver block (for example "STEVEN SPRAGG"), never a company, street, city or code.
Copy text exactly as printed. Use "" for anything not printed. Do not guess.
Answer with ONLY this JSON and nothing else:
{"to_name":"","to_company":"","to_address":"","from_name":"","from_company":"","from_address":"","courier":"","tracking":"","piece":"","of":"","weight":""}
""".trimIndent()

    /** Returns clean JSON text, or null. [ocrText] is what the normal text reader saw (helps the AI). */
    fun read(photo: Bitmap?, ocrText: String): String? {
        val m = model ?: return null
        if (state != "ready") return null
        val hint = if (ocrText.isNotBlank()) "\n\nText the phone's scanner already read (may have mistakes or be in the wrong order):\n" + ocrText.take(1500) else ""
        return try {
            runBlocking {
                withTimeout(30_000) {
                    val req = if (photo != null && imageOk) {
                        generateContentRequest(ImagePart(photo), TextPart(PROMPT + hint)) {
                            temperature = 0f
                            topK = 1
                            maxOutputTokens = 300
                        }
                    } else {
                        generateContentRequest(TextPart(PROMPT + hint)) {
                            temperature = 0f
                            topK = 1
                            maxOutputTokens = 300
                        }
                    }
                    val out = try {
                        m.generateContent(req).candidates.firstOrNull()?.text
                    } catch (e: Throwable) {
                        // some phones' Nano can't take pictures: fall back to reading the scanned text only
                        if (photo != null && imageOk && ocrText.isNotBlank()) {
                            imageOk = false
                            m.generateContent(generateContentRequest(TextPart(PROMPT + hint)) {
                                temperature = 0f; topK = 1; maxOutputTokens = 300
                            }).candidates.firstOrNull()?.text
                        } else throw e
                    }
                    clean(out)
                }
            }
        } catch (e: Throwable) {
            null
        }
    }

    private fun clean(out: String?): String? {
        if (out.isNullOrBlank()) return null
        val a = out.indexOf('{')
        val b = out.lastIndexOf('}')
        if (a < 0 || b <= a) return null
        return try {
            val j = JSONObject(out.substring(a, b + 1))
            val r = JSONObject()
            for (k in listOf("to_name", "to_company", "to_address", "from_name", "from_company", "from_address", "courier", "tracking", "piece", "of", "weight")) {
                val v = j.optString(k, "").trim().take(160)
                r.put(k, if (v.lowercase() in setOf("null", "none", "n/a", "na", "unknown", "-", "not printed", "not visible")) "" else v)
            }
            r.toString()
        } catch (e: Exception) {
            null
        }
    }
}
