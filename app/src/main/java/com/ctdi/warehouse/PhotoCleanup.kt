package com.ctdi.warehouse

import android.content.Context
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.io.File

/** Label photos are kept inside the app only, and permanently deleted after 24 hours. */
object Photos {
    const val KEEP_MS = 24L * 60 * 60 * 1000

    fun dir(ctx: Context): File = File(ctx.filesDir, "photos").apply { mkdirs() }

    fun cleanup(ctx: Context) {
        val cutoff = System.currentTimeMillis() - KEEP_MS
        dir(ctx).listFiles()?.forEach { if (it.lastModified() < cutoff) it.delete() }
    }
}

/** Runs every few hours in the background, even when the app is closed. */
class PhotoCleanup(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {
    override fun doWork(): Result {
        Photos.cleanup(applicationContext)
        return Result.success()
    }
}
