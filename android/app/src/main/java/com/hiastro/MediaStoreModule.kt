package com.hiastro

import android.content.ContentValues
import android.content.Context
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.webkit.MimeTypeMap
import com.facebook.react.bridge.*
import java.io.File
import java.io.FileInputStream
import java.io.OutputStream

class MediaStoreModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    private val context: Context = reactContext

    override fun getName(): String {
        return "MediaStoreModule"
    }

    private fun getMimeType(filePath: String): String {
        val extension = filePath.substringAfterLast('.', "").lowercase()
        return MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension) ?: "application/octet-stream"
    }

    private fun getCollectionUri(mediaType: String): Uri? {
        return when (mediaType.lowercase()) {
            "image" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
                MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
            else
                MediaStore.Images.Media.EXTERNAL_CONTENT_URI

            "video" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
                MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
            else
                MediaStore.Video.Media.EXTERNAL_CONTENT_URI

            "audio" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
                MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
            else
                MediaStore.Audio.Media.EXTERNAL_CONTENT_URI

            "document" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
                MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
            else
                MediaStore.Files.getContentUri("external")

            else -> null
        }
    }

    @ReactMethod
    fun saveFileToMediaStore(filePath: String, displayName: String, mediaType: String, promise: Promise) {
        try {
            val sourceFile = File(filePath)
            if (!sourceFile.exists()) {
                promise.reject("ENOENT", "Source file does not exist")
                return
            }

            val mimeType = getMimeType(filePath)
            val collectionUri = getCollectionUri(mediaType)

            if (collectionUri == null) {
                promise.reject("EINVAL", "Invalid mediaType provided")
                return
            }

            val values = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, displayName)
                put(MediaStore.MediaColumns.MIME_TYPE, mimeType)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    put(MediaStore.MediaColumns.RELATIVE_PATH, when (mediaType.lowercase()) {
                        "image" -> Environment.DIRECTORY_PICTURES + "/HiAstro"
                        "video" -> Environment.DIRECTORY_MOVIES + "/HiAstro"
                        "audio" -> Environment.DIRECTORY_MUSIC + "/HiAstro"
                        "document" -> Environment.DIRECTORY_DOCUMENTS + "/HiAstro"
                        else -> Environment.DIRECTORY_DOWNLOADS
                    })
                    put(MediaStore.MediaColumns.IS_PENDING, 1)
                }
            }

            val resolver = context.contentResolver
            val uri = resolver.insert(collectionUri, values)

            if (uri == null) {
                promise.reject("EINSERT", "Failed to insert into MediaStore")
                return
            }

            resolver.openOutputStream(uri)?.use { outStream ->
                FileInputStream(sourceFile).use { inStream ->
                    inStream.copyTo(outStream)
                }
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                values.clear()
                values.put(MediaStore.MediaColumns.IS_PENDING, 0)
                resolver.update(uri, values, null, null)
            } else {
                MediaScannerConnection.scanFile(context, arrayOf(filePath), arrayOf(mimeType), null)
            }

            promise.resolve("File saved successfully")
        } catch (e: Exception) {
            e.printStackTrace()
            promise.reject("EWRITE", "Error saving file: ${e.message}")
        }
    }
}
